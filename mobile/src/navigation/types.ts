import type { NativeStackScreenProps } from '@react-navigation/native-stack'

// Auth stack params
export type AuthStackParamList = {
  PhoneLogin: undefined
  VerifyOtp: { phone: string }
}

// Profile setup stack params
export type ProfileStackParamList = {
  ProfileSetup: undefined
  EmergencyContacts: undefined
  TierSelection: undefined
}

// Main app stack params (will grow in future plans)
export type MainStackParamList = {
  Home: undefined
}

// Root stack combines auth, profile, and main
export type RootStackParamList = {
  Auth: undefined
  Profile: undefined
  Main: undefined
}

// Screen props for auth screens
export type PhoneLoginScreenProps = NativeStackScreenProps<
  AuthStackParamList,
  'PhoneLogin'
>
export type VerifyOtpScreenProps = NativeStackScreenProps<
  AuthStackParamList,
  'VerifyOtp'
>

// Screen props for profile screens
export type ProfileSetupScreenProps = NativeStackScreenProps<
  ProfileStackParamList,
  'ProfileSetup'
>
export type EmergencyContactsScreenProps = NativeStackScreenProps<
  ProfileStackParamList,
  'EmergencyContacts'
>
export type TierSelectionScreenProps = NativeStackScreenProps<
  ProfileStackParamList,
  'TierSelection'
>

// Screen props for main screens
export type HomeScreenProps = NativeStackScreenProps<MainStackParamList, 'Home'>
