export type EnvelopeType = 'regular' | 'savings' | 'credit' | 'emi' | 'dream';

export type TransactionType = 'debit' | 'credit';

export type TransactionSource = 'manual' | 'qr' | 'sms';

export interface User {
  user_id: string;
  email: string;
  name: string;
  picture?: string;
  salary?: number;
  salary_date?: number;
  currency: string;
  created_at: string;
}

export interface Envelope {
  id: string;
  userId: string;
  name: string;
  type: EnvelopeType;
  monthlyBudget: number;
  currentBalance: number;
  
  // Credit card specific
  creditLimit?: number;
  billingCycle?: number;
  dueDate?: number;
  
  // EMI specific
  emiAmount?: number;
  emiMonths?: number;
  emiRemaining?: number;
  originalAmount?: number;
  
  // Dream specific
  targetAmount?: number;
  targetDate?: string;
  
  color: string;
  icon: string;
  createdAt: string;
  lastRefill?: string;
}

export interface Transaction {
  id: string;
  userId: string;
  envelopeId: string;
  amount: number;
  type: TransactionType;
  payee: string;
  upiRef?: string;
  date: string;
  source: TransactionSource;
  notes?: string;
}

export interface EMI {
  id: string;
  userId: string;
  envelopeId: string;
  amount: number;
  duration: number;
  remainingMonths: number;
  startDate: string;
}