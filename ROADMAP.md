# Roadmap

White Panther is early-stage. The core platform works — a user can record, upload, get matched to an attorney, and that attorney gets notified. That's the essential loop and it functions.

This document is honest about what remains. We're open sourcing now to find the people who want to help close these gaps.

---

## What Works Today

- One-tap mobile recording (audio/video + GPS)
- Resumable encrypted upload to Cloudflare Stream (TUS protocol)
- AI incident classification (Claude API — ICE, arrest, traffic stop, workplace raid, protest, other)
- Attorney matching algorithm (proximity + jurisdiction + specialization + availability + caseload)
- Real-time push notification to matched attorney (OneSignal)
- Attorney web dashboard (case list, case detail, evidence viewer, AI notes)
- Evidence chain of custody and audit log
- Admin panel (settings, audit logs)
- Supabase auth with Row Level Security

---

## What's Incomplete

### 🔴 Blocks Production Use

**Geocoding integration**
The matching algorithm calculates proximity via Haversine but cannot reliably reverse-geocode GPS coordinates to state. Without this, jurisdiction-aware attorney matching degrades silently. A reverse geocoding service (Google Maps, Mapbox, or Nominatim) must be integrated before real-world deployment.

**Rate limiting**
No API endpoints have rate limits. This is a denial-of-service risk and must be addressed before public deployment.

**Field-level encryption**
GPS coordinates, phone numbers, and full names are stored in Supabase without field-level encryption. RLS provides access control, but at-rest encryption of sensitive fields is required before handling real user data.

**Legal review of privilege protection**
The attorney-client privilege architecture is conceptually correct but has not been reviewed by legal counsel. This must happen before deployment.

### 🟡 High Priority — Near-Term

**AI case summarization** — The `/api/ai/summarize` endpoint exists; implementation is partial. Attorneys need structured case summaries (timeline, key facts, legal issues, recommended actions) automatically generated.

**Bar license verification** — The `bar_verified` field exists in the schema but there is no verification flow. Unverified attorneys can currently onboard. A verification step (State Bar API, manual review, or document upload) is required.

**SMS notifications** — Twilio is configured in env but not integrated. Emergency contact notification via SMS is a critical safety feature for users whose phone may be seized.

**Case status state machine** — Status transitions (pending → matched → accepted → live → resolved) exist but are not enforced. Invalid transitions are possible.

**Cascade rejection UX** — When an attorney declines a case, the cascade matching API runs, but the user-facing experience of this flow is incomplete.

**Unit test coverage** — The project has Playwright E2E tests but no unit tests. The matching algorithm, AI parsing, and upload state machine all need unit coverage. Target: 60%+ coverage before first public deployment.

### 🟢 Lower Priority — Future

**Monitoring and alerting** — No observability. Matching failures, upload failures, and API errors are silent. Need metrics, dashboards, and alerts.

**Multilingual support** — Documentation for multilingual materials exists but UI is English-only. Spanish support is the highest priority given the primary user community.

**Mobile home screen polish** — Core recording flows work; some secondary screens are scaffolded.

**Admin role enforcement** — Admin panel exists; role-based access control may be incomplete.

**Twilio SMS full integration** — Emergency contact notification via SMS when user is in an encounter.

**malpractice insurance validation** — Schema captures this; no enforcement.

**GDPR / data retention policies** — No automated data retention or deletion workflows.

**OpenAPI documentation** — 14 API endpoints with no spec. Needed for contributors and org deployments.

**Deployment automation** — No docker-compose, Terraform, or CI/CD templates. Organizations deploying this need a clearer path.

---

## How to Help

See [CONTRIBUTING.md](./CONTRIBUTING.md) for where to start. The geocoding integration and unit tests are the highest-leverage contributions right now.

Open an issue if you want to discuss approach before starting work on anything in the 🔴 or 🟡 categories.

---

## Version History

| Version | Date | Notes |
|---|---|---|
| 0.1.0 | 2026-02-07 | Demo complete — core loop working |
| 0.2.0 | 2026-03-20 | Open sourced |
