# White Panther Requirements

## v1 Requirements

### Recording & Evidence

- [ ] **REC-01**: User can one-tap start emergency video/audio recording
- [ ] **REC-02**: Recording auto-uploads to secure network storage during capture (not after)
- [ ] **REC-03**: Upload continues even if app crashes, phone is seized, or recording interrupted
- [ ] **REC-04**: Upload establishes attorney-client privilege upon receipt by server
- [ ] **REC-05**: Recording captures GPS location and timestamp automatically
- [ ] **REC-06**: System preserves chain of custody with hash verification and immutable audit trail

### User Mobile App

- [ ] **USR-01**: User can create account with phone number verification
- [ ] **USR-02**: User can set profile: full name, language preference, primary concerns
- [ ] **USR-03**: User can configure emergency contacts (up to 5)
- [ ] **USR-04**: User can select service tier (Standard or Premium)
- [ ] **USR-05**: Emergency contacts receive automatic notification when recording starts
- [ ] **USR-06**: User receives confirmation of attorney match after incident
- [ ] **USR-07**: User can view case status and history after incident

### Attorney Web Dashboard

- [ ] **ATT-01**: Attorney can create account and complete bar verification
- [ ] **ATT-02**: Attorney can set profile: jurisdiction(s), specializations, availability hours, tier commitment
- [ ] **ATT-03**: Attorney sees case list with: incident type (AI-classified), AI summary, limited client info (no PII before acceptance)
- [ ] **ATT-04**: Attorney can Accept Client (async tier) to begin representation
- [ ] **ATT-05**: Attorney can Accept and Go Live (if both parties are live tier)
- [ ] **ATT-06**: After acceptance: attorney sees full client details, location, emergency contacts
- [ ] **ATT-07**: Attorney sees AI-generated case notes and flagged legal issues
- [ ] **ATT-08**: Attorney receives Push/SMS notification for live-tier matches
- [ ] **ATT-09**: Attorney can reject cases (with tier-based monthly limits enforced)

### Matching System

- [ ] **MAT-01**: System matches users to attorneys based on: proximity, jurisdiction, specialization, incident type
- [ ] **MAT-02**: AI classifies incident type from recording content (traffic stop, ICE encounter, protest, etc.)
- [ ] **MAT-03**: Tier-based SLA enforcement (Premium = faster required response time)
- [ ] **MAT-04**: Rejected cases cascade to next best available attorney match

### AI Features

- [ ] **AI-01**: Classify incident type from recording content
- [ ] **AI-02**: Generate event summary for attorney review
- [ ] **AI-03**: All AI classifications require attorney review before finalization (no autonomous decisions)

---

## v2 Requirements (Deferred)

### User Mobile App
- [ ] Static rights assertion prompts displayed during recording
- [ ] Know Your Rights educational content library
- [ ] Practice mode for users to test recording flow
- [ ] Multilingual support beyond English

### Attorney Features
- [ ] Live video/voice call between attorney and client during incident
- [ ] Detailed AI-generated case notes with recommended next steps
- [ ] Mobile app for attorneys (web dashboard only for v1)

### Platform Features
- [ ] Witness footage upload center (multiple witnesses to same incident)
- [ ] Payment processing for tier upgrades
- [ ] Incident pattern tracking and analytics

---

## Out of Scope

| Feature | Reason |
|---------|--------|
| Real-time AI coaching during recording | Adds complexity; static prompts sufficient for MVP |
| Voice/video call attorney-client | "Live" means dashboard monitoring for MVP |
| Full Know Your Rights content library | Defer to post-MVP |
| Automated police notification | Dangerous in civil rights contexts where police are the threat |
| Public incident feed / social sharing | Undermines attorney-client privilege |
| Facial recognition | Privacy nightmare, not aligned with mission |
| In-app purchases for safety features | Core safety must be free |
| Continuous location tracking | Only capture location during active recording |

---

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| REC-01 | Phase 3 | Pending |
| REC-02 | Phase 2 | Pending |
| REC-03 | Phase 2 | Pending |
| REC-04 | Phase 2 | Pending |
| REC-05 | Phase 2 | Pending |
| REC-06 | Phase 2 | Pending |
| USR-01 | Phase 3 | Pending |
| USR-02 | Phase 3 | Pending |
| USR-03 | Phase 3 | Pending |
| USR-04 | Phase 3 | Pending |
| USR-05 | Phase 3 | Pending |
| USR-06 | Phase 3 | Pending |
| USR-07 | Phase 3 | Pending |
| ATT-01 | Phase 1 | Pending |
| ATT-02 | Phase 1 | Pending |
| ATT-03 | Phase 1 | Pending |
| ATT-04 | Phase 1 | Pending |
| ATT-05 | Phase 1 | Pending |
| ATT-06 | Phase 1 | Pending |
| ATT-07 | Phase 1 | Pending |
| ATT-08 | Phase 1 | Pending |
| ATT-09 | Phase 1 | Pending |
| MAT-01 | Phase 4 | Pending |
| MAT-02 | Phase 4 | Pending |
| MAT-03 | Phase 4 | Pending |
| MAT-04 | Phase 4 | Pending |
| AI-01 | Phase 4 | Pending |
| AI-02 | Phase 4 | Pending |
| AI-03 | Phase 4 | Pending |

---
*Last updated: 2026-02-02 after roadmap creation*
