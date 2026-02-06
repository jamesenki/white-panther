import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  BackHandler,
} from 'react-native'
import { CameraView, CameraType } from 'expo-camera'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { HomeStackParamList } from '@/navigation/types'
import {
  setCameraRef,
  startRecording,
  stopRecording,
  cancelRecording,
  subscribeToRecordingState,
  formatDuration,
  RecordingState,
} from '@/services/RecordingService'
import { notifyEmergencyContacts } from '@/services/NotificationService'

type RecordingActiveScreenNavigationProp = NativeStackNavigationProp<
  HomeStackParamList,
  'RecordingActive'
>

type ScreenState = 'initializing' | 'recording' | 'stopping' | 'complete' | 'error'

export function RecordingActiveScreen() {
  const navigation = useNavigation<RecordingActiveScreenNavigationProp>()
  const cameraRef = useRef<CameraView>(null)

  const [screenState, setScreenState] = useState<ScreenState>('initializing')
  const [recordingState, setRecordingState] = useState<RecordingState>({
    isRecording: false,
    isPaused: false,
    duration: 0,
    uploadProgress: 0,
    caseId: null,
    evidenceId: null,
    error: null,
  })
  const [caseId, setCaseId] = useState<string | null>(null)
  const [evidenceId, setEvidenceId] = useState<string | null>(null)
  const [facing] = useState<CameraType>('back')

  // Subscribe to recording state changes
  useEffect(() => {
    const unsubscribe = subscribeToRecordingState(setRecordingState)
    return unsubscribe
  }, [])

  // Set camera ref when component mounts
  useEffect(() => {
    if (cameraRef.current) {
      setCameraRef(cameraRef.current)
    }
  }, [cameraRef.current])

  // Prevent back button while recording
  useEffect(() => {
    const handleBackPress = () => {
      if (screenState === 'recording') {
        Alert.alert(
          'Recording in Progress',
          'Are you sure you want to stop and discard the recording?',
          [
            { text: 'Continue Recording', style: 'cancel' },
            {
              text: 'Discard',
              style: 'destructive',
              onPress: handleCancel,
            },
          ]
        )
        return true
      }
      return false
    }

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      handleBackPress
    )
    return () => subscription.remove()
  }, [screenState])

  // Start recording when camera is ready
  const handleCameraReady = useCallback(async () => {
    if (screenState !== 'initializing') return
    if (!cameraRef.current) return

    setCameraRef(cameraRef.current)

    try {
      const result = await startRecording()
      setCaseId(result.caseId)
      setScreenState('recording')

      // Notify emergency contacts in background (don't block recording)
      notifyEmergencyContacts(result.caseId).catch((err) => {
        console.error('Failed to notify emergency contacts:', err)
      })
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to start recording'
      Alert.alert('Recording Failed', message, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ])
      setScreenState('error')
    }
  }, [screenState, navigation])

  const handleStop = async () => {
    if (screenState !== 'recording') return

    setScreenState('stopping')

    try {
      const result = await stopRecording()
      setCaseId(result.caseId)
      setEvidenceId(result.evidenceId)
      setScreenState('complete')
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to stop recording'
      Alert.alert('Error', message)
      setScreenState('error')
    }
  }

  const handleCancel = async () => {
    await cancelRecording()
    navigation.goBack()
  }

  const handleViewCase = () => {
    if (caseId) {
      // Navigate to case detail in the Cases stack
      navigation.navigate('CaseDetail', { caseId })
    }
  }

  const handleDone = () => {
    navigation.goBack()
  }

  // Completion screen
  if (screenState === 'complete') {
    return (
      <View style={styles.completeContainer}>
        <View style={styles.completeContent}>
          <View style={styles.successIcon}>
            <Text style={styles.successIconText}>OK</Text>
          </View>

          <Text style={styles.completeTitle}>Recording Saved</Text>
          <Text style={styles.completeText}>
            Your evidence has been securely uploaded and is now protected by
            attorney-client privilege.
          </Text>

          {caseId && (
            <View style={styles.caseInfo}>
              <Text style={styles.caseLabel}>Case ID:</Text>
              <Text style={styles.caseValue}>
                {caseId.substring(0, 8)}...
              </Text>
            </View>
          )}

          <View style={styles.uploadStatus}>
            <Text style={styles.uploadStatusText}>
              Upload: {recordingState.uploadProgress}%
            </Text>
            {recordingState.uploadProgress < 100 && (
              <ActivityIndicator
                size="small"
                color="#4cd964"
                style={styles.uploadSpinner}
              />
            )}
          </View>
        </View>

        <View style={styles.completeButtons}>
          <TouchableOpacity
            style={styles.viewCaseButton}
            onPress={handleViewCase}
          >
            <Text style={styles.viewCaseButtonText}>View Case</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.doneButton} onPress={handleDone}>
            <Text style={styles.doneButtonText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  // Stopping screen
  if (screenState === 'stopping') {
    return (
      <View style={styles.stoppingContainer}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={styles.stoppingText}>Finishing upload...</Text>
        <Text style={styles.stoppingSubtext}>
          {recordingState.uploadProgress}% complete
        </Text>
      </View>
    )
  }

  // Recording or initializing screen
  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing={facing}
        mode="video"
        onCameraReady={handleCameraReady}
      >
        {/* Recording indicator */}
        <View style={styles.recordingIndicator}>
          <View
            style={[
              styles.recordingDot,
              screenState === 'recording' && styles.recordingDotActive,
            ]}
          />
          <Text style={styles.recordingText}>
            {screenState === 'initializing' ? 'Starting...' : 'REC'}
          </Text>
          {screenState === 'recording' && (
            <Text style={styles.durationText}>
              {formatDuration(recordingState.duration)}
            </Text>
          )}
        </View>

        {/* Upload progress */}
        {recordingState.uploadProgress > 0 && (
          <View style={styles.uploadIndicator}>
            <Text style={styles.uploadText}>
              Upload: {recordingState.uploadProgress}%
            </Text>
          </View>
        )}

        {/* Stop button */}
        <View style={styles.controls}>
          <TouchableOpacity
            style={[
              styles.stopButton,
              screenState !== 'recording' && styles.stopButtonDisabled,
            ]}
            onPress={handleStop}
            disabled={screenState !== 'recording'}
          >
            <View style={styles.stopButtonInner} />
          </TouchableOpacity>
          <Text style={styles.stopText}>
            {screenState === 'initializing' ? 'Preparing...' : 'Tap to Stop'}
          </Text>
        </View>
      </CameraView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'absolute',
    top: 60,
    left: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  recordingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#888',
    marginRight: 8,
  },
  recordingDotActive: {
    backgroundColor: '#ff3b30',
  },
  recordingText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  durationText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 12,
    fontVariant: ['tabular-nums'],
  },
  uploadIndicator: {
    position: 'absolute',
    top: 60,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  uploadText: {
    color: '#4cd964',
    fontSize: 12,
    fontWeight: '600',
  },
  controls: {
    position: 'absolute',
    bottom: 60,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  stopButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#fff',
  },
  stopButtonDisabled: {
    opacity: 0.5,
  },
  stopButtonInner: {
    width: 32,
    height: 32,
    backgroundColor: '#ff3b30',
    borderRadius: 4,
  },
  stopText: {
    color: '#fff',
    fontSize: 14,
    marginTop: 12,
  },
  stoppingContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stoppingText: {
    color: '#fff',
    fontSize: 18,
    marginTop: 20,
  },
  stoppingSubtext: {
    color: '#888',
    fontSize: 14,
    marginTop: 8,
  },
  completeContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  completeContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#4cd964',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  successIconText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  completeTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
  },
  completeText: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    marginBottom: 32,
  },
  caseInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  caseLabel: {
    fontSize: 14,
    color: '#888',
    marginRight: 8,
  },
  caseValue: {
    fontSize: 14,
    color: '#fff',
    fontFamily: 'Courier',
  },
  uploadStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  uploadStatusText: {
    fontSize: 14,
    color: '#4cd964',
  },
  uploadSpinner: {
    marginLeft: 8,
  },
  completeButtons: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  viewCaseButton: {
    backgroundColor: '#ff3b30',
    height: 56,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  viewCaseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  doneButton: {
    height: 56,
    borderWidth: 2,
    borderColor: '#333',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  doneButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
})
