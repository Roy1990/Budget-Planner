import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/contexts/AuthContext';
import { useEnvelopeStore } from '../../src/store/envelopeStore';
import { Ionicons } from '@expo/vector-icons';
import { EnvelopeCard } from '../../src/components/EnvelopeCard';
import { formatCurrency } from '../../src/utils/helpers';

export default function EnvelopesScreen() {
  const { user } = useAuth();
  const { envelopes, loadData, deleteEnvelope } = useEnvelopeStore();

  useEffect(() => {
    if (user) {
      loadData(user.user_id);
    }
  }, [user]);

  // Calculate budget allocation
  const totalBudgetAllocated = envelopes.reduce((sum, env) => {
    if (env.type === 'credit' || env.type === 'emi' || env.type === 'dream') {
      return sum;
    }
    return sum + env.monthlyBudget;
  }, 0);

  const availableBudget = (user?.salary || 0) - totalBudgetAllocated;
  const budgetUsagePercentage = user?.salary ? (totalBudgetAllocated / user.salary) * 100 : 0;

  const handleDeleteEnvelope = (envelopeId: string) => {
    Alert.alert(
      'Delete Envelope',
      'Are you sure you want to delete this envelope?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteEnvelope(envelopeId) },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>My Envelopes</Text>
      </View>

      {/* Budget Indicator */}
      {user?.salary ? (
        <View style={styles.budgetIndicator}>
          <View style={styles.budgetHeader}>
            <Text style={styles.budgetLabel}>Budget Allocation</Text>
            <Text style={styles.budgetPercentage}>{budgetUsagePercentage.toFixed(0)}%</Text>
          </View>
          <View style={styles.budgetBar}>
            <View 
              style={[
                styles.budgetFill, 
                { 
                  width: `${Math.min(budgetUsagePercentage, 100)}%`,
                  backgroundColor: budgetUsagePercentage > 100 ? '#EF4444' : budgetUsagePercentage > 80 ? '#F59E0B' : '#10B981'
                }
              ]} 
            />
          </View>
          <View style={styles.budgetDetails}>
            <Text style={styles.budgetText}>
              {formatCurrency(totalBudgetAllocated)} of {formatCurrency(user.salary)}
            </Text>
            <Text style={[
              styles.budgetAvailable,
              { color: availableBudget >= 0 ? '#10B981' : '#EF4444' }
            ]}>
              {availableBudget >= 0 ? 'Available: ' : 'Over: '}{formatCurrency(Math.abs(availableBudget))}
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.noSalaryBanner}>
          <Ionicons name="warning-outline" size={20} color="#F59E0B" />
          <Text style={styles.noSalaryText}>Set your monthly income in Profile to start budgeting</Text>
        </View>
      )}

      <ScrollView style={styles.content}>
        {envelopes.map((envelope) => (
          <EnvelopeCard
            key={envelope.id}
            envelope={envelope}
            onPress={() => handleDeleteEnvelope(envelope.id)}
          />
        ))}
        {envelopes.length === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="wallet-outline" size={64} color="#6B7280" />
            <Text style={styles.emptyText}>No envelopes yet</Text>
            <Text style={styles.emptySubtext}>Go to Profile to create your first envelope</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
  },
  header: {
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#9CA3AF',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
    textAlign: 'center',
  },
  budgetIndicator: {
    backgroundColor: '#1F2937',
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  budgetLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#D1D5DB',
  },
  budgetPercentage: {
    fontSize: 14,
    fontWeight: '700',
    color: '#8B5CF6',
  },
  budgetBar: {
    height: 8,
    backgroundColor: '#374151',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  budgetFill: {
    height: '100%',
    borderRadius: 4,
  },
  budgetDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  budgetText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  budgetAvailable: {
    fontSize: 12,
    fontWeight: '600',
  },
  noSalaryBanner: {
    backgroundColor: '#422006',
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  noSalaryText: {
    fontSize: 14,
    color: '#FCD34D',
    marginLeft: 12,
    flex: 1,
  },
});
