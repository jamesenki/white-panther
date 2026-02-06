import React, { useState, useEffect, useCallback } from 'react'
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native'
import { useNavigation, useFocusEffect } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { CasesStackParamList } from '@/navigation/types'
import { getCases, CaseWithAttorney } from '@/api/cases'
import { CaseStatusBadge } from '@/components/CaseStatusBadge'

type CaseListScreenNavigationProp = NativeStackNavigationProp<
  CasesStackParamList,
  'CaseList'
>

export function CaseListScreen() {
  const navigation = useNavigation<CaseListScreenNavigationProp>()
  const [cases, setCases] = useState<CaseWithAttorney[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadCases = useCallback(async () => {
    try {
      setError(null)
      const data = await getCases()
      setCases(data)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load cases'
      setError(message)
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  // Load cases when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadCases()
    }, [loadCases])
  )

  const handleRefresh = () => {
    setIsRefreshing(true)
    loadCases()
  }

  const handleCasePress = (caseId: string) => {
    navigation.navigate('CaseDetail', { caseId })
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Unknown date'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  const renderCaseItem = ({ item }: { item: CaseWithAttorney }) => {
    return (
      <TouchableOpacity
        style={styles.caseItem}
        onPress={() => handleCasePress(item.id)}
        activeOpacity={0.7}
      >
        <View style={styles.caseItemContent}>
          <View style={styles.caseItemHeader}>
            <Text style={styles.caseDate}>
              {formatDate(item.incident_timestamp || item.created_at)}
            </Text>
            <CaseStatusBadge status={item.status} size="small" />
          </View>

          {item.incident_type && (
            <Text style={styles.caseType}>
              {item.incident_type.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
            </Text>
          )}

          {item.attorney && (
            <Text style={styles.attorneyName}>
              Attorney: {item.attorney.full_name || 'Assigned'}
            </Text>
          )}
        </View>

        <View style={styles.chevron}>
          <Text style={styles.chevronText}>{">"}</Text>
        </View>
      </TouchableOpacity>
    )
  }

  const renderEmptyState = () => {
    if (isLoading) return null

    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyStateTitle}>No Cases Yet</Text>
        <Text style={styles.emptyStateText}>
          Your recordings will appear here. Tap the Record button to get started.
        </Text>
      </View>
    )
  }

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#ff3b30" />
      </View>
    )
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadCases}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Your Cases</Text>
      </View>

      <FlatList
        data={cases}
        renderItem={renderCaseItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          cases.length === 0 && styles.listContentEmpty,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#ff3b30"
          />
        }
        ListEmptyComponent={renderEmptyState}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  listContent: {
    padding: 16,
  },
  listContentEmpty: {
    flex: 1,
    justifyContent: 'center',
  },
  caseItem: {
    backgroundColor: '#1c1c1e',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  caseItemContent: {
    flex: 1,
  },
  caseItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  caseDate: {
    fontSize: 14,
    color: '#888',
  },
  caseType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginTop: 4,
  },
  attorneyName: {
    fontSize: 14,
    color: '#4cd964',
    marginTop: 4,
  },
  chevron: {
    marginLeft: 12,
  },
  chevronText: {
    fontSize: 20,
    color: '#666',
  },
  separator: {
    height: 12,
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  errorText: {
    fontSize: 16,
    color: '#ff3b30',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#ff3b30',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
})
