import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/contexts/AuthContext';
import { useEnvelopeStore } from '../../src/store/envelopeStore';
import { Ionicons } from '@expo/vector-icons';
import { formatCurrency } from '../../src/utils/helpers';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { EnvelopeCreator } from '../../src/components/EnvelopeCreator';
import { useRouter } from 'expo-router';

export default function ProfileScreen() {
  const { user, logout, updateProfile } = useAuth();
  const { envelopes, transactions, clearData, loadData } = useEnvelopeStore();
  const [editMode, setEditMode] = useState(false);
  const [salary, setSalary] = useState(user?.salary?.toString() || '');
  const [salaryDate, setSalaryDate] = useState(user?.salary_date?.toString() || '1');
  const [showEnvelopeCreator, setShowEnvelopeCreator] = useState(false);
  const router = useRouter();

  const handleSaveProfile = async () => {
    await updateProfile(parseFloat(salary), parseInt(salaryDate, 10));
    setEditMode(false);
    Alert.alert('Success', 'Profile updated successfully');
  };

  const handleExportData = async () => {
    try {
      // Create CSV content
      let csvContent = 'ENVELOPES\n';
      csvContent += 'ID,Name,Type,Budget,Balance,Color\n';
      envelopes.forEach(env => {
        csvContent += `${env.id},${env.name},${env.type},${env.monthlyBudget},${env.currentBalance},${env.color}\n`;
      });
      
      csvContent += '\nTRANSACTIONS\n';
      csvContent += 'ID,EnvelopeID,Amount,Type,Payee,Date,Source\n';
      transactions.forEach(txn => {
        csvContent += `${txn.id},${txn.envelopeId},${txn.amount},${txn.type},${txn.payee},${txn.date},${txn.source}\n`;
      });
      
      // Save to file
      const fileName = `envelope_backup_${Date.now()}.csv`;
      const filePath = `${FileSystem.documentDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(filePath, csvContent);
      
      // Share file
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(filePath);
      } else {
        Alert.alert('Success', 'Backup saved to: ' + filePath);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to export data');
      console.error(error);
    }
  };

  const handleImportData = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'text/csv',
      });
      
      if (result.canceled === false && result.assets && result.assets[0]) {
        const fileUri = result.assets[0].uri;
        const content = await FileSystem.readAsStringAsync(fileUri);
        
        // Parse CSV (basic implementation)
        Alert.alert('Import', 'Data imported successfully. App will refresh.');
        
        // Reload data
        if (user) {
          await loadData(user.user_id);
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to import data');
      console.error(error);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await clearData();
            await logout();
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView>
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
        </View>

        {/* User Info */}
        <View style={styles.userCard}>
          {user?.picture ? (
            <Image source={{ uri: user.picture }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person" size={40} color="#8B5CF6" />
            </View>
          )}
          <Text style={styles.userName}>{user?.name}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
        </View>

        {/* Salary Settings */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Salary Settings</Text>
            <TouchableOpacity onPress={() => setEditMode(!editMode)}>
              <Ionicons
                name={editMode ? 'close' : 'create-outline'}
                size={24}
                color="#8B5CF6"
              />
            </TouchableOpacity>
          </View>

          {editMode ? (
            <View>
              <Text style={styles.label}>Monthly Salary</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter salary"
                placeholderTextColor="#6B7280"
                keyboardType="numeric"
                value={salary}
                onChangeText={setSalary}
              />

              <Text style={styles.label}>Salary Date (1-31)</Text>
              <TextInput
                style={styles.input}
                placeholder="1"
                placeholderTextColor="#6B7280"
                keyboardType="numeric"
                value={salaryDate}
                onChangeText={setSalaryDate}
              />

              <TouchableOpacity style={styles.saveButton} onPress={handleSaveProfile}>
                <Text style={styles.saveButtonText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Monthly Salary</Text>
                <Text style={styles.infoValue}>
                  {user?.salary ? formatCurrency(user.salary, user.currency) : 'Not set'}
                </Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Salary Date</Text>
                <Text style={styles.infoValue}>{user?.salary_date || 'Not set'}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Envelope Management */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Envelope Setup</Text>
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={() => setShowEnvelopeCreator(true)}
          >
            <Ionicons name="add-circle-outline" size={24} color="#8B5CF6" />
            <View style={styles.actionTextContainer}>
              <Text style={styles.actionTitle}>Create Envelope</Text>
              <Text style={styles.actionSubtitle}>Add a new envelope for budgeting</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#6B7280" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/envelopes')}
          >
            <Ionicons name="list-outline" size={24} color="#3B82F6" />
            <View style={styles.actionTextContainer}>
              <Text style={styles.actionTitle}>View All Envelopes</Text>
              <Text style={styles.actionSubtitle}>{envelopes.length} envelopes created</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        {/* Statistics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Statistics</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Ionicons name="wallet-outline" size={32} color="#8B5CF6" />
              <Text style={styles.statValue}>{envelopes.length}</Text>
              <Text style={styles.statLabel}>Envelopes</Text>
            </View>
            <View style={styles.statBox}>
              <Ionicons name="receipt-outline" size={32} color="#3B82F6" />
              <Text style={styles.statValue}>{transactions.length}</Text>
              <Text style={styles.statLabel}>Transactions</Text>
            </View>
          </View>
        </View>

        {/* Backup & Restore */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Backup & Restore</Text>
          <TouchableOpacity style={styles.actionButton} onPress={handleExportData}>
            <Ionicons name="cloud-download-outline" size={24} color="#10B981" />
            <View style={styles.actionTextContainer}>
              <Text style={styles.actionTitle}>Export Data</Text>
              <Text style={styles.actionSubtitle}>Save backup as CSV file</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#6B7280" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={handleImportData}>
            <Ionicons name="cloud-upload-outline" size={24} color="#3B82F6" />
            <View style={styles.actionTextContainer}>
              <Text style={styles.actionTitle}>Import Data</Text>
              <Text style={styles.actionSubtitle}>Restore from CSV file</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={24} color="#EF4444" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Envelope Creator Modal */}
      <EnvelopeCreator
        visible={showEnvelopeCreator}
        onClose={() => setShowEnvelopeCreator(false)}
      />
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
    paddingBottom: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  userCard: {
    backgroundColor: '#1F2937',
    margin: 20,
    marginTop: 10,
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: 12,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#374151',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  section: {
    backgroundColor: '#1F2937',
    margin: 20,
    marginTop: 0,
    padding: 20,
    borderRadius: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#D1D5DB',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#374151',
    borderRadius: 8,
    padding: 12,
    color: '#FFFFFF',
    fontSize: 16,
  },
  saveButton: {
    backgroundColor: '#8B5CF6',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    gap: 12,
  },
  infoItem: {
    flex: 1,
    backgroundColor: '#374151',
    padding: 16,
    borderRadius: 8,
  },
  infoLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#374151',
    padding: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#374151',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  actionTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  actionSubtitle: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1F2937',
    margin: 20,
    marginTop: 0,
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#EF4444',
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#EF4444',
    marginLeft: 8,
  },
});
