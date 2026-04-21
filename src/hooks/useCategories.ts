import { useState, useEffect } from 'react';
import { auth, db } from '@/src/lib/firebase';
import { collection, doc, onSnapshot, addDoc, query, orderBy, where, getDocs, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | undefined;
    providerInfo: any[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email || undefined,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId || undefined,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function useCategories(uid: string | undefined) {
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    if (!uid) {
      setCategories([]);
      return;
    }

    const path = `users/${uid}/categories`;
    const categoriesRef = collection(db, path);
    const q = query(categoriesRef, orderBy('createdAt', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const cats: string[] = [];
      snapshot.forEach((doc) => {
        cats.push(doc.data().name);
      });
      setCategories(cats);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [uid]);

  const addCategory = async (newCat: string) => {
    const trimmed = newCat.trim();
    if (!trimmed) return false;
    
    // Case-insensitive duplicate check
    if (categories.some(c => c.toLowerCase() === trimmed.toLowerCase())) return false;

    if (!uid) return false;
    const path = `users/${uid}/categories`;

    try {
      await addDoc(collection(db, path), {
        name: trimmed,
        createdAt: new Date()
      });
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      return false;
    }
  };

  const renameCategory = async (oldName: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed || !uid) return false;
    if (categories.some(c => c.toLowerCase() === trimmed.toLowerCase())) return false;

    try {
      const path = `users/${uid}/categories`;
      const categoriesRef = collection(db, path);
      const q = query(categoriesRef, where('name', '==', oldName));
      const snapshot = await getDocs(q);

      if (snapshot.empty) return false;

      const batch = writeBatch(db);
      
      // Update category doc
      snapshot.forEach((categoryDoc) => {
        batch.update(categoryDoc.ref, { name: trimmed });
      });

      // Update all expenses with this category
      const expensesRef = collection(db, `users/${uid}/expenses`);
      const expensesQ = query(expensesRef, where('category', '==', oldName));
      const expensesSnapshot = await getDocs(expensesQ);

      expensesSnapshot.forEach((expenseDoc) => {
        batch.update(expenseDoc.ref, { category: trimmed });
      });

      await batch.commit();
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/categories`);
      return false;
    }
  };

  const deleteCategory = async (name: string) => {
    if (!uid) return false;
    try {
      const path = `users/${uid}/categories`;
      const categoriesRef = collection(db, path);
      const q = query(categoriesRef, where('name', '==', name));
      const snapshot = await getDocs(q);

      if (snapshot.empty) return false;

      const batch = writeBatch(db);
      snapshot.forEach((categoryDoc) => {
        batch.delete(categoryDoc.ref);
      });

      await batch.commit();
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}/categories`);
      return false;
    }
  };

  return { categories, addCategory, renameCategory, deleteCategory };
}
