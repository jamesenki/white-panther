# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-02)

**Core value:** Evidence uploaded to network storage is immediately protected by attorney-client privilege - no matter what happens to the phone or person, the recording is legally protected.
**Current focus:** Phase 2 - Upload Pipeline (IN PROGRESS)

## Current Position

Phase: 2 of 4 (Upload Pipeline)
Plan: 1 of 2 in current phase
Status: In progress
Last activity: 2026-02-05 - Completed 02-01-PLAN.md (Upload Infrastructure)

Progress: [███████░░░] 33% (4/12 total plans)

## Performance Metrics

**Velocity:**
- Total plans completed: 4
- Average duration: 20 min
- Total execution time: 1.3 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-attorney-portal | 3/3 | 74 min | 25 min |
| 02-upload-pipeline | 1/2 | 6 min | 6 min |

**Recent Trend:**
- Last 5 plans: 01-01 (28min), 01-02 (11min), 01-03 (35min), 02-01 (6min)
- Trend: Fast execution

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

### Pending Todos

None yet.

### Blockers/Concerns

- Research flagged: Background upload on iOS needs prototype testing (Phase 2/3)
- Research flagged: Multi-state attorney licensing rules vary - may need legal counsel (Phase 4)
- Legal gap: Privilege attachment timing needs legal counsel opinion

**User setup required:**
- Supabase project needs to be created and configured
- SQL migrations need to be run in Supabase SQL editor (00001 + 00002 + 00003 + 00004)
- Email auth provider needs to be enabled
- OneSignal account created and configured for push notifications
- Twilio account created for SMS fallback (optional)
- Cloudflare Stream account with API token (CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_STREAM_API_TOKEN, CLOUDFLARE_STREAM_SUBDOMAIN)

## Phase 2 Plan Structure

**Wave 1 (Foundation):**
- [x] 02-01-PLAN.md: Upload infrastructure - Cloudflare Stream integration, chain of custody schema

**Wave 2 (Features - depends on Wave 1):**
- [ ] 02-02-PLAN.md: Resumable uploads - chunked upload API, hash verification, audit trail API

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

## Phase 2 Requirements Coverage

| Requirement | Plan | Coverage |
|-------------|------|----------|
| REC-02: Auto-upload during capture | 02-01, 02-02 | Infrastructure ready (client integration in Phase 3) |
| REC-03: Resume after crash/interruption | 02-02 | Chunk tracking + resume endpoint |
| REC-04: Privilege confirmation on receipt | 02-01 | COMPLETE: privilege_confirmed_at field + audit log |
| REC-05: GPS + timestamp capture | 02-01 | COMPLETE: capture_gps_lat/lng, capture_timestamp fields |
| REC-06: Chain of custody (hash + audit) | 02-01, 02-02 | PARTIAL: SHA-256 hash + evidence_audit_log table ready |

## Session Continuity

Last session: 2026-02-05T15:41:21Z
Stopped at: Completed 02-01-PLAN.md (Upload Infrastructure)
Resume file: .planning/phases/02-upload-pipeline/02-02-PLAN.md
