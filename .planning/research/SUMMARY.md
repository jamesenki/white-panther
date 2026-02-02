# Project Research Summary

**Project:** White Panther - Civil Rights Protection Platform
**Domain:** Legal Tech / Safety Apps / Evidence Management
**Researched:** 2026-02-02
**Confidence:** MEDIUM-HIGH

## Executive Summary

White Panther operates at the intersection of three domains: safety/incident recording apps (like Mobile Justice), legal service platforms (attorney-client portals), and forensic evidence management systems. The core value proposition is unique: evidence uploaded to network storage is immediately protected by attorney-client privilege, regardless of what happens to the phone or user. This requires treating every technical decision through the lens of legal admissibility and privilege preservation.

The recommended approach combines **React Native with offline-first architecture** for bulletproof evidence capture, **Supabase (PostgreSQL) with Row-Level Security** for attorney-client privilege enforcement at the data layer, and **Cloudflare Stream** for cost-effective video handling. The architecture follows 2026 best practices: microservices with event-driven async processing, chunked uploads with checkpoint-based resumability, and zero-trust data isolation. The critical insight is that upload reliability is the core value proposition - if the video does not successfully upload before phone seizure, the entire value proposition fails.

Key risks center on six critical pitfalls: (1) chain of custody failures making evidence inadmissible, (2) attorney-client privilege violations through technology choices, (3) video upload failures in hostile conditions, (4) push notification delivery failures breaking attorney SLAs, (5) AI bias in incident classification, and (6) multi-jurisdictional attorney licensing violations. Each requires mitigation from Phase 1, not bolted on later. The margin for error is zero - users recording police encounters cannot afford app crashes, attorneys facing SLA commitments cannot afford notification failures, and courts cannot accept compromised evidence chains.

## Key Findings

### Recommended Stack

The stack prioritizes legal compliance, upload reliability, and production-ready foundations. All versions verified from official 2026 sources.

**Core technologies:**
- **React Native 0.83+ / Expo**: Mobile framework - better native integration for video recording and background uploads than Flutter; New Architecture eliminates JavaScript bridge
- **Next.js 16.1+**: Web dashboard - Turbopack stable, React Server Components, SSR for fresh attorney data
- **PostgreSQL 16+ / Supabase**: Database - ACID compliance required for legal data; Row-Level Security enforces privilege boundaries at database level
- **PostGIS**: Geospatial - proximity-based attorney matching (attorneys within X miles, by jurisdiction)
- **Cloudflare Stream**: Video storage/delivery - simpler than AWS multi-service orchestration, flat pricing, edge AI for captioning
- **Anthropic Claude API**: AI features - Haiku for real-time classification, Sonnet for summaries, Opus for complex legal analysis; 200K context windows for case files
- **tRPC v11**: API layer - end-to-end TypeScript type safety between mobile, web, and backend
- **Stripe**: Billing - usage-based pricing for tiered service (Standard vs Premium)

**Critical infrastructure:**
- **AWS KMS**: Encryption at rest with customer-managed keys for legal defensibility
- **OneSignal**: Push notifications with advanced targeting for attorney SLAs (FCM backup)
- **Sentry**: Error tracking (start here, add DataDog for full observability at scale)

### Expected Features

**Must have (table stakes):**
- One-tap incident recording with automatic cloud backup
- Emergency contact notification with location
- Location + timestamp tagging for all evidence
- Secure encrypted messaging (attorney-client)
- Chain of custody preservation (hash verification, access logging, immutable storage)
- Know Your Rights content (in-app reference)
- Mobile-first design (works under stress, poor connectivity, one-handed)
- Privacy controls (who sees what, anonymity options)
- Document sharing with access controls

**Should have (competitive differentiators):**
- Attorney-client privilege from capture moment (THE core differentiator)
- AI incident classification (traffic stop / arrest / protest / other)
- AI-generated case summaries (with mandatory human review)
- Tiered service model (Standard async vs Premium live attorney)
- Background recording continuation (even if app closed/killed)
- Automatic transcription with keyword search

**Defer to v2+:**
- Live attorney video calls during incidents (WebRTC complexity, defer to Phase 3+)
- Witness alert system (notify nearby users)
- Multi-angle evidence collection (multiple witnesses to same incident)
- Incident pattern tracking (history of encounters)
- Multilingual support beyond English/Spanish (launch English/Spanish, add based on demand)

**Anti-features (deliberately NOT building):**
- Public incident feed (privacy risks, vigilante behavior)
- Automated police notification (dangerous when police are the threat)
- Social media integration (undermines privilege)
- Freemium with storage limits (legal evidence cannot be deleted)
- Facial recognition on subjects (privacy nightmare)
- Automated legal advice (unauthorized practice of law)
- Third-party analytics/tracking (privacy violation in civil rights context)

### Architecture Approach

The architecture follows **microservices with event-driven async processing**, **offline-first mobile clients**, and **zero-trust data isolation**. Video upload is treated as a distributed transaction with checkpoint-based resumability. Privilege compliance is enforced at the cryptographic/database level (RLS), not just application code.

**Major components:**
1. **Mobile Client Layer**: Offline-first with embedded database, chunked upload with checkpointing, background service persistence
2. **API Gateway (Kong/Ambassador)**: Single entry point, auth, routing, rate limiting
3. **Upload Service**: Pre-signed S3 URLs for direct upload, chunk tracking, hash verification
4. **Video Processing Service**: Transcode to multiple resolutions, thumbnails, triggered by event
5. **AI Classification Service**: RAG architecture for incident classification, mandatory human review
6. **Matching Service**: Real-time attorney matching (weighted scoring: proximity, specialization, availability, caseload)
7. **Case Management Service**: CRUD, lifecycle, evidence attachment
8. **Notification Service**: Multi-channel (push, SMS, email), SLA tracking, delivery receipts
9. **Event Bus (Kafka/SQS)**: Async inter-service communication, guaranteed delivery
10. **Database Layer**: PostgreSQL with RLS, PostGIS, optional vector DB for AI embeddings
11. **Object Storage + CDN**: S3/GCS for video blobs, CloudFront for delivery, metadata in database

**Critical architectural decisions:**
- Pre-signed URLs for direct S3 upload (saves backend bandwidth)
- Event-driven async processing (upload does not wait for transcoding)
- PostgreSQL RLS for multi-tenant isolation (attorney-client privilege at DB level)
- RAG for AI classification (prevents hallucination via legal database grounding)
- Managed services for MVP (AWS MediaConvert, Supabase Auth) to accelerate time-to-market

### Critical Pitfalls

1. **Chain of Custody Failures**: Evidence ruled inadmissible because metadata altered, access logs incomplete, or unauthorized modifications. **Prevention:** SHA-256 hash on upload, write-once storage, comprehensive access logging, work only with copies for processing.

2. **Attorney-Client Privilege Violations**: Using public AI (ChatGPT) for classification waives privilege. Third-party services with access to communications. **Prevention:** Enterprise AI only with zero data retention, separate privilege data stores, explicit access controls, no third-party access to privileged data.

3. **Video Upload Failures**: User records evidence but upload fails/stalls, discovered only when needed for court. **Prevention:** Offline-first with embedded DB, chunked uploads with retry, hash verification, never delete local until server confirms, background upload protection.

4. **Push Notification Delivery Failures**: FCM/APNs provide only "best effort" - 20-40% fail due to device/OS restrictions. Attorney misses SLA. **Prevention:** Multi-channel fallback (push -> SMS 30s -> phone call 2min -> email), delivery receipts, dead-letter queue with retry, SLA exception for platform failures.

5. **AI Bias in Classification**: Model misclassifies incidents involving people of color as "low priority." Disparate impact liability (Mobley v. Workday). **Prevention:** Mandatory human review of ALL classifications, fairness testing across demographics, no autonomous AI decisions.

6. **Multi-Jurisdictional Licensing Violations**: Attorneys practicing across state lines without proper licensing = unauthorized practice of law. **Prevention:** Verify bar admission via state bar APIs, geo-match client location to attorney licenses, hard block on jurisdiction mismatch.

## Implications for Roadmap

Based on research, suggested phase structure follows the dependency graph and architectural boundaries:

### Phase 1: Core Infrastructure
**Rationale:** Foundation required for all other components. API Gateway and Auth are prerequisites for everything.
**Delivers:** Basic platform skeleton, user/attorney authentication, database schema, object storage
**Addresses:** None directly (infrastructure)
**Avoids:** Building on unstable foundation
**Technologies:** PostgreSQL/Supabase, API Gateway, Auth Service, S3 bucket setup
**Duration estimate:** 2-3 weeks

### Phase 2: Attorney Portal (Web Dashboard)
**Rationale:** Client requested attorney portal first. Tests core flows without mobile complexity. Attorneys need to see value before committing to SLAs.
**Delivers:** Attorney login, case list view, video playback, case details, basic case creation (admin)
**Addresses:** Secure messaging (basic), document viewing, mobile-first responsive design
**Avoids:** None critical (low-risk phase)
**Technologies:** Next.js 16.1, Supabase RLS, Cloudflare Stream playback, shadcn/ui
**Duration estimate:** 3-4 weeks

### Phase 3: Upload Pipeline
**Rationale:** Enables evidence submission. Must be bulletproof before mobile app launches.
**Delivers:** Pre-signed URL generation, chunked upload coordination, hash verification, video transcoding
**Addresses:** Automatic cloud backup, chain of custody preservation
**Avoids:** Chain of custody failures, video upload failures
**Technologies:** Upload Service, Video Processing Service, Event Bus (SQS), Cloudflare Stream
**Duration estimate:** 3-4 weeks

### Phase 4: Mobile App MVP
**Rationale:** Depends on upload pipeline being stable. Core user-facing product.
**Delivers:** One-tap recording, offline-first local storage, background upload, user registration
**Addresses:** One-tap recording, emergency contact notification, location tagging, Know Your Rights content
**Avoids:** Video upload failures (offline-first), biometric authentication failures (PIN fallback)
**Technologies:** React Native 0.83, Expo, react-native-background-upload, WorkManager/Background Tasks
**Duration estimate:** 4-6 weeks

### Phase 5: Matching + Notifications
**Rationale:** Requires attorneys and cases to exist. Completes the value chain (user uploads -> attorney notified -> attorney accepts).
**Delivers:** Real-time attorney matching, multi-channel notifications, SLA tracking
**Addresses:** Attorney-client privilege from capture (matching completes privilege chain)
**Avoids:** Push notification delivery failures (SMS fallback), multi-jurisdictional licensing violations (geo-matching)
**Technologies:** Matching Service, PostGIS, Notification Service, OneSignal, Twilio (SMS fallback)
**Duration estimate:** 3-4 weeks

### Phase 6: AI Classification
**Rationale:** Nice-to-have, not MVP blocker. Requires training data (real cases from Phases 4-5).
**Delivers:** Incident type classification, case summaries, priority flagging
**Addresses:** AI incident classification, AI-generated case summaries
**Avoids:** AI bias (mandatory human review)
**Technologies:** Anthropic Claude API (Haiku/Sonnet), RAG architecture, vector database
**Duration estimate:** 3-4 weeks

### Phase 7: Advanced Features
**Rationale:** Post-MVP enhancements after core value proven.
**Delivers:** Enhanced attorney-client messaging, case collaboration, analytics dashboard, advanced search
**Addresses:** Deferred features (live video calls, multilingual support, witness alerts)
**Avoids:** Latency issues (WebRTC for live streaming, edge deployment)
**Duration estimate:** Ongoing

### Phase Ordering Rationale

- **Infrastructure first:** All services depend on API Gateway, Auth, Database, Object Storage
- **Attorney Portal before Mobile:** De-risks backend, validates core flows, gets attorney buy-in early
- **Upload Pipeline before Mobile App:** Mobile app worthless if upload unreliable; pipeline must be bulletproof
- **Matching after Mobile:** Requires both attorneys (Phase 2) and users (Phase 4) in system
- **AI deferred:** Needs training data from real usage; not MVP-critical; avoids AI bias risks early

### Research Flags

**Phases likely needing deeper research during planning:**
- **Phase 3 (Upload Pipeline):** Background upload on iOS 26.1 PhotoKit extension needs prototype testing; Android background execution policies require validation
- **Phase 5 (Matching):** Multi-state attorney licensing rules vary significantly; need legal counsel review of geo-matching logic
- **Phase 6 (AI Classification):** RAG architecture for legal domain needs legal database partnerships; fairness testing framework needs definition

**Phases with standard patterns (skip research-phase):**
- **Phase 1 (Core Infrastructure):** Well-documented Supabase/PostgreSQL patterns
- **Phase 2 (Attorney Portal):** Standard Next.js dashboard, no unusual requirements
- **Phase 7 (Advanced Features):** Defer research until Phase 6 complete

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All versions verified from official 2026 sources; production-proven combinations |
| Features | MEDIUM-HIGH | Table stakes well-documented across competitors; differentiators (privilege from capture) need legal validation |
| Architecture | MEDIUM | Patterns well-documented; upload reliability in adversarial conditions (phone seizure) needs prototype testing |
| Pitfalls | HIGH | Multiple authoritative sources (Bloomberg Law, ACLU, Harvard Law, state bar associations); case law cited |

**Overall confidence:** MEDIUM-HIGH

### Gaps to Address

**Gaps requiring business/legal input:**
- **Privilege attachment timing:** Can attorney-client privilege legally attach at moment of recording, before attorney reviews? Needs legal counsel opinion.
- **Multi-jurisdiction privilege rules:** Attorney in State A, user in State B - whose rules govern? Needs legal research.
- **HIPAA requirements:** Does attorney-client privilege require HIPAA compliance? Probably not, but some law firms may require.
- **Data residency:** Do jurisdictions require data stored in-region? May need multi-region architecture.
- **Video retention policy:** How long to keep videos? Affects storage costs significantly.
- **Attorney bar verification API:** Which states have APIs? Manual verification fallback needed.

**Gaps requiring technical validation:**
- **Background upload reliability:** Test react-native-background-upload with iOS 26.1 PhotoKit extension under adverse conditions (app killed, network dropout)
- **PostGIS performance at scale:** Benchmark nearest-neighbor queries with 10K+ attorneys
- **AI classification accuracy:** Evaluate Claude accuracy on sample incident videos before committing to RAG architecture
- **Real-time matching latency:** Load test matching service at 10x expected volume (500 cases/hour for protest scenario)

## Sources

### Primary (HIGH confidence)
- React Native 0.83 Release Notes (official) - mobile framework versions
- Next.js 16.1 Blog (nextjs.org) - web framework versions
- Supabase Documentation (supabase.com) - backend platform features
- Anthropic Claude API Documentation - AI capabilities, pricing
- PostgreSQL 16 Documentation - database features, RLS
- Cloudflare Stream Documentation - video platform features

### Secondary (MEDIUM confidence)
- TurnSignl (turnsignl.com) - live attorney during traffic stop (competitor feature validation)
- Mobile Justice ACLU (aclu.org) - safety app feature patterns
- Chain of custody ISO/IEC 27037:2012 - evidence preservation standards
- Bloomberg Law AI privilege analysis - attorney-client privilege technology risks
- Mobley v. Workday case - AI bias legal precedent

### Tertiary (LOW confidence, needs validation)
- Background upload iOS 26.1 PhotoKit extension - implementation details sparse
- Multi-state attorney licensing developments - rapidly evolving landscape
- RAG for legal AI accuracy benchmarks - limited published data for civil rights domain

---
*Research completed: 2026-02-02*
*Synthesized by: GSD Research Synthesizer Agent*
*Ready for roadmap: yes*
