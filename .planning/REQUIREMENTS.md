# White Panther Requirements

## v1.0 Requirements (Complete)

### Recording & Evidence

- [x] **REC-01**: User can one-tap start emergency video/audio recording
- [x] **REC-02**: Recording auto-uploads to secure network storage during capture (not after)
- [x] **REC-03**: Upload continues even if app crashes, phone is seized, or recording interrupted
- [x] **REC-04**: Upload establishes attorney-client privilege upon receipt by server
- [x] **REC-05**: Recording captures GPS location and timestamp automatically
- [x] **REC-06**: System preserves chain of custody with hash verification and immutable audit trail

### User Mobile App

- [x] **USR-01**: User can create account with phone number verification
- [x] **USR-02**: User can set profile: full name, language preference, primary concerns
- [x] **USR-03**: User can configure emergency contacts (up to 5)
- [x] **USR-04**: User can select service tier (Standard or Premium)
- [x] **USR-05**: Emergency contacts receive automatic notification when recording starts
- [x] **USR-06**: User receives confirmation of attorney match after incident
- [x] **USR-07**: User can view case status and history after incident

### Attorney Web Dashboard

- [x] **ATT-01**: Attorney can create account and complete bar verification
- [x] **ATT-02**: Attorney can set profile: jurisdiction(s), specializations, availability hours, tier commitment
- [x] **ATT-03**: Attorney sees case list with: incident type (AI-classified), AI summary, limited client info (no PII before acceptance)
- [x] **ATT-04**: Attorney can Accept Client (async tier) to begin representation
- [x] **ATT-05**: Attorney can Accept and Go Live (if both parties are live tier)
- [x] **ATT-06**: After acceptance: attorney sees full client details, location, emergency contacts
- [x] **ATT-07**: Attorney sees AI-generated case notes and flagged legal issues
- [x] **ATT-08**: Attorney receives Push/SMS notification for live-tier matches
- [x] **ATT-09**: Attorney can reject cases (with tier-based monthly limits enforced)

### Matching System

- [x] **MAT-01**: System matches users to attorneys based on: proximity, jurisdiction, specialization, incident type
- [x] **MAT-02**: AI classifies incident type from recording content (traffic stop, ICE encounter, protest, etc.)
- [x] **MAT-03**: Tier-based SLA enforcement (Premium = faster required response time)
- [x] **MAT-04**: Rejected cases cascade to next best available attorney match

### AI Features

- [x] **AI-01**: Classify incident type from recording content
- [x] **AI-02**: Generate event summary for attorney review
- [x] **AI-03**: All AI classifications require attorney review before finalization (no autonomous decisions)

---

## v1.1 Requirements (Current Milestone)

### Admin Foundation

- [ ] **ADM-01**: Admin can log in with elevated privileges separate from attorney role
- [ ] **ADM-02**: Admin roles are privilege-blind (cannot view case evidence content)
- [ ] **ADM-03**: All admin actions are logged to tamper-evident audit trail
- [ ] **ADM-04**: Admin can configure system settings (tier pricing, SLA thresholds)

### Attorney Management

- [ ] **ADM-05**: Admin can view list of pending attorney verifications
- [ ] **ADM-06**: Admin can approve attorney bar credentials
- [ ] **ADM-07**: Admin can reject attorney applications with reason
- [ ] **ADM-08**: Admin can suspend or reinstate attorney accounts

### User Management

- [ ] **ADM-09**: Admin can search and view user accounts (without case details)
- [ ] **ADM-10**: Admin can suspend user accounts
- [ ] **ADM-11**: Admin can view user activity summary (case count, tier, registration date)

### Billing Infrastructure

- [ ] **BIL-01**: Attorney can log time spent on a case (manual entry)
- [ ] **BIL-02**: Time entries capture: date, duration, case, activity type, notes
- [ ] **BIL-03**: Admin can create and manage grant/funder records
- [ ] **BIL-04**: Time entries can be allocated to a grant/funder

### Reporting & Invoices

- [ ] **BIL-05**: Admin can generate PDF invoice for a user subscription period
- [ ] **BIL-06**: Admin can generate time report filtered by attorney, date range, funder
- [ ] **BIL-07**: Admin can export reports as CSV
- [ ] **BIL-08**: Admin can view operational dashboard (case counts, response times, attorney activity)

---

## Future Requirements (Deferred)

### Advanced Billing (v1.2+)

- **BIL-F01**: Multi-grant time allocation (split single entry across funders)
- **BIL-F02**: Automated grant report generation (LSC format)
- **BIL-F03**: Outcome tracking per LSC requirements
- **BIL-F04**: Integration with external accounting systems

### Advanced Admin (v1.2+)

- **ADM-F01**: Case oversight dashboard with analytics
- **ADM-F02**: Bulk notification management
- **ADM-F03**: Real-time system health monitoring
- **ADM-F04**: AI-powered time capture suggestions

### User Mobile App (v2+)

- Static rights assertion prompts displayed during recording
- Know Your Rights educational content library
- Practice mode for users to test recording flow
- Multilingual support beyond English

### Attorney Features (v2+)

- Live video/voice call between attorney and client during incident
- Detailed AI-generated case notes with recommended next steps
- Mobile app for attorneys (web dashboard only for v1)

### Platform Features (v2+)

- Witness footage upload center (multiple witnesses to same incident)
- Payment processing for tier upgrades
- Incident pattern tracking and analytics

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
| Payment processing (Stripe) | Attorneys funded by grants, not direct payment for v1.1 |
| Client-facing invoices | Users don't pay attorneys directly in this model |
| Multi-tenant admin | Single organization for MVP |
| Mobile admin app | Web dashboard sufficient |

---

## Traceability

### v1.0 (Complete)

| Requirement | Phase | Status |
|-------------|-------|--------|
| REC-01 | Phase 3 | Complete |
| REC-02 | Phase 2 | Complete |
| REC-03 | Phase 2 | Complete |
| REC-04 | Phase 2 | Complete |
| REC-05 | Phase 2 | Complete |
| REC-06 | Phase 2 | Complete |
| USR-01 | Phase 3 | Complete |
| USR-02 | Phase 3 | Complete |
| USR-03 | Phase 3 | Complete |
| USR-04 | Phase 3 | Complete |
| USR-05 | Phase 3 | Complete |
| USR-06 | Phase 3 | Complete |
| USR-07 | Phase 3 | Complete |
| ATT-01 | Phase 1 | Complete |
| ATT-02 | Phase 1 | Complete |
| ATT-03 | Phase 1 | Complete |
| ATT-04 | Phase 1 | Complete |
| ATT-05 | Phase 1 | Complete |
| ATT-06 | Phase 1 | Complete |
| ATT-07 | Phase 1 | Complete |
| ATT-08 | Phase 1 | Complete |
| ATT-09 | Phase 1 | Complete |
| MAT-01 | Phase 4 | Complete |
| MAT-02 | Phase 4 | Complete |
| MAT-03 | Phase 4 | Complete |
| MAT-04 | Phase 4 | Complete |
| AI-01 | Phase 4 | Complete |
| AI-02 | Phase 4 | Complete |
| AI-03 | Phase 4 | Complete |

### v1.1 (Current)

| Requirement | Phase | Status |
|-------------|-------|--------|
| ADM-01 | Phase 5 | Pending |
| ADM-02 | Phase 5 | Pending |
| ADM-03 | Phase 5 | Pending |
| ADM-04 | Phase 5 | Pending |
| ADM-05 | Phase 6 | Pending |
| ADM-06 | Phase 6 | Pending |
| ADM-07 | Phase 6 | Pending |
| ADM-08 | Phase 6 | Pending |
| ADM-09 | Phase 6 | Pending |
| ADM-10 | Phase 6 | Pending |
| ADM-11 | Phase 6 | Pending |
| BIL-01 | Phase 7 | Pending |
| BIL-02 | Phase 7 | Pending |
| BIL-03 | Phase 7 | Pending |
| BIL-04 | Phase 7 | Pending |
| BIL-05 | Phase 8 | Pending |
| BIL-06 | Phase 8 | Pending |
| BIL-07 | Phase 8 | Pending |
| BIL-08 | Phase 8 | Pending |

**Coverage:**
- v1.0 requirements: 29/29 mapped (Complete)
- v1.1 requirements: 19/19 mapped (100% coverage)
  - Phase 5 (Admin Foundation): 4 requirements
  - Phase 6 (Attorney & User Management): 7 requirements
  - Phase 7 (Billing Infrastructure): 4 requirements
  - Phase 8 (Reporting & Invoices): 4 requirements

---
*Requirements defined: 2026-02-02*
*Last updated: 2026-02-11 after v1.1 roadmap creation*
