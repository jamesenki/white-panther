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

## MILESTONE ADDITIONS: Admin Panel & Billing System

**Context:** These additions build on existing validated stack (Next.js 15, Supabase, Stripe foundation).

### Admin Panel Framework

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| **Refine** | 6.0.0 (@refinedev/core) | Admin UI framework | Headless architecture integrates natively with existing Supabase backend. Provides CRUD scaffolding, real-time updates, and auth flows without locking into specific UI library. Open-source alternative to React Admin's paid Enterprise features (RBAC, audit logs). [Source](https://github.com/refinedev/refine) |
| **@refinedev/supabase** | 6.0.0 | Refine + Supabase adapter | Official data provider bridges Refine to existing Supabase client. Includes auth integration, real-time subscriptions. [Source](https://supabase.com/docs/guides/getting-started/tutorials/with-refine) |
| **TanStack Table** | v8 | Data grid engine | Industry standard for sortable, filterable tables with server-side pagination. Powers admin user lists, attorney verification queues, evidence reviews. Used by shadcn/ui data table component. [Source](https://ui.shadcn.com/docs/components/radix/data-table) |

**Why Refine over React Admin:**
- React Admin requires paid Enterprise ($25/developer/month) for RBAC, audit logs, calendar features
- Refine provides these features open-source (MIT license)
- Headless design means you control UI (already using shadcn/ui)
- Better TypeScript support, Next.js App Router integration

**Why Refine over AdminJS:**
- AdminJS designed for Express/Fastify backends, not Next.js App Router
- Auto-generates UI from database schema (less control over UX)
- Refine lets you build custom admin flows (attorney verification workflow)

**Confidence:** HIGH - Refine 6.0.0 released January 2026, official Supabase integration verified.

### Admin UI Components

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| **shadcn/ui data table** | Latest | Pre-built data tables | Attorney verification queue, user management list, time tracking entries. Built on TanStack Table with filters, sorting, pagination. [Source](https://www.shadcnblocks.com/admin-dashboard) |
| **React Hook Form** | 7.x | Form management | Attorney verification decision forms, user management actions, time entry forms. Minimal re-renders via uncontrolled components. |
| **@hookform/resolvers** | 3.x | Form validation bridge | Connects React Hook Form to Zod schemas for type-safe validation. |
| **Recharts** | 2.x | Analytics charts | Billing dashboards (revenue over time, hours billed), grant reporting charts (users served, cases resolved). React-native syntax, smaller bundle than Chart.js. [Source](https://blog.logrocket.com/best-react-chart-libraries-2025/) |
| **nuqs** | Latest | URL state management | Manages table filters, search params, pagination state in Next.js App Router. Server-side URL state for shareable filtered views. |

**Why Recharts over Chart.js:**
- Recharts uses declarative React components (matches existing patterns)
- Chart.js requires imperative API, wrapper library (react-chartjs-2)
- Recharts smaller bundle for common charts (line, bar, pie sufficient for billing analytics)
- Used by shadcn/ui dashboard examples

**Confidence:** HIGH - All libraries currently used in shadcn/ui admin templates, production-proven.

### Billing System Additions

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| **Stripe Node SDK** | 20.3.1 | Server-side billing | Existing Stripe foundation. Current API version: 2026-01-28. Server Actions integration for subscription management. [Source](https://www.npmjs.com/package/stripe) |
| **@stripe/stripe-js** | Latest | Client-side Elements | Existing dependency. Payment method collection, customer portal iframe. |
| **PDFKit** | 0.15.x | Invoice PDF generation | Lightweight Node.js PDF generation for grant-compliant invoices. No Puppeteer overhead (no headless browser). Programmatic control for structured invoice layouts. [Source](https://www.npmjs.com/package/pdfkit) |
| **date-fns** | 3.x | Date manipulation | Billing period calculations, invoice dates, subscription renewal dates, time tracking timestamps. Smaller than Moment.js, tree-shakeable, timezone-aware. |

**Why PDFKit over Puppeteer + HTML:**
- Puppeteer requires headless browser (200MB+ Chromium binary, slower cold starts)
- Grant invoices need structured data tables, not pixel-perfect web rendering
- PDFKit is programmatic (direct drawing API), faster for invoices
- 500KB library vs 200MB+ for Puppeteer

**Why NOT EasyInvoice:**
- Free tier limited to 25 invoices per 15 days
- Not suitable for production (paid tier required)
- PDFKit unlimited, open-source

**Confidence:** HIGH - Stripe SDK version verified from npm registry, PDFKit standard for invoice generation.

### Security & Access Control

| Technology | Purpose | Implementation |
|------------|---------|----------------|
| **Supabase RLS for admin roles** | Row-level security | Add `user_roles` table with `admin` role. RLS policies check `EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')`. [Source](https://supabase.com/docs/guides/database/postgres/row-level-security) |
| **Service key for admin operations** | Bypass RLS for admin tasks | Use `SUPABASE_SERVICE_ROLE_KEY` for user deletion, direct DB writes. Never expose to client. |
| **@upstash/ratelimit** | API rate limiting | Edge-compatible rate limiter for admin endpoints, billing webhooks. Uses Redis (Upstash) for distributed limiting across serverless. [Source](https://upstash.com/blog/edge-rate-limiting) |

**Admin RLS Pattern:**
```sql
-- User roles table
CREATE TABLE user_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'attorney', 'user')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Admin-only policy
CREATE POLICY "Admins can see all users"
ON profiles FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'admin'
  )
);
```

**Why @upstash/ratelimit over in-memory:**
- In-memory rate limiting resets on serverless cold starts (ineffective)
- Vercel/Next.js Edge Functions are distributed (need shared state)
- Upstash Redis provides global rate limit state

**Confidence:** HIGH - Supabase RLS admin patterns well-documented, Upstash tested for Edge runtime.

---

## Installation (Admin Panel & Billing Additions)

```bash
# Admin Panel
npm install @refinedev/core @refinedev/supabase @refinedev/react-router-v6
npm install @tanstack/react-table nuqs

# Forms & Validation (if not already installed)
npm install react-hook-form @hookform/resolvers zod

# Charts
npm install recharts

# Billing
npm install stripe @stripe/stripe-js  # Already installed, verify versions
npm install pdfkit date-fns

# Security
npm install @upstash/ratelimit @upstash/redis

# Dev dependencies
npm install -D @types/pdfkit
```

**Integration with existing Next.js project:**
- Refine wraps existing Supabase client (no new backend setup)
- shadcn/ui data tables use existing Tailwind config
- Stripe integration extends existing payment setup
- PDFKit runs server-side only (API routes for invoice generation)

---

## Integration Points

### Admin Panel + Existing Stack

| Existing Component | Integration Point | Notes |
|--------------------|-------------------|-------|
| **Supabase Auth** | Refine `authProvider` | Uses existing `supabase.auth` methods. No changes to auth flow. |
| **Supabase Database** | `@refinedev/supabase` data provider | Wraps existing Supabase client. CRUD operations via RLS policies. |
| **Next.js App Router** | Refine routing | Use `@refinedev/react-router-v6` or custom routing integration. Admin panel at `/admin/*` routes. |
| **shadcn/ui** | Admin UI components | Refine headless, shadcn/ui provides visual layer. Data tables, forms, charts. |

### Billing + Existing Stack

| Existing Component | Integration Point | Notes |
|--------------------|-------------------|-------|
| **Stripe** | Extend subscription model | Add time tracking usage meter, attorney billing tier. Webhook handler in `/app/api/webhooks/stripe/route.ts`. |
| **Supabase Database** | New billing tables | `time_entries`, `invoices`, `subscriptions` tables. Store `stripe_customer_id` in existing `profiles` table. |
| **Supabase RLS** | Billing data access | Attorneys see only their time entries. Admins see all billing data. Users see own invoices. |
| **Next.js API Routes** | PDF generation | `/app/api/invoices/[id]/pdf/route.ts` - generates invoice PDF with PDFKit. Server-side only. |

### Stripe Webhook Pattern

```typescript
// /app/api/webhooks/stripe/route.ts
import Stripe from 'stripe';
import { headers } from 'next/headers';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(req: Request) {
  const body = await req.text();
  const signature = headers().get('stripe-signature')!;

  const event = stripe.webhooks.constructEvent(body, signature, webhookSecret);

  switch (event.type) {
    case 'invoice.paid':
      // Update subscription status in Supabase
      break;
    case 'subscription.created':
      // Create subscription record
      break;
  }

  return new Response('OK', { status: 200 });
}
```

**Security:** Always verify webhook signature to prevent replay attacks.

---

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| **Chargebee** | Adds 0.4% revenue fee on top of Stripe. Complexity overkill for single subscription tier with time tracking. Multi-gateway support (20+ payment providers) not needed. | Stripe Billing directly |
| **AdminJS** | Designed for Express/Node backends, not Next.js App Router. Auto-generates UI from DB schema (less control). | Refine (headless, Next.js-first) |
| **Victory Charts** | Cross-platform (React + React Native). Heavier bundle. White Panther admin panel is web-only. | Recharts (web-optimized) |
| **Puppeteer for invoices** | 200MB+ Chromium binary. Slow cold starts on serverless. Overkill for structured invoice PDFs. | PDFKit (programmatic PDF) |
| **EasyInvoice** | Free tier: 25 invoices/15 days. Not production-ready. | PDFKit (unlimited, open-source) |
| **In-memory rate limiting** | Resets on serverless cold starts. Ineffective on distributed Edge Functions. | @upstash/ratelimit (Redis-backed) |

---

## Stack Patterns by Feature

### Attorney Verification Queue

**Tech stack:**
- **Refine CRUD:** List view with filters (pending, approved, rejected)
- **shadcn/ui data table:** Sortable queue with status badges
- **React Hook Form + Zod:** Verification decision form (approve/reject with notes)
- **Supabase RLS:** Admin-only access to attorney applications table

**Flow:**
1. Admin views `/admin/attorneys/verify` (Refine list view)
2. Table fetches via Supabase data provider (RLS enforces admin role)
3. Click "Review" opens modal with attorney details
4. Form submission creates RLS-protected audit log entry

### User Management

**Tech stack:**
- **Refine CRUD:** User list, search, ban/unban actions
- **shadcn/ui data table:** User list with tier badges, status indicators
- **Service key:** For user deletion (bypasses RLS)
- **Supabase RLS:** Admin role check in policies

**Flow:**
1. Admin views `/admin/users` (data table with search)
2. Server-side filtering via TanStack Table + Supabase query
3. Ban action updates `users.status` via service key
4. Deletion uses service key to bypass RLS (hard delete)

### Subscription Billing

**Tech stack:**
- **Stripe Checkout:** Subscription signup flow
- **Stripe Customer Portal:** Embedded iframe for self-service (update payment, cancel)
- **Webhooks:** Handle `subscription.created`, `invoice.paid`, `subscription.updated`
- **Supabase:** Store subscription status in `profiles.subscription_status`

**Flow:**
1. User clicks "Upgrade to Premium" → Stripe Checkout session
2. Webhook `subscription.created` → Update Supabase `profiles` table
3. User portal at `/account/billing` → Stripe Customer Portal iframe
4. Webhook `subscription.updated` → Sync cancellation to Supabase

### Time Tracking & Invoicing

**Tech stack:**
- **React Hook Form:** Time entry forms for attorneys (case, hours, notes)
- **Supabase:** `time_entries` table with `attorney_id`, `case_id`, `hours`, `hourly_rate`
- **PDFKit:** Generate invoice PDF with line items (time entries grouped by case)
- **Recharts:** Billing analytics (hours billed by attorney, revenue by month)

**Flow:**
1. Attorney submits time entry form → Insert into `time_entries` table (RLS enforces attorney_id = auth.uid())
2. Admin views `/admin/billing/invoices` → Table of generated invoices
3. Click "Generate Invoice" → API route `/api/invoices/create` → PDFKit generates PDF → Store in Supabase Storage
4. Dashboard at `/admin/billing` → Recharts charts from aggregated time_entries

### Grant Reporting

**Tech stack:**
- **Supabase queries:** Aggregate data (users served, cases resolved, outcomes)
- **Recharts:** Charts for grant applications (demographics, case types, resolution times)
- **PDFKit:** Generate grant-compliant report PDFs with charts embedded

**Flow:**
1. Admin views `/admin/reports/grants`
2. Select date range, filters
3. Supabase query aggregates incidents, matches, outcomes
4. Recharts renders visualizations
5. "Export PDF" → API route generates PDF with embedded charts (PDFKit + canvas rendering)

---

## Database Schema Additions (Admin & Billing)

```sql
-- User roles for admin access
CREATE TABLE user_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'attorney', 'user')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, role)
);

-- Time tracking for attorney billing
CREATE TABLE time_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  attorney_id UUID REFERENCES attorneys(id) NOT NULL,
  incident_id UUID REFERENCES incidents(id),
  hours DECIMAL(5,2) NOT NULL CHECK (hours > 0),
  hourly_rate DECIMAL(10,2) NOT NULL,
  description TEXT,
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS: Attorneys see only their time entries
ALTER TABLE time_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Attorneys see own time entries"
  ON time_entries FOR SELECT
  USING (attorney_id = auth.uid());

-- Admins see all time entries
CREATE POLICY "Admins see all time entries"
  ON time_entries FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
    )
  );

-- Invoices
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  attorney_id UUID REFERENCES attorneys(id),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'sent', 'paid')),
  pdf_url TEXT, -- Supabase Storage URL
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Subscription tracking (extends existing Stripe data)
ALTER TABLE profiles ADD COLUMN stripe_customer_id TEXT UNIQUE;
ALTER TABLE profiles ADD COLUMN subscription_status TEXT DEFAULT 'inactive';
ALTER TABLE profiles ADD COLUMN subscription_tier TEXT;
```

---

## Environment Variables (Additions)

**.env.local (existing + additions)**
```bash
# Existing variables (Supabase, Stripe, etc.)
# ...

# Admin Panel
NEXT_PUBLIC_REFINE_ADMIN_PATH=/admin

# Rate Limiting
UPSTASH_REDIS_REST_URL=https://xxx.upstash.io
UPSTASH_REDIS_REST_TOKEN=xxx

# PDF Generation
# (PDFKit has no API keys, runs server-side)
```

---

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| **Refine** | React Admin | If you prefer component-first API over hooks-first. React Admin more opinionated (faster for simple CRUD, less flexible for custom workflows). Enterprise tier required for RBAC ($25/dev/month). |
| **Stripe direct** | Chargebee | If you need multi-gateway support (20+ payment providers) or extremely complex dunning workflows. White Panther uses single payment flow, doesn't justify 0.4% revenue fee. |
| **PDFKit** | Puppeteer + HTML/CSS | If you need pixel-perfect replica of web UI in PDF. Grant invoices need structured data tables, not web rendering. PDFKit faster (no headless browser) and lighter. |
| **Recharts** | Chart.js (via react-chartjs-2) | If you need maximum chart types (Chart.js has more built-in options). Recharts covers billing analytics (line, bar, pie) with better React integration. |
| **@upstash/ratelimit** | express-rate-limit | If you're using Express server (not Next.js Edge). Upstash designed for serverless/edge environments. |

---

## Version Compatibility (Additions)

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| Refine 6.0.0 | React 18+, Next.js 14-15 | Use `@refinedev/react-router-v6` for App Router |
| Stripe 20.3.1 | Node 18+ | API version pinned to 2026-01-28 |
| TanStack Table v8 | React 18+ | shadcn/ui data tables use v8 |
| React Hook Form 7.x | React 16.8+ | Works with Next.js 15 (already in use) |
| PDFKit 0.15.x | Node 16+ | Server-side only (not browser-compatible) |
| @upstash/ratelimit | Edge runtime | Tested on Vercel Edge, Cloudflare Workers |

---

## Cost Projections (Admin & Billing Additions)

**MVP additions (100 admins using panel, 500 invoices/month):**

| Service | Cost/Month | Notes |
|---------|-----------|-------|
| Upstash Redis | $0-10 | Free tier: 10K commands/day. Paid: $0.2/100K commands. |
| Supabase Storage (PDFs) | ~$5 | 500 invoices × 100KB = 50MB. $0.021/GB. |
| Increased Supabase compute | +$10 | Admin queries add load. |
| **Total additions** | **~$15-25/month** | Minimal cost increase. |

**Scale (1000 admins, 10K invoices/month):**

| Service | Cost/Month | Notes |
|---------|-----------|-------|
| Upstash Redis | ~$50 | Higher rate limit traffic. |
| Supabase Storage | ~$50 | 10K invoices × 100KB = 1GB. |
| Increased Supabase compute | +$100 | More admin panel traffic. |
| **Total additions** | **~$200/month** | Still minimal vs video bandwidth costs. |

**Key insight:** Admin panel and billing add negligible cost compared to existing video streaming infrastructure.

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
|------------|---------|-----------|-----------|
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
|------------|---------|-----------|-----------|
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

### Admin Panel & Billing Research (2026-02-11)
- [Refine GitHub Repository](https://github.com/refinedev/refine) - Current version 6.0.0, Supabase integration
- [Refine vs React Admin Comparison](https://refine.dev/blog/react-admin-vs-refine/) - Feature comparison, RBAC differences
- [Supabase + Refine Tutorial](https://supabase.com/docs/guides/getting-started/tutorials/with-refine) - Official integration guide
- [shadcn/ui Data Table](https://ui.shadcn.com/docs/components/radix/data-table) - TanStack Table integration
- [shadcn/ui Admin Dashboard Templates](https://www.shadcnblocks.com/admin-dashboard) - 2026 production templates
- [Stripe npm package](https://www.npmjs.com/package/stripe) - Version 20.3.1, API 2026-01-28
- [Stripe + Next.js 15 Complete Guide](https://www.pedroalonso.net/blog/stripe-nextjs-complete-guide-2025/) - 2025/2026 best practices
- [Next.js Subscription Payments Template](https://github.com/vercel/nextjs-subscription-payments) - Vercel official template
- [Chargebee vs Stripe 2026](https://blog.alguna.com/chargebee-vs-stripe/) - Cost comparison, feature analysis
- [PDFKit npm package](https://www.npmjs.com/package/pdfkit) - Invoice generation library
- [PDF Generation in Node.js 2026](https://oneuptime.com/blog/post/2026-01-22-nodejs-pdf-generation/view) - Puppeteer vs PDFKit comparison
- [Recharts vs Chart.js 2025](https://blog.logrocket.com/best-react-chart-libraries-2025/) - React charting libraries comparison
- [Supabase Row Level Security Guide](https://supabase.com/docs/guides/database/postgres/row-level-security) - Admin role patterns, RLS examples
- [Upstash Edge Rate Limiting](https://upstash.com/blog/edge-rate-limiting) - Next.js Edge middleware implementation
- [React Hook Form + Zod 2026](https://www.contentful.com/blog/react-hook-form-validation-zod/) - Type-safe forms guide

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

**Research completed:** 2026-02-02 (original), 2026-02-11 (admin & billing additions)
**Researcher:** GSD Project Researcher Agent
**Confidence:** HIGH (all versions verified, alternatives evaluated)
**Ready for:** Roadmap creation
