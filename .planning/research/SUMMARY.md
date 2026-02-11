# Project Research Summary

**Project:** White Panther - Civil Rights Protection Platform (Admin Panel & Billing Milestone)
**Domain:** Legal services SaaS (grant-funded legal aid administration)
**Researched:** 2026-02-11 (admin/billing), 2026-02-02 (original platform)
**Confidence:** HIGH

## Executive Summary

White Panther is adding admin panel and billing capabilities to an existing civil rights platform that connects citizens to attorneys during police encounters. This milestone extends a validated product (mobile evidence recording, attorney matching, case management) with administrative oversight and grant-compliant reporting. The core challenge is maintaining attorney-client privilege protection while enabling operational visibility.

The recommended approach uses Refine (headless admin framework) integrated with existing Supabase backend, implementing privilege-blind admin roles where admins manage operations through metadata without accessing case evidence. The billing system serves grant reporting needs (not payment processing), using time-series usage tracking that supports retrospective data import for historical reporting. Critical implementation order: establish role-based access control and audit logging FIRST, then build admin features, then add billing on top of validated access patterns.

Key risk: Privilege breach via over-permissioned admin access. Legal aid platforms contain attorney-client privileged materials that corporate-style "admin sees everything" patterns would compromise. The mitigation is privilege-respecting role design from day one, treating evidence access as a privileged operation requiring explicit authorization and comprehensive audit trails, not a default admin capability.

## Key Findings

### Recommended Stack (Updated)

Building on White Panther's validated stack (Next.js 16+, Supabase, React Native 0.83+, Cloudflare Stream, Anthropic Claude), the admin and billing additions use headless patterns that integrate with existing infrastructure. Refine 6.0 provides admin scaffolding without UI lock-in, wrapping the existing Supabase client. TanStack Table powers sortable/filterable data grids. PDFKit generates grant-compliant invoice PDFs server-side without headless browser overhead. Stripe Node SDK extends existing payment foundation for usage-based billing.

**Admin Panel Technologies:**
- **Refine 6.0 + @refinedev/supabase**: Admin framework integrating with existing Supabase backend - open-source alternative to React Admin Enterprise features, provides CRUD scaffolding and real-time updates
- **TanStack Table v8**: Data grid engine for attorney verification queues, user lists, time tracking - industry standard with server-side pagination and filtering
- **shadcn/ui data tables**: Pre-built components on TanStack Table foundation - consistent with existing UI patterns
- **React Hook Form 7.x + Zod**: Form management for admin operations - type-safe validation
- **Recharts 2.x**: Analytics charts for billing dashboards - declarative React components

**Billing System Technologies:**
- **PDFKit 0.15.x**: Invoice PDF generation for grant reporting - lightweight (500KB), programmatic control, no headless browser required
- **Stripe Node SDK 20.3.1**: Server-side billing extending existing Stripe foundation - API version 2026-01-28
- **date-fns 3.x**: Date manipulation for billing periods, time tracking timestamps
- **Upstash/ratelimit**: Edge-compatible rate limiting for admin endpoints and webhooks - distributed state for serverless

**Existing Stack (Unchanged):**
- React Native 0.83+ / Expo for mobile
- Next.js 16.1+ for web dashboard
- PostgreSQL 16+ / Supabase with PostGIS
- Cloudflare Stream for video
- Anthropic Claude API for AI features
- OneSignal for push notifications

### Expected Features (Admin & Billing)

Admin panels for grant-funded legal services differ significantly from commercial legal software. The focus is operational oversight and grant compliance reporting, not client billing or invoicing. White Panther's admin needs center on attorney verification, case monitoring, time documentation, and multi-funder reporting.

**Must have (table stakes):**
- User management with role-based permissions (attorneys, admins, support have different access)
- Attorney profile management with bar verification workflow
- Case overview dashboard with filtering (status, attorney, case type, date range)
- Basic time tracking (manual entry, 15-min increments, case association)
- Grant/funder registry with budget tracking
- Single-grant time allocation per entry
- Basic reporting with CSV export (case volume, time by grant)
- Comprehensive audit trail (all CRUD operations with user, timestamp, before/after values)

**Should have (competitive advantage):**
- Multi-grant time allocation (split single entry across multiple funding sources)
- LSC-compliant outcome tracking (success rates, benefits obtained)
- Grant compliance pre-flight checks (budget validation, deadline alerts)
- Bulk case operations (assignment, reassignment, status updates)
- Client outcome financial tracking (dollar benefits obtained, losses prevented)
- Automated grant report generation (one-click funder-specific formats)

**Defer (v2+):**
- AI-powered time capture (automatically suggests entries from activity)
- Customizable dashboard widgets (drag-and-drop builder)
- Integration with accounting systems (QuickBooks API)
- Mobile admin app (responsive web sufficient initially)

**Anti-features (explicitly avoid):**
- Real-time everything (5-15 min refresh sufficient, avoid WebSocket complexity)
- Complex multi-level approval workflows for time entry (post-entry audit instead)
- Built-in invoicing/payment processing (introduces PCI compliance, trust accounting)
- Feature parity with commercial legal software (Clio/MyCase serve different business model)
- Direct client communication from admin panel (breaks attorney-client relationship)
- Granular case-level access control (creates permission management nightmare)

**Original Platform Features (Existing):**
- One-tap incident recording with automatic cloud backup
- Emergency contact notification with location
- Attorney-client privilege from capture moment (core differentiator)
- AI incident classification and case summaries
- Tiered service model (Standard async vs Premium live attorney)
- Chain of custody preservation for evidence

### Architecture Approach (Admin & Billing Integration)

Admin and billing capabilities extend White Panther's existing Next.js + Supabase architecture using service role bypass pattern. Admins use separate Supabase client with service_role credentials that bypass Row Level Security for operational queries, while regular users continue operating under RLS policies. Middleware-based route protection validates admin roles before rendering any `/admin/*` pages. Billing uses time-series event tracking with usage_events table that supports idempotent inserts and retrospective data import.

**New Components (Admin & Billing):**
1. **Admin Role & Access Layer** — Middleware validates admin role from Supabase Auth metadata, admin API routes use service_role client to query across all users/attorneys/cases, audit logs record all privileged operations
2. **Domain-Driven Admin Modules** — Organized by business function (attorneys/, cases/, billing/, moderation/, system/) rather than generic CRUD, each module uses service_role queries with audit logging
3. **Usage Metering & Billing** — Time-series usage_events table tracks billable operations (AI analysis, storage, notifications), monthly cron aggregates events into invoices with line items, supports multi-grant allocation per case
4. **Grant Reporting Engine** — Pre-computes monthly summaries, funder-as-filter built into queries, generates PDFs with PDFKit for LSC/IOLTA/foundation requirements
5. **Audit & Compliance Infrastructure** — Append-only admin_audit_log table with 7-year retention, logs capture actor, action, resource, authorization basis, stored separately from application data for tamper-evidence

**Existing Architecture (Unchanged):**
- Mobile Client Layer (offline-first, chunked upload with checkpointing)
- Upload Service (pre-signed URLs, hash verification)
- Video Processing Service (Cloudflare Stream)
- AI Classification Service (Claude API with RAG)
- Matching Service (PostGIS proximity + specialty matching)
- Notification Service (OneSignal + SMS fallback)
- Case Management Service (existing database layer)

**Key Admin/Billing Patterns:**
- Service role bypass for admin queries (regular users under RLS, admins bypass for oversight)
- Privilege-blind admin roles (admins see metadata/statistics but NOT case evidence without explicit authorization)
- Retrospective billing data import (created_at vs system_recorded_at timestamps)
- Idempotent usage event tracking (idempotency_key prevents double-billing from retries)
- Materialized views for analytics (avoid scanning entire cases table on every dashboard load)

### Critical Pitfalls (Admin & Billing Specific)

Based on research into grant-funded legal platform deployments and SaaS billing integrations, seven critical failure modes emerge specific to ADDING these features to an existing system. Most severe is privilege breach via over-permissioned admin access, which can waive attorney-client privilege protections. Second is deploying billing without historical data strategy, making grant reports impossible for pre-system periods.

1. **Privilege breach via admin access** — Default "admin sees everything" pattern exposes attorney-client privileged case evidence to unauthorized personnel. AVOID: Implement privilege-blind admin roles where admins query metadata only. Create separate "case reviewer" role with explicit audit trail for privileged access. Require client consent logging before admins view evidence.

2. **Retrofit billing without historical data strategy** — Billing system launches but can't generate reports for grant periods predating deployment, failing primary use case. AVOID: Design schema with created_at vs system_recorded_at timestamps. Plan data migration extracting historical case activity. Validate can generate full prior-year grant report before launch.

3. **Role sprawl and overlapping permissions** — Creating many granular roles (case_viewer, case_editor, evidence_uploader, admin_readonly) that overlap confusingly, creating security gaps. AVOID: Start with 5-7 organization-level roles tied to real jobs. Use role hierarchies (SystemAdmin inherits BillingAdmin). Test permission boundaries for role combinations.

4. **Audit logs that don't meet compliance standards** — Logs exist but lack required fields (precise timestamps, user locations, authorization basis) or retention policies (HIPAA/SEC 6 years, SOX 7 years). AVOID: Log structure must include timestamp with timezone, user_id, user_role, action_type, resource_id, resource_type, IP address, outcome. Store in append-only tamper-evident storage separate from application database. Implement 7-year retention with hot/cold storage strategy.

5. **Broken access control via client-side enforcement** — Admin features check permissions in frontend (hiding UI elements) but don't enforce on backend, allowing attackers to bypass UI and call APIs directly. AVOID: Every protected endpoint must verify user identity, role, and resource access rights. Use authorization middleware. Test with API clients (curl, Postman) that non-admins cannot call admin endpoints.

6. **Grant reporting without multi-funder attribution** — Billing tracks activity but doesn't attribute work to specific grant funders, making funder-specific reports impossible without manual sorting. AVOID: Design case-level funding source tracking with multi-funder support. Capture funding source at case intake. Support percentage allocation across grants.

7. **Billing system ignores existing case states** — New billing system can't handle cases in complex existing states (closed before system existed, transferred between attorneys, partial work done). AVOID: Audit existing database case states before design. Design billing state machine accommodating pre-system activity. Test with real production data, not just synthetic test data.

**Original Platform Pitfalls (Still Relevant):**
- Chain of custody failures (SHA-256 hashing, write-once storage)
- Video upload failures (offline-first, chunked uploads)
- Push notification delivery failures (multi-channel fallback)
- AI bias in classification (mandatory human review)
- Multi-jurisdictional licensing violations (geo-matching)

## Implications for Roadmap

Based on combined research, the admin and billing milestone follows strict security-first ordering: establish access control and audit foundations BEFORE building admin features, then validate admin patterns BEFORE adding billing complexity. This prevents retrofitting security into features and avoids privilege breaches.

### Suggested Phase Structure (Admin & Billing Milestone)

**Phase 1: Admin Foundation (Security & Access Control)**
**Rationale:** Cannot build admin features without role enforcement and audit infrastructure. Attorney-client privilege protection requires privilege-blind roles from day one, not retrofitted later.
**Delivers:** Admin authentication, role-based access control, audit logging, protected admin routes
**Addresses:** User management with roles (FEATURES), middleware-based access control (ARCHITECTURE), privilege breach prevention (PITFALL #1), broken access control prevention (PITFALL #5), audit logging compliance (PITFALL #4)
**Avoids:** Privilege breach, role sprawl, missing audit trails
**Duration estimate:** 2-3 weeks
**Research flag:** Standard patterns - skip research-phase

**Phase 2: Attorney Management (Admin Operations)**
**Rationale:** Highest admin priority is verifying attorneys before they take cases. Validates admin access patterns before expanding to other domains.
**Delivers:** Attorney verification queue, bar number approval workflow, attorney detail pages, verification email notifications
**Addresses:** Attorney profile management (FEATURES), domain-driven admin modules (ARCHITECTURE)
**Uses:** Service role bypass pattern, audit logging from Phase 1
**Avoids:** Building multiple admin domains before validating patterns
**Duration estimate:** 2-3 weeks
**Research flag:** Standard patterns - skip research-phase

**Phase 3: Case Oversight (Operational Visibility)**
**Rationale:** Enables admins to monitor case resolution and flag issues. Tests privilege-blind access patterns with sensitive data.
**Delivers:** All-cases list (service_role queries), case analytics dashboard, flagging system, evidence moderation queue
**Addresses:** Case overview dashboard (FEATURES), privilege-blind admin queries (ARCHITECTURE)
**Uses:** Materialized views for performance, service_role client
**Avoids:** Performance traps from scanning entire cases table
**Duration estimate:** 3-4 weeks
**Research flag:** Standard patterns - skip research-phase

**Phase 4: Billing Infrastructure (Data Foundation)**
**Rationale:** Requires understanding of usage patterns from Phases 1-3. Validates historical data strategy before building user-facing features.
**Delivers:** Billing tables, usage tracking library, instrumented API routes, invoice generation cron, historical data migration
**Addresses:** Basic time tracking, grant/funder registry, single-grant allocation (FEATURES), usage metering architecture (ARCHITECTURE), historical data strategy (PITFALL #2), billing state handling (PITFALL #7)
**Uses:** Time-series event tracking, retrospective import
**Avoids:** Deploying billing without historical completeness
**Duration estimate:** 4-5 weeks
**Research flag:** NEEDS RESEARCH - historical data migration strategy requires deep dive into existing database schema and case lifecycle states

**Phase 5: Billing Admin UI (Oversight & Reporting)**
**Rationale:** Depends on billing data from Phase 4. Admin visibility into revenue and compliance.
**Delivers:** Usage summary dashboard, invoice management UI, revenue analytics, payment reconciliation, manual invoice generation
**Addresses:** Basic reporting with CSV export (FEATURES), grant reporting engine (ARCHITECTURE)
**Uses:** Billing data from Phase 4, admin patterns from Phases 1-3
**Avoids:** Building reporting before data exists
**Duration estimate:** 3-4 weeks
**Research flag:** Standard patterns - skip research-phase

**Phase 6: Multi-Funder Support (Grant Compliance)**
**Rationale:** Extends validated billing system with complex allocation logic. Requires working single-funder billing first.
**Delivers:** Multi-grant time allocation, funder-filtered reporting, grant compliance checks, LSC-compliant outcome tracking
**Addresses:** Multi-grant allocation, outcome tracking, compliance checks (FEATURES), multi-funder attribution (PITFALL #6)
**Uses:** Existing billing tables with funder attribution fields
**Avoids:** Building complex allocation before validating simple case
**Duration estimate:** 3-4 weeks
**Research flag:** NEEDS RESEARCH - LSC grant reporting requirements are complex and evolving, need specific LSC GAR report format research

### Phase Ordering Rationale

- **Security first**: Admin access control (Phase 1) blocks all subsequent admin features until privilege protection is established. Cannot build attorney management or case oversight without validated RBAC.
- **Simple before complex**: Single-grant billing (Phase 4) must work before adding multi-funder complexity (Phase 6). Validates data model and reporting with simple case first.
- **Data before UI**: Billing infrastructure and data migration (Phase 4) precedes admin billing UI (Phase 5). Ensures data exists and is complete before building dashboards.
- **Validate patterns before scaling**: Attorney management (Phase 2) validates service_role queries and audit logging before expanding to case oversight (Phase 3). Proves access patterns work before replicating across domains.
- **Dependency respect**: Case oversight (Phase 3) depends on admin authentication (Phase 1). Billing UI (Phase 5) depends on billing data (Phase 4). Multi-funder (Phase 6) depends on single-funder (Phase 4).

### Integration with Existing Platform

This milestone builds on validated White Panther platform components:
- **Extends existing Supabase backend** with admin tables (user_roles, admin_audit_log, usage_events, invoices)
- **Wraps existing Supabase client** with Refine data provider - no backend changes required
- **Instruments existing API routes** with usage tracking (AI analysis, storage, notifications)
- **Uses existing shadcn/ui patterns** for consistent admin UI
- **Leverages existing Stripe integration** for usage-based billing extensions

### Research Flags

**Phases likely needing deeper research during planning:**
- **Phase 4 (Billing Infrastructure)**: Historical data migration strategy needs deep dive into existing database schema and case lifecycle states. Research how to extract and validate historical time/activity data.
- **Phase 6 (Multi-Funder Support)**: LSC grant reporting requirements are complex and evolving. Research specific LSC GAR report format, outcome codes, and reporting deadlines.

**Phases with well-documented patterns (skip research-phase):**
- **Phase 1 (Admin Foundation)**: RBAC in Next.js + Supabase is well-established pattern with clear documentation. Service role bypass and middleware auth widely documented.
- **Phase 2 (Attorney Management)**: Standard CRUD operations with admin UI. Clear patterns from Refine docs and shadcn/ui data table examples.
- **Phase 3 (Case Oversight)**: Extension of Phase 2 patterns. Same admin access model, different data domain.
- **Phase 5 (Billing Admin UI)**: Builds on validated Phase 4 data model and Phase 1-3 admin UI patterns. Reporting queries documented in TanStack Table and Recharts examples.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack (Admin/Billing) | HIGH | All technologies verified with official sources. Refine 6.0 released January 2026, official Supabase integration verified. PDFKit and TanStack Table production-proven. |
| Stack (Original Platform) | HIGH | All versions verified from official 2026 sources; production-proven combinations. |
| Features (Admin/Billing) | MEDIUM | Based on LegalServer (leading legal aid platform) and LSC requirements. Some features need validation with actual legal aid organizations for priority confirmation. |
| Features (Original Platform) | MEDIUM-HIGH | Table stakes well-documented across competitors; differentiators (privilege from capture) need legal validation. |
| Architecture (Admin/Billing) | HIGH | Service role bypass and RBAC patterns well-documented in Supabase + Next.js ecosystem. Billing architecture patterns verified from Orb, Stripe docs. |
| Architecture (Original Platform) | MEDIUM | Patterns well-documented; upload reliability in adversarial conditions needs prototype testing. |
| Pitfalls (Admin/Billing) | HIGH | Privilege breach risks verified from legal ethics sources (IAPP, ABA). Billing retrofit pitfalls from SaaS implementation guides. Audit compliance from GDPR/FedRAMP sources. |
| Pitfalls (Original Platform) | HIGH | Multiple authoritative sources (Bloomberg Law, ACLU, Harvard Law); case law cited. |

**Overall confidence:** HIGH

Research covers established patterns (Next.js admin panels, Supabase RBAC, usage-based billing) with strong documentation. The novel aspect is applying these to grant-funded legal services, which has less documentation but clear requirements from LSC. Privilege protection requirements are well-established in legal ethics literature.

### Gaps to Address

**During planning (Admin & Billing specific):**
- **Existing case states audit**: Need to query production database to identify all distinct case lifecycle states before designing billing migration. Research cannot determine this without database access.
- **Historical data availability**: Need to verify what historical time/activity data exists in current system and how far back it goes. Critical for Phase 4 migration planning.
- **LSC report format specifics**: Research identified LSC reporting requirements at high level, but exact report format, outcome codes, and data mappings need deeper investigation during Phase 6 planning.

**During implementation (Admin & Billing):**
- **Privilege protection validation**: Work with legal counsel to confirm privilege-blind admin role design meets professional responsibility requirements for organization's jurisdiction.
- **Grant funder requirements**: As specific grant funders are onboarded, research their report formats and due dates. Template approach allows adding funder-specific templates as needed.

**Original platform gaps (from 2026-02-02 research):**
- Privilege attachment timing legal validation
- Multi-jurisdiction privilege rules
- Background upload reliability testing (iOS 26.1 PhotoKit)
- PostGIS performance benchmarking at scale
- AI classification accuracy evaluation

## Sources

### Admin Panel & Billing Research (2026-02-11)
**Primary (HIGH confidence):**
- [Refine GitHub Repository](https://github.com/refinedev/refine) - Version 6.0.0 verified, Supabase integration confirmed
- [Supabase + Refine Tutorial](https://supabase.com/docs/guides/getting-started/tutorials/with-refine) - Official integration guide
- [Stripe npm package](https://www.npmjs.com/package/stripe) - Version 20.3.1, API 2026-01-28 verified
- [PDFKit npm package](https://www.npmjs.com/package/pdfkit) - Version 0.15.x verified
- [LSC Reporting Requirements](https://www.lsc.gov/i-am-grantee/grantee-guidance/lsc-reporting-requirements) - Official LSC requirements
- [Supabase Row Level Security Complete Guide](https://designrevision.com/blog/supabase-row-level-security) - RLS patterns
- [Best practice considerations for preserving attorney-client privilege | IAPP](https://iapp.org/news/a/best-practice-considerations-for-preserving-attorney-client-privilege) - Legal ethics requirements
- [What Is an Audit Log for Compliance? | Kiteworks](https://www.kiteworks.com/regulatory-compliance/audit-log/) - Compliance requirements

**Secondary (MEDIUM confidence):**
- [LegalServer Features](https://www.legalserver.org/features/) - Leading legal aid platform, table stakes features
- [Orb Billing System Architecture](https://www.withorb.com/blog/billing-architecture) - Usage metering patterns
- [Next.js SaaS Dashboard Best Practices](https://www.ksolves.com/blog/next-js/best-practices-for-saas-dashboards)
- [Role-Based Access Control Best Practices for 2026](https://www.techprescient.com/blogs/role-based-access-control-best-practices/)

### Original Platform Research (2026-02-02)
**Primary (HIGH confidence):**
- React Native 0.83 Release Notes - mobile framework versions
- Next.js 16.1 Blog - web framework versions
- Supabase Documentation - backend platform features
- Anthropic Claude API Documentation - AI capabilities
- Cloudflare Stream Documentation - video platform

**Secondary (MEDIUM confidence):**
- TurnSignl - competitor feature validation
- Mobile Justice ACLU - safety app patterns
- Chain of custody ISO/IEC 27037:2012 - evidence standards
- Bloomberg Law AI privilege analysis - technology risks
- Mobley v. Workday case - AI bias precedent

---
*Research completed: 2026-02-11 (admin/billing), 2026-02-02 (original platform)*
*Synthesized by: GSD Research Synthesizer Agent*
*Ready for roadmap: yes*
