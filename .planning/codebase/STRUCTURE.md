# Codebase Structure

**Analysis Date:** 2026-02-02

## Directory Layout

```
White Panther/
├── docs/                           # Architecture documentation
│   ├── edison-architecture.md      # Main C4 architecture definition
│   ├── edison-*.svg                # C4 diagram files (context, container, components)
│   └── [component diagrams]        # Detailed service diagrams
│
├── .planning/                      # GSD planning artifacts
│   └── codebase/                   # Codebase analysis documents
│
├── [Frontend Monorepo] (TBD)       # React/TypeScript web and mobile apps
│   ├── apps/
│   │   ├── attorney-portal/        # Attorney web portal (React)
│   │   ├── user-app/               # User mobile/web app (React Native or Flutter)
│   │   └── admin-dashboard/        # Ops dashboard
│   │
│   ├── packages/
│   │   ├── shared-ui/              # Reusable component library
│   │   ├── shared-types/           # TypeScript types shared across apps
│   │   └── shared-utils/           # Utility functions
│   │
│   └── package.json
│
├── [Backend Monorepo] (TBD)        # AWS Lambda/TypeScript backend services
│   ├── services/
│   │   ├── ingestion/              # Email/upload/API ingestion
│   │   ├── document-intelligence/  # OCR and field extraction
│   │   ├── order-processing/       # Classification and orchestration
│   │   ├── revision-engine/        # Version and change management
│   │   ├── integration/            # iDEAL export and sync
│   │   ├── notification/           # Email/in-app notifications
│   │   ├── mcp-server/             # AI agent tool registry
│   │   ├── chat-service/           # WebSocket chat
│   │   └── auth/                   # Cognito integration
│   │
│   ├── libs/
│   │   ├── types/                  # Shared TypeScript interfaces
│   │   ├── aws-clients/            # AWS SDK wrappers
│   │   ├── validators/             # Schema validation
│   │   ├── logging/                # CloudWatch logger
│   │   ├── tracing/                # X-Ray tracing helpers
│   │   └── errors/                 # Error classes
│   │
│   ├── infrastructure/             # IaC (CDK or CloudFormation)
│   │   ├── stacks/
│   │   │   ├── api-gateway.ts
│   │   │   ├── lambda-functions.ts
│   │   │   ├── dynamodb.ts
│   │   │   ├── sqs-queues.ts
│   │   │   └── event-bridge.ts
│   │   └── bin/
│   │       └── app.ts
│   │
│   ├── package.json
│   └── tsconfig.json
│
├── [Product Documentation]
│   ├── White_Panther_PRD_v3.docx
│   ├── Attorney_FAQ.md
│   ├── Figma_Attorney_Web_Portal_Prompt.md    # UI spec for attorney portal
│   ├── Figma_UI_Design_Prompt.md              # UI spec for user app
│   ├── Technical_Security_Specifications_*.md # Security requirements
│   ├── Privilege_Protection_Protocol.md       # Legal compliance
│   └── [Other business/legal documents]
│
└── docs/                           # Deployment and runbooks
    ├── DEPLOYMENT.md
    ├── OPERATIONS.md
    └── INCIDENT_RESPONSE.md
```

## Directory Purposes

**docs/**
- Purpose: Architecture diagrams and system design documentation
- Contains: C4 model SVGs, architecture markdown files
- Key files: `edison-architecture.md` (central reference), `edison-c4-*.svg` (visual diagrams)

**apps/attorney-portal/** (frontend monorepo)
- Purpose: Web portal for attorneys to manage applications, receive matches, manage cases
- Contains: React components, pages, authentication flows
- Key files: `src/pages/` (onboarding 8 screens, authentication, dashboard, case management)

**apps/user-app/** (frontend monorepo)
- Purpose: Mobile/web app for users to record encounters, receive attorney matches
- Contains: React/React Native components, emergency recording UI, dashboard
- Key files: `src/screens/` (onboarding 6 screens, emergency recording, home dashboard)

**apps/admin-dashboard/** (frontend monorepo)
- Purpose: Operations dashboard for internal team to monitor system health
- Contains: Metrics, logs, order tracking, alerts
- Key files: `src/pages/` (system health, order tracking, error analysis)

**services/ingestion/** (backend monorepo)
- Purpose: Multi-channel order intake
- Contains: Email parser, upload handler, API endpoint, format routing
- Key files:
  - `src/handlers/email-handler.ts` - Parses emails via SES
  - `src/handlers/upload-handler.ts` - Processes web/API uploads
  - `src/parsers/email-parser.ts` - Email extraction
  - `src/services/format-router.ts` - Route by MIME type

**services/document-intelligence/** (backend monorepo)
- Purpose: OCR and intelligent field extraction
- Contains: Textract integration, GPT-4 prompts, parsers for PDF/Excel/Image
- Key files:
  - `src/handlers/intelligence-handler.ts` - Lambda entry point
  - `src/parsers/pdf-parser.ts` - AWS Textract integration
  - `src/parsers/excel-parser.ts` - openpyxl wrapper
  - `src/extractors/field-extractor.ts` - GPT-4 extraction logic
  - `src/services/confidence-scorer.ts` - Calculate extraction confidence
  - `src/services/multi-order-detector.ts` - GPT-4 multi-order detection

**services/order-processing/** (backend monorepo)
- Purpose: Classification, matching, validation, workflow orchestration
- Contains: Step Functions definition, classifiers, matchers, validators
- Key files:
  - `src/handlers/orchestrator.ts` - Step Functions invoke
  - `src/classifiers/order-classifier.ts` - Determine order type (New/Revision/Cancel/Emergency)
  - `src/matchers/entity-matcher.ts` - Match against master data
  - `src/matchers/selling-title-matcher.ts` - Match network/title/daypart
  - `src/validators/constraint-validator.ts` - DOW, time separation, calendar rules
  - `src/routers/hitl-router.ts` - Route to human review
  - `src/workflows/step-functions-definition.json` - Workflow state machine

**services/revision-engine/** (backend monorepo)
- Purpose: Revision identification, version management, change detection
- Contains: Diff generation, overlap detection, business rule handlers
- Key files:
  - `src/handlers/revision-handler.ts` - Lambda entry point
  - `src/identifiers/revision-identifier.ts` - Match by Client Order ID + metadata
  - `src/managers/version-manager.ts` - Maintain version history
  - `src/generators/diff-generator.ts` - Compare DRO versions
  - `src/detectors/overlap-detector.ts` - Find week overlaps
  - `src/handlers/unit-change-handler.ts` - Process unit count changes
  - `src/handlers/brand-change-processor.ts` - Delete old, create new
  - `src/services/air-status-checker.ts` - Query iDEAL

**services/integration/** (backend monorepo)
- Purpose: External system exports and callbacks
- Contains: iDEAL client, SharePoint archival, data lake writes
- Key files:
  - `src/handlers/export-handler.ts` - Lambda entry point for exports
  - `src/handlers/callback-handler.ts` - Receive iDEAL status updates
  - `src/clients/ideal-client.ts` - iDEAL HTTPS wrapper
  - `src/transformers/payload-transformer.ts` - Edison → iDEAL format
  - `src/managers/export-manager.ts` - Export lifecycle
  - `src/handlers/retry-handler.ts` - Configurable retry + exponential backoff
  - `src/handlers/dead-letter-processor.ts` - Failed export handling
  - `src/clients/sharepoint-client.ts` - Graph API for archival
  - `src/writers/data-lake-writer.ts` - Iceberg table updates

**services/notification/** (backend monorepo)
- Purpose: Email and in-app notifications
- Contains: Email templates, SES integration, event routing
- Key files:
  - `src/handlers/notification-handler.ts` - EventBridge event consumer
  - `src/templates/email-templates.ts` - Email rendering
  - `src/senders/ses-sender.ts` - AWS SES wrapper
  - `src/routers/notification-router.ts` - Route by event type

**services/mcp-server/** (backend monorepo)
- Purpose: AI agent integration via Model Context Protocol
- Contains: Tool registry, tool implementations, prompt templates
- Key files:
  - `src/handlers/mcp-handler.ts` - MCP server entry point
  - `src/tools/registry.ts` - Register all available tools
  - `src/tools/order-query.ts` - Query orders with filters
  - `src/tools/order-submit.ts` - Submit new order
  - `src/tools/order-approve.ts` - Approve/reject order
  - `src/tools/status-check.ts` - Get order status
  - `src/tools/revision-tool.ts` - Create/compare revisions
  - `src/tools/analytics-tool.ts` - Query metrics
  - `src/tools/master-data-tool.ts` - Lookup reference data
  - `src/templates/prompts.ts` - Pre-built MCP prompts

**services/chat-service/** (backend monorepo)
- Purpose: WebSocket-based agent-assisted order management
- Contains: Connection management, message routing, context
- Key files:
  - `src/handlers/websocket-handler.ts` - $connect/$disconnect/$default
  - `src/managers/connection-manager.ts` - Maintain WebSocket sessions in DynamoDB
  - `src/routers/message-router.ts` - Route message to handler
  - `src/managers/context-manager.ts` - Maintain conversation state
  - `src/services/auth-service.ts` - OAuth token validation

**services/auth/** (backend monorepo)
- Purpose: Authentication and authorization
- Contains: Cognito integration, JWT validation, role mapping
- Key files:
  - `src/handlers/auth-handler.ts` - API Gateway authorizer
  - `src/services/cognito-service.ts` - User management
  - `src/services/role-service.ts` - Group → role mapping

**libs/types/** (backend monorepo)
- Purpose: Shared TypeScript interfaces across all services
- Contains: Order, Revision, Tool, User, Event types
- Key files:
  - `src/order.ts` - Order domain model
  - `src/revision.ts` - Revision version model
  - `src/events.ts` - EventBridge event schemas
  - `src/mcp.ts` - MCP protocol types

**libs/aws-clients/** (backend monorepo)
- Purpose: Reusable AWS SDK wrappers with retry logic
- Contains: DynamoDB client, S3 client, SQS client wrappers
- Key files:
  - `src/dynamodb-client.ts` - DynamoDB wrapper with retry
  - `src/s3-client.ts` - S3 wrapper with retry
  - `src/sqs-client.ts` - SQS wrapper with retry
  - `src/secrets-manager.ts` - Credentials retrieval

**libs/validators/** (backend monorepo)
- Purpose: Schema validation across services
- Contains: JSON Schema, custom validators
- Key files:
  - `src/order-schema.ts` - Order validation schema
  - `src/order-request-schema.ts` - API request schema
  - `src/validators.ts` - Validator implementations

**libs/logging/** (backend monorepo)
- Purpose: Structured CloudWatch logging with correlationId
- Contains: Logger wrapper, JSON formatting
- Key files:
  - `src/logger.ts` - Structured logger

**libs/tracing/** (backend monorepo)
- Purpose: AWS X-Ray distributed tracing helpers
- Contains: Trace context propagation
- Key files:
  - `src/tracer.ts` - X-Ray wrapper

**libs/errors/** (backend monorepo)
- Purpose: Reusable error classes
- Contains: Custom error types
- Key files:
  - `src/errors.ts` - ValidationError, NotFoundError, etc.

**infrastructure/** (backend monorepo)
- Purpose: Infrastructure as Code for entire system
- Contains: CDK stacks or CloudFormation templates
- Key files:
  - `stacks/api-gateway.ts` - REST and WebSocket APIs
  - `stacks/lambda-functions.ts` - All Lambda functions
  - `stacks/dynamodb.ts` - Order DB, revision tables
  - `stacks/sqs-queues.ts` - Processing queue, DLQ
  - `stacks/event-bridge.ts` - Event bus configuration

**packages/shared-ui/** (frontend monorepo)
- Purpose: Reusable React component library
- Contains: Button, Form, Card, Alert, Modal components
- Key files:
  - `src/components/Button.tsx`
  - `src/components/Form.tsx`
  - `src/components/Card.tsx`
  - `src/components/Alert.tsx`

**packages/shared-utils/** (frontend monorepo)
- Purpose: Utility functions for frontend apps
- Contains: Formatting, validation, API clients
- Key files:
  - `src/api-client.ts` - HTTP client wrapper
  - `src/formatters.ts` - Date/number formatting
  - `src/validators.ts` - Form validation

## Key File Locations

**Entry Points:**

**Backend:**
- `services/ingestion/src/handlers/email-handler.ts` - SES email ingestion
- `services/ingestion/src/handlers/upload-handler.ts` - API upload endpoint
- `services/order-processing/src/handlers/orchestrator.ts` - Step Functions invocation
- `services/integration/src/handlers/export-handler.ts` - Export trigger
- `services/mcp-server/src/handlers/mcp-handler.ts` - AI agent integration
- `services/chat-service/src/handlers/websocket-handler.ts` - Chat WebSocket

**Frontend:**
- `apps/attorney-portal/src/pages/index.tsx` - Attorney portal home
- `apps/user-app/src/screens/index.tsx` - User app home
- `apps/admin-dashboard/src/pages/index.tsx` - Admin dashboard

**Configuration:**

**Backend:**
- `infrastructure/stacks/` - IaC for all AWS services
- `infrastructure/bin/app.ts` - CDK/CFN entry point
- `services/order-processing/src/workflows/step-functions-definition.json` - Order workflow

**Frontend:**
- `apps/attorney-portal/tailwind.config.ts` - Tailwind CSS (attorney design system)
- `apps/user-app/tailwind.config.ts` - Tailwind CSS (user design system)
- `apps/*/next.config.ts` - Next.js config (if using Next.js)

**Core Logic:**

**Order Processing:**
- `services/order-processing/src/classifiers/order-classifier.ts` - Order type detection
- `services/order-processing/src/validators/constraint-validator.ts` - Business rules
- `services/revision-engine/src/generators/diff-generator.ts` - Change detection

**Document Intelligence:**
- `services/document-intelligence/src/extractors/field-extractor.ts` - GPT-4 extraction
- `services/document-intelligence/src/services/confidence-scorer.ts` - Quality assessment

**Integration:**
- `services/integration/src/clients/ideal-client.ts` - iDEAL API wrapper
- `services/integration/src/transformers/payload-transformer.ts` - Format transformation

**Testing:**

**Backend:**
- `services/*/src/__tests__/` - Unit tests co-located with source
- `services/*/src/__tests__/integration/` - Integration tests
- `infrastructure/test/` - IaC tests

**Frontend:**
- `apps/*/src/__tests__/` - React component tests
- `apps/*/src/__tests__/e2e/` - E2E tests

## Naming Conventions

**Files:**
- Handlers: `*-handler.ts` (e.g., `email-handler.ts`)
- Services: `*-service.ts` (e.g., `confidence-scorer.ts` or `order-service.ts`)
- Utilities: `*-utils.ts` (e.g., `format-utils.ts`)
- Clients: `*-client.ts` (e.g., `ideal-client.ts`)
- Managers: `*-manager.ts` (e.g., `export-manager.ts`)
- Types: `*.ts` in `libs/types/src/` (e.g., `order.ts`)
- Tests: `*.test.ts` or `*.spec.ts` co-located with source
- React Components: PascalCase `*.tsx` (e.g., `OrderCard.tsx`)
- React Pages: PascalCase `*.tsx` in `pages/` (e.g., `AttorneyDashboard.tsx`)

**Directories:**
- Feature directories: kebab-case (e.g., `order-processing`, `document-intelligence`)
- Component directories: lowercase (e.g., `src/components/`)
- Type directories: lowercase `types/` or `lib/types/`
- Service directories: lowercase `services/`

**Lambda Functions:**
- Named by purpose (e.g., `ingestion`, `document-intelligence`, not `lambda-1`)
- Environment variable prefix: `SERVICE_NAME_` (e.g., `INGESTION_SQS_QUEUE_URL`)

**DynamoDB Tables:**
- `orders` - Order records
- `revisions` - Revision versions
- `workflow-states` - Step Functions state persistence
- `chat-sessions` - WebSocket session state
- `audit-trail` - Compliance logs

**SQS Queues:**
- `edison-order-processing.fifo` - Main order queue
- `edison-order-processing-dlq.fifo` - Dead letter queue
- `edison-exports.fifo` - Export queue

**S3 Buckets:**
- `edison-documents-{env}` - Document storage
- `edison-data-lake-{env}` - Analytics data lake (Iceberg)

**EventBridge:**
- Event source: `edison`
- Detail-type patterns: `order.{action}` (e.g., `order.processed`, `export.completed`)

## Where to Add New Code

**New Feature (e.g., new order type):**
- Primary code: `services/order-processing/src/classifiers/` (add new classifier)
- Business rules: `services/order-processing/src/validators/` (add constraint)
- Tests: `services/order-processing/src/__tests__/` (test classifier + rules)
- Event broadcast: `services/order-processing/src/handlers/orchestrator.ts` (emit event)

**New Service (e.g., webhook notifier):**
- Create: `services/webhook-notifier/` directory following monorepo structure
- Entry point: `src/handlers/webhook-handler.ts`
- Business logic: `src/services/webhook-service.ts`
- Types: Reference shared types from `libs/types/`
- Infrastructure: Add stack to `infrastructure/stacks/`
- Tests: `src/__tests__/`

**New UI Component (attorney portal):**
- Create: `apps/attorney-portal/src/components/YourComponent.tsx`
- Or use shared component: `packages/shared-ui/src/components/YourComponent.tsx`
- Styling: Tailwind classes matching design system in `Figma_Attorney_Web_Portal_Prompt.md`
- Tests: `apps/attorney-portal/src/__tests__/components/YourComponent.test.tsx`

**New Page (user app):**
- Create: `apps/user-app/src/screens/YourScreen.tsx`
- Follow screen spec from `Figma_UI_Design_Prompt.md`
- Connect to API: Use `packages/shared-utils/src/api-client.ts`
- Tests: `apps/user-app/src/__tests__/screens/YourScreen.test.tsx`

**New MCP Tool (AI agent feature):**
- Tool implementation: `services/mcp-server/src/tools/your-tool.ts`
- Register in: `services/mcp-server/src/tools/registry.ts`
- Type definition: Add to `libs/types/src/mcp.ts`
- Prompt template: Add to `services/mcp-server/src/templates/prompts.ts`

**New API Endpoint:**
- Handler: `services/{feature}/src/handlers/api-handler.ts`
- Business logic: `services/{feature}/src/services/`
- Schema validation: `libs/validators/src/`
- Add to API Gateway stack: `infrastructure/stacks/api-gateway.ts`

**Utilities Used Across Services:**
- Create in: `libs/` (e.g., `libs/date-utils/`, `libs/format-utils/`)
- Shared types: `libs/types/src/`
- Shared AWS clients: `libs/aws-clients/src/`
- Logging: `libs/logging/src/logger.ts`

## Special Directories

**docs/**
- Purpose: Architecture documentation and design diagrams
- Generated: No (hand-maintained)
- Committed: Yes (source of truth for system design)
- Includes: C4 models, decision records, operational runbooks

**.planning/codebase/**
- Purpose: GSD (Get Stuff Done) planning artifacts
- Generated: Yes (by GSD commands)
- Committed: Yes (for orchestrator reference)
- Includes: ARCHITECTURE.md, STRUCTURE.md, CONVENTIONS.md, etc.

**infrastructure/**
- Purpose: Infrastructure as Code
- Generated: No (hand-maintained CDK/CFN)
- Committed: Yes (required for deployment)
- Deployment: `cdk deploy` or CloudFormation stack update

**services/*/src/__tests__/**
- Purpose: Unit and integration test co-location
- Generated: No (hand-written)
- Committed: Yes (required for test execution)
- Execution: `npm test` in service directory

**apps/*/src/__tests__/**
- Purpose: Component and E2E test co-location
- Generated: No (hand-written)
- Committed: Yes (required for test execution)
- Execution: `npm test` in app directory

**node_modules/, .next/, dist/**, build/\*\*
- Purpose: Build artifacts and dependencies
- Generated: Yes (by npm install, build process)
- Committed: No (.gitignore)
- Cleanup: `npm clean-install` to rebuild

---

*Structure analysis: 2026-02-02*
