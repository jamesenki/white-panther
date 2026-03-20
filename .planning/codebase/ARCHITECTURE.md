# Architecture

**Analysis Date:** 2026-02-02

## Pattern Overview

**Overall:** Event-driven microservices with serverless compute (AWS Lambda), orchestrated workflows (Step Functions), and layered separation of concerns. The system implements the C4 architecture model with context, container, and component levels.

**Key Characteristics:**
- Serverless-first design using AWS Lambda, EventBridge, and Step Functions
- Asynchronous event-driven processing with message queues (SQS)
- C4 model with clear container and component boundaries
- Multi-channel input handling (email, API, web uploads) converging to single processing pipeline
- AI/ML-powered document intelligence (GPT-4, AWS Textract)
- Full end-to-end traceability via correlationId tracking

## Layers

**API Gateway Layer:**
- Purpose: RESTful and WebSocket endpoint routing with OAuth security
- Location: AWS API Gateway service
- Contains: Request routing, authorization, rate limiting
- Depends on: Lambda services, Cognito for authentication
- Used by: Web portals, mobile apps, external integrations

**Ingestion Layer:**
- Purpose: Multi-channel order intake (email, web uploads, API)
- Location: Ingestion Service Lambda (Python)
- Contains: Email parsing, format detection, attachment extraction, multi-order detection
- Depends on: SQS queue, Document Intelligence service
- Used by: Order Processing Engine

**Document Intelligence Layer:**
- Purpose: OCR, parsing, field extraction, validation
- Location: Document Intelligence Lambda (Python)
- Contains: Email parser, PDF/Excel/Image parsers, field extractors, confidence scoring
- Depends on: AWS Textract, GPT-4/Bedrock, ElastiCache
- Used by: Order Processing Engine

**Order Processing Layer:**
- Purpose: Classification, validation, workflow orchestration
- Location: Order Processing Engine (Step Functions + Lambda)
- Contains: Classifier, matcher (entities, selling titles), constraint validator, HITL router
- Depends on: DynamoDB, EventBridge, master data systems
- Used by: Integration Service, Revision Engine

**Revision & Change Management Layer:**
- Purpose: Track order versions, detect changes, manage approval chains
- Location: Revision Engine Lambda (TypeScript)
- Contains: Revision identifier, diff generator, overlap detector, business rule handlers
- Depends on: DynamoDB, iDEAL status queries
- Used by: Integration Service

**Integration & Export Layer:**
- Purpose: External system integration (iDEAL OMS, SharePoint, data lake)
- Location: Integration Service Lambda (TypeScript)
- Contains: iDEAL client, payload transformer, retry handler, status reconciler
- Depends on: DynamoDB, SQS Dead Letter Queue, AWS Secrets Manager
- Used by: EventBridge consumers

**Notification Layer:**
- Purpose: Email and in-app notifications
- Location: Notification Service Lambda
- Contains: Email rendering, SES integration, notification routing
- Depends on: AWS SES, EventBridge
- Used by: All upstream services

**MCP Agentic Layer:**
- Purpose: AI agent integration via Model Context Protocol
- Location: MCP Server Lambda (TypeScript)
- Contains: Tool registry, order query/submit/approve tools, status tools, auth handler
- Depends on: Order Database, analytics queries
- Used by: External AI agents, chat interface

**Chat Service Layer:**
- Purpose: Real-time agent-assisted order management
- Location: Chat Service Lambda (WebSocket API)
- Contains: WebSocket connection management, message routing, context management
- Depends on: API Gateway WebSocket, DynamoDB for session state
- Used by: Web portal, external agents

**Data Persistence Layer:**
- Purpose: State persistence and historical analysis
- Location: DynamoDB (orders/revisions/workflow state), S3 (documents/lake), Iceberg (analytics)
- Contains: Order records, revision versions, workflow states, audit trails, historical data
- Depends on: None (backing service)
- Used by: All upstream services

## Data Flow

**Standard Order Processing Flow:**

1. **Ingestion** → Email/API/Upload arrives
2. **Multi-Order Detection** → GPT-4 identifies multiple orders in single document
3. **Format Routing** → Route to PDF/Excel/Image parser based on MIME type
4. **Field Extraction** → OCR (Textract) + GPT-4 extracts mandatory fields
5. **Confidence Scoring** → Assign extraction confidence (high/medium/low)
6. **Queue Placement** → Place in SQS for order processing
7. **Order Classification** → Classifier determines: New, Revision, Cancellation, Emergency
8. **Entity Matching** → Match agencies, advertisers, brands against master data
9. **Constraint Validation** → Validate DOW, time separation, calendar dates
10. **HITL Decision** → Route to human review if confidence < threshold or business rule fails
11. **Workflow Orchestration** → Step Functions manages multi-step processing
12. **Export Preparation** → Build iDEAL payload with all transformations
13. **Integration** → POST to iDEAL OMS with retry logic
14. **Status Sync** → Receive iDEAL callbacks (IDs, Status, Confirmed)
15. **Archive** → Document stored in SharePoint by client/network/type
16. **Data Lake** → Write to Iceberg for analytics (15-min delay acceptable)
17. **Notification** → Alert relevant stakeholders

**Revision Handling Sub-Flow:**

1. **Revision Identifier** → Match by Client Order ID, Agency, Advertiser, Brand, Dates
2. **Version Manager** → Create new version, maintain history
3. **Diff Generator** → Compare current vs previous DRO
4. **Overlap Detection** → Identify week overlaps for partial updates
5. **Business Rule Application** → Apply handlers for units, selling titles, constraints, brand changes
6. **Air Status Check** → Query iDEAL for which units have aired
7. **Change Type Decision** → Determine if rate/length changes allowed
8. **Export Builder** → Construct iDEAL payload with change operations (ADD/UPDATE/DELETE/CAN)
9. **Approval Chain** → Block if prior approved revision errored
10. **Final Export** → Send to iDEAL with calculated diffs

**State Management:**

- **Workflow State**: Persisted in DynamoDB via Step Functions (automatic)
- **Order State**: Tracked in Order DB with status (INGESTED, VALIDATED, PROCESSING, READY_FOR_EXPORT, EXPORTED, ARCHIVED)
- **Revision State**: Version history in DynamoDB with linked revision IDs
- **Export State**: SQS queue tracks pending exports; Dead Letter Queue captures failures
- **Event State**: EventBridge broadcasts state changes for async subscribers
- **Session State**: Chat Service maintains WebSocket sessions in DynamoDB
- **User Context**: Cognito manages authentication tokens and role-based access

## Key Abstractions

**Order Abstraction:**
- Purpose: Represents a Direct Response order with all metadata
- Examples: `Order{id, clientId, agencyId, status, fields: {units, sellingTitles, broadcast_dates}, correlationId}`
- Pattern: Domain model with immutable snapshots for revision tracking

**Revision Abstraction:**
- Purpose: Represents a version of an order with change tracking
- Examples: `Revision{revisionId, orderId, changes: [Change{type, field, oldValue, newValue}], approved: bool}`
- Pattern: Event sourcing-like pattern with full diff history

**Tool Abstraction (MCP):**
- Purpose: Exposes Edison functionality as typed tools for AI agents
- Examples: `Tool{name: "edison.orders.submit", params: {order: OrderSchema}, returns: OrderSchema}`
- Pattern: RPC-like tool registry with strict typing

**Processing Status:**
- Purpose: Communicates stage of order through pipeline
- Examples: `INGESTED → VALIDATED → PROCESSING → READY_FOR_EXPORT → EXPORTED → ARCHIVED`
- Pattern: State machine enforced by Step Functions transitions

**Confidence Score:**
- Purpose: Quantifies extraction reliability for HITL routing
- Examples: `{overall: 0.95, fields: {units: 0.92, dates: 0.98, brand: 0.87}}`
- Pattern: Weighted scoring with per-field breakdown

## Entry Points

**HTTP API Entry Points:**

**POST /orders**
- Location: API Gateway → Ingestion Service Lambda
- Triggers: External API call to submit order
- Responsibilities: Validate payload, parse attachments, invoke document intelligence

**POST /emails**
- Location: Email system → Ingestion Service Lambda
- Triggers: Email received at configured mailbox
- Responsibilities: Extract email body/attachments, detect multiple orders, route to processing

**POST /uploads**
- Location: Web portal → API Gateway → Ingestion Service Lambda
- Triggers: User upload via browser/app
- Responsibilities: Validate file, store in S3, invoke document intelligence

**GET /orders/{orderId}**
- Location: API Gateway → Order Processing Lambda
- Triggers: Portal/app queries order status
- Responsibilities: Fetch from DynamoDB, return current state with audit trail

**POST /orders/{orderId}/approve**
- Location: Web portal → API Gateway → Order Processing Lambda
- Triggers: User approves order for export
- Responsibilities: Validate order state, trigger export workflow

**WebSocket /chat**
- Location: API Gateway WebSocket → Chat Service Lambda
- Triggers: User connects from portal
- Responsibilities: Manage connection, route messages, maintain context

**MCP Tool Invocations:**
- Location: External agent → MCP Server Lambda
- Triggers: Agent invokes tool via MCP protocol
- Responsibilities: Parse tool call, execute Edison operation, return typed result

**EventBridge Event Handlers:**

**order.processed** event
- Listeners: Integration Service (export), Notification Service (email alerts)
- Triggers: Order passes validation
- Responsibilities: Each subscriber reacts independently

**export.completed** event
- Listeners: Archive Service (SharePoint), Data Lake Writer (Iceberg)
- Triggers: iDEAL confirms order
- Responsibilities: Archive documents, write analytics record

## Error Handling

**Strategy:** Graceful degradation with extensive retry logic and human escalation

**Patterns:**

**Transient Errors (retry):**
- Network timeouts → Exponential backoff (3 retries, 2s/4s/8s)
- Temporary service unavailability → Circuit breaker + dead letter queue
- Rate limiting → Backoff and queue for later

**Permanent Errors (escalate):**
- Document parse failure (confidence < 0.5) → Route to HITL queue
- Business rule violation (constraint error) → Human review required
- iDEAL export failure after max retries → Dead Letter Queue + alert ops

**Critical Errors (fail-fast):**
- Missing mandatory fields → Immediate rejection with detailed error
- Unauthorized access → OAuth validation failure, no retry
- Data corruption → Alert ops immediately, halt processing

**Error Propagation:**
- Lambda exceptions → Step Functions catches and applies retry policy
- SQS dead letter queue → Failed exports archived for manual inspection
- EventBridge → No automatic retry; failed subscribers logged in CloudWatch
- Chat errors → Return error message to user with fallback to human attorney

## Cross-Cutting Concerns

**Logging:**
- Framework: CloudWatch Logs with structured JSON
- Pattern: Every Lambda logs entry, decision points, and exit with correlationId
- Retention: 12 months per compliance requirement

**Validation:**
- Declarative schemas at input boundaries (JSON Schema in API Gateway)
- Business logic validation in Order Processing Engine (constraint checker)
- Field-level validation in Document Intelligence (confidence scoring)

**Authentication:**
- Framework: Amazon Cognito with OAuth 2.0
- Pattern: API Gateway authorizers validate JWT tokens before Lambda invocation
- Scope: Role-based access (attorney, admin, operations)

**Authorization:**
- Pattern: Cognito groups map to roles (e.g., group:attorneys, group:admins)
- Enforcement: Each Lambda checks user role before allowing operation
- Audit: All role-based actions logged to CloudWatch

**Traceability (TR-1, TR-2):**
- correlationId generated at ingestion, propagated through all services
- Full request/response payloads logged to S3 + CloudWatch
- Audit trail stored in DynamoDB linked to order
- Links: email_id → document_id → extraction_id → order_id → revision_ids → export_id → ideal_deal_id

**Encryption:**
- In-transit: TLS 1.2+ for all HTTPS/WSS connections
- At-rest: AWS KMS encryption on DynamoDB, S3, and Secrets Manager

**Rate Limiting:**
- API Gateway: Throttling per API key/user
- MCP Tools: Token bucket rate limiter in MCP Server Lambda
- SQS: Concurrent Lambda invocations throttled to prevent lambda scale-out storms

---

*Architecture analysis: 2026-02-02*
