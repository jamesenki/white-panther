import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native'
import { useAuth } from '@/contexts/AuthContext'
import { updateProfile } from '@/api/profile'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { ProfileStackParamList } from '@/navigation/types'

type Props = NativeStackScreenProps<ProfileStackParamList, 'TierSelection'>

type Tier = 'standard' | 'premium'

interface TierOption {
  id: Tier
  name: string
  price: string
  description: string
  features: string[]
  highlight?: boolean
}

const TIER_OPTIONS: TierOption[] = [
  {
    id: 'standard',
    name: 'Standard',
    price: 'Free',
    description: 'Essential protection for everyone',
    features: [
      'Evidence protection with attorney-client privilege',
      'Emergency contact notifications',
      'Async attorney response',
      'Chain of custody verification',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    price: '$9.99/month',
    description: 'Priority protection when you need it most',
    features: [
      'Everything in Standard, plus:',
      'Priority attorney matching',
      'Faster response times',
      'Go Live capability for real-time connection',
      'Premium support',
    ],
    highlight: true,
  },
]

export function TierSelectionScreen({ navigation }: Props) {
  const { user: authUser } = useAuth()
  const [selectedTier, setSelectedTier] = useState<Tier>('standard')
  const [saving, setSaving] = useState(false)

  const handleComplete = async () => {
    if (!authUser?.id) {
      Alert.alert('Error', 'Not authenticated')
      return
    }

    setSaving(true)

    try {
      await updateProfile(authUser.id, { tier: selectedTier })

      // Profile is now complete - navigation will handle showing main app
      // The RootNavigator will detect profile completion and switch to MainNavigator
      // For now, we need to force a refresh somehow
      // We'll rely on the parent navigator to handle this transition

      // Navigate back to trigger re-evaluation of profile completion
      navigation.getParent()?.reset({
        index: 0,
        routes: [{ name: 'Main' }],
      })
    } catch (error) {
      console.error('Failed to save tier:', error)
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'Failed to save tier selection'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Choose Your Plan</Text>
      <Text style={styles.subtitle}>
        Select the protection level that works best for you. You can change this
        later in settings.
      </Text>

      <View style={styles.tiersContainer}>
        {TIER_OPTIONS.map((option) => (
          <TouchableOpacity
            key={option.id}
            style={[
              styles.tierCard,
              selectedTier === option.id && styles.tierCardSelected,
              option.highlight && styles.tierCardHighlight,
            ]}
            onPress={() => setSelectedTier(option.id)}
            activeOpacity={0.8}
          >
            {option.highlight && (
              <View style={styles.recommendedBadge}>
                <Text style={styles.recommendedText}>Recommended</Text>
              </View>
            )}

            <View style={styles.tierHeader}>
              <Text style={styles.tierName}>{option.name}</Text>
              <Text style={styles.tierPrice}>{option.price}</Text>
            </View>

            <Text style={styles.tierDescription}>{option.description}</Text>

            <View style={styles.featuresContainer}>
              {option.features.map((feature, index) => (
                <View key={index} style={styles.featureRow}>
                  <Text style={styles.featureCheckmark}>&#10003;</Text>
                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>

            <View
              style={[
                styles.radioContainer,
                selectedTier === option.id && styles.radioContainerSelected,
              ]}
            >
              {selectedTier === option.id && <View style={styles.radioInner} />}
            </View>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.completeButton, saving && styles.completeButtonDisabled]}
        onPress={handleComplete}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.completeButtonText}>Complete Setup</Text>
        )}
      </TouchableOpacity>

      <Text style={styles.disclaimer}>
        {selectedTier === 'premium'
          ? 'You can cancel anytime. Subscription managed through App Store.'
          : 'You can upgrade to Premium anytime in settings.'}
      </Text>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    padding: 20,
    paddingTop: 60,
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
    marginBottom: 32,
    lineHeight: 22,
  },
  tiersContainer: {
    gap: 16,
    marginBottom: 24,
  },
  tierCard: {
    borderWidth: 2,
    borderColor: '#eee',
    borderRadius: 16,
    padding: 20,
    position: 'relative',
  },
  tierCardSelected: {
    borderColor: '#000',
  },
  tierCardHighlight: {
    borderColor: '#007aff',
  },
  recommendedBadge: {
    position: 'absolute',
    top: -12,
    right: 16,
    backgroundColor: '#007aff',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  recommendedText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  tierHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  tierName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  tierPrice: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  tierDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  featuresContainer: {
    gap: 8,
    marginBottom: 16,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  featureCheckmark: {
    fontSize: 14,
    color: '#34c759',
    marginRight: 8,
    marginTop: 1,
  },
  featureText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  radioContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ddd',
    position: 'absolute',
    top: 20,
    right: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioContainerSelected: {
    borderColor: '#000',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#000',
  },
  completeButton: {
    height: 56,
    backgroundColor: '#000',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  completeButtonDisabled: {
    backgroundColor: '#999',
  },
  completeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  disclaimer: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 40,
  },
})
