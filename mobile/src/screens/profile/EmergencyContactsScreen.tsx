import React, { useState, useEffect, useCallback } from 'react'
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native'

// Cross-platform alert that works on web too
const showAlert = (title: string, message: string, onOk?: () => void) => {
  if (Platform.OS === 'web') {
    if (onOk) {
      const result = window.confirm(`${title}\n\n${message}`)
      if (result) onOk()
    } else {
      window.alert(`${title}\n\n${message}`)
    }
  } else {
    if (onOk) {
      Alert.alert(title, message, [{ text: 'OK', onPress: onOk }])
    } else {
      Alert.alert(title, message)
    }
  }
}
import { useAuth } from '@/contexts/AuthContext'
import {
  getEmergencyContacts,
  addEmergencyContact,
  updateEmergencyContact,
  deleteEmergencyContact,
} from '@/api/emergencyContacts'
import { EmergencyContactItem } from '@/components/EmergencyContactItem'
import { AddContactModal } from '@/components/AddContactModal'
import { ProgressSteps } from '@/components/ProgressSteps'
import { Toast } from '@/components/Toast'
import type { EmergencyContact } from '@/types/database'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { ProfileStackParamList } from '@/navigation/types'

type Props = NativeStackScreenProps<ProfileStackParamList, 'EmergencyContacts'>

const MAX_CONTACTS = 5

export function EmergencyContactsScreen({ navigation }: Props) {
  const { user: authUser } = useAuth()

  const [contacts, setContacts] = useState<EmergencyContact[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingContact, setEditingContact] = useState<EmergencyContact | null>(null)
  const [showToast, setShowToast] = useState(false)
  const [toastMessage, setToastMessage] = useState('')

  const fetchContacts = useCallback(async () => {
    if (!authUser?.id) return

    try {
      const data = await getEmergencyContacts(authUser.id)
      setContacts(data)
    } catch (error) {
      console.error('Failed to fetch contacts:', error)
      showAlert('Error', 'Failed to load emergency contacts')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [authUser?.id])

  useEffect(() => {
    fetchContacts()
  }, [fetchContacts])

  const handleRefresh = () => {
    setRefreshing(true)
    fetchContacts()
  }

  const handleAddContact = () => {
    setEditingContact(null)
    setModalVisible(true)
  }

  const handleEditContact = (contact: EmergencyContact) => {
    setEditingContact(contact)
    setModalVisible(true)
  }

  const handleDeleteContact = async (contact: EmergencyContact) => {
    try {
      await deleteEmergencyContact(contact.id)
      setContacts((prev) => prev.filter((c) => c.id !== contact.id))
    } catch (error) {
      console.error('Failed to delete contact:', error)
      showAlert('Error', 'Failed to delete contact')
    }
  }

  const handleSaveContact = async (data: {
    name: string
    phone: string
    relationship: string
  }) => {
    if (!authUser?.id) {
      showAlert('Error', 'Not authenticated')
      return
    }

    try {
      if (editingContact) {
        // Update existing contact
        const updated = await updateEmergencyContact(editingContact.id, {
          name: data.name,
          phone: data.phone,
          relationship: data.relationship,
        })
        setContacts((prev) =>
          prev.map((c) => (c.id === editingContact.id ? updated : c))
        )
        setToastMessage('Contact updated!')
        setShowToast(true)
      } else {
        // Add new contact
        const newContact = await addEmergencyContact({
          user_id: authUser.id,
          name: data.name,
          phone: data.phone,
          relationship: data.relationship,
        })
        setContacts((prev) => [...prev, newContact])
        setToastMessage('Contact added!')
        setShowToast(true)
      }
    } catch (error) {
      console.error('Failed to save contact:', error)
      showAlert(
        'Error',
        error instanceof Error ? error.message : 'Failed to save contact'
      )
      throw error // Re-throw so modal knows to stay open
    }
  }

  const handleContinue = () => {
    if (contacts.length === 0) {
      showAlert(
        'Contact Required',
        'Please add at least one emergency contact before continuing.'
      )
      return
    }

    showAlert(
      'Contacts Saved',
      `${contacts.length} emergency contact${contacts.length > 1 ? 's' : ''} saved successfully.`,
      () => navigation.navigate('TierSelection')
    )
  }

  const canAddMore = contacts.length < MAX_CONTACTS
  const canContinue = contacts.length > 0

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#000" />
        <Text style={styles.loadingText}>Loading contacts...</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <ProgressSteps
        currentStep={2}
        totalSteps={3}
        labels={['Profile', 'Contacts', 'Plan']}
      />
      <Toast
        visible={showToast}
        message={toastMessage}
        type="success"
        onHide={() => setShowToast(false)}
      />
      <View style={styles.header}>
        <Text style={styles.title}>Emergency Contacts</Text>
        <Text style={styles.subtitle}>
          These people will be notified when you start recording
        </Text>
        <Text style={styles.counter}>
          {contacts.length}/{MAX_CONTACTS} contacts
        </Text>
      </View>

      <FlatList
        data={contacts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <EmergencyContactItem
            contact={item}
            onEdit={handleEditContact}
            onDelete={handleDeleteContact}
          />
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No emergency contacts yet</Text>
            <Text style={styles.emptyText}>
              Add contacts who should be notified when you start recording in an
              emergency.
            </Text>
            <View style={styles.requiredBadge}>
              <Text style={styles.requiredText}>At least 1 contact required</Text>
            </View>
          </View>
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      />

      <View style={styles.footer}>
        {canAddMore && (
          <TouchableOpacity
            style={styles.addButton}
            onPress={handleAddContact}
          >
            <Text style={styles.addButtonText}>+ Add Contact</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.continueButton, !canContinue && styles.continueButtonDisabled]}
          onPress={handleContinue}
          disabled={!canContinue}
        >
          <Text style={[styles.continueButtonText, !canContinue && styles.continueButtonTextDisabled]}>
            {canContinue ? 'Continue' : 'Add a contact to continue'}
          </Text>
        </TouchableOpacity>
      </View>

      <AddContactModal
        visible={modalVisible}
        contact={editingContact}
        onSave={handleSaveContact}
        onClose={() => setModalVisible(false)}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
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
    lineHeight: 22,
  },
  counter: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
  },
  listContent: {
    paddingHorizontal: 20,
    flexGrow: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  requiredBadge: {
    marginTop: 16,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  requiredText: {
    fontSize: 13,
    color: '#92400E',
    fontWeight: '600',
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 12,
    gap: 12,
  },
  addButton: {
    height: 56,
    borderWidth: 2,
    borderColor: '#000',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
  },
  continueButton: {
    height: 56,
    backgroundColor: '#000',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  continueButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  continueButtonDisabled: {
    backgroundColor: '#e5e7eb',
  },
  continueButtonTextDisabled: {
    color: '#9ca3af',
  },
})
