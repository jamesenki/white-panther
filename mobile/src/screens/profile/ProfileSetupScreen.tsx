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
} from 'react-native'
import { useAuth } from '@/contexts/AuthContext'
import { getProfile, createProfile, updateProfile } from '@/api/profile'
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

// Language options
const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish' },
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
  const [errors, setErrors] = useState<{ fullName?: string }>({})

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
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [authUser?.id, authUser?.phone])

  const toggleConcern = (concernId: ConcernId) => {
    setSelectedConcerns((prev) =>
      prev.includes(concernId)
        ? prev.filter((id) => id !== concernId)
        : [...prev, concernId]
    )
  }

  const validate = (): boolean => {
    const newErrors: { fullName?: string } = {}

    if (!fullName.trim()) {
      newErrors.fullName = 'Full name is required'
    } else if (fullName.trim().length < 2) {
      newErrors.fullName = 'Full name must be at least 2 characters'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    if (!authUser?.id) {
      Alert.alert('Error', 'Not authenticated')
      return
    }

    setSaving(true)

    try {
      const profileData = {
        user_id: authUser.id,
        full_name: fullName.trim(),
        phone: phone.trim(),
        language_preference: languagePreference,
      }

      if (isEditing) {
        await updateProfile(authUser.id, profileData)
      } else {
        await createProfile(profileData)
      }

      // Navigate to emergency contacts
      navigation.navigate('EmergencyContacts')
    } catch (error) {
      console.error('Failed to save profile:', error)
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'Failed to save profile'
      )
    } finally {
      setSaving(false)
    }
  }

  const formatPhone = (phoneNumber: string) => {
    const cleaned = phoneNumber.replace(/\D/g, '')
    if (cleaned.length === 11) {
      return `+${cleaned[0]} (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`
    }
    return phoneNumber
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#000" />
      </View>
    )
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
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
            if (errors.fullName) setErrors({})
          }}
          placeholder="Enter your full name"
          autoCapitalize="words"
          autoComplete="name"
        />
        {errors.fullName && (
          <Text style={styles.errorText}>{errors.fullName}</Text>
        )}
      </View>

      {/* Phone (read-only from auth) */}
      <View style={styles.fieldContainer}>
        <Text style={styles.label}>Phone Number</Text>
        <View style={styles.readOnlyInput}>
          <Text style={styles.readOnlyText}>{formatPhone(phone)}</Text>
        </View>
        <Text style={styles.helperText}>
          Phone number from your account verification
        </Text>
      </View>

      {/* Language Preference */}
      <View style={styles.fieldContainer}>
        <Text style={styles.label}>Preferred Language</Text>
        <View style={styles.languageContainer}>
          {LANGUAGE_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.languageOption,
                languagePreference === option.value &&
                  styles.languageOptionSelected,
              ]}
              onPress={() => setLanguagePreference(option.value)}
            >
              <Text
                style={[
                  styles.languageOptionText,
                  languagePreference === option.value &&
                    styles.languageOptionTextSelected,
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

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
  readOnlyInput: {
    height: 56,
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 8,
    paddingHorizontal: 16,
    justifyContent: 'center',
    backgroundColor: '#f9f9f9',
  },
  readOnlyText: {
    fontSize: 16,
    color: '#666',
  },
  languageContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  languageOption: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  languageOptionSelected: {
    borderColor: '#000',
    backgroundColor: '#000',
  },
  languageOptionText: {
    fontSize: 16,
    color: '#666',
  },
  languageOptionTextSelected: {
    color: '#fff',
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
