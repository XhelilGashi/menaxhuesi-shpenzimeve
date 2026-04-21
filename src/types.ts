export interface Expense {
  id: string;
  userId: string;
  amount: number;
  category: string;
  description?: string;
  note?: string;
  date: any; // Firestore Timestamp
  month: string; // YYYY-MM
  recurring?: boolean;
  recurringSourceId?: string;
}

export interface Income {
  id: string;
  userId: string;
  amount: number;
  category: string;
  date: any; // Firestore Timestamp
  month: string; // YYYY-MM
  recurring?: boolean;
}

export interface Category {
  id?: string;
  name: string;
  createdAt: any;
}

export interface UserProfile {
  uid: string;
  email?: string;
  displayName?: string;
  role?: string;
  isPremium?: boolean;
}
