import { supabase } from '@/lib/supabase'
import type {
  EmergencyContact,
  EmergencyContactInsert,
  EmergencyContactUpdate,
} from '@/types/database'

const MAX_CONTACTS = 5

/**
 * Get all emergency contacts for a user, ordered by priority
 */
export async function getEmergencyContacts(
  userId: string
): Promise<EmergencyContact[]> {
  const { data, error } = await supabase
    .from('emergency_contacts')
    .select('*')
    .eq('user_id', userId)
    .order('priority', { ascending: true })

  if (error) {
    throw error
  }

  return data || []
}

/**
 * Add a new emergency contact
 * Enforces maximum of 5 contacts per user
 */
export async function addEmergencyContact(
  data: EmergencyContactInsert
): Promise<EmergencyContact> {
  // Check current contact count
  const { count, error: countError } = await supabase
    .from('emergency_contacts')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', data.user_id)

  if (countError) {
    throw countError
  }

  if (count !== null && count >= MAX_CONTACTS) {
    throw new Error(`Maximum of ${MAX_CONTACTS} emergency contacts allowed`)
  }

  // Get max priority for new contact
  const { data: existing } = await supabase
    .from('emergency_contacts')
    .select('priority')
    .eq('user_id', data.user_id)
    .order('priority', { ascending: false })
    .limit(1)

  const nextPriority = existing && existing.length > 0 ? existing[0].priority + 1 : 1

  const { data: contact, error } = await supabase
    .from('emergency_contacts')
    .insert({
      ...data,
      priority: data.priority ?? nextPriority,
    })
    .select()
    .single()

  if (error) {
    throw error
  }

  return contact
}

/**
 * Update an existing emergency contact
 */
export async function updateEmergencyContact(
  id: string,
  data: EmergencyContactUpdate
): Promise<EmergencyContact> {
  const { data: contact, error } = await supabase
    .from('emergency_contacts')
    .update(data)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw error
  }

  return contact
}

/**
 * Delete an emergency contact
 */
export async function deleteEmergencyContact(id: string): Promise<void> {
  const { error } = await supabase.from('emergency_contacts').delete().eq('id', id)

  if (error) {
    throw error
  }
}

/**
 * Get count of emergency contacts for a user
 */
export async function getEmergencyContactCount(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('emergency_contacts')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)

  if (error) {
    throw error
  }

  return count ?? 0
}
