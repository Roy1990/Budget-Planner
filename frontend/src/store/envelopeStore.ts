import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Envelope, Transaction } from '../types';

interface EnvelopeStore {
  envelopes: Envelope[];
  transactions: Transaction[];
  loading: boolean;
  
  // Envelope operations
  loadData: (userId: string) => Promise<void>;
  addEnvelope: (envelope: Envelope) => Promise<void>;
  updateEnvelope: (id: string, updates: Partial<Envelope>) => Promise<void>;
  deleteEnvelope: (id: string) => Promise<void>;
  
  // Transaction operations
  addTransaction: (transaction: Transaction) => Promise<void>;
  
  // Utility
  clearData: () => Promise<void>;
}

export const useEnvelopeStore = create<EnvelopeStore>((set, get) => ({
  envelopes: [],
  transactions: [],
  loading: false,

  loadData: async (userId: string) => {
    try {
      set({ loading: true });
      const envelopesData = await AsyncStorage.getItem(`envelopes_${userId}`);
      const transactionsData = await AsyncStorage.getItem(`transactions_${userId}`);
      
      set({
        envelopes: envelopesData ? JSON.parse(envelopesData) : [],
        transactions: transactionsData ? JSON.parse(transactionsData) : [],
        loading: false,
      });
    } catch (error) {
      console.error('Load data error:', error);
      set({ loading: false });
    }
  },

  addEnvelope: async (envelope: Envelope) => {
    try {
      const { envelopes } = get();
      const updated = [...envelopes, envelope];
      set({ envelopes: updated });
      await AsyncStorage.setItem(`envelopes_${envelope.userId}`, JSON.stringify(updated));
    } catch (error) {
      console.error('Add envelope error:', error);
    }
  },

  updateEnvelope: async (id: string, updates: Partial<Envelope>) => {
    try {
      const { envelopes } = get();
      const updated = envelopes.map(env => 
        env.id === id ? { ...env, ...updates } : env
      );
      set({ envelopes: updated });
      
      if (updated.length > 0) {
        await AsyncStorage.setItem(
          `envelopes_${updated[0].userId}`,
          JSON.stringify(updated)
        );
      }
    } catch (error) {
      console.error('Update envelope error:', error);
    }
  },

  deleteEnvelope: async (id: string) => {
    try {
      const { envelopes } = get();
      const updated = envelopes.filter(env => env.id !== id);
      set({ envelopes: updated });
      
      if (updated.length > 0) {
        await AsyncStorage.setItem(
          `envelopes_${updated[0].userId}`,
          JSON.stringify(updated)
        );
      }
    } catch (error) {
      console.error('Delete envelope error:', error);
    }
  },

  addTransaction: async (transaction: Transaction) => {
    try {
      const { transactions, envelopes } = get();
      const updated = [...transactions, transaction];
      set({ transactions: updated });
      await AsyncStorage.setItem(
        `transactions_${transaction.userId}`,
        JSON.stringify(updated)
      );
      
      // Update envelope balance
      const envelope = envelopes.find(e => e.id === transaction.envelopeId);
      if (envelope) {
        const newBalance = transaction.type === 'debit'
          ? envelope.currentBalance - transaction.amount
          : envelope.currentBalance + transaction.amount;
        
        await get().updateEnvelope(envelope.id, { currentBalance: newBalance });
      }
    } catch (error) {
      console.error('Add transaction error:', error);
    }
  },

  clearData: async () => {
    try {
      set({ envelopes: [], transactions: [] });
    } catch (error) {
      console.error('Clear data error:', error);
    }
  },
}));
