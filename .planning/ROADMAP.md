# Roadmap: White Panther

## Overview

White Panther delivers attorney-client privilege protection for evidence captured during law enforcement encounters. The roadmap builds attorney-side infrastructure first (need supply before demand), then the upload pipeline that guarantees evidence preservation, then the mobile recording app, and finally the matching system that connects users to attorneys. Each phase delivers verifiable value: attorneys can manage cases, uploads survive hostile conditions, users can record with confidence, attorneys get notified of matches.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3, 4): Planned milestone work
- Decimal phases (e.g., 2.1): Urgent insertions (marked with INSERTED)

- [ ] **Phase 1: Attorney Portal** - Attorneys can onboard and manage cases
- [ ] **Phase 2: Upload Pipeline** - Evidence uploads with chain of custody preservation
- [ ] **Phase 3: Mobile App** - Users can record and upload evidence
- [ ] **Phase 4: Matching & AI** - System connects users to attorneys automatically

## Phase Details

### Phase 1: Attorney Portal
**Goal**: Attorneys can create accounts, set their practice profile, and review cases with AI-generated summaries
**Depends on**: Nothing (first phase - includes infrastructure foundation)
**Requirements**: ATT-01, ATT-02, ATT-03, ATT-04, ATT-05, ATT-06, ATT-07, ATT-08, ATT-09
**Success Criteria** (what must be TRUE):
  1. Attorney can register, verify bar credentials, and log in
  2. Attorney can set jurisdiction, specializations, availability hours, and tier commitment
  3. Attorney sees case list with AI summary and limited client info (no PII before acceptance)
  4. Attorney can accept case (async or live) and then sees full client details
  5. Attorney receives push/SMS notification for live-tier matches
**Plans**: 3 plans in 2 waves

Plans:
- [ ] 01-01-PLAN.md - Foundation, authentication, and attorney profile (Wave 1)
- [ ] 01-02-PLAN.md - Case management with accept/reject workflow (Wave 2)
- [ ] 01-03-PLAN.md - AI case notes and push notifications (Wave 2)

### Phase 2: Upload Pipeline
**Goal**: Evidence uploads are bulletproof - survive app crashes, phone seizure, network interruption - with full chain of custody
**Depends on**: Phase 1 (storage and database infrastructure)
**Requirements**: REC-02, REC-03, REC-04, REC-05, REC-06
**Success Criteria** (what must be TRUE):
  1. Video auto-uploads during capture (not after)
  2. Upload resumes after app crash or network interruption without data loss
  3. Server confirms attorney-client privilege attachment upon receipt
  4. Every upload includes GPS location and timestamp
  5. Chain of custody is cryptographically verifiable (hash, audit trail)
**Plans**: TBD

Plans:
- [ ] 02-01: TBD
- [ ] 02-02: TBD

### Phase 3: Mobile App
**Goal**: Users can create accounts, configure profiles, and one-tap record evidence that uploads securely
**Depends on**: Phase 2 (upload pipeline must be bulletproof)
**Requirements**: USR-01, USR-02, USR-03, USR-04, USR-05, USR-06, USR-07, REC-01
**Success Criteria** (what must be TRUE):
  1. User can create account with phone number verification
  2. User can set profile (name, language, concerns) and emergency contacts
  3. User can one-tap start emergency recording
  4. Emergency contacts receive automatic notification when recording starts
  5. User receives confirmation of attorney match and can view case status
**Plans**: TBD

Plans:
- [ ] 03-01: TBD
- [ ] 03-02: TBD
- [ ] 03-03: TBD

### Phase 4: Matching & AI
**Goal**: System automatically matches users to appropriate attorneys based on location, jurisdiction, specialization, and AI-classified incident type
**Depends on**: Phase 3 (requires attorneys and users in system)
**Requirements**: MAT-01, MAT-02, MAT-03, MAT-04, AI-01, AI-02, AI-03
**Success Criteria** (what must be TRUE):
  1. System matches users to attorneys based on proximity, jurisdiction, specialization, and incident type
  2. AI classifies incident type from recording content (traffic stop, ICE, protest, etc.)
  3. AI generates event summary for attorney review (with mandatory human review)
  4. Premium tier users receive faster attorney response (SLA enforcement)
  5. Rejected cases cascade to next best available attorney
**Plans**: TBD

Plans:
- [ ] 04-01: TBD
- [ ] 04-02: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Attorney Portal | 0/3 | Planned | - |
| 2. Upload Pipeline | 0/2 | Not started | - |
| 3. Mobile App | 0/3 | Not started | - |
| 4. Matching & AI | 0/2 | Not started | - |
