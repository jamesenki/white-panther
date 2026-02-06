import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { ProfileSetupScreen } from '@/screens/profile/ProfileSetupScreen'
import { EmergencyContactsScreen } from '@/screens/profile/EmergencyContactsScreen'
import { TierSelectionScreen } from '@/screens/profile/TierSelectionScreen'
import type { ProfileStackParamList } from './types'

const Stack = createNativeStackNavigator<ProfileStackParamList>()

/**
 * ProfileNavigator handles the one-time profile setup flow.
 *
 * Flow: ProfileSetup -> EmergencyContacts -> TierSelection -> (Main App)
 *
 * This navigator is shown when:
 * - User is authenticated but profile is incomplete
 * - User hasn't set their name, added emergency contacts, or selected a tier
 *
 * After completing the flow, navigation resets to the Main navigator.
 */
export function ProfileNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        gestureEnabled: false, // Disable swipe back during profile setup
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
      <Stack.Screen name="EmergencyContacts" component={EmergencyContactsScreen} />
      <Stack.Screen name="TierSelection" component={TierSelectionScreen} />
    </Stack.Navigator>
  )
}
