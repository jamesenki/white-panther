import React, { useState, useEffect, useCallback } from 'react'
import { View, ActivityIndicator, StyleSheet } from 'react-native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useAuth } from '@/contexts/AuthContext'
import { AuthNavigator } from './AuthNavigator'
import { ProfileNavigator } from './ProfileNavigator'
import { MainNavigator } from './MainNavigator'
import { getProfile } from '@/api/profile'
import { getEmergencyContactCount } from '@/api/emergencyContacts'
import type { RootStackParamList } from './types'

const Stack = createNativeStackNavigator<RootStackParamList>()

function LoadingScreen() {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#ff3b30" />
    </View>
  )
}

/**
 * Check if a user's profile is complete.
 *
 * Profile is complete when:
 * - full_name is set and at least 2 characters
 * - phone is set (should be from auth)
 * - tier is set (either 'standard' or 'premium')
 * - At least 1 emergency contact exists
 */
async function checkProfileComplete(userId: string): Promise<boolean> {
  try {
    const [profile, contactCount] = await Promise.all([
      getProfile(userId),
      getEmergencyContactCount(userId),
    ])

    if (!profile) {
      return false
    }

    const hasName = profile.full_name && profile.full_name.trim().length >= 2
    const hasPhone = profile.phone && profile.phone.trim().length > 0
    const hasTier = profile.tier === 'standard' || profile.tier === 'premium'
    const hasContacts = contactCount > 0

    return Boolean(hasName && hasPhone && hasTier && hasContacts)
  } catch (error) {
    console.error('Failed to check profile completion:', error)
    return false
  }
}

export function RootNavigator() {
  const { session, loading: authLoading, user, profileVersion } = useAuth()
  const [profileComplete, setProfileComplete] = useState<boolean | null>(null)
  const [checkingProfile, setCheckingProfile] = useState(false)

  const checkProfile = useCallback(async () => {
    if (!user?.id) {
      setProfileComplete(null)
      return
    }

    setCheckingProfile(true)
    try {
      const isComplete = await checkProfileComplete(user.id)
      setProfileComplete(isComplete)
    } catch (error) {
      console.error('Profile check failed:', error)
      setProfileComplete(false)
    } finally {
      setCheckingProfile(false)
    }
  }, [user?.id])

  // Check profile completion when user changes or profile is updated
  useEffect(() => {
    if (session && user?.id) {
      checkProfile()
    } else {
      setProfileComplete(null)
    }
  }, [session, user?.id, checkProfile, profileVersion])

  // Show loading while auth or profile check is in progress
  if (authLoading || (session && checkingProfile && profileComplete === null)) {
    return <LoadingScreen />
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!session ? (
        // Not authenticated - show auth flow
        <Stack.Screen name="Auth" component={AuthNavigator} />
      ) : profileComplete === false ? (
        // Authenticated but profile incomplete - show profile setup
        <Stack.Screen name="Profile" component={ProfileNavigator} />
      ) : (
        // Authenticated and profile complete - show main app
        <Stack.Screen name="Main" component={MainNavigator} />
      )}
    </Stack.Navigator>
  )
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
})
