import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import type {
  MainTabParamList,
  HomeStackParamList,
  CasesStackParamList,
  SettingsStackParamList,
} from './types'
import { RecordingScreen } from '@/screens/recording/RecordingScreen'
import { RecordingActiveScreen } from '@/screens/recording/RecordingActiveScreen'
import { CaseListScreen } from '@/screens/cases/CaseListScreen'
import { CaseDetailScreen } from '@/screens/cases/CaseDetailScreen'

const Tab = createBottomTabNavigator<MainTabParamList>()
const HomeStack = createNativeStackNavigator<HomeStackParamList>()
const CasesStack = createNativeStackNavigator<CasesStackParamList>()
const SettingsStack = createNativeStackNavigator<SettingsStackParamList>()

// Placeholder Settings Screen
function SettingsScreen() {
  return (
    <View style={styles.settingsContainer}>
      <Text style={styles.settingsTitle}>Settings</Text>
      <Text style={styles.settingsText}>Coming soon...</Text>
    </View>
  )
}

// Tab icon components
function RecordIcon({ focused }: { focused: boolean }) {
  return (
    <View style={[styles.iconContainer, focused && styles.iconContainerFocused]}>
      <View style={[styles.recordIcon, focused && styles.recordIconFocused]} />
    </View>
  )
}

function ListIcon({ focused }: { focused: boolean }) {
  return (
    <View style={styles.iconContainer}>
      <View style={styles.listIcon}>
        <View style={[styles.listLine, focused && styles.listLineFocused]} />
        <View style={[styles.listLine, focused && styles.listLineFocused]} />
        <View style={[styles.listLine, focused && styles.listLineFocused]} />
      </View>
    </View>
  )
}

function GearIcon({ focused }: { focused: boolean }) {
  return (
    <View style={styles.iconContainer}>
      <View style={[styles.gearIcon, focused && styles.gearIconFocused]}>
        <Text style={[styles.gearText, focused && styles.gearTextFocused]}>G</Text>
      </View>
    </View>
  )
}

// Home/Recording Stack Navigator
function HomeStackNavigator() {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen name="Recording" component={RecordingScreen} />
      <HomeStack.Screen name="RecordingActive" component={RecordingActiveScreen} />
      <HomeStack.Screen name="CaseDetail" component={CaseDetailScreen} />
    </HomeStack.Navigator>
  )
}

// Cases Stack Navigator
function CasesStackNavigator() {
  return (
    <CasesStack.Navigator screenOptions={{ headerShown: false }}>
      <CasesStack.Screen name="CaseList" component={CaseListScreen} />
      <CasesStack.Screen name="CaseDetail" component={CaseDetailScreen} />
    </CasesStack.Navigator>
  )
}

// Settings Stack Navigator
function SettingsStackNavigator() {
  return (
    <SettingsStack.Navigator screenOptions={{ headerShown: false }}>
      <SettingsStack.Screen name="Settings" component={SettingsScreen} />
    </SettingsStack.Navigator>
  )
}

// Main Tab Navigator
export function MainNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: '#ff3b30',
        tabBarInactiveTintColor: '#666',
        tabBarLabelStyle: styles.tabBarLabel,
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeStackNavigator}
        options={{
          tabBarLabel: 'Record',
          tabBarIcon: ({ focused }) => <RecordIcon focused={focused} />,
        }}
      />
      <Tab.Screen
        name="CasesTab"
        component={CasesStackNavigator}
        options={{
          tabBarLabel: 'Cases',
          tabBarIcon: ({ focused }) => <ListIcon focused={focused} />,
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsStackNavigator}
        options={{
          tabBarLabel: 'Settings',
          tabBarIcon: ({ focused }) => <GearIcon focused={focused} />,
        }}
      />
    </Tab.Navigator>
  )
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#1c1c1e',
    borderTopColor: '#2c2c2e',
    paddingBottom: 8,
    paddingTop: 8,
    height: 90,
  },
  tabBarLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  iconContainer: {
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainerFocused: {},
  recordIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#666',
    borderWidth: 3,
    borderColor: '#666',
  },
  recordIconFocused: {
    backgroundColor: '#ff3b30',
    borderColor: '#ff3b30',
  },
  listIcon: {
    justifyContent: 'space-between',
    height: 18,
  },
  listLine: {
    width: 20,
    height: 3,
    backgroundColor: '#666',
    borderRadius: 1.5,
    marginVertical: 1.5,
  },
  listLineFocused: {
    backgroundColor: '#ff3b30',
  },
  gearIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#666',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gearIconFocused: {
    borderColor: '#ff3b30',
  },
  gearText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#666',
  },
  gearTextFocused: {
    color: '#ff3b30',
  },
  settingsContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  settingsTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  settingsText: {
    fontSize: 16,
    color: '#888',
  },
})
