# Roadmap: White Panther

## Milestones

- **v1.0 MVP** - Phases 1-4 (shipped 2026-02-06)
- **v1.1 Admin & Billing** - Phases 5-8 (in progress)

## Phases

<details>
<summary>v1.0 MVP (Phases 1-4) - SHIPPED 2026-02-06</summary>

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
- [x] 01-01-PLAN.md - Foundation, authentication, and attorney profile (Wave 1)
- [x] 01-02-PLAN.md - Case management with accept/reject workflow (Wave 2)
- [x] 01-03-PLAN.md - AI case notes and push notifications (Wave 2)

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
**Plans**: 2 plans in 2 waves

Plans:
- [x] 02-01-PLAN.md - Upload infrastructure with Cloudflare Stream and chain of custody schema (Wave 1)
- [x] 02-02-PLAN.md - Resumable chunked uploads with hash verification and audit trail (Wave 2)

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
**Plans**: 3 plans in 2 waves

Plans:
- [x] 03-01-PLAN.md - Expo project setup with Supabase phone authentication (Wave 1)
- [x] 03-02-PLAN.md - Profile management with emergency contacts and tier selection (Wave 2)
- [x] 03-03-PLAN.md - One-tap recording with TUS upload and case status viewing (Wave 2)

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
**Plans**: 2 plans in 2 waves

Plans:
- [x] 04-01-PLAN.md - AI classification and summary generation with Anthropic Claude (Wave 1)
- [x] 04-02-PLAN.md - Matching algorithm with PostGIS proximity and SLA enforcement (Wave 2)

</details>

### v1.1 Admin & Billing (In Progress)

**Milestone Goal:** Add administrative oversight and billing/reporting capabilities to enable grant-funded operations and compliance

**Overview:** Admin and billing capabilities extend the validated platform with operational oversight while maintaining attorney-client privilege protection. Admins manage attorney verification, user accounts, and system configuration through privilege-blind roles (metadata access without case evidence). The billing system serves grant reporting needs through time-series usage tracking, invoice generation, and multi-funder reporting. Critical implementation order: establish role-based access control FIRST, then build admin features, then add billing on validated access patterns.

#### Phase 5: Admin Foundation
**Goal**: Admins can securely log in with privilege-blind roles and audit-logged actions
**Depends on**: Phase 4 (extends existing authentication system)
**Requirements**: ADM-01, ADM-02, ADM-03, ADM-04
**Success Criteria** (what must be TRUE):
  1. Admin can log in with elevated privileges separate from attorney role
  2. Admin cannot view case evidence content (privilege-blind enforcement)
  3. All admin actions are logged to tamper-evident audit trail
  4. Admin can configure system settings (tier pricing, SLA thresholds)
**Plans**: 2 plans in 2 waves

Plans:
- [ ] 05-01-PLAN.md - Database foundation, JWT hook, admin client, role utils, audit logger (Wave 1)
- [ ] 05-02-PLAN.md - Admin route protection, settings UI, audit log viewer (Wave 2)

#### Phase 6: Attorney & User Management
**Goal**: Admins can verify attorneys, manage accounts, and monitor system users
**Depends on**: Phase 5 (requires admin authentication and audit logging)
**Requirements**: ADM-05, ADM-06, ADM-07, ADM-08, ADM-09, ADM-10, ADM-11
**Success Criteria** (what must be TRUE):
  1. Admin can view pending attorney verifications and approve/reject bar credentials
  2. Admin can suspend or reinstate attorney accounts with reason logged
  3. Admin can search user accounts and view activity summary (case count, tier, dates)
  4. Admin can suspend user accounts with audit trail
  5. All attorney and user management actions appear in audit log
**Plans**: TBD

#### Phase 7: Billing Infrastructure
**Goal**: Attorneys can track billable time and admins can allocate work to grant funders
**Depends on**: Phase 6 (requires validated admin patterns)
**Requirements**: BIL-01, BIL-02, BIL-03, BIL-04
**Success Criteria** (what must be TRUE):
  1. Attorney can manually log time spent on cases (date, duration, activity type, notes)
  2. Time entries capture all required fields for grant reporting
  3. Admin can create and manage grant/funder records with budget tracking
  4. Time entries can be allocated to specific grants/funders
  5. Historical time data is imported and available for reporting
**Plans**: TBD

#### Phase 8: Reporting & Invoices
**Goal**: Admins can generate grant-compliant reports and track operational metrics
**Depends on**: Phase 7 (requires billing data foundation)
**Requirements**: BIL-05, BIL-06, BIL-07, BIL-08
**Success Criteria** (what must be TRUE):
  1. Admin can generate PDF invoice for user subscription period
  2. Admin can generate time reports filtered by attorney, date range, and funder
  3. Admin can export all reports as CSV for external analysis
  4. Admin can view operational dashboard with case counts, response times, and attorney activity
  5. Reports include data from both current system and imported historical periods
**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7 -> 8

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Attorney Portal | v1.0 | 3/3 | Complete | 2026-02-05 |
| 2. Upload Pipeline | v1.0 | 2/2 | Complete | 2026-02-05 |
| 3. Mobile App | v1.0 | 3/3 | Complete | 2026-02-06 |
| 4. Matching & AI | v1.0 | 2/2 | Complete | 2026-02-06 |
| 5. Admin Foundation | v1.1 | 0/2 | Planned | - |
| 6. Attorney & User Management | v1.1 | 0/TBD | Not started | - |
| 7. Billing Infrastructure | v1.1 | 0/TBD | Not started | - |
| 8. Reporting & Invoices | v1.1 | 0/TBD | Not started | - |
