'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export type ProfileState = {
  error?: string
  success?: boolean
}

export async function updateProfile(
  prevState: ProfileState,
  formData: FormData
): Promise<ProfileState> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Parse form data
  const fullName = formData.get('fullName') as string
  const barNumber = formData.get('barNumber') as string
  const barState = formData.get('barState') as string
  const jurisdictions = formData.getAll('jurisdictions') as string[]
  const specializations = formData.getAll('specializations') as string[]
  const availabilityDays = formData.getAll('availabilityDays') as string[]
  const availabilityStart = formData.get('availabilityStart') as string
  const availabilityEnd = formData.get('availabilityEnd') as string
  const tierCommitment = formData.get('tierCommitment') as string

  // Validation
  if (!fullName || fullName.length < 2) {
    return { error: 'Full name must be at least 2 characters' }
  }

  if (jurisdictions.length === 0) {
    return { error: 'Please select at least one jurisdiction' }
  }

  if (specializations.length === 0) {
    return { error: 'Please select at least one specialization' }
  }

  // Check if availability times are valid
  if (availabilityStart && availabilityEnd) {
    if (availabilityStart >= availabilityEnd) {
      return { error: 'Availability start time must be before end time' }
    }
  }

  // Upsert profile
  const { error } = await supabase.from('attorneys').upsert(
    {
      user_id: user.id,
      email: user.email!,
      full_name: fullName,
      bar_number: barNumber || null,
      bar_state: barState || null,
      jurisdictions,
      specializations,
      availability_days: availabilityDays,
      availability_start: availabilityStart || null,
      availability_end: availabilityEnd || null,
      tier_commitment: tierCommitment as 'standard' | 'priority' | 'live',
    },
    {
      onConflict: 'user_id',
    }
  )

  if (error) {
    console.error('Profile update error:', error)
    return { error: 'Failed to update profile. Please try again.' }
  }

  revalidatePath('/dashboard/profile')
  revalidatePath('/dashboard')

  return { success: true }
}
