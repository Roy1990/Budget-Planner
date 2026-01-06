import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';

export default function Index() {
  const { user, loading, login } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.replace('/(tabs)');
    }
  }, [user, loading]);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#8B5CF6" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Ionicons name="wallet" size={80} color="#8B5CF6" />
        <Text style={styles.title}>Envelope Budget</Text>
        <Text style={styles.subtitle}>Digital Envelope Budgeting System</Text>
        <Text style={styles.description}>
          Manage your money the traditional way, digitally.
        </Text>
        
        <View style={styles.features}>
          <View style={styles.feature}>
            <Ionicons name="wallet-outline" size={24} color="#3B82F6" />
            <Text style={styles.featureText}>Multiple Envelopes</Text>
          </View>
          <View style={styles.feature}>
            <Ionicons name="card-outline" size={24} color="#F59E0B" />
            <Text style={styles.featureText}>Credit Card Tracking</Text>
          </View>
          <View style={styles.feature}>
            <Ionicons name="star-outline" size={24} color="#8B5CF6" />
            <Text style={styles.featureText}>Dream Goals</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity style={styles.loginButton} onPress={login}>
        <Ionicons name="logo-google" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
        <Text style={styles.loginButtonText}>Sign in with Google</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
    justifyContent: 'space-between',
    padding: 24,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 24,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#9CA3AF',
    marginBottom: 16,
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 48,
  },
  features: {
    width: '100%',
    maxWidth: 300,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  featureText: {
    fontSize: 16,
    color: '#D1D5DB',
    marginLeft: 12,
  },
  loginButton: {
    backgroundColor: '#8B5CF6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginBottom: 24,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
