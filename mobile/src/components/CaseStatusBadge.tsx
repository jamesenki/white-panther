import React from 'react'
import { View, Text, StyleSheet, Animated } from 'react-native'
import type { CaseStatus } from '@/types/database'

interface CaseStatusBadgeProps {
  status: CaseStatus
  size?: 'small' | 'medium' | 'large'
}

const statusConfig: Record<
  CaseStatus,
  { label: string; backgroundColor: string; textColor: string; pulse?: boolean }
> = {
  pending: {
    label: 'Pending',
    backgroundColor: '#e0e0e0',
    textColor: '#666',
  },
  matched: {
    label: 'Attorney Matched',
    backgroundColor: '#007aff',
    textColor: '#fff',
  },
  accepted: {
    label: 'Attorney Accepted',
    backgroundColor: '#4cd964',
    textColor: '#fff',
  },
  live: {
    label: 'Live Session',
    backgroundColor: '#4cd964',
    textColor: '#fff',
    pulse: true,
  },
  resolved: {
    label: 'Resolved',
    backgroundColor: '#8e8e93',
    textColor: '#fff',
  },
  closed: {
    label: 'Closed',
    backgroundColor: '#8e8e93',
    textColor: '#fff',
  },
  rejected: {
    label: 'Finding Attorney',
    backgroundColor: '#ff9500',
    textColor: '#fff',
  },
}

export function CaseStatusBadge({ status, size = 'medium' }: CaseStatusBadgeProps) {
  const config = statusConfig[status]

  const sizeStyles = {
    small: {
      paddingHorizontal: 8,
      paddingVertical: 2,
      fontSize: 10,
    },
    medium: {
      paddingHorizontal: 12,
      paddingVertical: 4,
      fontSize: 12,
    },
    large: {
      paddingHorizontal: 16,
      paddingVertical: 6,
      fontSize: 14,
    },
  }

  const currentSize = sizeStyles[size]

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: config.backgroundColor,
          paddingHorizontal: currentSize.paddingHorizontal,
          paddingVertical: currentSize.paddingVertical,
        },
      ]}
    >
      {config.pulse && <View style={styles.pulseDot} />}
      <Text
        style={[
          styles.text,
          { color: config.textColor, fontSize: currentSize.fontSize },
        ]}
      >
        {config.label}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 100,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#fff',
    marginRight: 6,
    opacity: 0.8,
  },
  text: {
    fontWeight: '600',
  },
})
