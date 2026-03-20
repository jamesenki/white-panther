import { supabase } from '@/lib/supabase'
import type { User, UserInsert, UserUpdate } from '@/types/database'

/**
 * Get user profile by auth user ID
 */
export async function getProfile(userId: string): Promise<User | null> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error) {
    // No rows found is not an error, just means profile doesn't exist
    if (error.code === 'PGRST116') {
      return null
    }
    throw error
  }

  return data
}

/**
 * Create a new user profile
 */
export async function createProfile(data: UserInsert): Promise<User> {
  console.log('createProfile called with:', JSON.stringify(data))

  const { data: profile, error } = await supabase
    .from('users')
    .insert(data)
    .select()
    .single()

  console.log('createProfile result:', { profile, error })

  if (error) {
    console.error('createProfile error:', error)
    console.error('Error code:', error.code)
    console.error('Error message:', error.message)
    console.error('Error details:', error.details)
    console.error('Error hint:', error.hint)
    throw new Error(error.message || 'Failed to create profile')
  }

  if (!profile) {
    throw new Error('No profile returned after creation')
  }

  return profile
}

/**
 * Update an existing user profile by auth user ID
 */
export async function updateProfile(
  userId: string,
  data: UserUpdate
): Promise<User> {
  console.log('updateProfile called for userId:', userId, 'with data:', JSON.stringify(data))

  const { data: profile, error } = await supabase
    .from('users')
    .update(data)
    .eq('user_id', userId)
    .select()
    .single()

  console.log('updateProfile result:', { profile, error })

  if (error) {
    console.error('updateProfile error:', error)
    throw new Error(error.message || 'Failed to update profile')
  }

  if (!profile) {
    throw new Error('No profile returned after update')
  }

  return profile
}

/**
 * Check if user profile is complete enough to proceed
 * A profile is complete if full_name and phone are set
 */
export async function checkProfileComplete(userId: string): Promise<boolean> {
  const profile = await getProfile(userId)

  if (!profile) {
    return false
  }

  return Boolean(
    profile.full_name &&
      profile.full_name.trim().length >= 2 &&
      profile.phone &&
      profile.phone.trim().length > 0
  )
}
