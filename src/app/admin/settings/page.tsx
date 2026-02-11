'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface SystemConfig {
  id: string
  value: Record<string, unknown>
  description: string | null
  updated_at: string
  updated_by: string | null
}

interface TierPricing {
  free_price: number
  basic_price: number
  premium_price: number
  [key: string]: number
}

interface SLAThresholds {
  free_hours: number
  basic_hours: number
  premium_minutes: number
  [key: string]: number
}

export default function AdminSettingsPage() {
  const [configs, setConfigs] = useState<SystemConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Form state for tier pricing
  const [tierPricing, setTierPricing] = useState<TierPricing>({
    free_price: 0,
    basic_price: 9.99,
    premium_price: 29.99,
  })

  // Form state for SLA thresholds
  const [slaThresholds, setSlaThresholds] = useState<SLAThresholds>({
    free_hours: 72,
    basic_hours: 24,
    premium_minutes: 15,
  })

  useEffect(() => {
    fetchConfigs()
  }, [])

  async function fetchConfigs() {
    try {
      const response = await fetch('/api/admin/settings')
      if (!response.ok) {
        throw new Error('Failed to fetch settings')
      }
      const { data } = await response.json()
      setConfigs(data || [])

      // Populate form state from fetched configs
      const pricingConfig = data?.find((c: SystemConfig) => c.id === 'tier_pricing')
      if (pricingConfig?.value) {
        setTierPricing(pricingConfig.value as TierPricing)
      }

      const slaConfig = data?.find((c: SystemConfig) => c.id === 'sla_thresholds')
      if (slaConfig?.value) {
        setSlaThresholds(slaConfig.value as SLAThresholds)
      }
    } catch (error) {
      console.error('Error fetching configs:', error)
      setMessage({ type: 'error', text: 'Failed to load settings' })
    } finally {
      setLoading(false)
    }
  }

  async function saveConfig(configKey: string, value: Record<string, unknown>) {
    setSaving(true)
    setMessage(null)

    try {
      const response = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config_key: configKey, value }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to save settings')
      }

      setMessage({ type: 'success', text: `${configKey} updated successfully` })
      // Refresh configs to show updated timestamps
      await fetchConfigs()
    } catch (error) {
      console.error('Error saving config:', error)
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to save settings',
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Loading settings...</p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">System Settings</h1>
        <p className="text-gray-600 mt-1">
          Configure tier pricing and SLA response thresholds
        </p>
      </div>

      {/* Status Message */}
      {message && (
        <div
          className={`p-4 rounded-md ${
            message.type === 'success'
              ? 'bg-green-50 text-green-800 border border-green-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Tier Pricing Card */}
      <Card>
        <CardHeader>
          <CardTitle>Tier Pricing</CardTitle>
          <CardDescription>
            Monthly subscription prices for each tier (in USD)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveConfig('tier_pricing', tierPricing)
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="free_price">Free Tier Price ($)</Label>
                <Input
                  id="free_price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={tierPricing.free_price}
                  onChange={(e) =>
                    setTierPricing({ ...tierPricing, free_price: parseFloat(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="basic_price">Basic Tier Price ($)</Label>
                <Input
                  id="basic_price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={tierPricing.basic_price}
                  onChange={(e) =>
                    setTierPricing({ ...tierPricing, basic_price: parseFloat(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="premium_price">Premium Tier Price ($)</Label>
                <Input
                  id="premium_price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={tierPricing.premium_price}
                  onChange={(e) =>
                    setTierPricing({ ...tierPricing, premium_price: parseFloat(e.target.value) || 0 })
                  }
                />
              </div>
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Tier Pricing'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* SLA Thresholds Card */}
      <Card>
        <CardHeader>
          <CardTitle>SLA Thresholds</CardTitle>
          <CardDescription>
            Response time targets for attorney matching by tier
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveConfig('sla_thresholds', slaThresholds)
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="free_hours">Free Tier (hours)</Label>
                <Input
                  id="free_hours"
                  type="number"
                  min="1"
                  value={slaThresholds.free_hours}
                  onChange={(e) =>
                    setSlaThresholds({ ...slaThresholds, free_hours: parseInt(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="basic_hours">Basic Tier (hours)</Label>
                <Input
                  id="basic_hours"
                  type="number"
                  min="1"
                  value={slaThresholds.basic_hours}
                  onChange={(e) =>
                    setSlaThresholds({ ...slaThresholds, basic_hours: parseInt(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="premium_minutes">Premium Tier (minutes)</Label>
                <Input
                  id="premium_minutes"
                  type="number"
                  min="1"
                  value={slaThresholds.premium_minutes}
                  onChange={(e) =>
                    setSlaThresholds({
                      ...slaThresholds,
                      premium_minutes: parseInt(e.target.value) || 0,
                    })
                  }
                />
              </div>
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save SLA Thresholds'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Config History */}
      <Card>
        <CardHeader>
          <CardTitle>Configuration Status</CardTitle>
          <CardDescription>Last update timestamps for each setting</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {configs.map((config) => (
              <div
                key={config.id}
                className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0"
              >
                <span className="font-medium text-gray-700">
                  {config.id.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                </span>
                <span className="text-sm text-gray-500">
                  Updated: {new Date(config.updated_at).toLocaleString()}
                </span>
              </div>
            ))}
            {configs.length === 0 && (
              <p className="text-gray-500 text-sm">No configuration entries found</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
