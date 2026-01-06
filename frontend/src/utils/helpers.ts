import { EnvelopeType } from '../types';

export const ENVELOPE_COLORS = {
  regular: '#3B82F6',  // Blue
  savings: '#10B981',  // Green
  credit: '#F59E0B',   // Orange
  emi: '#EF4444',      // Red
  dream: '#8B5CF6',    // Purple
};

export const ENVELOPE_ICONS = {
  regular: 'wallet',
  savings: 'piggy-bank',
  credit: 'credit-card',
  emi: 'lock',
  dream: 'star',
};

export const getEnvelopeColor = (type: EnvelopeType): string => {
  return ENVELOPE_COLORS[type];
};

export const getEnvelopeIcon = (type: EnvelopeType): string => {
  return ENVELOPE_ICONS[type];
};

export const formatCurrency = (amount: number, currency: string = 'INR'): string => {
  if (currency === 'INR') {
    return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  }
  return `${currency} ${amount.toFixed(2)}`;
};

export const generateId = (): string => {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export const calculateAvailableSalary = (
  salary: number,
  envelopes: any[]
): number => {
  const fixedCommitments = envelopes
    .filter(e => e.type === 'emi' || e.type === 'regular')
    .reduce((sum, e) => sum + (e.emiAmount || e.monthlyBudget || 0), 0);
  
  return salary - fixedCommitments;
};

export const checkCreditOverspend = (
  creditSpending: number,
  availableSalary: number
): { isOverspend: boolean; excess: number } => {
  const isOverspend = creditSpending > availableSalary;
  const excess = Math.max(0, creditSpending - availableSalary);
  return { isOverspend, excess };
};
