import type { NativeStackScreenProps } from '@react-navigation/native-stack'

// Auth stack params
export type AuthStackParamList = {
  PhoneLogin: undefined
  VerifyOtp: { phone: string }
}

// Main app stack params (will grow in future plans)
export type MainStackParamList = {
  Home: undefined
}

// Root stack combines auth and main
export type RootStackParamList = {
  Auth: undefined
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

// Screen props for main screens
export type HomeScreenProps = NativeStackScreenProps<MainStackParamList, 'Home'>
