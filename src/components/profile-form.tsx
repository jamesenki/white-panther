'use client'

import { useActionState, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { US_STATES, SPECIALIZATIONS, TIER_OPTIONS, DAYS_OF_WEEK } from '@/lib/constants'
import { updateProfile, type ProfileState } from '@/app/dashboard/profile/actions'
import type { Attorney } from '@/types/database'

interface ProfileFormProps {
  attorney: Attorney | null
  email: string
}

export function ProfileForm({ attorney, email }: ProfileFormProps) {
  const [state, formAction, isPending] = useActionState<ProfileState, FormData>(
    updateProfile,
    {}
  )

  const [showSuccess, setShowSuccess] = useState(false)
  const [selectedJurisdictions, setSelectedJurisdictions] = useState<string[]>(
    attorney?.jurisdictions || []
  )
  const [selectedSpecializations, setSelectedSpecializations] = useState<string[]>(
    attorney?.specializations || []
  )
  const [selectedDays, setSelectedDays] = useState<string[]>(
    attorney?.availability_days || []
  )
  const [barState, setBarState] = useState(attorney?.bar_state || '')
  const [tierCommitment, setTierCommitment] = useState(attorney?.tier_commitment || 'standard')

  useEffect(() => {
    if (state.success) {
      setShowSuccess(true)
      const timer = setTimeout(() => setShowSuccess(false), 3000)
      return () => clearTimeout(timer)
    }
  }, [state.success])

  const toggleJurisdiction = (value: string) => {
    setSelectedJurisdictions((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    )
  }

  const toggleSpecialization = (value: string) => {
    setSelectedSpecializations((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    )
  }

  const toggleDay = (value: string) => {
    setSelectedDays((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    )
  }

  return (
    <form action={formAction} className="space-y-6">
      {state.error && (
        <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">
          {state.error}
        </div>
      )}

      {showSuccess && (
        <div className="p-3 text-sm text-green-600 bg-green-50 border border-green-200 rounded-md">
          Profile updated successfully!
        </div>
      )}

      {/* Personal Information */}
      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
          <CardDescription>Your basic contact information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullName">Full Name</Label>
            <Input
              id="fullName"
              name="fullName"
              type="text"
              defaultValue={attorney?.full_name || ''}
              placeholder="John Smith"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              disabled
              className="bg-gray-50"
            />
            <p className="text-sm text-gray-500">Email cannot be changed</p>
          </div>
        </CardContent>
      </Card>

      {/* Bar Credentials */}
      <Card>
        <CardHeader>
          <CardTitle>Bar Credentials</CardTitle>
          <CardDescription>Your primary bar registration</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="barNumber">Bar Number</Label>
            <Input
              id="barNumber"
              name="barNumber"
              type="text"
              defaultValue={attorney?.bar_number || ''}
              placeholder="123456"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="barState">Bar State</Label>
            <Select value={barState} onValueChange={setBarState}>
              <SelectTrigger>
                <SelectValue placeholder="Select state" />
              </SelectTrigger>
              <SelectContent>
                {US_STATES.map((state) => (
                  <SelectItem key={state.value} value={state.value}>
                    {state.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <input type="hidden" name="barState" value={barState} />
          </div>
        </CardContent>
      </Card>

      {/* Jurisdictions */}
      <Card>
        <CardHeader>
          <CardTitle>Jurisdictions</CardTitle>
          <CardDescription>
            Select the states where you are licensed to practice
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {US_STATES.map((state) => (
              <label
                key={state.value}
                className="flex items-center space-x-2 cursor-pointer"
              >
                <Checkbox
                  checked={selectedJurisdictions.includes(state.value)}
                  onCheckedChange={() => toggleJurisdiction(state.value)}
                />
                <input
                  type="checkbox"
                  name="jurisdictions"
                  value={state.value}
                  checked={selectedJurisdictions.includes(state.value)}
                  onChange={() => {}}
                  className="hidden"
                />
                <span className="text-sm">{state.value}</span>
              </label>
            ))}
          </div>
          {selectedJurisdictions.length === 0 && (
            <p className="text-sm text-amber-600 mt-2">
              Please select at least one jurisdiction
            </p>
          )}
        </CardContent>
      </Card>

      {/* Specializations */}
      <Card>
        <CardHeader>
          <CardTitle>Specializations</CardTitle>
          <CardDescription>
            Select your areas of legal expertise
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {SPECIALIZATIONS.map((spec) => (
              <label
                key={spec}
                className="flex items-center space-x-2 cursor-pointer"
              >
                <Checkbox
                  checked={selectedSpecializations.includes(spec)}
                  onCheckedChange={() => toggleSpecialization(spec)}
                />
                <input
                  type="checkbox"
                  name="specializations"
                  value={spec}
                  checked={selectedSpecializations.includes(spec)}
                  onChange={() => {}}
                  className="hidden"
                />
                <span className="text-sm">{spec}</span>
              </label>
            ))}
          </div>
          {selectedSpecializations.length === 0 && (
            <p className="text-sm text-amber-600 mt-2">
              Please select at least one specialization
            </p>
          )}
        </CardContent>
      </Card>

      {/* Availability */}
      <Card>
        <CardHeader>
          <CardTitle>Availability</CardTitle>
          <CardDescription>
            Set your available days and hours for case reviews
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="mb-2 block">Available Days</Label>
            <div className="flex flex-wrap gap-3">
              {DAYS_OF_WEEK.map((day) => (
                <label
                  key={day}
                  className="flex items-center space-x-2 cursor-pointer"
                >
                  <Checkbox
                    checked={selectedDays.includes(day)}
                    onCheckedChange={() => toggleDay(day)}
                  />
                  <input
                    type="checkbox"
                    name="availabilityDays"
                    value={day}
                    checked={selectedDays.includes(day)}
                    onChange={() => {}}
                    className="hidden"
                  />
                  <span className="text-sm">{day}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="availabilityStart">Start Time</Label>
              <Input
                id="availabilityStart"
                name="availabilityStart"
                type="time"
                defaultValue={attorney?.availability_start || '09:00'}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="availabilityEnd">End Time</Label>
              <Input
                id="availabilityEnd"
                name="availabilityEnd"
                type="time"
                defaultValue={attorney?.availability_end || '17:00'}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tier Commitment */}
      <Card>
        <CardHeader>
          <CardTitle>Tier Commitment</CardTitle>
          <CardDescription>
            Choose your response commitment level
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {TIER_OPTIONS.map((tier) => (
              <label
                key={tier.value}
                className={`flex items-start space-x-3 p-4 border rounded-lg cursor-pointer transition-colors ${
                  tierCommitment === tier.value
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="tierCommitment"
                  value={tier.value}
                  checked={tierCommitment === tier.value}
                  onChange={() => setTierCommitment(tier.value)}
                  className="mt-1"
                />
                <div>
                  <p className="font-medium">{tier.label}</p>
                  <p className="text-sm text-gray-600">{tier.description}</p>
                </div>
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} size="lg">
          {isPending ? 'Saving...' : 'Save Profile'}
        </Button>
      </div>
    </form>
  )
}
