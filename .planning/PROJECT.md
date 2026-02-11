# White Panther

## Current Milestone: v1.1 Admin & Billing

**Goal:** Add administrative oversight and billing/reporting capabilities to the platform

**Target features:**
- Admin panel for attorney verification, user management, and system configuration
- Billing system for user subscriptions, attorney time tracking, and invoice generation
- Reporting tools for grant applications and financial tracking

## What This Is

A civil rights protection platform with two components: a mobile app for users and a web dashboard for attorneys. Users can one-tap record encounters with law enforcement, with footage automatically uploading to network storage where it becomes attorney-client privileged information. Attorneys are matched to users based on proximity, jurisdiction, specialization, and incident type to provide either live guidance (premium tier) or async case review.

## Core Value

Evidence uploaded to network storage is immediately protected by attorney-client privilege — no matter what happens to the phone or person, the recording is legally protected. This is the fundamental promise: press record, and your evidence is safe.

## Requirements

### Validated

<!-- Shipped and confirmed in v1.0 -->

**Attorney Portal (Phase 1)**
- ✓ ATT-01: Attorney can register with bar credentials — v1.0
- ✓ ATT-02: Attorney can set jurisdiction, specializations, availability, tier — v1.0
- ✓ ATT-03: Attorney sees case list with AI summary — v1.0
- ✓ ATT-04: Attorney can filter cases by type/status/tier — v1.0
- ✓ ATT-05: Attorney can accept or reject cases — v1.0
- ✓ ATT-06: Attorney can mark cases as resolved — v1.0
- ✓ ATT-07: AI-generated case notes with legal issues flagging — v1.0
- ✓ ATT-08: Push/SMS notifications for case matches — v1.0
- ✓ ATT-09: Full client info after acceptance — v1.0

**Upload Pipeline (Phase 2)**
- ✓ REC-02: Auto-upload during capture — v1.0
- ✓ REC-03: Resume after crash/interruption — v1.0
- ✓ REC-04: Privilege confirmation on receipt — v1.0
- ✓ REC-05: GPS + timestamp capture — v1.0
- ✓ REC-06: Chain of custody verification — v1.0

**Mobile App (Phase 3)**
- ✓ USR-01: Phone number verification — v1.0
- ✓ USR-02: Profile setup — v1.0
- ✓ USR-03: Emergency contacts — v1.0
- ✓ USR-04: Tier selection — v1.0
- ✓ USR-05: Emergency contact notifications — v1.0
- ✓ USR-06: Attorney match confirmation — v1.0
- ✓ USR-07: Case status viewing — v1.0
- ✓ REC-01: One-tap recording — v1.0

**Matching & AI (Phase 4)**
- ✓ MAT-01: Match based on proximity, jurisdiction, specialization, incident type — v1.0
- ✓ MAT-03: Tier-based SLA enforcement — v1.0
- ✓ MAT-04: Rejected case cascade — v1.0
- ✓ AI-01: Classify incident type from recording — v1.0
- ✓ AI-02: Generate event summary for attorney review — v1.0
- ✓ AI-03: Mandatory human review flag — v1.0

### Active

**Recording & Upload (Critical Path)**
- [ ] User can one-tap start emergency recording
- [ ] Recording auto-uploads to secure network storage during capture
- [ ] Upload continues even if app crashes, phone is seized, or recording interrupted
- [ ] Upload establishes attorney-client privilege upon receipt

**User Mobile App**
- [ ] User can create account (phone verification)
- [ ] User can set profile: language, primary concerns, emergency contacts
- [ ] User can select tier (Standard / Premium)
- [ ] User sees basic rights assertion prompts during recording (static content for MVP)
- [ ] User receives confirmation of attorney match
- [ ] User can view case status after incident
- [ ] Emergency contacts notified when recording starts

**Attorney Web Dashboard**
- [ ] Attorney can create account and complete verification
- [ ] Attorney can set profile: jurisdiction, specializations, availability, tier commitment
- [ ] Attorney sees case list with: incident type (AI), AI summary, limited client info (no PII)
- [ ] Attorney can Accept and Go Live (if both parties are live tier)
- [ ] Attorney can Accept Client (async tier)
- [ ] After accept: attorney sees full client details, location/status, emergency contacts
- [ ] Attorney sees AI-generated case notes, next steps, flagged legal issues
- [ ] Attorney receives Push/SMS notification for live-tier matches
- [ ] Attorney can reject cases (with tier-based limits)

**Matching System**
- [ ] Match algorithm weighs: proximity, attorney jurisdiction, specialization↔client profile, incident type
- [ ] AI classifies incident type from recording
- [ ] Tier-based SLA enforcement (live tier = faster response required)
- [ ] Rejected clients cascade to next best match
- [ ] Attorney rejection limits enforced per tier per month

**AI Features (MVP scope)**
- [ ] Classify incident type from recording content
- [ ] Generate event summary for attorney review
- [ ] Generate case notes and recommended next steps
- [ ] Flag potential legal issues and client exposure

### Out of Scope

- Real-time AI coaching during recording — MVP uses static rights assertion prompts
- Voice/video call between attorney and client — "live" means dashboard monitoring for MVP
- Know Your Rights full content library — defer to post-MVP
- Practice mode — defer to post-MVP
- Witness footage upload center — defer to post-MVP
- Payment processing for tiers — handle manually or defer
- Mobile app for attorneys — web dashboard only for MVP

## Context

**Existing Assets:**
- Complete Figma design specs (captured from prototype)
- PRD, personas, legal documentation
- Attorney training curriculum
- Marketing materials and sales deck
- Technical security specifications

**Design Reference:**
- `FIGMA-DESIGN-SPECS.md` — all screens documented
- `FIGMA-AI-PROMPTS.md` — prompts for recreating designs

**Legal Considerations:**
- Attorney-client privilege must be established correctly
- Evidence chain of custody matters
- User consent and terms must be clear
- Attorney licensing/jurisdiction compliance required

**Target Users:**
- Users: people concerned about encounters with law enforcement (immigration, police stops, workplace raids, protests)
- Attorneys: civil rights lawyers, immigration attorneys, criminal defense attorneys wanting to help vulnerable populations

## Constraints

- **Legal**: Attorney-client privilege compliance is non-negotiable — architecture must support this
- **Reliability**: Upload must succeed even under adverse conditions (phone seized, app killed, network interruption)
- **Privacy**: No PII visible to attorneys before they accept a case
- **Build Order**: Attorney portal first (need supply before demand), then mobile app

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Attorney portal before mobile app | Need attorneys on platform before users have anyone to match with | — Pending |
| Static rights prompts for MVP | Real-time AI coaching adds complexity; static content delivers core value | — Pending |
| Web dashboard only for attorneys | Mobile attorney app adds scope; web sufficient for MVP | — Pending |
| AI classification required for MVP | Matching quality depends on incident type; can't defer | — Pending |

---
*Last updated: 2026-02-11 after v1.1 milestone start*
