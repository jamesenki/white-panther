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
} from 'react-native'
import { useAuth } from '@/contexts/AuthContext'
import {
  getEmergencyContacts,
  addEmergencyContact,
  updateEmergencyContact,
  deleteEmergencyContact,
} from '@/api/emergencyContacts'
import { EmergencyContactItem } from '@/components/EmergencyContactItem'
import { AddContactModal } from '@/components/AddContactModal'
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

  const fetchContacts = useCallback(async () => {
    if (!authUser?.id) return

    try {
      const data = await getEmergencyContacts(authUser.id)
      setContacts(data)
    } catch (error) {
      console.error('Failed to fetch contacts:', error)
      Alert.alert('Error', 'Failed to load emergency contacts')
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
      Alert.alert('Error', 'Failed to delete contact')
    }
  }

  const handleSaveContact = async (data: {
    name: string
    phone: string
    relationship: string
  }) => {
    if (!authUser?.id) {
      Alert.alert('Error', 'Not authenticated')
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
      } else {
        // Add new contact
        const newContact = await addEmergencyContact({
          user_id: authUser.id,
          name: data.name,
          phone: data.phone,
          relationship: data.relationship,
        })
        setContacts((prev) => [...prev, newContact])
      }
    } catch (error) {
      console.error('Failed to save contact:', error)
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'Failed to save contact'
      )
      throw error // Re-throw so modal knows to stay open
    }
  }

  const handleContinue = () => {
    navigation.navigate('TierSelection')
  }

  const canAddMore = contacts.length < MAX_CONTACTS

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#000" />
      </View>
    )
  }

  return (
    <View style={styles.container}>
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
          style={styles.continueButton}
          onPress={handleContinue}
        >
          <Text style={styles.continueButtonText}>Continue</Text>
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
})
