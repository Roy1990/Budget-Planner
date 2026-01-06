import { useEffect } from 'react';
import { Platform, Alert, PermissionsAndroid } from 'react-native';
import SMS from 'expo-sms';

export const useSMSListener = (onTransactionDetected: (data: any) => void) => {
  useEffect(() => {
    const requestSMSPermission = async () => {
      if (Platform.OS === 'android') {
        try {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.READ_SMS,
            {
              title: 'SMS Permission',
              message: 'This app needs access to your SMS to automatically detect UPI payments',
              buttonNeutral: 'Ask Me Later',
              buttonNegative: 'Cancel',
              buttonPositive: 'OK',
            }
          );
          
          if (granted === PermissionsAndroid.RESULTS.GRANTED) {
            console.log('SMS permission granted');
            // Note: Actual SMS reading requires native module
            // This is a placeholder for the implementation
          } else {
            console.log('SMS permission denied');
          }
        } catch (err) {
          console.warn(err);
        }
      }
    };

    requestSMSPermission();
  }, []);

  // Placeholder for SMS parsing logic
  // In a real implementation, this would use a native module to:
  // 1. Listen for incoming SMS
  // 2. Parse UPI transaction confirmations
  // 3. Extract: amount, merchant, UPI ref
  // 4. Call onTransactionDetected with parsed data
};

// Helper function to parse UPI SMS
export const parseUPISMS = (smsBody: string): { amount: number; merchant: string; ref: string } | null => {
  // Common UPI SMS patterns from banks
  const patterns = [
    // Pattern 1: Amount debited/credited
    /(?:debited|credited).*?Rs\.?\s*([\d,]+\.?\d*)/i,
    // Pattern 2: INR amount
    /INR\s*([\d,]+\.?\d*)/i,
    // Pattern 3: Amount with rupee symbol
    /\u20b9\s*([\d,]+\.?\d*)/i,
  ];

  const merchantPatterns = [
    /(?:to|from)\s+([A-Za-z\s]+)/i,
    /UPI-([A-Za-z0-9\s]+)/i,
  ];

  const refPatterns = [
    /Ref(?:\.|erence)?:?\s*([A-Za-z0-9]+)/i,
    /UPI Ref:?\s*([A-Za-z0-9]+)/i,
  ];

  let amount = 0;
  let merchant = '';
  let ref = '';

  // Extract amount
  for (const pattern of patterns) {
    const match = smsBody.match(pattern);
    if (match) {
      amount = parseFloat(match[1].replace(/,/g, ''));
      break;
    }
  }

  // Extract merchant
  for (const pattern of merchantPatterns) {
    const match = smsBody.match(pattern);
    if (match) {
      merchant = match[1].trim();
      break;
    }
  }

  // Extract reference
  for (const pattern of refPatterns) {
    const match = smsBody.match(pattern);
    if (match) {
      ref = match[1].trim();
      break;
    }
  }

  if (amount > 0 && merchant) {
    return { amount, merchant, ref };
  }

  return null;
};
