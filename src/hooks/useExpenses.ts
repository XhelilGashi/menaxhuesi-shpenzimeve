import { useState, useEffect } from 'react';
import { auth, db } from '@/src/lib/firebase';
import { Expense } from '@/src/types';
import { collection, doc, onSnapshot, setDoc, deleteDoc, updateDoc, query, orderBy, writeBatch } from 'firebase/firestore';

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

export function useExpenses(uid: string | undefined) {
  const [expenses, setExpenses] = useState<Expense[]>([]);

  useEffect(() => {
    if (!uid) {
      setExpenses([]);
      return;
    }

    const path = `users/${uid}/expenses`;
    const expensesRef = collection(db, path);
    const q = query(expensesRef, orderBy('date', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const expenseData: Expense[] = [];
      snapshot.forEach((doc) => {
        expenseData.push({ id: doc.id, ...doc.data() } as Expense);
      });
      setExpenses(expenseData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [uid]);

  const addExpense = async (expense: Omit<Expense, 'id'>) => {
    if (!uid) return;
    const path = `users/${uid}/expenses`;

    try {
      const newExpenseRef = doc(collection(db, path));
      await setDoc(newExpenseRef, cleanObject({
        ...expense,
        id: newExpenseRef.id,
      }));
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const deleteExpense = async (id: string) => {
    if (!uid) return;
    const path = `users/${uid}/expenses/${id}`;

    try {
      const expenseToDelete = expenses.find(e => e.id === id);
      const batch = writeBatch(db);
      
      if (expenseToDelete?.recurring) {
        const sourceId = expenseToDelete.recurringSourceId || expenseToDelete.id;
        const series = expenses.filter(e => (e.recurringSourceId === sourceId || e.id === sourceId) && e.recurring);
        
        series.forEach(exp => {
          if (exp.id !== id) {
            const expRef = doc(db, `users/${uid}/expenses`, exp.id);
            batch.update(expRef, { recurring: false });
          }
        });
      }
      
      const docRef = doc(db, `users/${uid}/expenses`, id);
      batch.delete(docRef);
      
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const updateExpense = async (id: string, updatedData: Partial<Expense>) => {
    if (!uid) return;
    const path = `users/${uid}/expenses/${id}`;

    try {
      await updateDoc(doc(db, `users/${uid}/expenses`, id), cleanObject(updatedData));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  return { expenses, addExpense, deleteExpense, updateExpense };
}
