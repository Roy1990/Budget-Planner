import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Envelope } from '../types';
import { formatCurrency, getEnvelopeColor } from '../utils/helpers';

interface EnvelopeCardProps {
  envelope: Envelope;
  onPress: () => void;
}

export const EnvelopeCard: React.FC<EnvelopeCardProps> = ({ envelope, onPress }) => {
  const color = getEnvelopeColor(envelope.type);
  const progress = envelope.type === 'dream' && envelope.targetAmount
    ? (envelope.currentBalance / envelope.targetAmount) * 100
    : (envelope.currentBalance / envelope.monthlyBudget) * 100;

  const getIconName = () => {
    switch (envelope.type) {
      case 'regular': return 'wallet-outline';
      case 'savings': return 'save-outline';
      case 'credit': return 'card-outline';
      case 'emi': return 'lock-closed-outline';
      case 'dream': return 'star-outline';
      default: return 'wallet-outline';
    }
  };

  return (
    <TouchableOpacity style={[styles.card, { borderLeftColor: color }]} onPress={onPress}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name={getIconName()} size={24} color={color} />
          <View style={styles.titleContainer}>
            <Text style={styles.name}>{envelope.name}</Text>
            <Text style={styles.type}>{envelope.type.toUpperCase()}</Text>
          </View>
        </View>
        <Text style={styles.balance}>{formatCurrency(envelope.currentBalance)}</Text>
      </View>
      
      {envelope.type === 'dream' && envelope.targetAmount && (
        <View style={styles.dreamInfo}>
          <Text style={styles.targetText}>Target: {formatCurrency(envelope.targetAmount)}</Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${Math.min(progress, 100)}%`, backgroundColor: color }]} />
          </View>
          <Text style={styles.progressText}>{Math.min(progress, 100).toFixed(0)}%</Text>
        </View>
      )}
      
      {envelope.type === 'emi' && (
        <View style={styles.emiInfo}>
          <Text style={styles.emiText}>EMI: {formatCurrency(envelope.emiAmount || 0)} × {envelope.emiRemaining} months</Text>
        </View>
      )}
      
      {envelope.type === 'credit' && (
        <View style={styles.creditInfo}>
          <Text style={styles.creditText}>Limit: {formatCurrency(envelope.creditLimit || 0)}</Text>
          <Text style={styles.creditAvailable}>Available: {formatCurrency((envelope.creditLimit || 0) - envelope.currentBalance)}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1F2937',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  titleContainer: {
    marginLeft: 12,
  },
  name: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  type: {
    color: '#9CA3AF',
    fontSize: 12,
    marginTop: 2,
  },
  balance: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  dreamInfo: {
    marginTop: 8,
  },
  targetText: {
    color: '#9CA3AF',
    fontSize: 12,
    marginBottom: 6,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#374151',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
  },
  progressText: {
    color: '#9CA3AF',
    fontSize: 12,
    textAlign: 'right',
  },
  emiInfo: {
    marginTop: 8,
  },
  emiText: {
    color: '#9CA3AF',
    fontSize: 12,
  },
  creditInfo: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  creditText: {
    color: '#9CA3AF',
    fontSize: 12,
  },
  creditAvailable: {
    color: '#10B981',
    fontSize: 12,
    fontWeight: '600',
  },
});
