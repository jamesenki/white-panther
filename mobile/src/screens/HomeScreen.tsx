import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'

export function HomeScreen() {
  const { user } = useAuth()

  const handleLogout = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.auth.signOut()
          if (error) {
            Alert.alert('Error', error.message)
          }
          // Navigation will happen automatically via auth state change
        },
      },
    ])
  }

  const formatPhone = (phone: string | undefined) => {
    if (!phone) return 'Unknown'
    // Format for display: +1 (555) 123-4567
    const cleaned = phone.replace(/\D/g, '')
    if (cleaned.length === 11) {
      return `+${cleaned[0]} (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`
    }
    return phone
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.welcomeText}>Welcome!</Text>
        <Text style={styles.phoneText}>{formatPhone(user?.phone)}</Text>

        <View style={styles.placeholder}>
          <Text style={styles.placeholderTitle}>Recording Interface</Text>
          <Text style={styles.placeholderText}>
            Coming in Plan 03-03
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </View>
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
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 8,
  },
  phoneText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 48,
  },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    borderWidth: 2,
    borderColor: '#eee',
    borderStyle: 'dashed',
    borderRadius: 16,
    width: '100%',
  },
  placeholderTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#999',
    marginBottom: 8,
  },
  placeholderText: {
    fontSize: 14,
    color: '#ccc',
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  logoutButton: {
    height: 56,
    borderWidth: 2,
    borderColor: '#ff3b30',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#ff3b30',
    fontSize: 16,
    fontWeight: '600',
  },
})
