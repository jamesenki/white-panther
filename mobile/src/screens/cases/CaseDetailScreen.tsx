import React, { useState, useEffect, useCallback } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { useRoute, useNavigation } from '@react-navigation/native'
import type { RouteProp } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { CasesStackParamList } from '@/navigation/types'
import { getCase, subscribeToCaseUpdates, CaseWithFullInfo } from '@/api/cases'
import { CaseStatusBadge } from '@/components/CaseStatusBadge'

type CaseDetailScreenRouteProp = RouteProp<CasesStackParamList, 'CaseDetail'>
type CaseDetailScreenNavigationProp = NativeStackNavigationProp<
  CasesStackParamList,
  'CaseDetail'
>

export function CaseDetailScreen() {
  const route = useRoute<CaseDetailScreenRouteProp>()
  const navigation = useNavigation<CaseDetailScreenNavigationProp>()
  const { caseId } = route.params

  const [caseData, setCaseData] = useState<CaseWithFullInfo | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadCase = useCallback(async () => {
    try {
      setError(null)
      const data = await getCase(caseId)
      setCaseData(data)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load case'
      setError(message)
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [caseId])

  useEffect(() => {
    loadCase()

    // Subscribe to real-time updates
    const unsubscribe = subscribeToCaseUpdates(caseId, (updatedCase) => {
      setCaseData((prev) => (prev ? { ...prev, ...updatedCase } : null))
    })

    return () => {
      unsubscribe()
    }
  }, [caseId, loadCase])

  const handleRefresh = () => {
    setIsRefreshing(true)
    loadCase()
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Unknown'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const formatTime = (dateString: string | null) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return 'Unknown'
    return `${formatDate(dateString)} at ${formatTime(dateString)}`
  }

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#ff3b30" />
      </View>
    )
  }

  if (error || !caseData) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error || 'Case not found'}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadCase}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.backLink}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backLinkText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    )
  }

  const hasAttorney = caseData.attorney !== null
  const isAccepted = ['accepted', 'live', 'resolved'].includes(caseData.status)

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>{"< Back"}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Case Details</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#ff3b30"
          />
        }
      >
        {/* Status Section */}
        <View style={styles.section}>
          <View style={styles.statusRow}>
            <CaseStatusBadge status={caseData.status} size="large" />
          </View>

          {caseData.status === 'pending' && (
            <Text style={styles.statusDescription}>
              Searching for an available attorney...
            </Text>
          )}
        </View>

        {/* Attorney Section (USR-06: Attorney Match Confirmation) */}
        {hasAttorney && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Attorney</Text>
            <View style={styles.attorneyCard}>
              <View style={styles.attorneyInfo}>
                <Text style={styles.attorneyName}>
                  {caseData.attorney?.full_name || 'Attorney Assigned'}
                </Text>
                {caseData.attorney?.specializations &&
                  caseData.attorney.specializations.length > 0 && (
                    <Text style={styles.attorneySpecializations}>
                      {caseData.attorney.specializations.join(' | ')}
                    </Text>
                  )}
              </View>

              {isAccepted && (
                <View style={styles.acceptedBadge}>
                  <Text style={styles.acceptedText}>Accepted</Text>
                </View>
              )}
            </View>

            {caseData.matched_at && (
              <Text style={styles.matchedInfo}>
                Matched: {formatDateTime(caseData.matched_at)}
              </Text>
            )}

            {caseData.accepted_at && (
              <Text style={styles.acceptedInfo}>
                Your attorney has accepted your case on{' '}
                {formatDateTime(caseData.accepted_at)}
              </Text>
            )}
          </View>
        )}

        {/* Case Info Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Incident Details</Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Date</Text>
            <Text style={styles.infoValue}>
              {formatDate(caseData.incident_timestamp || caseData.created_at)}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Time</Text>
            <Text style={styles.infoValue}>
              {formatTime(caseData.incident_timestamp || caseData.created_at)}
            </Text>
          </View>

          {caseData.incident_type && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Type</Text>
              <Text style={styles.infoValue}>
                {caseData.incident_type
                  .replace(/_/g, ' ')
                  .replace(/\b\w/g, (l) => l.toUpperCase())}
              </Text>
            </View>
          )}

          {caseData.incident_location_address && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Location</Text>
              <Text style={styles.infoValue}>
                {caseData.incident_location_address}
              </Text>
            </View>
          )}
        </View>

        {/* Evidence Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Evidence</Text>

          {caseData.evidence.length === 0 ? (
            <Text style={styles.noEvidence}>No evidence uploaded yet</Text>
          ) : (
            caseData.evidence.map((evidence) => (
              <View key={evidence.id} style={styles.evidenceItem}>
                <View style={styles.evidenceIcon}>
                  <Text style={styles.evidenceIconText}>
                    {evidence.type === 'video' ? 'VID' : evidence.type.toUpperCase().substring(0, 3)}
                  </Text>
                </View>
                <View style={styles.evidenceInfo}>
                  <Text style={styles.evidenceType}>
                    {evidence.type.charAt(0).toUpperCase() + evidence.type.slice(1)}
                  </Text>
                  <Text style={styles.evidenceStatus}>
                    Status:{' '}
                    {evidence.upload_status === 'ready'
                      ? 'Ready'
                      : evidence.upload_status === 'uploading'
                      ? 'Uploading...'
                      : evidence.upload_status}
                  </Text>
                  {evidence.duration_seconds && (
                    <Text style={styles.evidenceDuration}>
                      Duration:{' '}
                      {Math.floor(evidence.duration_seconds / 60)}:
                      {String(evidence.duration_seconds % 60).padStart(2, '0')}
                    </Text>
                  )}
                </View>
                {evidence.privilege_confirmed_at && (
                  <View style={styles.privilegeBadge}>
                    <Text style={styles.privilegeText}>Protected</Text>
                  </View>
                )}
              </View>
            ))
          )}
        </View>

        {/* Timeline Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Timeline</Text>

          <View style={styles.timeline}>
            <View style={styles.timelineItem}>
              <View style={[styles.timelineDot, styles.timelineDotActive]} />
              <View style={styles.timelineContent}>
                <Text style={styles.timelineLabel}>Created</Text>
                <Text style={styles.timelineValue}>
                  {formatDateTime(caseData.created_at)}
                </Text>
              </View>
            </View>

            {caseData.matched_at && (
              <View style={styles.timelineItem}>
                <View style={[styles.timelineDot, styles.timelineDotActive]} />
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineLabel}>Attorney Matched</Text>
                  <Text style={styles.timelineValue}>
                    {formatDateTime(caseData.matched_at)}
                  </Text>
                </View>
              </View>
            )}

            {caseData.accepted_at && (
              <View style={styles.timelineItem}>
                <View style={[styles.timelineDot, styles.timelineDotActive]} />
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineLabel}>Attorney Accepted</Text>
                  <Text style={styles.timelineValue}>
                    {formatDateTime(caseData.accepted_at)}
                  </Text>
                </View>
              </View>
            )}

            {caseData.resolved_at && (
              <View style={styles.timelineItem}>
                <View style={[styles.timelineDot, styles.timelineDotActive]} />
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineLabel}>Resolved</Text>
                  <Text style={styles.timelineValue}>
                    {formatDateTime(caseData.resolved_at)}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Case ID for reference */}
        <View style={styles.caseIdSection}>
          <Text style={styles.caseIdLabel}>Case ID</Text>
          <Text style={styles.caseIdValue}>{caseData.id}</Text>
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  backButton: {
    padding: 4,
  },
  backButtonText: {
    fontSize: 16,
    color: '#ff3b30',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
  },
  headerSpacer: {
    width: 60,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  section: {
    backgroundColor: '#1c1c1e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#888',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  statusDescription: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginTop: 12,
  },
  attorneyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2c2c2e',
    borderRadius: 8,
    padding: 12,
  },
  attorneyInfo: {
    flex: 1,
  },
  attorneyName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  attorneySpecializations: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  },
  acceptedBadge: {
    backgroundColor: '#4cd964',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  acceptedText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
  },
  matchedInfo: {
    fontSize: 12,
    color: '#888',
    marginTop: 8,
  },
  acceptedInfo: {
    fontSize: 14,
    color: '#4cd964',
    marginTop: 8,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#2c2c2e',
  },
  infoLabel: {
    fontSize: 14,
    color: '#888',
  },
  infoValue: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '500',
  },
  noEvidence: {
    fontSize: 14,
    color: '#888',
    fontStyle: 'italic',
  },
  evidenceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2c2c2e',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  evidenceIcon: {
    width: 40,
    height: 40,
    borderRadius: 4,
    backgroundColor: '#3c3c3e',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  evidenceIconText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#888',
  },
  evidenceInfo: {
    flex: 1,
  },
  evidenceType: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  evidenceStatus: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  evidenceDuration: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  privilegeBadge: {
    backgroundColor: '#4cd96433',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  privilegeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#4cd964',
  },
  timeline: {
    paddingLeft: 8,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#3c3c3e',
    marginRight: 12,
    marginTop: 4,
  },
  timelineDotActive: {
    backgroundColor: '#4cd964',
  },
  timelineContent: {
    flex: 1,
  },
  timelineLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  timelineValue: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  caseIdSection: {
    alignItems: 'center',
    paddingTop: 16,
  },
  caseIdLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  caseIdValue: {
    fontSize: 11,
    color: '#444',
    fontFamily: 'Courier',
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
    marginBottom: 12,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  backLink: {
    padding: 8,
  },
  backLinkText: {
    fontSize: 16,
    color: '#888',
  },
})
