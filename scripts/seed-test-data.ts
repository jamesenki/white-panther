/**
 * Seed Test Data Script
 *
 * Creates test attorney accounts for development/testing.
 *
 * PREREQUISITE: Disable email confirmation in Supabase:
 *   1. Go to Supabase Dashboard → Authentication → Providers → Email
 *   2. Toggle OFF "Confirm email"
 *
 * Run with: npx tsx scripts/seed-test-data.ts [your.email@gmail.com]
 *
 * If you provide an email, it creates aliases like:
 *   your.email+attorney.la@gmail.com
 *   your.email+attorney.atl@gmail.com
 *   your.email+attorney.nyc@gmail.com
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://kjqvxwtpiyxemktatksy.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_nVWbhPfAQ5oHeygcKO58sw_y4e0sCJy'

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// Get email base from command line or use default
// Usage: npx tsx scripts/seed-test-data.ts your.email@gmail.com
const emailBase = process.argv[2] || 'whitepanther.test@gmail.com'

// Test attorneys with different specializations and locations
const testAttorneys = [
  {
    email: emailBase.replace('@', '+attorney.la@'),
    password: 'TestPassword123!',
    fullName: 'Maria Garcia',
    barNumber: 'CA-123456',
    barState: 'CA',
    jurisdictions: ['CA', 'Federal'],
    specializations: ['traffic_stop', 'arrest', 'protest'],
    practiceLocationLat: 34.0522,  // Los Angeles
    practiceLocationLng: -118.2437,
    maxDistanceMiles: 50,
    tierCommitment: 'priority',
    availabilityStart: '08:00',
    availabilityEnd: '20:00',
    availabilityDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
  },
  {
    email: emailBase.replace('@', '+attorney.atl@'),
    password: 'TestPassword123!',
    fullName: 'James Washington',
    barNumber: 'GA-789012',
    barState: 'GA',
    jurisdictions: ['GA', 'Federal'],
    specializations: ['ice_encounter', 'workplace_raid', 'arrest'],
    practiceLocationLat: 33.7490,  // Atlanta
    practiceLocationLng: -84.3880,
    maxDistanceMiles: 75,
    tierCommitment: 'live',
    availabilityStart: '00:00',
    availabilityEnd: '23:59',
    availabilityDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  },
  {
    email: emailBase.replace('@', '+attorney.nyc@'),
    password: 'TestPassword123!',
    fullName: 'Sarah Chen',
    barNumber: 'NY-345678',
    barState: 'NY',
    jurisdictions: ['NY', 'NJ', 'Federal'],
    specializations: ['protest', 'arrest', 'traffic_stop'],
    practiceLocationLat: 40.7128,  // New York
    practiceLocationLng: -74.0060,
    maxDistanceMiles: 30,
    tierCommitment: 'standard',
    availabilityStart: '09:00',
    availabilityEnd: '18:00',
    availabilityDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
  }
]

async function seedAttorneys() {
  console.log('🌱 Seeding test attorneys...\n')

  for (const attorney of testAttorneys) {
    console.log(`Creating: ${attorney.fullName} (${attorney.email})`)

    // Step 1: Create auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: attorney.email,
      password: attorney.password,
      options: {
        data: {
          full_name: attorney.fullName,
        },
      },
    })

    if (authError) {
      if (authError.message.includes('already registered')) {
        console.log(`  ⚠️  Already exists, skipping...`)
        continue
      }
      console.error(`  ❌ Auth error: ${authError.message}`)
      continue
    }

    if (!authData.user) {
      console.error(`  ❌ No user returned`)
      continue
    }

    console.log(`  ✓ Auth user created: ${authData.user.id}`)

    // Step 2: Create attorney profile
    const { error: profileError } = await supabase.from('attorneys').insert({
      user_id: authData.user.id,
      email: attorney.email,
      full_name: attorney.fullName,
      bar_number: attorney.barNumber,
      bar_state: attorney.barState,
      bar_verified: true, // Auto-verify for testing
      jurisdictions: attorney.jurisdictions,
      specializations: attorney.specializations,
      practice_location_lat: attorney.practiceLocationLat,
      practice_location_lng: attorney.practiceLocationLng,
      max_distance_miles: attorney.maxDistanceMiles,
      tier_commitment: attorney.tierCommitment,
      availability_start: attorney.availabilityStart,
      availability_end: attorney.availabilityEnd,
      availability_days: attorney.availabilityDays,
      max_cases_per_month: 20,
    })

    if (profileError) {
      console.error(`  ❌ Profile error: ${profileError.message}`)
      continue
    }

    console.log(`  ✓ Attorney profile created`)
  }

  console.log('\n✅ Seeding complete!')
  console.log('\n📋 Test Attorney Credentials:')
  console.log('─'.repeat(50))
  for (const attorney of testAttorneys) {
    console.log(`  ${attorney.fullName}`)
    console.log(`    Email: ${attorney.email}`)
    console.log(`    Password: ${attorney.password}`)
    console.log(`    Location: ${attorney.barState}`)
    console.log(`    Tier: ${attorney.tierCommitment}`)
    console.log('')
  }
}

// Run the seeder
seedAttorneys()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Fatal error:', err)
    process.exit(1)
  })
