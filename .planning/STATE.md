# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-02)

**Core value:** Evidence uploaded to network storage is immediately protected by attorney-client privilege - no matter what happens to the phone or person, the recording is legally protected.
**Current focus:** Phase 3 - Mobile App (COMPLETE)

## Current Position

Phase: 3 of 4 (Mobile App)
Plan: 3 of 3 in current phase
Status: Phase complete
Last activity: 2026-02-06 - Completed 03-03 (Recording + Upload + Cases)

Progress: [████████████] 75% (9/12 total plans)

## Performance Metrics

**Velocity:**
- Total plans completed: 9
- Average duration: 18 min
- Total execution time: 2.7 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-attorney-portal | 3/3 | 74 min | 25 min |
| 02-upload-pipeline | 2/2 | 21 min | 11 min |
| 03-mobile-app | 3/3 | 63 min | 21 min |

**Recent Trend:**
- Last 5 plans: 02-02 (15min), 03-01 (8min), 03-02 (30min), 03-03 (25min)
- Trend: Consistent execution

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Build order: Attorney portal first (need supply before demand)
- Stack: React Native (mobile), Next.js (web), Supabase/PostgreSQL, Cloudflare Stream
- AI: Anthropic Claude API with mandatory human review

**New decisions from 01-01:**
- Supabase SSR pattern: @supabase/ssr with cookies for server-side auth
- Server actions for form handling (simpler than API routes)
- TEXT[] arrays for jurisdictions/specializations (no join tables needed)
- Middleware for route protection (centralized auth checks)

**New decisions from 01-02:**
- PII protected by RLS: client info only visible after case acceptance
- Evidence always visible for any accessible case
- Rejection limits: standard=5, priority=10, live=3 per month
- Go Live requires both attorney live tier AND client premium tier

**New decisions from 01-03:**
- OneSignal for push notifications (player ID stored in JSONB)
- Twilio SMS as fallback only for live-tier cases
- Quiet hours stored as TIME type in Postgres
- Notification log table for debugging and SLA tracking

**New decisions from 02-01:**
- Direct uploads via TUS to Cloudflare (bypasses our server for reliability)
- requireSignedURLs: true for security on all video playback
- privilege_confirmed_at set on server receipt (client completion callback)
- Separate audit log table for chain of custody compliance per ISO/IEC 27037

**New decisions from 02-02:**
- Merkle-like hash combination: Final file hash computed by combining chunk hashes in order
- Client computes chunk hashes during TUS upload, server combines for verification
- Audit trail access is itself logged for full transparency

**New decisions from 03-01:**
- AsyncStorage for session persistence (not SecureStore) - Supabase stores non-sensitive session metadata
- Path aliases with babel-plugin-module-resolver for clean imports (@/)
- Shared database types copied from web app for type consistency
- 60-second OTP resend cooldown to prevent abuse

**New decisions from 03-02:**
- Profile completion gate: Require name + phone + tier + 1 contact
- Emergency contact limit: Maximum 5 contacts per user
- Tier options: Standard (free) and Premium ($9.99/month)

**New decisions from 03-03:**
- expo-file-system/legacy API for SDK 54 compatibility
- Module-level state pattern for recording service with subscription
- Record to file first, then upload (true streaming deferred to v2)
- Emergency contacts notified asynchronously (don't block recording start)

### Pending Todos

None yet.

### Blockers/Concerns

- Research flagged: Background upload on iOS needs prototype testing
- Research flagged: Multi-state attorney licensing rules vary - may need legal counsel (Phase 4)
- Legal gap: Privilege attachment timing needs legal counsel opinion

**User setup required:**
- Supabase project needs to be created and configured
- SQL migrations need to be run in Supabase SQL editor (00001 + 00002 + 00003 + 00004)
- Email auth provider needs to be enabled
- OneSignal account created and configured for push notifications
- Twilio account created for SMS fallback (optional)
- Cloudflare Stream account with API token (CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_STREAM_API_TOKEN, CLOUDFLARE_STREAM_SUBDOMAIN)
- **Phase 3:** Supabase Phone Auth provider needs Twilio credentials configured

## Phase 3 Summary (COMPLETE)

Phase 3 (Mobile App) is now complete with all 3 plans executed:

1. **03-01**: Expo project setup with Supabase phone authentication - DONE
2. **03-02**: Profile management with emergency contacts and tier selection - DONE
3. **03-03**: One-tap recording with TUS upload and case status viewing - DONE

**All USR user stories implemented:**
- USR-01: Phone number verification (Plan 01)
- USR-02: Profile setup (Plan 02)
- USR-03: Emergency contacts (Plan 02)
- USR-04: Tier selection (Plan 02)
- USR-05: Emergency contact notifications (Plan 03)
- USR-06: Attorney match confirmation (Plan 03)
- USR-07: Case status viewing (Plan 03)

**REC-01 implemented:**
- REC-01: One-tap recording (Plan 03)

**Mobile Navigation Structure:**
```
MainNavigator (BottomTabs)
├── HomeTab (RecordingStack)
│   ├── RecordingScreen (one-tap record)
│   ├── RecordingActiveScreen (camera preview)
│   └── CaseDetail
├── CasesTab (CasesStack)
│   ├── CaseListScreen
│   └── CaseDetailScreen
└── SettingsTab (SettingsStack)
    └── SettingsScreen (placeholder)
```

**Key Services:**
- `UploadService.ts` - TUS upload with chunk hash verification
- `RecordingService.ts` - Camera recording with state subscriptions
- `LocationService.ts` - GPS coordinate capture
- `NotificationService.ts` - Emergency contact SMS trigger

## Phase 2 Summary (Complete)

Phase 2 (Upload Pipeline) is now complete with all 2 plans executed:

1. **02-01**: Upload Infrastructure - Cloudflare Stream integration, chain of custody schema
2. **02-02**: Resumable Uploads - chunked upload API, hash verification, audit trail API

**All REC user stories implemented:**
- REC-02: Auto-upload during capture (infrastructure ready, client integration in Phase 3)
- REC-03: Resume after crash/interruption (chunk tracking + resume endpoint)
- REC-04: Privilege confirmation on receipt (privilege_confirmed_at field + audit log)
- REC-05: GPS + timestamp capture (capture_gps_lat/lng, capture_timestamp fields)
- REC-06: Chain of custody (SHA-256 hash verification + evidence_audit_log + access logging)

**API Endpoints:**
| Endpoint | Method | Purpose |
|----------|--------|---------|
| /api/upload/initiate | POST | Start upload, get TUS URL |
| /api/upload/chunk | POST | Record chunk metadata |
| /api/upload/resume | GET | Get upload state for resumption |
| /api/upload/complete | POST | Cloudflare webhook / client completion |
| /api/evidence/[id]/audit | GET | Chain of custody for attorneys |
| /api/notify/emergency-contacts | POST | Send SMS to emergency contacts |

## Phase 1 Summary (Complete)

Phase 1 (Attorney Portal) is now complete with all 3 plans executed:

1. **01-01**: Foundation - Next.js, Supabase auth, attorney profiles
2. **01-02**: Case management - list, detail, accept/reject workflow
3. **01-03**: AI notes and notifications - analysis display, push/SMS

**All ATT user stories implemented:**
- ATT-01: Register with bar credentials
- ATT-02: Profile with jurisdiction, specialization, availability, tier
- ATT-03: View pending cases list
- ATT-04: Filter cases by type/status/tier
- ATT-05: Accept or reject cases
- ATT-06: Mark cases as resolved
- ATT-07: AI-generated case notes with legal issues flagging
- ATT-08: Push/SMS notifications for case matches
- ATT-09: View full client info after acceptance

## Session Continuity

Last session: 2026-02-06T15:25:00Z
Stopped at: Completed 03-03 (Recording + Upload + Cases)
Resume file: None - Phase 3 complete, ready for Phase 4
