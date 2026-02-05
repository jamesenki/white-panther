'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export type RegisterState = {
  error?: string
  success?: boolean
}

export async function registerAttorney(
  prevState: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const supabase = await createClient()

  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const confirmPassword = formData.get('confirmPassword') as string
  const fullName = formData.get('fullName') as string
  const barNumber = formData.get('barNumber') as string
  const barState = formData.get('barState') as string

  // Server-side validation
  if (!email || !password || !confirmPassword || !fullName || !barNumber || !barState) {
    return { error: 'All fields are required' }
  }

  if (password !== confirmPassword) {
    return { error: 'Passwords do not match' }
  }

  if (password.length < 8) {
    return { error: 'Password must be at least 8 characters' }
  }

  // Create auth user
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
    },
  })

  if (authError) {
    if (authError.message.includes('already registered')) {
      return { error: 'An account with this email already exists' }
    }
    return { error: authError.message }
  }

  if (!authData.user) {
    return { error: 'Failed to create account' }
  }

  // Create attorney profile
  const { error: profileError } = await supabase.from('attorneys').insert({
    user_id: authData.user.id,
    email,
    full_name: fullName,
    bar_number: barNumber,
    bar_state: barState,
  })

  if (profileError) {
    // If profile creation fails, the auth user still exists
    // This is a known issue - we could add cleanup logic here
    console.error('Profile creation error:', profileError)
    return { error: 'Failed to create attorney profile. Please contact support.' }
  }

  redirect('/dashboard/profile')
}
