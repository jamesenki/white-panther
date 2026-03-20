import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
  FlatList,
  SafeAreaView,
  Platform,
} from 'react-native'

// Cross-platform alert that works on web too
const showAlert = (title: string, message: string, onOk?: () => void) => {
  if (Platform.OS === 'web') {
    // Use browser's native alert/confirm for web
    if (onOk) {
      const result = window.confirm(`${title}\n\n${message}`)
      if (result) onOk()
    } else {
      window.alert(`${title}\n\n${message}`)
    }
  } else {
    // Use React Native Alert for mobile
    if (onOk) {
      Alert.alert(title, message, [{ text: 'OK', onPress: onOk }])
    } else {
      Alert.alert(title, message)
    }
  }
}
import { useAuth } from '@/contexts/AuthContext'
import { getProfile, createProfile, updateProfile } from '@/api/profile'
import { ProgressSteps } from '@/components/ProgressSteps'
import { Toast } from '@/components/Toast'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { ProfileStackParamList } from '@/navigation/types'

type Props = NativeStackScreenProps<ProfileStackParamList, 'ProfileSetup'>

// Primary concerns options
const CONCERN_OPTIONS = [
  { id: 'immigration', label: 'Immigration' },
  { id: 'police', label: 'Police encounters' },
  { id: 'workplace', label: 'Workplace rights' },
  { id: 'protest', label: 'Protest/First Amendment' },
  { id: 'other', label: 'Other' },
] as const

type ConcernId = (typeof CONCERN_OPTIONS)[number]['id']

// 19 most common languages spoken in the US
const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish' },
  { value: 'zh', label: 'Chinese (Mandarin/Cantonese)' },
  { value: 'tl', label: 'Tagalog (Filipino)' },
  { value: 'vi', label: 'Vietnamese' },
  { value: 'ar', label: 'Arabic' },
  { value: 'fr', label: 'French' },
  { value: 'ko', label: 'Korean' },
  { value: 'ru', label: 'Russian' },
  { value: 'de', label: 'German' },
  { value: 'ht', label: 'Haitian Creole' },
  { value: 'hi', label: 'Hindi' },
  { value: 'pt', label: 'Portuguese' },
  { value: 'it', label: 'Italian' },
  { value: 'pl', label: 'Polish' },
  { value: 'ja', label: 'Japanese' },
  { value: 'fa', label: 'Persian (Farsi)' },
  { value: 'ur', label: 'Urdu' },
  { value: 'gu', label: 'Gujarati' },
] as const

export function ProfileSetupScreen({ navigation }: Props) {
  const { user: authUser } = useAuth()

  // Form state
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [languagePreference, setLanguagePreference] = useState('en')
  const [selectedConcerns, setSelectedConcerns] = useState<ConcernId[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [errors, setErrors] = useState<{ fullName?: string; phone?: string }>({})
  const [showLanguagePicker, setShowLanguagePicker] = useState(false)
  const [showToast, setShowToast] = useState(false)
  const [loadError, setLoadError] = useState(false)

  // Load existing profile if any
  useEffect(() => {
    async function loadProfile() {
      if (!authUser?.id) return

      try {
        const profile = await getProfile(authUser.id)

        if (profile) {
          setIsEditing(true)
          setFullName(profile.full_name || '')
          setPhone(profile.phone || authUser.phone || '')
          setLanguagePreference(profile.language_preference || 'en')
          // Load concerns from metadata if stored there
        } else {
          // New profile - pre-fill phone from auth
          setPhone(authUser.phone || '')
        }
      } catch (error) {
        console.error('Failed to load profile:', error)
        setLoadError(true)
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [authUser?.id, authUser?.phone])

  const getSelectedLanguageLabel = () => {
    const selected = LANGUAGE_OPTIONS.find((opt) => opt.value === languagePreference)
    return selected?.label || 'Select a language'
  }

  const toggleConcern = (concernId: ConcernId) => {
    setSelectedConcerns((prev) =>
      prev.includes(concernId)
        ? prev.filter((id) => id !== concernId)
        : [...prev, concernId]
    )
  }

  const validatePhone = (phoneNumber: string): boolean => {
    // Remove all non-digits
    const digits = phoneNumber.replace(/\D/g, '')
    // Valid if 10 digits (US) or 11 digits starting with 1
    return digits.length === 10 || (digits.length === 11 && digits[0] === '1')
  }

  const validate = (): boolean => {
    const newErrors: { fullName?: string; phone?: string } = {}

    if (!fullName.trim()) {
      newErrors.fullName = 'Full name is required'
    } else if (fullName.trim().length < 2) {
      newErrors.fullName = 'Full name must be at least 2 characters'
    }

    if (!phone.trim()) {
      newErrors.phone = 'Phone number is required'
    } else if (!validatePhone(phone)) {
      newErrors.phone = 'Please enter a valid 10-digit phone number'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    try {
      console.log('handleSave called')

      if (!validate()) {
        console.log('Validation failed')
        return
      }

      if (!authUser?.id) {
        console.log('No auth user')
        showAlert('Error', 'Not authenticated. Please sign out and sign in again.')
        return
      }

      console.log('Starting save for user:', authUser.id)
      setSaving(true)

      const profileData = {
        user_id: authUser.id,
        full_name: fullName.trim(),
        phone: phone.trim(),
        language_preference: languagePreference,
      }

      console.log('Profile data:', JSON.stringify(profileData))
      console.log('isEditing:', isEditing)

      let result
      if (isEditing) {
        console.log('Calling updateProfile...')
        result = await updateProfile(authUser.id, profileData)
      } else {
        console.log('Calling createProfile...')
        result = await createProfile(profileData)
      }

      console.log('Save result:', JSON.stringify(result))

      // Show success feedback and navigate
      setSaving(false)

      showAlert(
        'Profile Saved',
        'Your profile has been saved successfully.',
        () => navigation.navigate('EmergencyContacts')
      )
    } catch (error: any) {
      console.error('handleSave error:', error)
      console.error('Error name:', error?.name)
      console.error('Error message:', error?.message)
      console.error('Error stack:', error?.stack)

      setSaving(false)

      const errorMessage = error?.message || 'Failed to save profile. Please try again.'
      showAlert('Error Saving Profile', errorMessage)
    }
  }

  const handleRetry = () => {
    setLoadError(false)
    setLoading(true)
    // Re-trigger the useEffect by forcing a re-render
    // The useEffect will run again when loading changes back
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#000" />
        <Text style={styles.loadingText}>Loading your profile...</Text>
      </View>
    )
  }

  if (loadError) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorTitle}>Unable to load profile</Text>
        <Text style={styles.errorMessage}>Please check your connection and try again.</Text>
        <TouchableOpacity style={styles.retryButton} onPress={handleRetry}>
          <Text style={styles.retryButtonText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <ProgressSteps
        currentStep={1}
        totalSteps={3}
        labels={['Profile', 'Contacts', 'Plan']}
      />
      <Toast
        visible={showToast}
        message="Profile saved successfully!"
        type="success"
        onHide={() => setShowToast(false)}
      />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <Text style={styles.title}>Set Up Your Profile</Text>
      <Text style={styles.subtitle}>
        This information helps us connect you with the right attorney in an
        emergency.
      </Text>

      {/* Full Name */}
      <View style={styles.fieldContainer}>
        <Text style={styles.label}>Full Name *</Text>
        <TextInput
          style={[styles.input, errors.fullName && styles.inputError]}
          value={fullName}
          onChangeText={(text) => {
            setFullName(text)
            if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }))
          }}
          placeholder="Enter your full name"
          autoCapitalize="words"
          autoComplete="name"
        />
        {errors.fullName && (
          <Text style={styles.errorText}>{errors.fullName}</Text>
        )}
      </View>

      {/* Phone Number */}
      <View style={styles.fieldContainer}>
        <Text style={styles.label}>Phone Number *</Text>
        <TextInput
          style={[styles.input, errors.phone && styles.inputError]}
          value={phone}
          onChangeText={(text) => {
            setPhone(text)
            if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }))
          }}
          placeholder="(555) 123-4567"
          keyboardType="phone-pad"
          autoComplete="tel"
        />
        {errors.phone ? (
          <Text style={styles.errorText}>{errors.phone}</Text>
        ) : (
          <Text style={styles.helperText}>
            Your attorney will use this to contact you in emergencies
          </Text>
        )}
      </View>

      {/* Language Preference */}
      <View style={styles.fieldContainer}>
        <Text style={styles.label}>Preferred Language</Text>
        <TouchableOpacity
          style={styles.dropdown}
          onPress={() => setShowLanguagePicker(true)}
        >
          <Text style={styles.dropdownText}>{getSelectedLanguageLabel()}</Text>
          <Text style={styles.dropdownArrow}>▼</Text>
        </TouchableOpacity>
        <Text style={styles.helperText}>
          Language for attorney communication
        </Text>
      </View>

      {/* Language Picker Modal */}
      <Modal
        visible={showLanguagePicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowLanguagePicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <SafeAreaView style={styles.modalInner}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Language</Text>
                <TouchableOpacity
                  onPress={() => setShowLanguagePicker(false)}
                  style={styles.modalCloseButton}
                >
                  <Text style={styles.modalCloseText}>Done</Text>
                </TouchableOpacity>
              </View>
              <FlatList
                data={LANGUAGE_OPTIONS}
                keyExtractor={(item) => item.value}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.languageItem,
                      languagePreference === item.value && styles.languageItemSelected,
                    ]}
                    onPress={() => {
                      setLanguagePreference(item.value)
                      setShowLanguagePicker(false)
                    }}
                  >
                    <Text
                      style={[
                        styles.languageItemText,
                        languagePreference === item.value && styles.languageItemTextSelected,
                      ]}
                    >
                      {item.label}
                    </Text>
                    {languagePreference === item.value && (
                      <Text style={styles.checkmarkIcon}>✓</Text>
                    )}
                  </TouchableOpacity>
                )}
              />
            </SafeAreaView>
          </View>
        </View>
      </Modal>

      {/* Primary Concerns */}
      <View style={styles.fieldContainer}>
        <Text style={styles.label}>Primary Concerns (optional)</Text>
        <Text style={styles.helperText}>
          Select the types of situations you might need help with
        </Text>
        <View style={styles.concernsContainer}>
          {CONCERN_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option.id}
              style={[
                styles.concernOption,
                selectedConcerns.includes(option.id) &&
                  styles.concernOptionSelected,
              ]}
              onPress={() => toggleConcern(option.id)}
            >
              <View
                style={[
                  styles.checkbox,
                  selectedConcerns.includes(option.id) &&
                    styles.checkboxSelected,
                ]}
              >
                {selectedConcerns.includes(option.id) && (
                  <Text style={styles.checkmark}>&#10003;</Text>
                )}
              </View>
              <Text style={styles.concernLabel}>{option.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Save Button */}
      <TouchableOpacity
        style={[styles.saveButton, saving && styles.saveButtonDisabled]}
        onPress={handleSave}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.saveButtonText}>Save & Continue</Text>
        )}
      </TouchableOpacity>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    padding: 20,
    paddingTop: 60,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  retryButton: {
    paddingHorizontal: 32,
    paddingVertical: 14,
    backgroundColor: '#000',
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 32,
    lineHeight: 22,
  },
  fieldContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  input: {
    height: 56,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#000',
    backgroundColor: '#fff',
  },
  inputError: {
    borderColor: '#ff3b30',
  },
  errorText: {
    fontSize: 12,
    color: '#ff3b30',
    marginTop: 4,
  },
  helperText: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  dropdown: {
    height: 56,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
  },
  dropdownText: {
    fontSize: 16,
    color: '#000',
  },
  dropdownArrow: {
    fontSize: 12,
    color: '#666',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
  },
  modalInner: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  modalCloseButton: {
    padding: 8,
  },
  modalCloseText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '600',
  },
  languageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  languageItemSelected: {
    backgroundColor: '#f8f8f8',
  },
  languageItemText: {
    fontSize: 16,
    color: '#000',
  },
  languageItemTextSelected: {
    fontWeight: '600',
  },
  checkmarkIcon: {
    fontSize: 18,
    color: '#007AFF',
    fontWeight: '600',
  },
  concernsContainer: {
    marginTop: 8,
  },
  concernOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 8,
    marginBottom: 8,
  },
  concernOptionSelected: {
    borderColor: '#000',
    backgroundColor: '#f9f9f9',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: '#ddd',
    borderRadius: 4,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    borderColor: '#000',
    backgroundColor: '#000',
  },
  checkmark: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  concernLabel: {
    fontSize: 16,
    color: '#000',
  },
  saveButton: {
    height: 56,
    backgroundColor: '#000',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 40,
  },
  saveButtonDisabled: {
    backgroundColor: '#999',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
})
