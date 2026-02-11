# Architecture Research: Admin Panel & Billing Integration

**Domain:** Next.js + Supabase SaaS Application (Legal Services)
**Researched:** 2026-02-11
**Confidence:** HIGH

## Executive Summary

Admin panels and billing systems in Next.js/Supabase architectures follow clear separation patterns: admins bypass Row Level Security using service_role credentials for oversight, while billing data models track usage events through dedicated tables with time-series aggregation. White Panther's existing architecture (attorney dashboard with case management) provides strong foundations for admin oversight and usage-based billing integration.

## Existing White Panther Architecture

### Current System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT LAYER                              │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐                   │
│  │ Attorney Portal │  │  User Mobile    │                   │
│  │   (Next.js)     │  │     App         │                   │
│  └────────┬────────┘  └────────┬────────┘                   │
│           │                    │                             │
├───────────┴────────────────────┴─────────────────────────────┤
│                    API LAYER                                 │
├─────────────────────────────────────────────────────────────┤
│  Next.js API Routes (app/api/*)                              │
│  - /api/upload/*              - /api/ai/*                    │
│  - /api/matching/*            - /api/notifications/*         │
│  - /api/notify/emergency-contacts                            │
├─────────────────────────────────────────────────────────────┤
│                 AUTHENTICATION LAYER                          │
├─────────────────────────────────────────────────────────────┤
│  Supabase Auth + RLS Policies                                │
│  - Attorney role (authenticated users)                       │
│  - User role (mobile app)                                    │
├─────────────────────────────────────────────────────────────┤
│                  DATA PERSISTENCE LAYER                       │
├─────────────────────────────────────────────────────────────┤
│  Supabase PostgreSQL with RLS                                │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │attorneys │  │  cases   │  │ evidence │  │  users   │    │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │
│  ┌──────────────┐  ┌──────────────────┐  ┌──────────────┐  │
│  │ai_case_notes │  │  matching_log    │  │ audit logs   │  │
│  └──────────────┘  └──────────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Existing Tables (Foundation for Admin/Billing)

| Table | Records | Admin Visibility Need |
|-------|---------|----------------------|
| `attorneys` | Attorney profiles with bar verification | YES - verify bar numbers, manage suspensions |
| `cases` | Incident cases with status tracking | YES - monitor resolution times, case outcomes |
| `evidence` | Video/photo uploads with chain of custody | YES - storage usage, audit trail inspection |
| `users` | User profiles with tier (standard/premium) | YES - billing tier management |
| `matching_log` | Attorney-case matching history | YES - algorithm performance monitoring |
| `notification_log` | Push/SMS/email delivery tracking | YES - delivery rates, cost tracking |
| `ai_case_notes` | AI-generated case analysis | YES - AI usage tracking for billing |

## Admin Panel Architecture Patterns

### Pattern 1: Role-Based Bypass with Service Role

**What:** Admin operations bypass Row Level Security (RLS) using `service_role` key, while regular users operate under RLS policies.

**Implementation:**
```typescript
// Regular client (attorney/user - RLS enforced)
const supabase = createClient(SUPABASE_URL, ANON_KEY)

// Admin client (admins only - RLS bypassed)
const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)
```

**When to use:** All admin dashboard queries that need to see across all users/attorneys/cases without permission restrictions.

**Trade-offs:**
- **PRO**: Simple, performant, leverages Supabase's built-in security model
- **PRO**: No complex RLS policy modifications needed
- **CON**: Service role key must be kept server-side only (never client)
- **CON**: Admin actions don't automatically log `auth.uid()` (manual logging required)

**Sources:**
- [Supabase Row Level Security Docs](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Use Service Key to Bypass RLS](https://egghead.io/lessons/supabase-use-the-supabase-service-key-to-bypass-row-level-security)

### Pattern 2: Middleware-Based Access Control

**What:** Next.js middleware intercepts admin routes before rendering, checking `raw_app_meta_data.role` field in Supabase Auth.

**Implementation:**
```typescript
// middleware.ts
export async function middleware(request: NextRequest) {
  const supabase = createMiddlewareClient({ req: request })
  const { data: { user } } = await supabase.auth.getUser()

  if (request.nextUrl.pathname.startsWith('/admin')) {
    const role = user?.app_metadata?.role
    if (role !== 'admin' && role !== 'super-admin') {
      return NextResponse.redirect('/dashboard')
    }
  }

  return NextResponse.next()
}
```

**When to use:** Protect all `/admin/*` routes from non-admin access.

**Trade-offs:**
- **PRO**: Single enforcement point, DRY principle
- **PRO**: Works before page render (no flash of unauthorized content)
- **CON**: Middleware runs on every request (edge function cost)
- **CON**: Requires careful cache invalidation if role changes

**Sources:**
- [Next.js SaaS Dashboard Best Practices](https://www.ksolves.com/blog/next-js/best-practices-for-saas-dashboards)
- [Building Scalable Dashboard with RBAC](https://medium.com/@shankhwarshipra2001/building-a-scalable-dashboard-in-next-js-with-role-based-access-and-language-support-755f5bccb9dd)

### Pattern 3: Domain-Driven Admin Modules

**What:** Organize admin functionality by business domain (users, billing, analytics, moderation) rather than generic CRUD.

**White Panther admin module structure:**
```
src/app/admin/
├── layout.tsx                  # Admin-only layout with nav
├── dashboard/                  # Overview metrics
│   └── page.tsx
├── attorneys/                  # Attorney management
│   ├── page.tsx               # List with filters
│   ├── [id]/                  # Attorney detail
│   │   ├── page.tsx           # Profile view
│   │   └── actions.ts         # Verify bar, suspend, etc.
│   └── verification-queue/    # Pending bar verifications
│       └── page.tsx
├── cases/                     # Case oversight
│   ├── page.tsx              # All cases across attorneys
│   ├── [id]/page.tsx         # Case detail
│   └── analytics/            # Case metrics
│       └── page.tsx
├── billing/                   # Billing & usage
│   ├── overview/             # Revenue metrics
│   ├── invoices/             # Invoice management
│   ├── usage/                # Usage tracking
│   └── reconciliation/       # Payment reconciliation
├── moderation/               # Content moderation
│   ├── flagged-evidence/    # Evidence needing review
│   └── reported-cases/      # User-reported issues
└── system/                   # System operations
    ├── audit-logs/          # Security audit trail
    ├── notifications/       # Notification monitoring
    └── settings/            # Platform configuration
```

**When to use:** Always - scales better than flat CRUD pages.

**Trade-offs:**
- **PRO**: Clear boundaries, easier to assign ownership
- **PRO**: Can add admin-specific features per domain
- **CON**: More files than single admin CRUD generator
- **CON**: Duplication of patterns across modules (mitigate with shared components)

**Sources:**
- [Next.js Admin Dashboard Best Practices 2026](https://www.ksolves.com/blog/next-js/best-practices-for-saas-dashboards)

## Billing & Usage Tracking Architecture

### Modern SaaS Billing Components (2026)

```
┌─────────────────────────────────────────────────────────────┐
│                    PRODUCT LAYER                             │
│  White Panther App emits usage events                        │
├─────────────────────────────────────────────────────────────┤
│                USAGE METERING LAYER                          │
│  Records events → deduplicates → validates → stores          │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ usage_events table (time-series)                      │   │
│  │ - event_type (case_created, ai_analysis, etc.)       │   │
│  │ - entity_id (user/attorney/case)                     │   │
│  │ - quantity (tokens, minutes, storage_mb)             │   │
│  │ - metadata (for debugging/auditing)                  │   │
│  └──────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│                   RATING ENGINE LAYER                        │
│  Applies pricing rules to convert usage → charges            │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ - Subscription fees ($19.99/month Premium)           │   │
│  │ - Usage multipliers (AI analysis: $0.05/case)        │   │
│  │ - Credits/discounts                                  │   │
│  │ - Tax calculation                                    │   │
│  └──────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│               INVOICE GENERATION LAYER                       │
│  Aggregates charges → generates invoices → sends emails      │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ invoices table                                        │   │
│  │ invoice_line_items table (links to usage_events)     │   │
│  └──────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│              PAYMENT ORCHESTRATION LAYER                     │
│  Stripe/PayPal integration → captures payments               │
├─────────────────────────────────────────────────────────────┤
│            REVENUE RECONCILIATION LAYER                      │
│  Syncs to accounting (QuickBooks), revenue recognition       │
└─────────────────────────────────────────────────────────────┘
```

### Recommended Billing Data Model for White Panther

**New tables required:**

```sql
-- Usage events (time-series, high write volume)
CREATE TABLE usage_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL, -- 'case_created', 'ai_analysis', 'notification_sent', 'storage_used'
  entity_type TEXT NOT NULL, -- 'user', 'attorney', 'case'
  entity_id UUID NOT NULL,
  quantity NUMERIC NOT NULL, -- units consumed (tokens, MB, count)
  unit TEXT NOT NULL, -- 'count', 'tokens', 'mb', 'minutes'
  metadata JSONB, -- flexible for debugging/filtering
  billable BOOLEAN DEFAULT TRUE, -- some events may be free tier
  occurred_at TIMESTAMPTZ NOT NULL,
  recorded_at TIMESTAMPTZ DEFAULT NOW(),
  invoice_line_item_id UUID, -- link to invoice once billed
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_usage_events_entity ON usage_events(entity_id, entity_type, occurred_at DESC);
CREATE INDEX idx_usage_events_unbilled ON usage_events(billable, invoice_line_item_id) WHERE billable = TRUE AND invoice_line_item_id IS NULL;

-- Invoices (monthly/billing cycle)
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  invoice_number TEXT UNIQUE NOT NULL, -- 'INV-2026-02-0001'
  billing_period_start TIMESTAMPTZ NOT NULL,
  billing_period_end TIMESTAMPTZ NOT NULL,
  subtotal_cents INTEGER NOT NULL,
  tax_cents INTEGER NOT NULL,
  total_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'draft', -- 'draft', 'sent', 'paid', 'overdue', 'void'
  due_date DATE NOT NULL,
  paid_at TIMESTAMPTZ,
  stripe_invoice_id TEXT, -- if using Stripe Billing
  pdf_url TEXT, -- link to generated PDF
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Invoice line items (links usage_events to invoices)
CREATE TABLE invoice_line_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  description TEXT NOT NULL, -- 'AI Case Analysis (15 cases)'
  quantity NUMERIC NOT NULL,
  unit_price_cents INTEGER NOT NULL,
  subtotal_cents INTEGER NOT NULL,
  event_type TEXT, -- matches usage_events.event_type
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Payment transactions
CREATE TABLE payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices(id),
  user_id UUID NOT NULL REFERENCES users(id),
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  payment_method TEXT NOT NULL, -- 'stripe', 'paypal', 'ach'
  payment_provider_id TEXT NOT NULL, -- Stripe charge ID, PayPal transaction ID
  status TEXT NOT NULL, -- 'pending', 'succeeded', 'failed', 'refunded'
  error_message TEXT,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Subscription plans (for tier upgrades/downgrades)
CREATE TABLE subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL, -- 'Standard', 'Premium'
  billing_interval TEXT NOT NULL, -- 'monthly', 'annual'
  price_cents INTEGER NOT NULL,
  features JSONB NOT NULL, -- {max_cases: 10, ai_analysis: false}
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User subscriptions (tracks current plan)
CREATE TABLE user_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) UNIQUE,
  plan_id UUID NOT NULL REFERENCES subscription_plans(id),
  status TEXT NOT NULL DEFAULT 'active', -- 'active', 'canceled', 'past_due', 'trialing'
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end TIMESTAMPTZ NOT NULL,
  cancel_at_period_end BOOLEAN DEFAULT FALSE,
  stripe_subscription_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Usage Event Collection Pattern

**Implementation in White Panther:**

```typescript
// lib/billing/track-usage.ts
export async function trackUsageEvent(event: {
  eventType: 'case_created' | 'ai_analysis' | 'notification_sent' | 'storage_used'
  entityType: 'user' | 'attorney' | 'case'
  entityId: string
  quantity: number
  unit: 'count' | 'tokens' | 'mb' | 'minutes'
  metadata?: Record<string, any>
  billable?: boolean
}) {
  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY) // Use service_role to bypass RLS

  await supabase.from('usage_events').insert({
    event_type: event.eventType,
    entity_type: event.entityType,
    entity_id: event.entityId,
    quantity: event.quantity,
    unit: event.unit,
    metadata: event.metadata || {},
    billable: event.billable ?? true,
    occurred_at: new Date().toISOString()
  })
}

// Example: Track AI analysis usage
// src/app/api/ai/classify/route.ts
export async function POST(request: Request) {
  const { caseId } = await request.json()

  // ... perform AI classification ...
  const result = await classifyIncident(caseId)

  // Track usage
  await trackUsageEvent({
    eventType: 'ai_analysis',
    entityType: 'case',
    entityId: caseId,
    quantity: result.tokensUsed,
    unit: 'tokens',
    metadata: { model: result.model, confidence: result.confidence }
  })

  return NextResponse.json(result)
}
```

**Sources:**
- [Orb Billing Architecture Blog](https://www.withorb.com/blog/billing-architecture)
- [Automated Billing Software Guide 2026](https://flexprice.io/blog/automated-billing-software-guide)

### Invoice Generation Pattern

**Monthly aggregation job (cron or Supabase Edge Function):**

```typescript
// Generate invoice for billing period
async function generateMonthlyInvoice(userId: string, periodStart: Date, periodEnd: Date) {
  const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)

  // 1. Get user's subscription plan
  const { data: subscription } = await supabaseAdmin
    .from('user_subscriptions')
    .select('*, subscription_plans(*)')
    .eq('user_id', userId)
    .single()

  // 2. Fetch unbilled usage events for this period
  const { data: usageEvents } = await supabaseAdmin
    .from('usage_events')
    .select('*')
    .eq('entity_id', userId)
    .eq('billable', true)
    .is('invoice_line_item_id', null)
    .gte('occurred_at', periodStart.toISOString())
    .lt('occurred_at', periodEnd.toISOString())

  // 3. Aggregate by event type
  const usageSummary = usageEvents.reduce((acc, event) => {
    if (!acc[event.event_type]) {
      acc[event.event_type] = { quantity: 0, events: [] }
    }
    acc[event.event_type].quantity += event.quantity
    acc[event.event_type].events.push(event.id)
    return acc
  }, {} as Record<string, { quantity: number; events: string[] }>)

  // 4. Apply pricing rules (rating engine)
  const lineItems = Object.entries(usageSummary).map(([eventType, data]) => ({
    description: formatEventTypeDescription(eventType, data.quantity),
    quantity: data.quantity,
    unit_price_cents: getPriceForEventType(eventType), // e.g., 5 cents per AI analysis
    subtotal_cents: data.quantity * getPriceForEventType(eventType),
    event_type: eventType
  }))

  // Add subscription base fee
  lineItems.unshift({
    description: `${subscription.subscription_plans.name} Plan`,
    quantity: 1,
    unit_price_cents: subscription.subscription_plans.price_cents,
    subtotal_cents: subscription.subscription_plans.price_cents,
    event_type: 'subscription_fee'
  })

  // 5. Calculate totals
  const subtotal = lineItems.reduce((sum, item) => sum + item.subtotal_cents, 0)
  const tax = Math.round(subtotal * 0.08) // 8% tax (use proper tax API in production)
  const total = subtotal + tax

  // 6. Create invoice
  const { data: invoice } = await supabaseAdmin
    .from('invoices')
    .insert({
      user_id: userId,
      invoice_number: generateInvoiceNumber(),
      billing_period_start: periodStart.toISOString(),
      billing_period_end: periodEnd.toISOString(),
      subtotal_cents: subtotal,
      tax_cents: tax,
      total_cents: total,
      status: 'draft',
      due_date: addDays(periodEnd, 15) // Due 15 days after period end
    })
    .select()
    .single()

  // 7. Create line items
  await supabaseAdmin.from('invoice_line_items').insert(
    lineItems.map(item => ({ ...item, invoice_id: invoice.id }))
  )

  // 8. Mark usage events as billed
  await supabaseAdmin
    .from('usage_events')
    .update({ invoice_line_item_id: invoice.id })
    .in('id', usageEvents.map(e => e.id))

  // 9. Send invoice email
  await sendInvoiceEmail(userId, invoice.id)

  return invoice
}
```

### Usage Reporting Queries

**Admin dashboard queries:**

```sql
-- Total usage by event type (current month)
SELECT
  event_type,
  COUNT(*) AS event_count,
  SUM(quantity) AS total_quantity,
  unit
FROM usage_events
WHERE
  occurred_at >= date_trunc('month', CURRENT_DATE)
  AND billable = TRUE
GROUP BY event_type, unit
ORDER BY total_quantity DESC;

-- Revenue by month
SELECT
  date_trunc('month', billing_period_start) AS month,
  COUNT(*) AS invoice_count,
  SUM(total_cents) / 100.0 AS revenue_dollars,
  COUNT(*) FILTER (WHERE status = 'paid') AS paid_count,
  COUNT(*) FILTER (WHERE status = 'overdue') AS overdue_count
FROM invoices
WHERE billing_period_start >= CURRENT_DATE - INTERVAL '12 months'
GROUP BY date_trunc('month', billing_period_start)
ORDER BY month DESC;

-- Top users by usage (for identifying power users or anomalies)
SELECT
  u.id,
  u.email,
  u.tier,
  COUNT(DISTINCT ue.id) AS event_count,
  SUM(ue.quantity) AS total_quantity,
  SUM(CASE WHEN ue.event_type = 'ai_analysis' THEN ue.quantity ELSE 0 END) AS ai_usage
FROM users u
JOIN usage_events ue ON ue.entity_id = u.id AND ue.entity_type = 'user'
WHERE ue.occurred_at >= date_trunc('month', CURRENT_DATE)
GROUP BY u.id, u.email, u.tier
ORDER BY total_quantity DESC
LIMIT 20;
```

**Sources:**
- [Supabase Usage Tracking Patterns](https://www.roastmypricingpage.com/blog/saas-billing-architecture)

## Integration Points with Existing White Panther Architecture

### 1. Admin Panel → Existing Data

| Existing Table | Admin Use Case | New Component |
|---------------|----------------|---------------|
| `attorneys` | Verify bar numbers, suspend accounts | `app/admin/attorneys/verification-queue` |
| `cases` | Monitor case resolution times, flag anomalies | `app/admin/cases/analytics` |
| `evidence` | Track storage usage, audit chain of custody | `app/admin/billing/usage` + `app/admin/moderation` |
| `users` | Manage billing tier, view payment history | `app/admin/billing/users/[id]` |
| `ai_case_notes` | Monitor AI usage for billing, quality review | `app/admin/billing/usage` + analytics |
| `matching_log` | Analyze matching algorithm performance | `app/admin/cases/analytics` |

### 2. Billing → Usage Event Triggers

| User Action | Usage Event | Billing Impact |
|-------------|-------------|----------------|
| User creates case | `case_created` (count: 1) | Free for Standard, included in Premium |
| AI classifies incident | `ai_analysis` (tokens: 500) | $0.05 per case |
| AI generates case notes | `ai_analysis` (tokens: 1200) | $0.12 per case |
| Evidence uploaded | `storage_used` (mb: 150) | $0.001/MB over quota |
| Attorney receives notification | `notification_sent` (count: 1) | $0.02 per SMS, free push |

**Implementation locations:**

```typescript
// src/app/api/matching/find-attorney/route.ts
export async function POST(request: Request) {
  const { caseId } = await request.json()

  // ... matching logic ...

  // Track usage
  await trackUsageEvent({
    eventType: 'case_created',
    entityType: 'case',
    entityId: caseId,
    quantity: 1,
    unit: 'count'
  })
}

// src/app/api/ai/classify/route.ts
export async function POST(request: Request) {
  const { caseId, videoUrl } = await request.json()

  const result = await classifyIncidentType(videoUrl)

  await trackUsageEvent({
    eventType: 'ai_analysis',
    entityType: 'case',
    entityId: caseId,
    quantity: result.tokensUsed,
    unit: 'tokens',
    metadata: { model: result.model, prompt_tokens: result.promptTokens }
  })
}

// src/app/api/upload/complete/route.ts
export async function POST(request: Request) {
  const { evidenceId, fileSizeBytes } = await request.json()

  await trackUsageEvent({
    eventType: 'storage_used',
    entityType: 'evidence',
    entityId: evidenceId,
    quantity: fileSizeBytes / (1024 * 1024), // Convert to MB
    unit: 'mb'
  })
}
```

### 3. Admin API Routes (Service Role Pattern)

**New API routes needed:**

```
src/app/api/admin/
├── attorneys/
│   ├── verify/route.ts         # POST - Approve bar verification
│   ├── suspend/route.ts        # POST - Suspend attorney account
│   └── stats/route.ts          # GET - Attorney metrics
├── cases/
│   ├── list/route.ts           # GET - All cases (bypass RLS)
│   ├── [id]/flag/route.ts     # POST - Flag case for review
│   └── analytics/route.ts      # GET - Case metrics
├── billing/
│   ├── invoices/generate/route.ts  # POST - Manual invoice generation
│   ├── invoices/send/route.ts     # POST - Email invoice
│   ├── usage/summary/route.ts     # GET - Usage by date range
│   └── reconcile/route.ts         # POST - Mark invoice paid
└── system/
    ├── audit-logs/route.ts     # GET - Security audit trail
    └── config/route.ts          # GET/PUT - Platform settings
```

**Example admin API route:**

```typescript
// src/app/api/admin/attorneys/verify/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(request: NextRequest) {
  // 1. Verify admin role in middleware (already handled)

  // 2. Create admin client with service_role key
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!, // SECRET - server-side only
    { auth: { persistSession: false } }
  )

  const { attorneyId, verified } = await request.json()

  // 3. Update attorney record (bypasses RLS)
  const { error } = await supabaseAdmin
    .from('attorneys')
    .update({
      bar_verified: verified,
      updated_at: new Date().toISOString()
    })
    .eq('id', attorneyId)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // 4. Log admin action to audit trail
  await supabaseAdmin.from('admin_audit_log').insert({
    admin_user_id: request.headers.get('x-user-id'), // From middleware
    action: 'attorney_verification',
    entity_type: 'attorney',
    entity_id: attorneyId,
    metadata: { verified, timestamp: new Date().toISOString() }
  })

  // 5. Notify attorney
  if (verified) {
    await sendVerificationApprovedEmail(attorneyId)
  }

  return NextResponse.json({ success: true })
}
```

## Data Flow: Admin Operations

### Attorney Verification Flow

```
Admin Dashboard (app/admin/attorneys/verification-queue)
    ↓ User clicks "Approve Bar Number"
Admin API (/api/admin/attorneys/verify) [service_role client]
    ↓ Bypasses RLS, updates attorneys.bar_verified = true
    ↓ Logs to admin_audit_log
Email Service (Supabase Edge Function or Resend)
    ↓ Sends verification approved email
Attorney Dashboard (receives notification)
```

### Billing Invoice Generation Flow

```
Cron Job (Supabase Edge Function, runs monthly)
    ↓ Queries usage_events for unbilled events
Rating Engine (pricing rules applied)
    ↓ Calculates line items
Invoice Generation (/api/admin/billing/invoices/generate) [service_role]
    ↓ Creates invoice record
    ↓ Links usage_events to invoice_line_items
Email Service
    ↓ Sends invoice PDF to user
Payment Webhook (Stripe/PayPal)
    ↓ Marks invoice as paid
Revenue Sync
    ↓ Syncs to accounting system (QuickBooks)
```

## Scaling Considerations

| Scale | Admin Panel Strategy | Billing Strategy |
|-------|---------------------|------------------|
| 0-100 attorneys | Direct Supabase queries with service_role | Simple monthly invoice generation cron |
| 100-10K attorneys | Add query result caching (Redis/Vercel KV) | Batch usage event inserts, partitioned usage_events table |
| 10K+ attorneys | Consider read replicas for admin dashboard, aggregate tables for analytics | Move to dedicated billing service (Stripe Billing, Orb), event streaming (Kafka) |

### Scaling Priorities for White Panther

**First bottleneck (500-1K attorneys):**
- Problem: Admin dashboard queries become slow scanning entire `cases` table
- Solution: Add materialized views for common analytics queries
```sql
CREATE MATERIALIZED VIEW admin_case_metrics AS
SELECT
  date_trunc('day', created_at) AS day,
  incident_type,
  status,
  COUNT(*) AS case_count,
  AVG(EXTRACT(EPOCH FROM (resolved_at - created_at)) / 3600) AS avg_resolution_hours
FROM cases
WHERE created_at >= CURRENT_DATE - INTERVAL '90 days'
GROUP BY date_trunc('day', created_at), incident_type, status;

-- Refresh daily
CREATE UNIQUE INDEX ON admin_case_metrics(day, incident_type, status);
REFRESH MATERIALIZED VIEW CONCURRENTLY admin_case_metrics;
```

**Second bottleneck (5K+ users):**
- Problem: `usage_events` table grows to millions of rows, invoice generation slows
- Solution: Partition `usage_events` by month
```sql
CREATE TABLE usage_events_y2026m02 PARTITION OF usage_events
FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');

CREATE TABLE usage_events_y2026m03 PARTITION OF usage_events
FOR VALUES FROM ('2026-03-01') TO ('2026-04-01');
```

## Anti-Patterns to Avoid

### Anti-Pattern 1: Service Role Key in Client Code

**What people do:** Expose `SUPABASE_SERVICE_ROLE_KEY` in environment variables accessible to browser.

**Why it's wrong:** Complete database access from any user's browser - catastrophic security breach.

**Do this instead:**
- NEVER put service_role key in `NEXT_PUBLIC_*` environment variables
- Only use service_role in API routes (server-side) or Edge Functions
- Verify all admin API routes have middleware protection

**Detection:** Search codebase for `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY` (should return zero results)

**Sources:**
- [NCSC Security Architecture Anti-Patterns](https://www.ncsc.gov.uk/whitepaper/security-architecture-anti-patterns)
- [Supabase API Keys Guide](https://supabase.com/docs/guides/api/api-keys)

### Anti-Pattern 2: Admin Role in JWT Claims Without Backend Validation

**What people do:** Store `{ role: 'admin' }` in JWT, check role client-side only.

**Why it's wrong:** Users can modify JWT claims in browser dev tools, granting themselves admin access.

**Do this instead:**
- Store role in `auth.users.raw_app_meta_data` (server-controlled)
- Verify role in middleware AND API routes using server-side Supabase client
- Never trust client-provided role claims

**Example:**
```typescript
// ❌ BAD - client-side check only
if (user?.role === 'admin') {
  // Show admin UI
}

// ✅ GOOD - middleware checks server-side, then UI trusts the route
// middleware.ts
const { data: { user } } = await supabase.auth.getUser()
if (user?.app_metadata?.role !== 'admin') {
  return NextResponse.redirect('/dashboard')
}
```

### Anti-Pattern 3: Direct User Access to Billing Tables

**What people do:** Allow users to query `usage_events` or `invoices` tables directly with RLS.

**Why it's wrong:**
- Users can see query patterns revealing pricing logic
- RLS policies become complex and error-prone
- Hard to prevent users from seeing aggregate billing data

**Do this instead:**
- Create API routes for user billing data with explicit data exposure
- Use Views for user-visible data (controlled schema)
```sql
CREATE VIEW user_invoice_summary AS
SELECT
  id,
  invoice_number,
  billing_period_start,
  billing_period_end,
  total_cents / 100.0 AS total_dollars,
  status,
  due_date,
  pdf_url
FROM invoices;

-- RLS on view, not base table
ALTER VIEW user_invoice_summary OWNER TO authenticated;
CREATE POLICY user_own_invoices ON user_invoice_summary
  FOR SELECT USING (auth.uid() = user_id);
```

### Anti-Pattern 4: No Audit Trail for Admin Actions

**What people do:** Admins modify data without logging who/when/why.

**Why it's wrong:**
- Impossible to investigate data breaches or mistakes
- No accountability for admin actions
- Compliance failures (GDPR, SOC 2)

**Do this instead:**
- Log every admin action to `admin_audit_log` table
- Include: admin_user_id, action type, entity modified, before/after values, timestamp, IP address
```sql
CREATE TABLE admin_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID NOT NULL, -- which admin performed action
  action TEXT NOT NULL, -- 'attorney_verification', 'case_flag', 'invoice_void'
  entity_type TEXT NOT NULL, -- 'attorney', 'case', 'invoice'
  entity_id UUID NOT NULL,
  previous_value JSONB, -- state before change
  new_value JSONB, -- state after change
  metadata JSONB, -- IP address, user agent, reason
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_admin_audit_admin ON admin_audit_log(admin_user_id, created_at DESC);
CREATE INDEX idx_admin_audit_entity ON admin_audit_log(entity_type, entity_id, created_at DESC);
```

### Anti-Pattern 5: Usage Events Without Idempotency

**What people do:** Call `trackUsageEvent()` without deduplication, retry logic causes double-billing.

**Why it's wrong:**
- API retries (network failures) create duplicate events
- Users get overcharged
- Trust erodes, support burden increases

**Do this instead:**
- Add `idempotency_key` to usage_events
- Check for existing event before insert
```typescript
export async function trackUsageEvent(event: UsageEvent & { idempotencyKey: string }) {
  const { idempotencyKey, ...eventData } = event

  // Check if already recorded
  const { data: existing } = await supabaseAdmin
    .from('usage_events')
    .select('id')
    .eq('idempotency_key', idempotencyKey)
    .single()

  if (existing) {
    return { alreadyRecorded: true, id: existing.id }
  }

  // Insert with idempotency key
  const { data } = await supabaseAdmin
    .from('usage_events')
    .insert({ ...eventData, idempotency_key: idempotencyKey })
    .select()
    .single()

  return { alreadyRecorded: false, id: data.id }
}

// Usage:
await trackUsageEvent({
  eventType: 'ai_analysis',
  entityType: 'case',
  entityId: caseId,
  quantity: tokensUsed,
  unit: 'tokens',
  idempotencyKey: `ai-classify-${caseId}-${Date.now()}` // unique per operation
})
```

## Recommended Build Order

Based on dependencies and risk, build in this sequence:

### Phase 1: Admin Role & Access Control
**Why first:** Security foundation - cannot build admin features without role enforcement.

**Components:**
1. Add `role` field to `auth.users.raw_app_meta_data` (SQL migration)
2. Create first admin user (SQL script)
3. Middleware-based route protection (`middleware.ts`)
4. Admin layout with navigation (`app/admin/layout.tsx`)
5. Admin dashboard landing page (`app/admin/dashboard/page.tsx`)

**Validation:** Non-admin users get 403 when visiting `/admin`, admins see dashboard.

### Phase 2: Attorney Management (Admin View)
**Why second:** Highest admin priority - verify attorneys before they take cases.

**Components:**
1. Attorney verification queue page (`app/admin/attorneys/verification-queue/page.tsx`)
2. Admin API for verification (`app/api/admin/attorneys/verify/route.ts`)
3. Attorney detail page with admin actions (`app/admin/attorneys/[id]/page.tsx`)
4. Admin audit log table (SQL migration)
5. Verification email template

**Validation:** Admin can approve/reject pending attorneys, actions logged to audit trail.

### Phase 3: Case Oversight
**Why third:** Enables admins to monitor case resolution, flag issues.

**Components:**
1. All-cases list page (`app/admin/cases/page.tsx`) using service_role
2. Case analytics dashboard (`app/admin/cases/analytics/page.tsx`)
3. Flagging system for problematic cases
4. Evidence moderation queue (`app/admin/moderation/flagged-evidence/page.tsx`)

**Validation:** Admin sees all cases across all attorneys, can view analytics.

### Phase 4: Billing Infrastructure
**Why fourth:** Requires understanding of usage patterns from Phases 1-3.

**Components:**
1. Billing tables migration (`usage_events`, `invoices`, etc.)
2. Usage tracking library (`lib/billing/track-usage.ts`)
3. Instrument existing API routes with usage tracking
4. Invoice generation cron job (Supabase Edge Function)
5. User-facing invoice view (`app/dashboard/billing/page.tsx`)

**Validation:** Usage events recorded for AI analysis, storage, notifications.

### Phase 5: Billing Admin UI
**Why fifth:** Depends on billing data from Phase 4.

**Components:**
1. Usage summary dashboard (`app/admin/billing/usage/page.tsx`)
2. Invoice management UI (`app/admin/billing/invoices/page.tsx`)
3. Revenue analytics (`app/admin/billing/overview/page.tsx`)
4. Payment reconciliation tools
5. Manual invoice generation (for corrections)

**Validation:** Admin can see revenue metrics, void/edit invoices, track outstanding payments.

### Phase 6: System Operations
**Why last:** Lower priority than user-facing features.

**Components:**
1. Audit log viewer (`app/admin/system/audit-logs/page.tsx`)
2. Notification monitoring (`app/admin/system/notifications/page.tsx`)
3. Platform configuration UI (`app/admin/system/settings/page.tsx`)

## Sources

**Supabase & Next.js Patterns:**
- [Supabase Row Level Security Complete Guide](https://designrevision.com/blog/supabase-row-level-security)
- [RBAC with Next.js and Supabase](https://lasse-skaalum.medium.com/implementing-rbac-with-next-js-and-supabase-5dd20adaaeba)
- [Adding Super Admin to Next.js Supabase](https://makerkit.dev/docs/next-supabase-turbo/admin/adding-super-admin)
- [Use Service Key to Bypass RLS](https://egghead.io/lessons/supabase-use-the-supabase-service-key-to-bypass-row-level-security)

**Admin Dashboard Architecture:**
- [Next.js SaaS Dashboard Best Practices](https://www.ksolves.com/blog/next-js/best-practices-for-saas-dashboards)
- [Building Scalable Dashboard with RBAC](https://medium.com/@shankhwarshipra2001/building-a-scalable-dashboard-in-next-js-with-role-based-access-and-language-support-755f5bccb9dd)
- [Next.js Admin Templates 2026](https://adminlte.io/blog/nextjs-admin-dashboard-templates/)

**Billing Architecture:**
- [Orb Billing System Architecture](https://www.withorb.com/blog/billing-architecture)
- [Automated Billing Software Guide 2026](https://flexprice.io/blog/automated-billing-software-guide)
- [SaaS Invoicing Software Guide 2026](https://www.zuora.com/guides/saas-invoicing-software/)
- [Mastering Billing Software Architecture](https://www.roastmypricingpage.com/blog/saas-billing-architecture)

**Security Anti-Patterns:**
- [NCSC Security Architecture Anti-Patterns](https://www.ncsc.gov.uk/whitepaper/security-architecture-anti-patterns)
- [Software Security Anti-Patterns](https://www.enov8.com/blog/software-security-anti-patterns/)
- [Supabase API Keys Security](https://supabase.com/docs/guides/api/api-keys)

---

*Architecture research for White Panther admin panel and billing milestone*
*Researched: 2026-02-11*
*Confidence: HIGH*
