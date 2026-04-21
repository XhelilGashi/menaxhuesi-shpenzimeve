import { useState, useEffect } from 'react';
import { auth, db } from '@/src/lib/firebase';
import { Income } from '@/src/types';
import { collection, doc, onSnapshot, setDoc, deleteDoc, updateDoc, query, orderBy, addDoc } from 'firebase/firestore';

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

function cleanObject(obj: any) {
  const result: any = {};
  Object.keys(obj).forEach(key => {
    if (obj[key] !== undefined) {
      result[key] = obj[key];
    }
  });
  return result;
}

export function useIncomes(uid: string | undefined) {
  const [incomes, setIncomes] = useState<Income[]>([]);

  useEffect(() => {
    if (!uid) {
      setIncomes([]);
      return;
    }

    const path = `users/${uid}/incomes`;
    const incomesRef = collection(db, path);
    const q = query(incomesRef, orderBy('date', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const incomeData: Income[] = [];
      snapshot.forEach((doc) => {
        incomeData.push({ id: doc.id, ...doc.data() } as Income);
      });
      setIncomes(incomeData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [uid]);

  const addIncome = async (income: Omit<Income, 'id'>) => {
    if (!uid) return;
    const path = `users/${uid}/incomes`;

    try {
      const docRef = await addDoc(collection(db, path), cleanObject(income));
      await updateDoc(docRef, { id: docRef.id });
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const deleteIncome = async (id: string) => {
    if (!uid) return;
    const path = `users/${uid}/incomes/${id}`;

    try {
      await deleteDoc(doc(db, `users/${uid}/incomes`, id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const updateIncome = async (id: string, updatedData: Partial<Income>) => {
    if (!uid) return;
    const path = `users/${uid}/incomes/${id}`;

    try {
      await updateDoc(doc(db, `users/${uid}/incomes`, id), cleanObject(updatedData));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  return { incomes, addIncome, deleteIncome, updateIncome };
}
