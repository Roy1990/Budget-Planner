import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/contexts/AuthContext';
import { useEnvelopeStore } from '../../src/store/envelopeStore';
import { Ionicons } from '@expo/vector-icons';
import { formatCurrency } from '../../src/utils/helpers';
import { PieChart } from 'react-native-gifted-charts';
import { useRouter } from 'expo-router';

const CenterLabelComponent = ({ envelopes }: { envelopes: any[] }) => (
  <View>
    <Text style={styles.centerLabel}>{envelopes.length}</Text>
    <Text style={styles.centerSubLabel}>Envelopes</Text>
  </View>
);

export default function HomeScreen() {
  const { user } = useAuth();
  const { envelopes, transactions, loadData } = useEnvelopeStore();
  const [refreshing, setRefreshing] = useState(false);
  const [showEnvelopeSelector, setShowEnvelopeSelector] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (user) {
      loadData(user.user_id);
    }
  }, [user]);

  const onRefresh = async () => {
    setRefreshing(true);
    if (user) {
      await loadData(user.user_id);
    }
    setRefreshing(false);
  };

  const totalBalance = envelopes.reduce((sum, env) => sum + env.currentBalance, 0);
  const totalBudget = envelopes.reduce((sum, env) => {
    // Count all envelope budgets for total allocation
    if (env.type === 'credit' || env.type === 'dream') {
      return sum; // Credit cards and dreams don't count toward monthly budget
    }
    return sum + env.monthlyBudget;
  }, 0);
  const totalSpent = envelopes.reduce((sum, env) => {
    if (env.type === 'credit' || env.type === 'emi' || env.type === 'dream') {
      return sum;
    }
    return sum + (env.monthlyBudget - env.currentBalance);
  }, 0);
  
  const emiEnvelopes = envelopes.filter(e => e.type === 'emi');
  const totalEMI = emiEnvelopes.reduce((sum, env) => sum + (env.emiAmount || 0), 0);
  
  // Available = Income - Total Budget Allocated
  const availableSalary = (user?.salary || 0) - totalBudget;

  // Prepare chart data
  const chartData = envelopes.map(env => ({
    value: env.currentBalance,
    label: env.name.substring(0, 8),
    color: env.color,
    text: formatCurrency(env.currentBalance),
  }));

  const CenterLabelComponent = () => (
    <View>
      <Text style={styles.centerLabel}>{envelopes.length}</Text>
      <Text style={styles.centerSubLabel}>Envelopes</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello, {user?.name?.split(' ')[0] || 'User'}!</Text>
            <Text style={styles.date}>{new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</Text>
          </View>
          <TouchableOpacity 
            style={styles.qrButton}
            onPress={() => router.push('/transactions')}
          >
            <Ionicons name="qr-code-outline" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Quick Stats */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: '#1F2937' }]}>
            <Ionicons name="wallet-outline" size={24} color="#10B981" />
            <Text style={styles.statLabel}>Total Balance</Text>
            <Text style={styles.statValue}>{formatCurrency(totalBalance, user?.currency)}</Text>
          </View>
          
          <View style={[styles.statCard, { backgroundColor: '#1F2937' }]}>
            <Ionicons name="trending-down-outline" size={24} color="#EF4444" />
            <Text style={styles.statLabel}>Total Spent</Text>
            <Text style={styles.statValue}>{formatCurrency(totalSpent, user?.currency)}</Text>
          </View>
        </View>

        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: '#1F2937' }]}>
            <Ionicons name="lock-closed-outline" size={24} color="#F59E0B" />
            <Text style={styles.statLabel}>Monthly EMIs</Text>
            <Text style={styles.statValue}>{formatCurrency(totalEMI, user?.currency)}</Text>
          </View>
          
          <View style={[styles.statCard, { backgroundColor: '#1F2937' }]}>
            <Ionicons name="cash-outline" size={24} color="#8B5CF6" />
            <Text style={styles.statLabel}>Available</Text>
            <Text style={styles.statValue}>{formatCurrency(availableSalary, user?.currency)}</Text>
          </View>
        </View>

        {/* Spending by Envelope */}
        {envelopes.length > 0 && (
          <View style={styles.chartContainer}>
            <Text style={styles.chartTitle}>Spending by Envelope</Text>
            <View style={styles.chartWrapper}>
              <PieChart
                data={chartData.slice(0, 5)}
                donut
                radius={80}
                innerRadius={50}
                centerLabelComponent={CenterLabelComponent}
              />
            </View>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.actionsContainer}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => router.push('/envelopes')}
            >
              <Ionicons name="list-outline" size={32} color="#8B5CF6" />
              <Text style={styles.actionLabel}>View Envelopes</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => router.push('/transactions')}
            >
              <Ionicons name="qr-code-outline" size={32} color="#3B82F6" />
              <Text style={styles.actionLabel}>Pay with QR</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Transactions */}
        <View style={styles.recentContainer}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          {transactions.slice(0, 5).map((transaction) => {
            const envelope = envelopes.find(e => e.id === transaction.envelopeId);
            return (
              <View key={transaction.id} style={styles.transactionItem}>
                <View style={styles.transactionLeft}>
                  <Ionicons 
                    name={transaction.type === 'debit' ? 'arrow-down' : 'arrow-up'} 
                    size={20} 
                    color={transaction.type === 'debit' ? '#EF4444' : '#10B981'} 
                  />
                  <View style={styles.transactionInfo}>
                    <Text style={styles.transactionPayee}>{transaction.payee}</Text>
                    <Text style={styles.transactionDate}>{envelope?.name || 'Unknown'}</Text>
                  </View>
                </View>
                <Text style={[styles.transactionAmount, { color: transaction.type === 'debit' ? '#EF4444' : '#10B981' }]}>
                  {transaction.type === 'debit' ? '-' : '+'}{formatCurrency(transaction.amount, user?.currency)}
                </Text>
              </View>
            );
          })}
          {transactions.length === 0 && (
            <Text style={styles.emptyText}>No transactions yet</Text>
          )}
        </View>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 10,
  },
  qrButton: {
    backgroundColor: '#374151',
    padding: 12,
    borderRadius: 8,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  date: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 12,
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
  },
  statLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 8,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  chartContainer: {
    margin: 20,
    padding: 20,
    backgroundColor: '#1F2937',
    borderRadius: 12,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  chartWrapper: {
    alignItems: 'center',
  },
  centerLabel: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  centerSubLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  actionsContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  actionsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#1F2937',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: 14,
    color: '#D1D5DB',
    marginTop: 8,
    textAlign: 'center',
  },
  recentContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1F2937',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  transactionInfo: {
    marginLeft: 12,
  },
  transactionPayee: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  transactionDate: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptyText: {
    textAlign: 'center',
    color: '#6B7280',
    fontSize: 14,
    marginTop: 20,
  },
});
