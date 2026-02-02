# Technology Stack

**Project:** White Panther - Civil Rights Protection Platform
**Researched:** 2026-02-02
**Overall Confidence:** HIGH

## Executive Summary

This stack prioritizes attorney-client privilege protection, real-time video capabilities, and production reliability. Core decisions:
- **React Native** for mobile (better native integration for video recording than Flutter)
- **Next.js 16+** for web dashboard (mature SSR, App Router, Turbopack performance)
- **PostgreSQL + PostGIS** for primary database (ACID compliance for legal data, geospatial for matching)
- **Supabase** as backend platform (Postgres-based, real-time, authentication, RLS for privilege boundaries)
- **Cloudflare Stream** for video (handles storage, encoding, delivery with better economics than AWS)
- **Anthropic Claude API** for AI features (frontier performance, strong reasoning for legal analysis)

---

## Mobile Application

### Core Framework

| Technology | Version | Purpose | Rationale |
|------------|---------|---------|-----------|
| **React Native** | 0.83+ | Mobile app framework | Better native integration for video recording, background uploads. New Architecture (TurboModules, Fabric) eliminates JavaScript bridge. 78% less performance gap vs Flutter. [Source](https://www.simplilearn.com/tutorials/reactjs-tutorial/flutter-vs-react-native) |
| **Expo** (managed workflow) | Latest stable | Build toolchain | Background tasks via `expo-background-fetch`, seamless integration. Modern Expo Modules API handles native features. Fastest path to production for startups. [Source](https://dev.to/eira-wexford/run-react-native-background-tasks-2026-for-optimal-performance-d26) |
| **TypeScript** | 5.9+ | Type safety | 43% reduction in runtime errors for large-scale apps. Industry standard at 78% adoption. TypeScript 7 (Go-based, 10x faster) targets mid-2026. [Source](https://www.nucamp.co/blog/typescript-fundamentals-in-2026-why-every-full-stack-developer-needs-type-safety) |
| **React** | 19.2+ | UI library | Shipped with React Native 0.83. React Compiler 1.0 now stable. [Source](https://www.lucentinnovation.com/resources/it-insights/react-native-0-83) |

**Confidence:** HIGH - All versions verified from official sources, React Native 0.83 released December 2025.

### Video Recording & Upload

| Library | Version | Purpose | Rationale |
|---------|---------|---------|-----------|
| **react-native-background-upload** | Latest | Background file upload | Industry-standard solution. Leverages native APIs (iOS PhotoKit Background Resource Upload extension in iOS 26.1). Keeps uploads running after app termination. [Source](https://copyprogramming.com/howto/react-native-background-upload) |
| **react-native-camera** or **expo-camera** | Latest | Video recording | Expo Camera for managed workflow simplicity. Native camera integration with configurable quality, format. |
| **expo-av** | Latest | Audio/video playback | Video preview before upload, incident playback for attorneys. |

**Critical Implementation Notes:**
- iOS 26.1 provides PhotoKit's Background Resource Upload extension - use this for cloud backup independent of app lifecycle
- Android enforces stricter background execution policies in 2026 - use proper foreground services with persistent notification
- Implement chunked uploads with resumable transfers for reliability when phone seized
- Background execution time: iOS ~10-30 minutes via normal APIs, but PhotoKit extension removes limit for media uploads

**Confidence:** HIGH - iOS 26.1 background upload capabilities verified, react-native-background-upload widely adopted.

### Push Notifications

| Technology | Version | Purpose | Rationale |
|------------|---------|---------|-----------|
| **OneSignal** | Latest SDK | Push notifications | More advanced targeting/segmentation than FCM. Better analytics. Feature-rich free tier (unlimited mobile push, segmentation, A/B testing). Works in China (FCM blocked). Attorney SLA notifications require sophisticated routing. [Source](https://ably.com/compare/firebase-vs-onesignal) |

**Alternative:** Firebase Cloud Messaging (FCM) - Free, Google-backed, simpler integration. Choose if already using Firebase Auth or basic notifications sufficient.

**Confidence:** HIGH - OneSignal production-ready, widely adopted for sophisticated notification needs.

---

## Web Dashboard

### Frontend Framework

| Technology | Version | Purpose | Rationale |
|------------|---------|---------|-----------|
| **Next.js** | 16.1+ | React metaframework | Turbopack (5-10x faster Fast Refresh, 2-5x faster builds) stable as default. React Server Components stable. App Router mature with layout deduplication. Attorney dashboard needs SSR for fresh data. [Source](https://nextjs.org/blog/next-16-1) |
| **React** | 19.2+ | UI library | React Compiler 1.0 stable (automatic optimization). [Source](https://nextjs.org/blog/next-16) |
| **TypeScript** | 5.9+ | Type safety | Same rationale as mobile. |
| **Tailwind CSS** | 4.x | Styling | Utility-first CSS. Fast iteration. Popular in Next.js ecosystem. |
| **shadcn/ui** | Latest | UI components | Accessible components built on Radix UI. Copy-paste approach (not npm dependency). TypeScript-first. |

**Confidence:** HIGH - Next.js 16.1 released December 2025, versions verified.

### State Management

| Technology | Version | Purpose | Rationale |
|------------|---------|---------|-----------|
| **Zustand** | Latest | Client state | Lightweight (1kb), simple API, no boilerplate. Better DX than Redux for most use cases. |
| **TanStack Query** (React Query) | v5 | Server state/caching | Declarative data fetching, caching, synchronization. Industry standard for API state management. |

**Confidence:** HIGH - Both libraries production-proven, stable APIs.

---

## Backend & Database

### Backend Platform

| Technology | Version | Purpose | Rationale |
|------------|---------|---------|-----------|
| **Supabase** | Latest | Backend-as-a-Service | Open-source, PostgreSQL-based (vs Firebase NoSQL). Real-time subscriptions via WebSockets. Row-Level Security (RLS) for attorney-client privilege boundaries. REST + GraphQL auto-generated. Better cost predictability than Firebase. [Source](https://hackceleration.com/supabase-review/) |

**Why Supabase over Firebase:**
- **Legal compliance:** SQL ACID transactions critical for attorney-client privilege data integrity
- **RLS for privilege boundaries:** Row-Level Security policies enforce data access at database level
- **Real-time with SQL power:** WebSocket subscriptions + complex queries (Firebase real-time is NoSQL-only)
- **Open-source:** Self-host option if compliance requires (attorney-client privilege may require specific hosting)
- **Cost:** More predictable pricing, no sudden bill spikes from NoSQL document reads

**Confidence:** HIGH - Supabase production-ready, RLS widely used for multi-tenant SaaS security.

### Primary Database

| Technology | Version | Purpose | Rationale |
|------------|---------|---------|-----------|
| **PostgreSQL** | 16+ | Relational database | ACID compliance for legal data. Strong authentication (roles-based). Industry standard for transactional workloads. Required for legal tech: "reasonable precautions" for client data protection. [Source](https://www.datacamp.com/blog/postgresql-vs-mongodb) |
| **PostGIS** | Latest | Geospatial extension | Proximity-based attorney matching (distance queries, nearest neighbor). GiST index for efficient geospatial lookups. Industry standard for location queries. [Source](https://neon.com/guides/geospatial-search) |

**Why PostgreSQL over MongoDB:**
- Legal practice requires **strong transactional guarantees** (ACID) for attorney-client privileged data
- PostgreSQL's role-based authentication aligns with **least privilege principle** for law firms
- Complex reporting queries (case history, billing, analytics) require SQL joins
- PostGIS provides **native geospatial** (proximity matching: attorneys within X miles, by jurisdiction)

**MongoDB use case:** Document storage for unstructured incident reports, but NOT for privileged data or billing.

**Confidence:** HIGH - PostgreSQL security features verified, PostGIS standard for geospatial queries.

### API Layer

| Technology | Version | Purpose | Rationale |
|------------|---------|---------|-----------|
| **tRPC** | v11 | Type-safe API | End-to-end TypeScript type safety (mobile → web → backend). Zero manual typing. Request batching, subscriptions for real-time. Ideal for TypeScript-first monorepos. Faster than GraphQL (less overhead). [Source](https://dev.to/dataformathub/rest-vs-graphql-vs-trpc-the-ultimate-api-design-guide-for-2026-8n3) |

**Alternative:** REST - Use if exposing public API to non-TypeScript clients (e.g., third-party integrations). tRPC tied to TypeScript.

**Alternative:** GraphQL - Use if data requirements highly variable, aggregating multiple backend sources. More overhead than tRPC.

**Recommendation:** Start with tRPC for internal mobile/web apps. Add REST endpoints for public API later if needed.

**Confidence:** HIGH - tRPC production-proven for TypeScript stacks, active development.

---

## Video Storage & Streaming

| Technology | Version | Purpose | Rationale |
|------------|---------|---------|-----------|
| **Cloudflare Stream** | Latest | Video storage, encoding, delivery | Integrated platform: handles storage, encoding (AI-driven perceptual encoding), global CDN delivery. Pricing: $5/1000 min stored + $1/1000 min delivered. Simpler than AWS (no need to orchestrate S3 + MediaConvert + CloudFront). Edge AI for captioning, content moderation. [Source](https://www.cloudflare.com/application-services/solutions/stream-delivery/) |

**Why Cloudflare Stream over AWS:**
- **Simplicity:** Single service vs AWS multi-service orchestration (S3 + Kinesis Video Streams + MediaConvert + CloudFront)
- **Cost transparency:** Flat rate vs complex AWS pricing (storage + encoding + egress)
- **Edge AI:** Built-in captioning, object detection (useful for incident classification)
- **Global CDN:** 330 cities, 125 countries

**AWS Alternative (if already AWS-heavy):**
- **AWS Kinesis Video Streams:** Ingest from mobile devices (edge devices, smartphones, security cameras)
- **AWS S3:** Storage
- **AWS Elemental MediaConvert:** Encoding
- **AWS CloudFront:** CDN delivery (600+ edge locations, $0.085/GB bandwidth vs Cloudflare's economics)

**Recommendation:** Start with Cloudflare Stream for simplicity. Consider AWS if already using AWS services (Lambda, SageMaker) or need HIPAA compliance (attorney-client privilege may require specific certifications).

**Confidence:** HIGH - Cloudflare Stream widely used for video platforms, pricing verified.

---

## AI & LLM Integration

### LLM Provider

| Technology | Version | Purpose | Rationale |
|------------|---------|---------|-----------|
| **Anthropic Claude API** | Opus 4.5 / Sonnet 4.5 | Incident classification, summarization, case notes | Production-ready, reliable reasoning. Haiku 4.5 ($1/$5/M tokens) for speed, Sonnet 4.5 ($3/$15) for balanced, Opus 4.5 ($15/$75) for flagship legal analysis. Prompt caching (90% savings on repeated context). Batch API (50% discount). [Source](https://hackceleration.com/anthropic-review/) |

**Model Selection:**
- **Haiku 4.5:** Real-time incident classification (fast, cheap)
- **Sonnet 4.5:** Case summaries, incident reports (balanced intelligence/cost)
- **Opus 4.5:** Complex legal analysis, case notes requiring deep reasoning (flagship performance)

**Why Claude over OpenAI:**
- **Legal reasoning:** Claude's training emphasizes harmlessness, honesty - critical for legal content
- **Context windows:** 200K tokens (entire case files)
- **Prompt caching:** 90% savings when analyzing multiple incidents with same legal framework

**Multi-provider strategy:** Implement fallback to OpenAI GPT-4 (or GPT-5 if available) for redundancy. Use API gateway with automatic failover for production reliability.

**Confidence:** HIGH - Claude API production-ready, widely adopted. Latest model releases verified (Opus 4.5 November 2025).

### AI Infrastructure

| Technology | Purpose | Rationale |
|------------|---------|-----------|
| **Vercel AI SDK** | LLM integration | Type-safe streaming, structured output, tool calling. Multi-provider support (Claude, OpenAI, local models). Works with Next.js Server Actions. |
| **LangChain** (optional) | Complex workflows | Use only if building complex multi-step workflows (e.g., case research with document retrieval). Start without it - avoid over-engineering. |

**Confidence:** MEDIUM - Vercel AI SDK mature, but AI tooling ecosystem changes rapidly. Monitor for updates.

---

## Authentication & Authorization

| Technology | Version | Purpose | Rationale |
|------------|---------|---------|-----------|
| **Supabase Auth** | Built-in | User authentication | Email/password, social logins, MFA. JWT-based (industry standard). Integrated with Supabase RLS. [Source](https://supabase.com/alternatives/supabase-vs-firebase) |
| **Row-Level Security (RLS)** | PostgreSQL native | Authorization | Enforce attorney-client privilege at database level. Each user/attorney sees only their data. Critical for legal compliance. |

**RLS Policy Examples:**
- Users see only their own incidents
- Attorneys see only incidents matched to them (by tier, jurisdiction)
- Admins see aggregate analytics (no privileged content without explicit access)

**Why not separate auth service (Auth0, Clerk):**
- Supabase Auth tightly integrated with RLS policies
- Reduces complexity, cost
- JWT standard means easy migration if needed

**Confidence:** HIGH - Supabase Auth production-ready, RLS widely used for multi-tenant security.

---

## Payments & Billing

| Technology | Version | Purpose | Rationale |
|------------|---------|---------|-----------|
| **Stripe** | Latest API | Subscription billing | Usage-based pricing (tier upgrades, overage). Hybrid model: flat rate + usage (e.g., Premium tier + per-minute attorney response). Meters API for real-time usage events. [Source](https://docs.stripe.com/billing/subscriptions/usage-based) |

**Billing Model:**
- **Standard tier:** Flat monthly fee
- **Premium tier:** Flat monthly + usage-based (attorney response minutes, priority SLA)
- **Attorney billing:** Per-case or subscription models

**Stripe Features Used:**
- Subscriptions with multiple pricing models
- Usage-based billing with Meters API (track attorney response time, video minutes)
- Webhooks for subscription lifecycle events
- Customer portal for self-service

**Confidence:** HIGH - Stripe industry standard for SaaS billing, usage-based pricing well-documented.

---

## Infrastructure & Deployment

### Hosting Platform

| Technology | Purpose | Rationale |
|------------|---------|-----------|
| **AWS** | Infrastructure | Video streaming is bandwidth-intensive. AWS CloudFront ($0.085/GB) vs Vercel bandwidth ($0.15/GB) = 43% savings at scale. Attorney-client privilege may require HIPAA compliance (AWS supports). Use AWS for heavy workloads. [Source](https://www.stacktape.com/blog/nextjs-price-performance-comparison-aws) |
| **Vercel** (optional) | Next.js dashboard | Simplest Next.js deployment. Use for low-traffic dashboard if cost acceptable. Free tier: 100GB bandwidth. Pro tier: $20/mo includes 1TB bandwidth, then $40/100GB overage. |

**Recommendation:**
1. **AWS for video platform** (bandwidth economics, compliance)
2. **Vercel for marketing site** (fast iteration, simple deployment)
3. **AWS for production dashboard** (cost control at scale)

**AWS Services:**
- **AWS Amplify:** Next.js hosting (40% cheaper than Vercel at scale, requires AWS expertise)
- **AWS Lambda:** Serverless functions (background processing, webhooks)
- **AWS S3:** Video storage (if not using Cloudflare Stream)
- **AWS CloudFront:** CDN (video delivery)

**Confidence:** HIGH - Cost comparisons verified, AWS vs Vercel tradeoffs well-documented.

### Encryption & Security

| Technology | Purpose | Rationale |
|------------|---------|-----------|
| **AWS KMS** | Encryption at rest | Hardware Security Modules (FIPS 140-2). Customer-managed keys for attorney-client privileged data. Full audit trail (CloudTrail logs every key use). [Source](https://docs.aws.amazon.com/network-firewall/latest/developerguide/kms-encryption-at-rest.html) |
| **TLS 1.3** | Encryption in transit | Industry standard. All API calls, video uploads encrypted. |

**Legal Compliance:**
- **Attorney-client privilege:** Encryption at rest + access controls = "reasonable precautions"
- **Audit trail:** CloudTrail logs prove when/how privileged data accessed
- **Key ownership:** Customer-managed keys (not AWS-managed) for legal defensibility

**Confidence:** HIGH - AWS KMS widely used for regulated industries (HIPAA, GDPR).

---

## Monitoring & Observability

| Technology | Purpose | Rationale |
|------------|---------|---------|-----------|
| **Sentry** | Error tracking | Application-level error tracking. Real-time error aggregation, performance monitoring. Better than DataDog for error-specific needs. [Source](https://betterstack.com/community/comparisons/datadog-vs-sentry/) |
| **DataDog** (optional) | Full-stack observability | Use if need infrastructure monitoring (server metrics, logs, traces). LLM Observability for AI monitoring. More expensive, overkill for MVP. [Source](https://www.datadoghq.com/product/llm-observability/) |
| **Vercel Analytics** (if using Vercel) | Web analytics | Built-in, privacy-friendly. Core Web Vitals, page views. |

**Recommendation:**
- **Start with Sentry** for error tracking (free tier: 5K events/month)
- **Add DataDog later** if need full-stack observability (enterprise scale, AI monitoring)

**Confidence:** HIGH - Sentry industry standard for error tracking, DataDog for full observability.

---

## Developer Tools

| Technology | Purpose | Rationale |
|------------|---------|---------|-----------|
| **ESLint** | Linting | TypeScript code quality. Catch errors before runtime. |
| **Prettier** | Code formatting | Consistent formatting. No arguments over style. |
| **Husky** | Git hooks | Pre-commit hooks (lint, format, type-check). Prevent bad code from reaching repo. |
| **GitHub Actions** | CI/CD | Automated testing, builds, deployments. Free for public repos, affordable for private. |
| **Turborepo** (optional) | Monorepo build system | If organizing mobile + web + backend in single repo. Faster builds with caching. |

**Confidence:** HIGH - Standard developer tooling, widely adopted.

---

## Supporting Libraries

### Mobile

| Library | Purpose | When to Use |
|---------|---------|-------------|
| **React Navigation** | Navigation | Stack, tab, drawer navigation. Standard for React Native. |
| **react-native-maps** | Maps | Show attorney proximity, incident locations. Uses native MapKit (iOS) / Google Maps (Android). |
| **react-native-permissions** | Permissions | Camera, microphone, location permissions. Cross-platform API. |
| **react-native-config** | Environment variables | Manage API keys, environment-specific config. |
| **@react-native-async-storage/async-storage** | Local storage | Persist user preferences, offline data. |

### Web

| Library | Purpose | When to Use |
|---------|---------|-------------|
| **next-auth** | Authentication (if not using Supabase Auth) | OAuth providers (Google, Apple). JWT handling. |
| **Mapbox GL JS** | Maps | Attorney proximity on web dashboard. Better than Google Maps for custom styling. |
| **date-fns** | Date manipulation | Timezone-aware date handling (critical for attorney SLAs across jurisdictions). |
| **zod** | Schema validation | Runtime type validation for API inputs. Works with tRPC. |
| **react-hook-form** | Form management | Attorney profile forms, incident reports. Better performance than Formik. |

**Confidence:** HIGH - All libraries production-proven, stable APIs.

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| **Mobile Framework** | React Native | Flutter | Flutter has better raw performance, but React Native's native module integration better for video recording, background tasks. JavaScript ecosystem advantage (shared code with web). |
| **Backend** | Supabase (Postgres) | Firebase (NoSQL) | Legal data requires ACID transactions, not eventual consistency. RLS for privilege boundaries. Supabase open-source (self-host option). |
| **API** | tRPC | GraphQL | GraphQL has over-fetching prevention, but tRPC simpler for TypeScript stacks. Less overhead, better DX. GraphQL better for public APIs. |
| **Video** | Cloudflare Stream | AWS Kinesis + S3 + CloudFront | AWS more powerful but complex (multi-service orchestration). Cloudflare simpler, flat pricing. Choose AWS if need HIPAA compliance. |
| **LLM** | Anthropic Claude | OpenAI GPT-4 | Both production-ready. Claude's reasoning strength better for legal analysis. Implement multi-provider fallback for redundancy. |
| **Hosting** | AWS | Vercel | Vercel simpler for Next.js, but bandwidth costs 43% higher ($0.15/GB vs $0.085/GB). Video platform needs AWS economics. Use Vercel for marketing site only. |
| **Notifications** | OneSignal | Firebase Cloud Messaging | OneSignal better targeting/segmentation (critical for attorney SLAs). Works in China (FCM blocked). Better analytics. Use FCM if already using Firebase. |
| **Monitoring** | Sentry | DataDog | Sentry focused on errors (better for MVP). DataDog full-stack observability (enterprise scale, higher cost). Start with Sentry. |

---

## Installation

### Mobile (React Native + Expo)

```bash
# Initialize Expo project
npx create-expo-app white-panther-mobile --template
cd white-panther-mobile

# Core dependencies
npx expo install expo-av expo-camera expo-background-fetch
npm install @react-navigation/native @react-navigation/stack
npm install react-native-maps react-native-permissions
npm install @react-native-async-storage/async-storage
npm install react-native-config

# Background upload
npm install react-native-background-upload

# Push notifications
npm install onesignal-expo-plugin

# Dev dependencies
npm install -D @types/react @types/react-native
npm install -D eslint prettier
```

### Web (Next.js)

```bash
# Initialize Next.js project
npx create-next-app@latest white-panther-web --typescript --tailwind --app
cd white-panther-web

# Core dependencies
npm install @supabase/supabase-js @supabase/auth-helpers-nextjs
npm install @trpc/server @trpc/client @trpc/react-query @trpc/next
npm install @tanstack/react-query zustand
npm install zod react-hook-form @hookform/resolvers
npm install date-fns
npm install mapbox-gl @types/mapbox-gl

# UI components
npx shadcn-ui@latest init

# AI
npm install ai @anthropic-ai/sdk

# Payments
npm install stripe @stripe/stripe-js

# Dev dependencies
npm install -D eslint prettier husky
```

### Backend (Supabase)

```bash
# Initialize Supabase project (local development)
npx supabase init
npx supabase start

# Database migrations will go in supabase/migrations/
# RLS policies will be defined in SQL migration files
```

---

## Database Schema (Preliminary)

### Core Tables

```sql
-- Users (Standard/Premium tier)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('standard', 'premium')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Attorneys (by tier, jurisdiction, specialization)
CREATE TABLE attorneys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('live', 'priority', 'standard')),
  jurisdiction TEXT[], -- array of jurisdictions
  specializations TEXT[], -- array of specializations
  location GEOGRAPHY(POINT, 4326), -- PostGIS for proximity
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Incidents (attorney-client privileged)
CREATE TABLE incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) NOT NULL,
  attorney_id UUID REFERENCES attorneys(id),
  video_url TEXT NOT NULL, -- Cloudflare Stream URL
  location GEOGRAPHY(POINT, 4326), -- PostGIS
  classification TEXT, -- AI-generated
  summary TEXT, -- AI-generated
  status TEXT NOT NULL CHECK (status IN ('uploaded', 'matched', 'reviewed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Attorney-Client Matching (real-time proximity + tier + specialization)
CREATE TABLE matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID REFERENCES incidents(id) NOT NULL,
  attorney_id UUID REFERENCES attorneys(id) NOT NULL,
  distance_meters FLOAT, -- calculated via PostGIS
  matched_at TIMESTAMPTZ DEFAULT NOW()
);
```

### RLS Policies (Attorney-Client Privilege)

```sql
-- Users see only their own incidents
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own incidents"
  ON incidents FOR SELECT
  USING (auth.uid() = user_id);

-- Attorneys see only matched incidents
CREATE POLICY "Attorneys see matched incidents"
  ON incidents FOR SELECT
  USING (
    attorney_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM matches
      WHERE matches.incident_id = incidents.id
      AND matches.attorney_id = auth.uid()
    )
  );
```

---

## Configuration Management

### Environment Variables

**.env.local (Next.js)**
```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx
SUPABASE_SERVICE_ROLE_KEY=eyJxxx

# Anthropic Claude
ANTHROPIC_API_KEY=sk-ant-xxx

# Cloudflare Stream
CLOUDFLARE_STREAM_ACCOUNT_ID=xxx
CLOUDFLARE_STREAM_API_TOKEN=xxx

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxx
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx

# AWS (if using)
AWS_ACCESS_KEY_ID=xxx
AWS_SECRET_ACCESS_KEY=xxx
AWS_REGION=us-east-1

# OneSignal
NEXT_PUBLIC_ONESIGNAL_APP_ID=xxx
ONESIGNAL_API_KEY=xxx
```

**app.json (Expo)**
```json
{
  "expo": {
    "extra": {
      "supabaseUrl": "https://xxx.supabase.co",
      "supabaseAnonKey": "eyJxxx",
      "oneSignalAppId": "xxx"
    }
  }
}
```

**Security Notes:**
- NEVER commit secrets to git
- Use AWS Secrets Manager or Vercel Environment Variables for production
- Rotate API keys quarterly
- Use different keys for dev/staging/prod

---

## Version Summary

| Technology | Current Version | Confidence | Verified Source |
|------------|----------------|------------|-----------------|
| React Native | 0.83+ | HIGH | [React Native 0.83](https://www.lucentinnovation.com/resources/it-insights/react-native-0-83) |
| React | 19.2+ | HIGH | [React Native Wrapped 2025](https://www.callstack.com/blog/react-native-wrapped-2025-a-month-by-month-recap-of-the-year) |
| Next.js | 16.1+ | HIGH | [Next.js 16.1](https://nextjs.org/blog/next-16-1) |
| TypeScript | 5.9+ | HIGH | [TypeScript 5.9](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-9.html) |
| PostgreSQL | 16+ | HIGH | Industry standard |
| Supabase | Latest | HIGH | [Supabase Review 2026](https://hackceleration.com/supabase-review/) |
| Anthropic Claude | Opus 4.5 / Sonnet 4.5 | HIGH | [Anthropic Review 2026](https://hackceleration.com/anthropic-review/) |

---

## Cost Projections (Rough Estimates)

### MVP (100 users, 10 attorneys, 1000 incidents/month)

| Service | Cost/Month | Notes |
|---------|-----------|-------|
| Supabase Pro | $25 | 8GB database, 50GB bandwidth |
| Cloudflare Stream | ~$50 | 5000 min stored, 5000 min delivered |
| Anthropic Claude API | ~$100 | Sonnet 4.5 for most tasks, Haiku for classification |
| OneSignal | $0 | Free tier (unlimited mobile push) |
| Stripe | 2.9% + $0.30 | Per transaction |
| AWS/Vercel | ~$100 | Next.js hosting, bandwidth |
| Sentry | $0 | Free tier (5K events/month) |
| **Total** | **~$275/month** | Excludes transaction fees |

### Scale (10K users, 500 attorneys, 100K incidents/month)

| Service | Cost/Month | Notes |
|---------|-----------|-------|
| Supabase Team | $599 | 250GB database, 250GB bandwidth |
| Cloudflare Stream | ~$5000 | 500K min stored, 500K min delivered |
| Anthropic Claude API | ~$2000 | Higher usage, batch API discounts |
| OneSignal | $0 | Still free tier |
| Stripe | 2.9% + $0.30 | Per transaction |
| AWS | ~$2000 | CloudFront bandwidth (23TB @ $0.085/GB = $2000) |
| Sentry | $26 | Team tier (50K events/month) |
| **Total** | **~$9625/month** | Excludes transaction fees |

**Bandwidth is the killer:** Video streaming at scale requires CDN optimization. Consider tiered video quality (lower quality for initial upload, higher quality for attorney review).

---

## Open Questions & Risks

### Open Questions
1. **HIPAA compliance:** Does attorney-client privilege require HIPAA? (Probably not, but some law firms may require)
2. **Data residency:** Do jurisdictions require data stored in-region? (May need multi-region setup)
3. **Video retention:** How long to keep videos? (Storage costs scale linearly with retention)
4. **Attorney licensing:** API to verify attorney bar membership? (Third-party integration)

### Technical Risks
1. **Background upload reliability:** iOS/Android background task limits may fail in edge cases (phone seized mid-upload)
   - **Mitigation:** Chunked uploads, resumable transfers, retry logic
2. **Real-time matching latency:** PostGIS proximity queries may be slow at scale
   - **Mitigation:** GiST indexes, denormalize attorney availability into cache
3. **AI hallucination:** Claude may misclassify incidents or generate incorrect legal summaries
   - **Mitigation:** Human review (attorney confirms AI summary), confidence scores, audit trail
4. **Bandwidth costs:** Video streaming costs grow linearly with users
   - **Mitigation:** Tiered video quality, CDN optimization, user pays for high-quality downloads

### Compliance Risks
1. **Attorney-client privilege breach:** RLS policy bugs could expose privileged data
   - **Mitigation:** Extensive RLS testing, security audits, penetration testing
2. **Encryption key management:** Lost KMS keys = lost data
   - **Mitigation:** Key rotation policies, backup keys, HSM for production

---

## Next Steps (Post-Research)

1. **Prototype video upload:** Test react-native-background-upload reliability (iOS 26.1 PhotoKit extension)
2. **RLS policy design:** Map attorney-client privilege rules to PostgreSQL RLS policies
3. **PostGIS proximity testing:** Benchmark nearest-neighbor queries with 10K attorneys
4. **AI classification testing:** Evaluate Claude classification accuracy on sample incident videos
5. **Cost modeling:** Refine bandwidth estimates based on video quality, duration, user growth
6. **Compliance review:** Consult legal counsel on attorney-client privilege + cloud storage requirements

---

## Sources

### Framework Comparisons
- [Flutter vs React Native 2026](https://www.simplilearn.com/tutorials/reactjs-tutorial/flutter-vs-react-native)
- [React Native Background Tasks 2026](https://dev.to/eira-wexford/run-react-native-background-tasks-2026-for-optimal-performance-d26)
- [React Native Background Upload Guide](https://copyprogramming.com/howto/react-native-background-upload)
- [Next.js 16.1 Release](https://nextjs.org/blog/next-16-1)
- [Next.js Best Practices 2026](https://www.serviots.com/blog/nextjs-development-best-practices)

### Database & Backend
- [PostgreSQL vs MongoDB](https://www.datacamp.com/blog/postgresql-vs-mongodb)
- [Supabase vs Firebase 2026](https://hackceleration.com/supabase-review/)
- [PostGIS Geospatial Queries](https://neon.com/guides/geospatial-search)
- [tRPC vs REST vs GraphQL 2026](https://dev.to/dataformathub/rest-vs-graphql-vs-trpc-the-ultimate-api-design-guide-for-2026-8n3)

### Video & Infrastructure
- [Cloudflare Stream Delivery](https://www.cloudflare.com/application-services/solutions/stream-delivery/)
- [Video CDN Platforms 2026](https://blog.cdnsun.com/best-video-cdn-platforms/)
- [Vercel vs AWS Cost Comparison](https://www.stacktape.com/blog/nextjs-price-performance-comparison-aws)

### AI & LLMs
- [Anthropic Claude API Review 2026](https://hackceleration.com/anthropic-review/)
- [LLM API Pricing 2026](https://www.cloudidr.com/llm-pricing)

### Security & Compliance
- [Legal Tech Data Security 2026](https://www.clio.com/blog/data-security-law-firms/)
- [AWS KMS Encryption](https://docs.aws.amazon.com/network-firewall/latest/developerguide/kms-encryption-at-rest.html)
- [Attorney-Client Privilege Data Security](https://coremanaged.com/what-law-firms-need-to-know-about-data-security-and-attorney-client-privilege/)

### Monitoring & Tools
- [Datadog vs Sentry 2026](https://betterstack.com/community/comparisons/datadog-vs-sentry/)
- [OneSignal vs Firebase Push Notifications](https://ably.com/compare/firebase-vs-onesignal)
- [Stripe Usage-Based Billing](https://docs.stripe.com/billing/subscriptions/usage-based)

### Version Information
- [React Native 0.83 Release](https://www.lucentinnovation.com/resources/it-insights/react-native-0-83)
- [TypeScript 5.9 Documentation](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-9.html)
- [TypeScript 7 Progress Update](https://www.infoq.com/news/2026/01/typescript-7-progress/)

---

**Research completed:** 2026-02-02
**Researcher:** GSD Project Researcher Agent
**Confidence:** HIGH (all versions verified, alternatives evaluated)
**Ready for:** Roadmap creation
