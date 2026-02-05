'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Bell, MessageSquare, Mail, Clock, AlertCircle, CheckCircle2 } from 'lucide-react'
import type { NotificationSubscription } from '@/types/database'
import { updateNotificationSettings, testPushNotification, testSmsNotification } from '@/app/dashboard/settings/actions'

interface NotificationSettingsProps {
  subscription: NotificationSubscription | null
  twilioConfigured: boolean
  onesignalConfigured: boolean
}

export function NotificationSettings({
  subscription,
  twilioConfigured,
  onesignalConfigured,
}: NotificationSettingsProps) {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [testingPush, setTestingPush] = useState(false)
  const [testingSms, setTestingSms] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [pushStatus, setPushStatus] = useState<'unknown' | 'enabled' | 'disabled' | 'blocked'>('unknown')

  // Form state
  const [pushEnabled, setPushEnabled] = useState(subscription?.push_enabled ?? true)
  const [smsEnabled, setSmsEnabled] = useState(subscription?.sms_enabled ?? false)
  const [smsPhone, setSmsPhone] = useState(subscription?.sms_phone ?? '')
  const [emailEnabled, setEmailEnabled] = useState(subscription?.email_enabled ?? true)
  const [notifyNewMatches, setNotifyNewMatches] = useState(subscription?.notify_new_matches ?? true)
  const [notifyLiveMatches, setNotifyLiveMatches] = useState(subscription?.notify_live_matches ?? true)
  const [notifyCaseUpdates, setNotifyCaseUpdates] = useState(subscription?.notify_case_updates ?? true)
  const [quietHoursEnabled, setQuietHoursEnabled] = useState(
    !!(subscription?.quiet_hours_start && subscription?.quiet_hours_end)
  )
  const [quietHoursStart, setQuietHoursStart] = useState(
    subscription?.quiet_hours_start?.slice(0, 5) ?? '22:00'
  )
  const [quietHoursEnd, setQuietHoursEnd] = useState(
    subscription?.quiet_hours_end?.slice(0, 5) ?? '07:00'
  )

  // Check push notification permission status
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      switch (Notification.permission) {
        case 'granted':
          setPushStatus('enabled')
          break
        case 'denied':
          setPushStatus('blocked')
          break
        default:
          setPushStatus('disabled')
      }
    }
  }, [])

  const handleEnablePush = async () => {
    if (!onesignalConfigured) {
      setError('Push notifications are not configured. Please contact support.')
      return
    }

    try {
      // Request notification permission
      const permission = await Notification.requestPermission()

      if (permission === 'granted') {
        // Initialize OneSignal
        const OneSignal = await loadOneSignal()
        await OneSignal.init({
          appId: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID!,
          allowLocalhostAsSecureOrigin: true,
        })

        // Get the player ID
        const playerId = await OneSignal.User.PushSubscription.id

        if (playerId) {
          // Save to server
          const response = await fetch('/api/notifications/subscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ playerId }),
          })

          if (response.ok) {
            setPushStatus('enabled')
            setPushEnabled(true)
            setSuccess('Push notifications enabled successfully!')
            router.refresh()
          } else {
            const data = await response.json()
            setError(data.error || 'Failed to enable push notifications')
          }
        }
      } else if (permission === 'denied') {
        setPushStatus('blocked')
        setError('Push notifications are blocked. Please enable them in your browser settings.')
      }
    } catch (err) {
      console.error('Failed to enable push:', err)
      setError('Failed to enable push notifications')
    }
  }

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    setSuccess(null)

    const result = await updateNotificationSettings({
      push_enabled: pushEnabled,
      sms_enabled: smsEnabled,
      sms_phone: smsPhone || null,
      email_enabled: emailEnabled,
      notify_new_matches: notifyNewMatches,
      notify_live_matches: notifyLiveMatches,
      notify_case_updates: notifyCaseUpdates,
      quiet_hours_start: quietHoursEnabled ? quietHoursStart : null,
      quiet_hours_end: quietHoursEnabled ? quietHoursEnd : null,
    })

    setSaving(false)

    if (result.error) {
      setError(result.error)
    } else {
      setSuccess('Settings saved successfully!')
      router.refresh()
    }
  }

  const handleTestPush = async () => {
    setTestingPush(true)
    setError(null)
    setSuccess(null)

    const result = await testPushNotification()

    setTestingPush(false)

    if (result.error) {
      setError(result.error)
    } else {
      setSuccess('Test notification sent! Check your notifications.')
    }
  }

  const handleTestSms = async () => {
    if (!smsPhone) {
      setError('Please enter a phone number first')
      return
    }

    setTestingSms(true)
    setError(null)
    setSuccess(null)

    const result = await testSmsNotification(smsPhone)

    setTestingSms(false)

    if (result.error) {
      setError(result.error)
    } else {
      setSuccess('Test SMS sent! Check your phone.')
    }
  }

  return (
    <div className="space-y-6">
      {/* Status messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-2 text-red-700">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-2 text-green-700">
          <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
          {success}
        </div>
      )}

      {/* Push Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Push Notifications
          </CardTitle>
          <CardDescription>
            Receive instant notifications in your browser when new cases match your profile.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!onesignalConfigured ? (
            <div className="text-sm text-amber-600 bg-amber-50 p-3 rounded-lg">
              Push notifications are not configured for this environment.
            </div>
          ) : pushStatus === 'blocked' ? (
            <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
              Push notifications are blocked in your browser. Please update your browser settings
              to enable them.
            </div>
          ) : pushStatus === 'enabled' ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm text-green-600">
                <CheckCircle2 className="h-4 w-4" />
                Push notifications are enabled
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="push-enabled"
                  checked={pushEnabled}
                  onCheckedChange={(checked) => setPushEnabled(checked as boolean)}
                />
                <Label htmlFor="push-enabled">Receive push notifications</Label>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleTestPush}
                disabled={testingPush || !pushEnabled}
              >
                {testingPush ? 'Sending...' : 'Send Test Notification'}
              </Button>
            </div>
          ) : (
            <Button onClick={handleEnablePush}>Enable Push Notifications</Button>
          )}
        </CardContent>
      </Card>

      {/* SMS Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            SMS Notifications
          </CardTitle>
          <CardDescription>
            Receive SMS alerts for urgent live-tier case matches (requires phone verification).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!twilioConfigured ? (
            <div className="text-sm text-amber-600 bg-amber-50 p-3 rounded-lg">
              SMS notifications are not configured for this environment.
            </div>
          ) : (
            <>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="sms-enabled"
                  checked={smsEnabled}
                  onCheckedChange={(checked) => setSmsEnabled(checked as boolean)}
                />
                <Label htmlFor="sms-enabled">Enable SMS notifications</Label>
              </div>

              {smsEnabled && (
                <div className="space-y-4 pl-6">
                  <div className="space-y-2">
                    <Label htmlFor="sms-phone">Phone Number</Label>
                    <Input
                      id="sms-phone"
                      type="tel"
                      placeholder="+1 (555) 123-4567"
                      value={smsPhone}
                      onChange={(e) => setSmsPhone(e.target.value)}
                    />
                    <p className="text-xs text-gray-500">
                      Enter your phone number with country code
                    </p>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleTestSms}
                    disabled={testingSms || !smsPhone}
                  >
                    {testingSms ? 'Sending...' : 'Send Test SMS'}
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Email Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Email Notifications
          </CardTitle>
          <CardDescription>
            Receive email notifications for case updates and matches.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="email-enabled"
              checked={emailEnabled}
              onCheckedChange={(checked) => setEmailEnabled(checked as boolean)}
            />
            <Label htmlFor="email-enabled">Enable email notifications</Label>
          </div>
        </CardContent>
      </Card>

      {/* Notification Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Notification Preferences</CardTitle>
          <CardDescription>Choose which events trigger notifications.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="notify-new"
              checked={notifyNewMatches}
              onCheckedChange={(checked) => setNotifyNewMatches(checked as boolean)}
            />
            <Label htmlFor="notify-new">New case matches</Label>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="notify-live"
              checked={notifyLiveMatches}
              onCheckedChange={(checked) => setNotifyLiveMatches(checked as boolean)}
            />
            <Label htmlFor="notify-live">Live-tier case matches (high priority)</Label>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="notify-updates"
              checked={notifyCaseUpdates}
              onCheckedChange={(checked) => setNotifyCaseUpdates(checked as boolean)}
            />
            <Label htmlFor="notify-updates">Case status updates</Label>
          </div>
        </CardContent>
      </Card>

      {/* Quiet Hours */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Quiet Hours
          </CardTitle>
          <CardDescription>
            Set times when you do not want to receive notifications.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="quiet-hours"
              checked={quietHoursEnabled}
              onCheckedChange={(checked) => setQuietHoursEnabled(checked as boolean)}
            />
            <Label htmlFor="quiet-hours">Enable quiet hours</Label>
          </div>

          {quietHoursEnabled && (
            <div className="flex items-center gap-4 pl-6">
              <div className="space-y-2">
                <Label htmlFor="quiet-start">Start Time</Label>
                <Input
                  id="quiet-start"
                  type="time"
                  value={quietHoursStart}
                  onChange={(e) => setQuietHoursStart(e.target.value)}
                  className="w-32"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quiet-end">End Time</Label>
                <Input
                  id="quiet-end"
                  type="time"
                  value={quietHoursEnd}
                  onChange={(e) => setQuietHoursEnd(e.target.value)}
                  className="w-32"
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Save button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>
    </div>
  )
}

// Lazy load OneSignal SDK
async function loadOneSignal() {
  if (typeof window === 'undefined') {
    throw new Error('OneSignal can only be loaded in browser')
  }

  // Check if already loaded
  if ((window as any).OneSignalDeferred) {
    await (window as any).OneSignalDeferred
    return (window as any).OneSignal
  }

  // Load the SDK
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js'
    script.defer = true
    script.onload = () => {
      ;(window as any).OneSignalDeferred = (window as any).OneSignalDeferred || []
      resolve((window as any).OneSignal)
    }
    script.onerror = reject
    document.head.appendChild(script)
  })
}
