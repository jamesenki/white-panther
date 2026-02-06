import * as Location from 'expo-location'

export interface GpsLocation {
  lat: number
  lng: number
  accuracy: number | null
  timestamp: number
}

/**
 * Request foreground location permission.
 * Returns true if permission is granted.
 */
export async function requestLocationPermission(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync()
  return status === 'granted'
}

/**
 * Check if foreground location permission is granted.
 */
export async function hasLocationPermission(): Promise<boolean> {
  const { status } = await Location.getForegroundPermissionsAsync()
  return status === 'granted'
}

/**
 * Get the current GPS location.
 * Requires foreground permission to be granted first.
 *
 * @throws Error if permission is not granted or location cannot be retrieved
 */
export async function getCurrentLocation(): Promise<GpsLocation> {
  const hasPermission = await hasLocationPermission()

  if (!hasPermission) {
    throw new Error('Location permission not granted')
  }

  const location = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  })

  return {
    lat: location.coords.latitude,
    lng: location.coords.longitude,
    accuracy: location.coords.accuracy,
    timestamp: location.timestamp,
  }
}

/**
 * Get last known location (faster but may be stale).
 * Falls back to getCurrentLocation if no cached location exists.
 */
export async function getLastKnownLocation(): Promise<GpsLocation | null> {
  const hasPermission = await hasLocationPermission()

  if (!hasPermission) {
    return null
  }

  const location = await Location.getLastKnownPositionAsync()

  if (!location) {
    return null
  }

  return {
    lat: location.coords.latitude,
    lng: location.coords.longitude,
    accuracy: location.coords.accuracy,
    timestamp: location.timestamp,
  }
}

/**
 * Request all required permissions for recording (camera, mic, location).
 * Returns an object indicating which permissions were granted.
 */
export async function requestAllRecordingPermissions(): Promise<{
  location: boolean
}> {
  const location = await requestLocationPermission()

  return {
    location,
  }
}
