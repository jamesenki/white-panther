import React, { useState, useEffect, useRef } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native'
import { supabase } from '@/lib/supabase'
import type { VerifyOtpScreenProps } from '@/navigation/types'

const OTP_LENGTH = 6
const RESEND_COOLDOWN_SECONDS = 60

export function VerifyOtpScreen({ route, navigation }: VerifyOtpScreenProps) {
  const { phone } = route.params
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(RESEND_COOLDOWN_SECONDS)
  const inputRef = useRef<TextInput>(null)

  // Handle resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return

    const timer = setInterval(() => {
      setResendCooldown((prev) => prev - 1)
    }, 1000)

    return () => clearInterval(timer)
  }, [resendCooldown])

  // Auto-focus input on mount
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleVerify = async () => {
    if (otp.length !== OTP_LENGTH) {
      Alert.alert('Invalid Code', 'Please enter the 6-digit verification code.')
      return
    }

    setLoading(true)

    try {
      const { error } = await supabase.auth.verifyOtp({
        phone,
        token: otp,
        type: 'sms',
      })

      if (error) {
        if (error.message.includes('expired')) {
          Alert.alert(
            'Code Expired',
            'Your verification code has expired. Please request a new one.'
          )
        } else if (error.message.includes('invalid')) {
          Alert.alert('Invalid Code', 'The code you entered is incorrect. Please try again.')
        } else {
          Alert.alert('Error', error.message)
        }
        return
      }

      // Success! Auth state will update via onAuthStateChange listener
      // Navigation will happen automatically in RootNavigator
    } catch (err) {
      Alert.alert('Error', 'An unexpected error occurred. Please try again.')
      console.error('OTP verification error:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleResendCode = async () => {
    if (resendCooldown > 0) return

    setLoading(true)

    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone,
      })

      if (error) {
        Alert.alert('Error', error.message)
        return
      }

      Alert.alert('Code Sent', 'A new verification code has been sent to your phone.')
      setResendCooldown(RESEND_COOLDOWN_SECONDS)
      setOtp('')
    } catch (err) {
      Alert.alert('Error', 'Failed to resend code. Please try again.')
      console.error('Resend OTP error:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleOtpChange = (text: string) => {
    // Only allow digits
    const digits = text.replace(/\D/g, '')
    if (digits.length <= OTP_LENGTH) {
      setOtp(digits)
    }
  }

  const formatPhoneDisplay = (phoneNumber: string) => {
    // Format for display: +1 (555) 123-4567
    const cleaned = phoneNumber.replace(/\D/g, '')
    if (cleaned.length === 11) {
      return `+${cleaned[0]} (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`
    }
    return phoneNumber
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.content}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Enter Code</Text>
        <Text style={styles.subtitle}>
          We sent a verification code to{'\n'}
          <Text style={styles.phoneNumber}>{formatPhoneDisplay(phone)}</Text>
        </Text>

        <View style={styles.otpContainer}>
          <TextInput
            ref={inputRef}
            style={styles.otpInput}
            value={otp}
            onChangeText={handleOtpChange}
            keyboardType="number-pad"
            maxLength={OTP_LENGTH}
            placeholder="000000"
            placeholderTextColor="#ccc"
          />
          <View style={styles.otpDisplay}>
            {Array.from({ length: OTP_LENGTH }).map((_, index) => (
              <View
                key={index}
                style={[
                  styles.otpBox,
                  otp.length === index && styles.otpBoxActive,
                  otp[index] && styles.otpBoxFilled,
                ]}
              >
                <Text style={styles.otpDigit}>{otp[index] || ''}</Text>
              </View>
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleVerify}
          disabled={loading || otp.length !== OTP_LENGTH}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Verify</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.resendButton}
          onPress={handleResendCode}
          disabled={resendCooldown > 0 || loading}
        >
          <Text
            style={[
              styles.resendButtonText,
              resendCooldown > 0 && styles.resendButtonTextDisabled,
            ]}
          >
            {resendCooldown > 0
              ? `Resend code in ${resendCooldown}s`
              : "Didn't receive a code? Resend"}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 60,
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 32,
  },
  backButtonText: {
    fontSize: 16,
    color: '#007AFF',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#000',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 32,
    lineHeight: 24,
  },
  phoneNumber: {
    fontWeight: '600',
    color: '#000',
  },
  otpContainer: {
    marginBottom: 24,
    position: 'relative',
  },
  otpInput: {
    position: 'absolute',
    width: '100%',
    height: 64,
    opacity: 0,
  },
  otpDisplay: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  otpBox: {
    flex: 1,
    height: 64,
    borderWidth: 2,
    borderColor: '#ddd',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
  },
  otpBoxActive: {
    borderColor: '#007AFF',
  },
  otpBoxFilled: {
    borderColor: '#000',
    backgroundColor: '#fff',
  },
  otpDigit: {
    fontSize: 24,
    fontWeight: '600',
    color: '#000',
  },
  button: {
    height: 56,
    backgroundColor: '#000',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  resendButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  resendButtonText: {
    fontSize: 14,
    color: '#007AFF',
  },
  resendButtonTextDisabled: {
    color: '#999',
  },
})
