import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs'
import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native'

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

// Home/Recording stack params
export type HomeStackParamList = {
  Recording: undefined
  RecordingActive: undefined
  CaseDetail: { caseId: string }
}

// Cases stack params
export type CasesStackParamList = {
  CaseList: undefined
  CaseDetail: { caseId: string }
}

// Settings stack params
export type SettingsStackParamList = {
  Settings: undefined
}

// Main tab navigator params
export type MainTabParamList = {
  HomeTab: NavigatorScreenParams<HomeStackParamList>
  CasesTab: NavigatorScreenParams<CasesStackParamList>
  SettingsTab: NavigatorScreenParams<SettingsStackParamList>
}

// Root stack combines auth, profile, and main
export type RootStackParamList = {
  Auth: undefined
  Profile: undefined
  Main: NavigatorScreenParams<MainTabParamList>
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

// Screen props for home/recording screens
export type RecordingScreenProps = CompositeScreenProps<
  NativeStackScreenProps<HomeStackParamList, 'Recording'>,
  BottomTabScreenProps<MainTabParamList>
>
export type RecordingActiveScreenProps = NativeStackScreenProps<
  HomeStackParamList,
  'RecordingActive'
>

// Screen props for cases screens
export type CaseListScreenProps = CompositeScreenProps<
  NativeStackScreenProps<CasesStackParamList, 'CaseList'>,
  BottomTabScreenProps<MainTabParamList>
>
export type CaseDetailScreenProps = NativeStackScreenProps<
  CasesStackParamList,
  'CaseDetail'
>

// Screen props for settings screens
export type SettingsScreenProps = CompositeScreenProps<
  NativeStackScreenProps<SettingsStackParamList, 'Settings'>,
  BottomTabScreenProps<MainTabParamList>
>
