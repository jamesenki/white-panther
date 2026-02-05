import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { PhoneLoginScreen } from '@/screens/auth/PhoneLoginScreen'
import { VerifyOtpScreen } from '@/screens/auth/VerifyOtpScreen'
import type { AuthStackParamList } from './types'

const Stack = createNativeStackNavigator<AuthStackParamList>()

export function AuthNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#fff' },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="PhoneLogin" component={PhoneLoginScreen} />
      <Stack.Screen name="VerifyOtp" component={VerifyOtpScreen} />
    </Stack.Navigator>
  )
}
