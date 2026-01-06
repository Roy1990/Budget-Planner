import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/contexts/AuthContext';
import { useEnvelopeStore } from '../../src/store/envelopeStore';
import { Ionicons } from '@expo/vector-icons';
import { EnvelopeCard } from '../../src/components/EnvelopeCard';
import { Envelope, EnvelopeType } from '../../src/types';
import { generateId, getEnvelopeColor, formatCurrency } from '../../src/utils/helpers';

export default function EnvelopesScreen() {
  const { user } = useAuth();
  const { envelopes, loadData, addEnvelope, deleteEnvelope } = useEnvelopeStore();
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedType, setSelectedType] = useState<EnvelopeType>('regular');
  const [name, setName] = useState('');
  const [budget, setBudget] = useState('');
  const [creditLimit, setCreditLimit] = useState('');
  const [emiAmount, setEmiAmount] = useState('');
  const [emiMonths, setEmiMonths] = useState('');
  const [targetAmount, setTargetAmount] = useState('');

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

  const envelopeTypes: { type: EnvelopeType; label: string; icon: string }[] = [
    { type: 'regular', label: 'Regular', icon: 'wallet-outline' },
    { type: 'savings', label: 'Savings', icon: 'save-outline' },
    { type: 'credit', label: 'Credit Card', icon: 'card-outline' },
    { type: 'emi', label: 'EMI', icon: 'lock-closed-outline' },
    { type: 'dream', label: 'Dream Goal', icon: 'star-outline' },
  ];

  const resetForm = () => {
    setName('');
    setBudget('');
    setCreditLimit('');
    setEmiAmount('');
    setEmiMonths('');
    setTargetAmount('');
    setSelectedType('regular');
  };

  const handleCreateEnvelope = async () => {
    if (!name || !budget) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    if (!user) return;

    // Validation: Check if salary is set
    if (!user.salary) {
      Alert.alert(
        'Set Monthly Income First',
        'Please set your monthly income in the Profile tab before creating envelopes.',
        [{ text: 'OK' }]
      );
      return;
    }

    // Calculate total existing budget
    const totalExistingBudget = envelopes.reduce((sum, env) => {
      // For credit cards, EMI and dream, don't count towards budget (they're different)
      if (env.type === 'credit' || env.type === 'emi' || env.type === 'dream') {
        return sum;
      }
      return sum + env.monthlyBudget;
    }, 0);

    const newBudgetAmount = parseFloat(budget);
    
    // For regular and savings envelopes, check if budget exceeds income
    if (selectedType === 'regular' || selectedType === 'savings') {
      const totalBudgetAfter = totalExistingBudget + newBudgetAmount;
      
      if (totalBudgetAfter > user.salary) {
        const availableBudget = user.salary - totalExistingBudget;
        Alert.alert(
          'Budget Exceeds Income',
          `Your total envelope budget would be ${formatCurrency(totalBudgetAfter)} which exceeds your monthly income of ${formatCurrency(user.salary)}.\n\nAvailable budget: ${formatCurrency(availableBudget > 0 ? availableBudget : 0)}`,
          [{ text: 'OK' }]
        );
        return;
      }
    }

    // For EMI envelopes, check if EMI amount is reasonable
    if (selectedType === 'emi') {
      const totalExistingEMI = envelopes
        .filter(e => e.type === 'emi')
        .reduce((sum, env) => sum + (env.emiAmount || 0), 0);
      
      const newEMIAmount = parseFloat(emiAmount || '0');
      const totalEMIAfter = totalExistingEMI + newEMIAmount;
      
      if (totalEMIAfter > user.salary * 0.5) {
        Alert.alert(
          'High EMI Commitment',
          `Your total EMI commitments (${formatCurrency(totalEMIAfter)}) would be more than 50% of your income. This may affect your ability to manage other expenses.`,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Create Anyway', onPress: () => createEnvelope() }
          ]
        );
        return;
      }
    }

    createEnvelope();
  };

  const createEnvelope = async () => {
    const newEnvelope: Envelope = {
      id: generateId(),
      userId: user!.user_id,
      name,
      type: selectedType,
      monthlyBudget: parseFloat(budget),
      currentBalance: parseFloat(budget),
      color: getEnvelopeColor(selectedType),
      icon: selectedType,
      createdAt: new Date().toISOString(),
    };

    if (selectedType === 'credit') {
      newEnvelope.creditLimit = parseFloat(creditLimit || budget);
      newEnvelope.currentBalance = 0;
    }

    if (selectedType === 'emi') {
      newEnvelope.emiAmount = parseFloat(emiAmount || '0');
      newEnvelope.emiMonths = parseInt(emiMonths || '0', 10);
      newEnvelope.emiRemaining = parseInt(emiMonths || '0', 10);
      newEnvelope.originalAmount = parseFloat(budget);
      newEnvelope.currentBalance = 0;
    }

    if (selectedType === 'dream') {
      newEnvelope.targetAmount = parseFloat(targetAmount || budget);
      newEnvelope.currentBalance = 0;
    }

    await addEnvelope(newEnvelope);
    setModalVisible(false);
    resetForm();
  };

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
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setModalVisible(true)}
        >
          <Ionicons name="add" size={24} color="#FFFFFF" />
        </TouchableOpacity>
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
            <Text style={styles.emptySubtext}>Create your first envelope to start budgeting</Text>
          </View>
        )}
      </ScrollView>

      {/* Create Envelope Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create Envelope</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              {/* Type Selection */}
              <Text style={styles.label}>Envelope Type</Text>
              <View style={styles.typeGrid}>
                {envelopeTypes.map((type) => (
                  <TouchableOpacity
                    key={type.type}
                    style={[
                      styles.typeButton,
                      selectedType === type.type && styles.typeButtonActive,
                    ]}
                    onPress={() => setSelectedType(type.type)}
                  >
                    <Ionicons
                      name={type.icon}
                      size={24}
                      color={selectedType === type.type ? '#8B5CF6' : '#9CA3AF'}
                    />
                    <Text
                      style={[
                        styles.typeLabel,
                        selectedType === type.type && styles.typeLabelActive,
                      ]}
                    >
                      {type.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Name Input */}
              <Text style={styles.label}>Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Groceries, Rent"
                placeholderTextColor="#6B7280"
                value={name}
                onChangeText={setName}
              />

              {/* Budget Input */}
              <Text style={styles.label}>
                {selectedType === 'dream' ? 'Monthly Contribution' : 'Monthly Budget'}
              </Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                placeholderTextColor="#6B7280"
                keyboardType="numeric"
                value={budget}
                onChangeText={setBudget}
              />

              {/* Credit Card Specific */}
              {selectedType === 'credit' && (
                <>
                  <Text style={styles.label}>Credit Limit</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    placeholderTextColor="#6B7280"
                    keyboardType="numeric"
                    value={creditLimit}
                    onChangeText={setCreditLimit}
                  />
                </>
              )}

              {/* EMI Specific */}
              {selectedType === 'emi' && (
                <>
                  <Text style={styles.label}>EMI Amount</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    placeholderTextColor="#6B7280"
                    keyboardType="numeric"
                    value={emiAmount}
                    onChangeText={setEmiAmount}
                  />
                  <Text style={styles.label}>Duration (months)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="12"
                    placeholderTextColor="#6B7280"
                    keyboardType="numeric"
                    value={emiMonths}
                    onChangeText={setEmiMonths}
                  />
                </>
              )}

              {/* Dream Specific */}
              {selectedType === 'dream' && (
                <>
                  <Text style={styles.label}>Target Amount</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    placeholderTextColor="#6B7280"
                    keyboardType="numeric"
                    value={targetAmount}
                    onChangeText={setTargetAmount}
                  />
                </>
              )}

              <TouchableOpacity
                style={styles.createButton}
                onPress={handleCreateEnvelope}
              >
                <Text style={styles.createButtonText}>Create Envelope</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  addButton: {
    backgroundColor: '#8B5CF6',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1F2937',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#D1D5DB',
    marginBottom: 8,
    marginTop: 16,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#374151',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  typeButtonActive: {
    borderColor: '#8B5CF6',
    backgroundColor: '#4C1D95',
  },
  typeLabel: {
    fontSize: 14,
    color: '#9CA3AF',
    marginLeft: 8,
  },
  typeLabelActive: {
    color: '#FFFFFF',
  },
  input: {
    backgroundColor: '#374151',
    borderRadius: 8,
    padding: 12,
    color: '#FFFFFF',
    fontSize: 16,
  },
  createButton: {
    backgroundColor: '#8B5CF6',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 20,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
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
