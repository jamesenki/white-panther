import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native'
import type { EmergencyContact } from '@/types/database'

// Relationship options
const RELATIONSHIP_OPTIONS = [
  { value: 'Family', label: 'Family' },
  { value: 'Friend', label: 'Friend' },
  { value: 'Lawyer', label: 'Lawyer' },
  { value: 'Other', label: 'Other' },
] as const

interface AddContactModalProps {
  visible: boolean
  contact?: EmergencyContact | null
  onSave: (data: { name: string; phone: string; relationship: string }) => Promise<void>
  onClose: () => void
}

export function AddContactModal({
  visible,
  contact,
  onSave,
  onClose,
}: AddContactModalProps) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [relationship, setRelationship] = useState('Family')
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({})

  const isEditing = Boolean(contact)

  // Reset form when modal opens/closes or contact changes
  useEffect(() => {
    if (visible) {
      if (contact) {
        setName(contact.name)
        setPhone(contact.phone)
        setRelationship(contact.relationship || 'Family')
      } else {
        setName('')
        setPhone('')
        setRelationship('Family')
      }
      setErrors({})
    }
  }, [visible, contact])

  const validate = (): boolean => {
    const newErrors: { name?: string; phone?: string } = {}

    if (!name.trim()) {
      newErrors.name = 'Name is required'
    }

    if (!phone.trim()) {
      newErrors.phone = 'Phone number is required'
    } else {
      // Basic phone validation - at least 10 digits
      const digits = phone.replace(/\D/g, '')
      if (digits.length < 10) {
        newErrors.phone = 'Enter a valid phone number'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return

    setSaving(true)
    try {
      await onSave({
        name: name.trim(),
        phone: phone.trim(),
        relationship,
      })
      onClose()
    } catch (error) {
      // Error handling done by parent
    } finally {
      setSaving(false)
    }
  }

  const formatPhoneInput = (text: string) => {
    // Remove all non-digit characters
    const digits = text.replace(/\D/g, '')

    // Format as user types
    if (digits.length <= 3) {
      return digits
    } else if (digits.length <= 6) {
      return `(${digits.slice(0, 3)}) ${digits.slice(3)}`
    } else if (digits.length <= 10) {
      return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
    } else {
      return `+${digits[0]} (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 11)}`
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {isEditing ? 'Edit Contact' : 'Add Emergency Contact'}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>

          {/* Name */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Name *</Text>
            <TextInput
              style={[styles.input, errors.name && styles.inputError]}
              value={name}
              onChangeText={(text) => {
                setName(text)
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }))
              }}
              placeholder="Contact name"
              autoCapitalize="words"
              autoComplete="name"
              autoFocus={!isEditing}
            />
            {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
          </View>

          {/* Phone */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Phone Number *</Text>
            <TextInput
              style={[styles.input, errors.phone && styles.inputError]}
              value={phone}
              onChangeText={(text) => {
                setPhone(formatPhoneInput(text))
                if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }))
              }}
              placeholder="(555) 123-4567"
              keyboardType="phone-pad"
              autoComplete="tel"
              maxLength={18}
            />
            {errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}
          </View>

          {/* Relationship */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Relationship</Text>
            <View style={styles.relationshipContainer}>
              {RELATIONSHIP_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.relationshipOption,
                    relationship === option.value &&
                      styles.relationshipOptionSelected,
                  ]}
                  onPress={() => setRelationship(option.value)}
                >
                  <Text
                    style={[
                      styles.relationshipOptionText,
                      relationship === option.value &&
                        styles.relationshipOptionTextSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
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
              <Text style={styles.saveButtonText}>
                {isEditing ? 'Save Changes' : 'Add Contact'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  container: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  closeButton: {
    padding: 4,
  },
  closeButtonText: {
    fontSize: 16,
    color: '#007aff',
  },
  fieldContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  input: {
    height: 52,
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
  relationshipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  relationshipOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 20,
  },
  relationshipOptionSelected: {
    borderColor: '#000',
    backgroundColor: '#000',
  },
  relationshipOptionText: {
    fontSize: 14,
    color: '#666',
  },
  relationshipOptionTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  saveButton: {
    height: 56,
    backgroundColor: '#000',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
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
