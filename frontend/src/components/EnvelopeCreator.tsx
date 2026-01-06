import React, { useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useEnvelopeStore } from '../store/envelopeStore';
import { Envelope, EnvelopeType } from '../types';
import { generateId, getEnvelopeColor, formatCurrency } from '../utils/helpers';

interface EnvelopeCreatorProps {
  visible: boolean;
  onClose: () => void;
}

export const EnvelopeCreator: React.FC<EnvelopeCreatorProps> = ({ visible, onClose }) => {
  const { user } = useAuth();
  const { envelopes, addEnvelope } = useEnvelopeStore();
  const [selectedType, setSelectedType] = useState<EnvelopeType>('regular');
  const [name, setName] = useState('');
  const [budget, setBudget] = useState('');
  const [creditLimit, setCreditLimit] = useState('');
  const [emiAmount, setEmiAmount] = useState('');
  const [emiMonths, setEmiMonths] = useState('');
  const [targetAmount, setTargetAmount] = useState('');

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
      if (env.type === 'credit' || env.type === 'emi' || env.type === 'dream') {
        return sum;
      }
      return sum + env.monthlyBudget;
    }, 0);

    // Calculate available budget
    const availableBudget = user.salary - totalExistingBudget;
    const newBudgetAmount = parseFloat(budget);
    
    // For regular and savings envelopes, check if budget exceeds available budget
    if (selectedType === 'regular' || selectedType === 'savings') {
      if (newBudgetAmount > availableBudget) {
        Alert.alert(
          'Budget Exceeds Available Amount',
          `You are trying to allocate ${formatCurrency(newBudgetAmount)} but only ${formatCurrency(availableBudget)} is available.\n\nTotal Income: ${formatCurrency(user.salary)}\nAlready Allocated: ${formatCurrency(totalExistingBudget)}\nAvailable: ${formatCurrency(availableBudget)}`,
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
    resetForm();
    onClose();
    Alert.alert('Success', 'Envelope created successfully!');
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Create Envelope</Text>
            <TouchableOpacity onPress={onClose}>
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
  );
};

const styles = StyleSheet.create({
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
});
