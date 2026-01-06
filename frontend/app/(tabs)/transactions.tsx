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
import { formatCurrency, generateId } from '../../src/utils/helpers';
import { Transaction } from '../../src/types';
import { BarCodeScanner } from 'expo-barcode-scanner';
import * as Linking from 'expo-linking';

export default function TransactionsScreen() {
  const { user } = useAuth();
  const { envelopes, transactions, loadData, addTransaction } = useEnvelopeStore();
  const [modalVisible, setModalVisible] = useState(false);
  const [scannerVisible, setScannerVisible] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [selectedEnvelopeId, setSelectedEnvelopeId] = useState('');
  const [amount, setAmount] = useState('');
  const [payee, setPayee] = useState('');

  useEffect(() => {
    if (user) {
      loadData(user.user_id);
    }
  }, [user]);

  useEffect(() => {
    (async () => {
      const { status } = await BarCodeScanner.requestPermissionsAsync();
      setHasPermission(status === 'granted');
    })();
  }, []);

  const handleQRScan = async () => {
    // Check if envelopes exist
    if (envelopes.length === 0) {
      Alert.alert('No Envelopes', 'Please create an envelope first in the Profile section.');
      return;
    }

    // Show envelope selector first
    setModalVisible(true);
  };

  const handleStartScanning = async () => {
    if (!selectedEnvelopeId) {
      Alert.alert('Select Envelope', 'Please select an envelope to pay from.');
      return;
    }

    if (hasPermission === false) {
      Alert.alert('Permission Required', 'Camera permission is required to scan QR codes');
      return;
    }

    setModalVisible(false);
    setScannerVisible(true);
  };

  const handleBarCodeScanned = ({ type, data }: { type: string; data: string }) => {
    setScannerVisible(false);
    
    // Parse UPI URL
    try {
      const url = new URL(data);
      if (url.protocol === 'upi:') {
        const payeeId = url.pathname.replace('//', '');
        const params = new URLSearchParams(url.search);
        const scannedAmount = params.get('am') || params.get('amount') || '';
        const scannedName = params.get('pn') || params.get('name') || payeeId;
        
        // Auto-create transaction and open UPI app
        handleAddTransaction(scannedName, scannedAmount);
      } else {
        Alert.alert('Invalid QR', 'This is not a valid UPI QR code');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to parse QR code');
    }
  };

  const handleAddTransaction = async (scannedPayee?: string, scannedAmount?: string) => {
    const finalPayee = scannedPayee || payee;
    const finalAmount = scannedAmount || amount;

    if (!selectedEnvelopeId || !finalAmount || !finalPayee) {
      Alert.alert('Error', 'Missing payment information');
      return;
    }

    if (!user) return;

    const transaction: Transaction = {
      id: generateId(),
      userId: user.user_id,
      envelopeId: selectedEnvelopeId,
      amount: parseFloat(finalAmount),
      type: 'debit',
      payee: finalPayee,
      date: new Date().toISOString(),
      source: 'qr',
    };

    await addTransaction(transaction);
    
    // Open UPI app
    const envelope = envelopes.find(e => e.id === selectedEnvelopeId);
    if (envelope) {
      const upiUrl = `upi://pay?pa=${finalPayee}@paytm&pn=${finalPayee}&am=${finalAmount}&cu=INR`;
      Linking.openURL(upiUrl).catch(() => {
        Alert.alert('Payment Initiated', 'Transaction recorded. Please complete payment in your UPI app.');
      });
    }

    resetForm();
    Alert.alert('Success', `Payment of ${formatCurrency(parseFloat(finalAmount))} recorded from ${envelope?.name}`);
  };

  const resetForm = () => {
    setSelectedEnvelopeId('');
    setAmount('');
    setPayee('');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Transactions</Text>
        <TouchableOpacity style={styles.scanButton} onPress={handleQRScan}>
          <Ionicons name="qr-code-outline" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {transactions.map((transaction) => {
          const envelope = envelopes.find(e => e.id === transaction.envelopeId);
          return (
            <View key={transaction.id} style={styles.transactionCard}>
              <View style={styles.transactionLeft}>
                <View
                  style={[
                    styles.iconContainer,
                    { backgroundColor: transaction.type === 'debit' ? '#FEE2E2' : '#D1FAE5' },
                  ]}
                >
                  <Ionicons
                    name={transaction.type === 'debit' ? 'arrow-down' : 'arrow-up'}
                    size={20}
                    color={transaction.type === 'debit' ? '#EF4444' : '#10B981'}
                  />
                </View>
                <View style={styles.transactionInfo}>
                  <Text style={styles.payeeName}>{transaction.payee}</Text>
                  <Text style={styles.envelopeName}>{envelope?.name || 'Unknown'}</Text>
                  <Text style={styles.transactionDate}>
                    {new Date(transaction.date).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
              </View>
              <Text
                style={[
                  styles.amount,
                  { color: transaction.type === 'debit' ? '#EF4444' : '#10B981' },
                ]}
              >
                {transaction.type === 'debit' ? '-' : '+'}
                {formatCurrency(transaction.amount, user?.currency)}
              </Text>
            </View>
          );
        })}
        {transactions.length === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="receipt-outline" size={64} color="#6B7280" />
            <Text style={styles.emptyText}>No transactions yet</Text>
            <Text style={styles.emptySubtext}>Scan a QR code to make your first payment</Text>
          </View>
        )}
      </ScrollView>

      {/* QR Scanner Modal */}
      <Modal visible={scannerVisible} animationType="slide">
        <View style={styles.scannerContainer}>
          <BarCodeScanner
            onBarCodeScanned={handleBarCodeScanned}
            style={StyleSheet.absoluteFillObject}
          />
          <TouchableOpacity
            style={styles.closeScanner}
            onPress={() => setScannerVisible(false)}
          >
            <Ionicons name="close" size={32} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.scannerOverlay}>
            <Text style={styles.scannerText}>Scan UPI QR Code</Text>
          </View>
        </View>
      </Modal>

      {/* Add Transaction Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pay with QR</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Select Envelope to Pay From</Text>
            <ScrollView style={styles.envelopeScrollList}>
              {envelopes.map((envelope) => (
                <TouchableOpacity
                  key={envelope.id}
                  style={[
                    styles.envelopeListItem,
                    selectedEnvelopeId === envelope.id && styles.envelopeListItemActive,
                  ]}
                  onPress={() => setSelectedEnvelopeId(envelope.id)}
                >
                  <View style={styles.envelopeListLeft}>
                    <View style={[styles.envelopeColorDot, { backgroundColor: envelope.color }]} />
                    <View>
                      <Text style={styles.envelopeListName}>{envelope.name}</Text>
                      <Text style={styles.envelopeListBalance}>Balance: {formatCurrency(envelope.currentBalance)}</Text>
                    </View>
                  </View>
                  {selectedEnvelopeId === envelope.id && (
                    <Ionicons name="checkmark-circle" size={24} color="#8B5CF6" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity style={styles.scanQRButton} onPress={handleStartScanning}>
              <Ionicons name="qr-code-outline" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.scanQRButtonText}>Scan QR Code</Text>
            </TouchableOpacity>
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
  scanButton: {
    backgroundColor: '#3B82F6',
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
  transactionCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1F2937',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  transactionInfo: {
    marginLeft: 12,
    flex: 1,
  },
  payeeName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  envelopeName: {
    fontSize: 12,
    color: '#8B5CF6',
    marginTop: 2,
  },
  transactionDate: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  amount: {
    fontSize: 16,
    fontWeight: '700',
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
  scannerContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  closeScanner: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
  },
  scannerOverlay: {
    position: 'absolute',
    bottom: 100,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  scannerText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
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
    maxHeight: '80%',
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
  envelopeScroll: {
    marginBottom: 8,
  },
  envelopeChip: {
    backgroundColor: '#374151',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  envelopeChipActive: {
    borderColor: '#8B5CF6',
    backgroundColor: '#4C1D95',
  },
  envelopeChipText: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  envelopeChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#374151',
    borderRadius: 8,
    padding: 12,
    color: '#FFFFFF',
    fontSize: 16,
  },
  payButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 24,
  },
  payButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  envelopeScrollList: {
    maxHeight: 400,
    marginBottom: 16,
  },
  envelopeListItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#374151',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  envelopeListItemActive: {
    borderColor: '#8B5CF6',
    backgroundColor: '#4C1D95',
  },
  envelopeListLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  envelopeColorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  envelopeListName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  envelopeListBalance: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  scanQRButton: {
    backgroundColor: '#3B82F6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 8,
    marginTop: 8,
  },
  scanQRButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
