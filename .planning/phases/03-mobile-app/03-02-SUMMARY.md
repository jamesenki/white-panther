---
phase: 03-mobile-app
plan: 02
subsystem: mobile-profile
tags: [react-native, expo, profile, emergency-contacts, tier-selection]

dependency-graph:
  requires: [03-01]
  provides: [profile-api, emergency-contacts-api, profile-setup-flow, tier-selection]
  affects: [03-03]

tech-stack:
  added: []
  patterns: [profile-completion-gate, modal-forms, flatlist-crud]

key-files:
  created:
    - mobile/src/api/profile.ts
    - mobile/src/api/emergencyContacts.ts
    - mobile/src/hooks/useProfile.ts
    - mobile/src/screens/profile/ProfileSetupScreen.tsx
    - mobile/src/screens/profile/EmergencyContactsScreen.tsx
    - mobile/src/screens/profile/TierSelectionScreen.tsx
    - mobile/src/components/EmergencyContactItem.tsx
    - mobile/src/components/AddContactModal.tsx
    - mobile/src/navigation/ProfileNavigator.tsx
  modified:
    - mobile/src/navigation/RootNavigator.tsx
    - mobile/src/navigation/types.ts
    - mobile/src/lib/hashUtils.ts

decisions:
  - id: profile-completion-gate
    choice: Require name + phone + tier + 1 contact for profile completion
    rationale: Ensures minimum viable data for emergency notifications and attorney matching
  - id: emergency-contact-limit
    choice: Maximum 5 emergency contacts per user
    rationale: Balances utility with notification load management
  - id: tier-options
    choice: Standard (free) and Premium ($9.99/month)
    rationale: Matches planned business model with freemium approach

metrics:
  duration: 14 min
  completed: 2026-02-06
---

# Phase 3 Plan 2: Profile Management with Emergency Contacts Summary

**One-liner:** Complete profile setup flow with name/language/concerns, emergency contacts CRUD (max 5), and Standard/Premium tier selection with navigation gating.

## What Was Done

### Task 1: Profile API Layer and Setup Screen (54bc613)
- Created `profile.ts` API with getProfile, createProfile, updateProfile, checkProfileComplete
- Created `useProfile` hook for caching and completion checking
- Created `ProfileSetupScreen` with:
  - Full name input (required, min 2 chars)
  - Phone display (read-only from auth)
  - Language preference (English/Spanish)
  - Primary concerns multi-select (Immigration, Police, Workplace, Protest, Other)
- Updated navigation types for ProfileStackParamList
- Fixed pre-existing TypeScript errors in hashUtils.ts (expo-file-system API changes)

### Task 2: Emergency Contacts Management (15fb5f1)
- Created `emergencyContacts.ts` API with:
  - getEmergencyContacts (ordered by priority)
  - addEmergencyContact (enforces 5 contact limit)
  - updateEmergencyContact
  - deleteEmergencyContact
  - getEmergencyContactCount (for completion check)
- Created `EmergencyContactItem` component with priority badge, edit/delete actions
- Created `AddContactModal` for add/edit with:
  - Name input (required)
  - Phone input with formatting (required)
  - Relationship picker (Family/Friend/Lawyer/Other)
- Created `EmergencyContactsScreen` with:
  - Contact counter (X/5)
  - FlatList with pull-to-refresh
  - Empty state messaging
  - Add button (disabled at limit)

### Task 3: Tier Selection and Navigation Wiring (a00ca8c)
- Created `TierSelectionScreen` with:
  - Standard tier (Free): Evidence protection, emergency notifications, async response
  - Premium tier ($9.99/mo): Priority matching, faster response, Go Live capability
  - Radio-style card selection
  - Recommended badge on Premium
- Created `ProfileNavigator` stack navigator (Setup -> Contacts -> Tier)
- Updated `RootNavigator` with profile completion check:
  - Checks name, phone, tier, and emergency contact count
  - Gates main app access until profile is complete
  - New users see profile flow, returning users go to main app

## Files Changed

| File | Action | Purpose |
|------|--------|---------|
| mobile/src/api/profile.ts | Created | Profile CRUD operations |
| mobile/src/api/emergencyContacts.ts | Created | Emergency contacts CRUD with limit |
| mobile/src/hooks/useProfile.ts | Created | Profile state management |
| mobile/src/screens/profile/ProfileSetupScreen.tsx | Created | Name, language, concerns form |
| mobile/src/screens/profile/EmergencyContactsScreen.tsx | Created | Contact list with add/edit/delete |
| mobile/src/screens/profile/TierSelectionScreen.tsx | Created | Standard/Premium tier selection |
| mobile/src/components/EmergencyContactItem.tsx | Created | Contact list item component |
| mobile/src/components/AddContactModal.tsx | Created | Add/edit contact modal |
| mobile/src/navigation/ProfileNavigator.tsx | Created | Profile setup stack navigator |
| mobile/src/navigation/RootNavigator.tsx | Modified | Profile completion gating |
| mobile/src/navigation/types.ts | Modified | Added ProfileStackParamList |
| mobile/src/lib/hashUtils.ts | Modified | Fixed expo-file-system API compatibility |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed expo-file-system API compatibility in hashUtils.ts**
- **Found during:** Task 1 TypeScript verification
- **Issue:** `getInfoAsync({ size: true })` and `FileSystem.EncodingType.Base64` no longer valid
- **Fix:** Changed to `getInfoAsync()` without options and `'base64'` string encoding
- **Files modified:** mobile/src/lib/hashUtils.ts
- **Commit:** 54bc613

**Note:** The linter also auto-fixed RecordingService.ts and UploadService.ts imports to use `expo-file-system/legacy`.

## Verification Results

1. `npx tsc --noEmit` - TypeScript compiles successfully
2. Profile setup flow implemented: name, language, concerns fields
3. Emergency contacts: add/edit/delete with 5 contact limit
4. Tier selection: Standard (free) and Premium ($9.99/mo)
5. Navigation gating: profile must be complete to access main app

## Success Criteria Met

- [x] USR-02: User can set profile (name, language, concerns)
- [x] USR-03: User can configure emergency contacts (up to 5)
- [x] USR-04: User can select service tier
- [x] Profile completion gate prevents access to main app until setup done

## Next Phase Readiness

**For 03-03 (Recording + Cases):**
- Profile APIs ready for recording context (user tier, emergency contacts)
- Emergency contact data available for notification trigger
- User tier accessible for feature gating (Go Live for Premium only)
- Navigation structure supports adding recording/cases tabs (MainNavigator already has tab structure)

**No blockers identified.**
