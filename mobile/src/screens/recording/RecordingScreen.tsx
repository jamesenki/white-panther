import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Linking,
  ActivityIndicator,
  Platform,
} from 'react-native'
import { Camera } from 'expo-camera'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { HomeStackParamList } from '@/navigation/types'
import { requestRecordingPermissions } from '@/services/RecordingService'

type RecordingScreenNavigationProp = NativeStackNavigationProp<
  HomeStackParamList,
  'Recording'
>

// Cross-platform alert
const showAlert = (title: string, message: string, onOk?: () => void) => {
  if (Platform.OS === 'web') {
    if (onOk) {
      const result = window.confirm(`${title}\n\n${message}`)
      if (result) onOk()
    } else {
      window.alert(`${title}\n\n${message}`)
    }
  } else {
    if (onOk) {
      Alert.alert(title, message, [{ text: 'OK', onPress: onOk }])
    } else {
      Alert.alert(title, message)
    }
  }
}

// Web-specific permission check
const checkWebPermissions = async (): Promise<boolean> => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
    // Stop the stream immediately - we just wanted to check/request permission
    stream.getTracks().forEach(track => track.stop())
    return true
  } catch (err) {
    console.log('Web permission denied or error:', err)
    return false
  }
}

export function RecordingScreen() {
  const navigation = useNavigation<RecordingScreenNavigationProp>()
  const [hasPermission, setHasPermission] = useState<boolean | null>(null)
  const [isRequestingPermission, setIsRequestingPermission] = useState(false)

  useEffect(() => {
    checkPermissions()
  }, [])

  const checkPermissions = async () => {
    if (Platform.OS === 'web') {
      // On web, we can't check permissions without requesting them
      // So we'll start with null and let the user click to request
      setHasPermission(null)
      // Try to check if we already have permission
      try {
        const permissionStatus = await navigator.permissions.query({ name: 'camera' as PermissionName })
        if (permissionStatus.state === 'granted') {
          setHasPermission(true)
        } else if (permissionStatus.state === 'denied') {
          setHasPermission(false)
        }
        // If 'prompt', leave as null so user can request
      } catch {
        // permissions.query might not be supported, leave as null
      }
    } else {
      const [cameraStatus, micStatus] = await Promise.all([
        Camera.getCameraPermissionsAsync(),
        Camera.getMicrophonePermissionsAsync(),
      ])

      setHasPermission(
        cameraStatus.status === 'granted' && micStatus.status === 'granted'
      )
    }
  }

  const requestPermissions = async () => {
    setIsRequestingPermission(true)
    try {
      if (Platform.OS === 'web') {
        const granted = await checkWebPermissions()
        setHasPermission(granted)
        if (!granted) {
          showAlert(
            'Permissions Required',
            'Camera and microphone permissions are required to record evidence. Please allow access when prompted.'
          )
        }
      } else {
        const permissions = await requestRecordingPermissions()

        if (permissions.camera && permissions.microphone) {
          setHasPermission(true)
        } else {
          Alert.alert(
            'Permissions Required',
            'Camera and microphone permissions are required to record evidence. Please enable them in Settings.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Open Settings',
                onPress: () => Linking.openSettings(),
              },
            ]
          )
        }
      }
    } finally {
      setIsRequestingPermission(false)
    }
  }

  const handleStartRecording = () => {
    if (!hasPermission) {
      requestPermissions()
      return
    }

    navigation.navigate('RecordingActive')
  }

  // Web platform notice
  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionTitle}>Mobile App Required</Text>
          <Text style={styles.permissionText}>
            Video recording is only available on the iOS and Android mobile apps.
            {'\n\n'}
            Please download the White Panther app from the App Store or Google Play to use the recording feature.
          </Text>
          <View style={styles.webNoticeBox}>
            <Text style={styles.webNoticeText}>
              You can still view your cases and manage settings from the web.
            </Text>
          </View>
        </View>
      </View>
    )
  }

  // Permission denied state
  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionTitle}>Camera Access Needed</Text>
          <Text style={styles.permissionText}>
            To record evidence, White Panther needs access to your camera and
            microphone.
          </Text>
          <TouchableOpacity
            style={styles.permissionButton}
            onPress={requestPermissions}
            disabled={isRequestingPermission}
          >
            {isRequestingPermission ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.permissionButtonText}>Grant Permission</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.settingsLink}
            onPress={() => Linking.openSettings()}
          >
            <Text style={styles.settingsLinkText}>Open Settings</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  // Loading state
  if (hasPermission === null) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#ff3b30" />
      </View>
    )
  }

  // Main recording screen
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Emergency Recording</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.instructionText}>
          Tap the button below to start recording
        </Text>
        <Text style={styles.subText}>
          Your video will be immediately uploaded and protected
        </Text>

        <TouchableOpacity
          style={styles.recordButton}
          onPress={handleStartRecording}
          activeOpacity={0.7}
        >
          <View style={styles.recordButtonInner}>
            <Text style={styles.recordButtonText}>RECORD</Text>
          </View>
        </TouchableOpacity>

        <Text style={styles.infoText}>
          Recording will start immediately with audio and GPS location
        </Text>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Evidence is protected by attorney-client privilege upon upload
        </Text>
      </View>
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
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  instructionText: {
    fontSize: 18,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  subText: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginBottom: 60,
  },
  recordButton: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#ff3b30',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#ff3b30',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  recordButtonInner: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: '#ff3b30',
    borderWidth: 4,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  infoText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 40,
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  footerText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  permissionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    marginBottom: 32,
  },
  permissionButton: {
    backgroundColor: '#ff3b30',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 8,
    minWidth: 200,
    alignItems: 'center',
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  settingsLink: {
    marginTop: 16,
    padding: 8,
  },
  settingsLinkText: {
    color: '#888',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  webNoticeBox: {
    marginTop: 32,
    padding: 16,
    backgroundColor: '#1c1c1e',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  webNoticeText: {
    fontSize: 14,
    color: '#aaa',
    textAlign: 'center',
    lineHeight: 20,
  },
})
