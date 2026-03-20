# Codebase Concerns

**Analysis Date:** 2026-02-02

## Summary

White Panther is a security-sensitive legal technology platform handling attorney-client privileged communications. This analysis identifies significant architectural, operational, and implementation gaps that create material risk to the platform's core mission: protecting vulnerable individuals and legal privilege.

**CRITICAL NOTE:** This is a pre-implementation analysis. Many of these concerns reflect planning documents with security requirements that have not yet been implemented in code. The concerns below identify what MUST be built correctly from the start.

---

## Tech Debt

### 1. GPT-4 Extraction Accuracy & Hallucination Risk

**Issue:** Platform architecture relies on GPT-4 for intelligent document parsing and field extraction with 90%+ accuracy target, but large language models produce hallucinations and false extractions.

**Files:** `docs/edison-architecture.md` (sections 4.1, 6.3)

**Impact:**
- Incorrect field extraction → malformed orders sent to iDEAL OMS
- Hallucinated fields → false information in legal cases
- Silent failures where confidence score doesn't reflect actual error rate
- No clear fallback when GPT-4 produces incorrect results

**Problem Details:**
- GPT-4 can confidently produce incorrect data
- Few-shot prompting helps but doesn't eliminate hallucination
- Confidence scoring may be miscalibrated
- No human-in-the-loop verification for low-confidence extractions documented

**Fix Approach:**
1. Implement strict validation against master data before accepting extracted values
2. Require human validation for any extraction confidence <85%
3. Build feedback loop: log all extraction corrections to retrain prompts
4. Add automated regression testing on historical documents with known correct extractions
5. Consider hybrid approach: GPT-4 for initial extraction + deterministic validation
6. Document confidence calibration methodology (current docs don't explain how 90% was determined)

**Priority:** HIGH - Affects core order processing accuracy

---

### 2. Missing MCP (Model Context Protocol) Implementation Details

**Issue:** Architecture specifies MCP Agentic Layer as core component (section 4.5) for AI agent automation, but no actual implementation code exists, and protocol integration complexity is underestimated.

**Files:** `docs/edison-architecture.md` (section 4.5), `Technical_Security_Specifications_Part1.md` (section 1.4)

**Impact:**
- MCP server implementation must handle complex state management
- Tool registry needs careful permissioning design
- Context management unclear for multi-turn conversations
- No specification for handling agent errors or invalid tool usage

**Problem Details:**
- MCP is relatively new protocol; library maturity uncertain
- Tool invocation from agents needs rate limiting + validation
- Conversation context could grow unbounded
- No error handling spec for agent-initiated actions failing

**Fix Approach:**
1. Create detailed MCP server specification before implementation
2. Design tool validation schema with input constraints
3. Implement conversation context TTL (suggest 24 hours)
4. Add audit logging for ALL agent tool invocations
5. Rate limit agent operations (suggest: 100 ops/minute per agent)
6. Create mock agents for testing before production agents deployed
7. Document fallback behavior when agent makes invalid requests

**Priority:** MEDIUM - Affects phase 4 delivery but not MVP

---

### 3. Step Functions Workflow Complexity Without Observability Plan

**Issue:** Architecture relies heavily on AWS Step Functions for complex multi-step workflows (Order Processing Engine, Revision Engine) but documentation lacks clarity on observability, debugging, and failure recovery.

**Files:** `docs/edison-architecture.md` (sections 4.2, 4.3, 6.2)

**Impact:**
- Failed workflow executions hard to debug
- No specified monitoring dashboard for SLA tracking
- Dead-letter queue handling not documented
- State machine visualization and testing approach missing

**Problem Details:**
- Step Functions state machines can become difficult to reason about with >10 states
- Order Processing Engine (section 4.2) has complex branching: classify → validate → route → execute
- Revision Engine (section 4.3) handles 9+ distinct scenarios (brand change, unit change, constraint change, etc.)
- No document specifying how to detect stuck workflows

**Fix Approach:**
1. Implement X-Ray tracing for all Step Functions executions
2. Create CloudWatch dashboard for workflow metrics: execution time, failure rate, retry count
3. Document state machine design pattern: every state has explicit success/failure paths
4. Implement automated retry with exponential backoff (not documented currently)
5. Add synthetic tests: inject test orders through each workflow path quarterly
6. Create runbook for manually recovering stuck executions
7. Limit execution TTL to 24 hours (long-running orders create operational burden)

**Priority:** HIGH - Affects production reliability

---

### 4. Iceberg Data Lake Schema Evolution Gaps

**Issue:** Architecture specifies Apache Iceberg for analytics (section 6.5) to support schema evolution, but actual table schemas and CDC strategy not documented.

**Files:** `docs/edison-architecture.md` (section 6.5, 8)

**Impact:**
- Schema changes during production could break analytics
- No documented strategy for backfilling historical data with new schema
- Data lake sync frequency affects <15 min reporting lag requirement
- Partition strategy not specified (risk of query performance degradation)

**Problem Details:**
- Iceberg supports schema evolution, but CDC from DynamoDB needs careful design
- No specification for handling PII in data lake (could violate compliance)
- Reporting queries may need privileged data (recordings, transcripts) - violates architecture principle

**Fix Approach:**
1. Document initial table schemas with partition strategies
2. Design CDC pipeline: DynamoDB Streams → Lambda → Iceberg
3. Separate user PII from transactional data in schema (metadata-only lake)
4. Implement schema versioning: maintain backward compatibility 2 versions minimum
5. Test schema migrations quarterly with production-like data volume
6. Create rollback procedure if schema change breaks queries
7. Monitor CDC lag continuously (alert if >15 minutes)

**Priority:** MEDIUM - Affects phase 5 analytics

---

### 5. Encryption Key Rotation Without Downtime Strategy

**Issue:** Technical Security Part 1 specifies quarterly key rotation (section 2.2) but doesn't document how to rotate keys without service disruption when data encrypted at rest.

**Files:** `Technical_Security_Specifications_Part1.md` (section 2.2)

**Impact:**
- Key rotation could require service downtime
- Old data encrypted with old key must remain accessible during rotation
- No strategy for re-encrypting data at rest with new key
- Missing specification for KMS key version management

**Problem Details:**
- Rotating master key requires re-encrypting all DEKs (Data Encryption Keys)
- S3 objects encrypted with old key need re-encryption (KMS GenerateDataKey needs new key)
- User-encrypted content (recordings) uses user's public key, different rotation strategy
- Quarterly rotation = 4 rotations/year = significant operational complexity

**Fix Approach:**
1. Document dual-key approach: new key encrypts new data, old key decrypts old data
2. Background job: gradually re-encrypt S3 objects with new key (spread over weeks to avoid I/O spike)
3. Track encryption key version in metadata (S3 object tags, database records)
4. Implement safe key deletion: require proof all objects re-encrypted before deleting old key
5. Test key rotation in staging quarterly before production rotation
6. Create runbook for handling failed re-encryption (automated retry, alerts)
7. Clarify: user private key rotation (password-encrypted) separate from system key rotation

**Priority:** MEDIUM - Affects security operations

---

## Security Concerns

### 1. Zero-Knowledge Architecture Tension with Matching Algorithm

**Issue:** Architecture requires "zero-knowledge" (platform can't decrypt user content) but attorney matching algorithm needs metadata about cases to route to appropriate attorneys.

**Files:** `Technical_Security_Specifications_Part1.md` (section 1.1), `docs/edison-architecture.md` (section 1)

**Impact:**
- If matching algorithm has access to metadata, it's not truly zero-knowledge
- Metadata could reveal sensitive information (location, case type, timing)
- No specification for what metadata is safe to expose to matching algorithm
- Risk: metadata analysis could enable inferences about protected content

**Problem Details:**
- Matching Engine needs: legal area, location, language, attorney availability, attorney specialization
- User case metadata includes: encounter location, encounter type, legal area
- Location data particularly sensitive: reveals where user was during encounter
- Timing data sensitive: when user sought counsel could reveal circumstance details

**Fix Approach:**
1. Document strict metadata minimization: what metadata absolutely required for matching
2. Implement approximate location (city-level, not GPS): prevents precise location inference
3. Hash metadata before passing to matching algorithm where feasible
4. Limit metadata retention: delete matching metadata 7 days after case closed
5. Audit matching algorithm access to metadata logs quarterly
6. Create user control: allow opting out of location-based matching (manual attorney selection)
7. Implement matching algorithm in dedicated service with no other data access (least privilege)

**Priority:** HIGH - Affects user privacy guarantees

---

### 2. No Specification for Privilege Waiver Prevention

**Issue:** Technical specifications require defending attorney-client privilege aggressively (Incident Playbook 2), but doesn't specify code-level controls to prevent accidental privilege disclosure.

**Files:** `Detailed_Incident_Response_Playbook.md` (section "Privilege Compromise", Scenario B), `Technical_Security_Specifications_Part1.md` (section 4)

**Impact:**
- Staff could accidentally email recordings to wrong recipient
- Database exports could include privileged content
- No automated controls preventing human error
- Privilege waiver defense requires rapid response (15 min per playbook) - may be too slow

**Problem Details:**
- Current schema stores encrypted recordings with references, but no DLP (Data Loss Prevention)
- No specification for preventing bulk export of encrypted recordings
- No audit trail of which users accessed which recordings
- "Prompt recall" strategy (email recall) unreliable - needs technical prevention

**Fix Approach:**
1. Implement technical controls preventing email of recording content:
   - Recording URLs require re-authentication to access
   - No ability to download+email recordings
   - Audit every recording access with IP, timestamp, user
2. Implement database query restrictions:
   - DBA cannot SELECT recordings without triggering alert
   - Explain plans logged for all queries touching encrypted_files table
   - No ad-hoc exports allowed; only documented reports
3. Implement USB/external drive blocking on workstations with production access
4. Add confirmation dialogs for any action touching >5 cases
5. Create monthly audit report: list of who accessed what when
6. Train all staff quarterly on privilege waiver risks (documented test required)
7. Implement "privileged workflow" mode: separate UI/API for handling privileged data with extra confirmation

**Priority:** CRITICAL - Privilege breach = mission failure

---

### 3. Missing Secrets Rotation Strategy for Third-Party Credentials

**Issue:** Architecture identifies many third-party integrations (iDEAL OMS, Twilio, Stripe, AWS) each requiring credentials, but no central specification for credential rotation.

**Files:** `Technical_Security_Specifications_Part2.md` (sections 8.1-8.4), `docs/edison-architecture.md` (section 5)

**Impact:**
- Compromised third-party credential could expose entire system
- No documented process for rotating API keys
- iDEAL integration key particularly sensitive (direct access to production OMS)
- No specification for detecting and responding to key compromise

**Problem Details:**
- iDEAL OMS API credentials must be rotated but iDEAL may not support key versioning
- Stripe API keys stored in AWS Secrets Manager but rotation frequency not specified
- No documented process for handling credential leak from third party
- Missing: credential use monitoring (alert on unusual API calls)

**Fix Approach:**
1. Document credential rotation schedule:
   - AWS keys: 90 days
   - iDEAL OMS key: 180 days (coordinate with vendor)
   - Twilio auth token: 90 days
   - Stripe API key: 180 days
2. Implement credential versioning where vendor supports (blue-green rotation)
3. Create runbook for each vendor's key rotation process
4. Automate rotation where possible (AWS IAM, Stripe); manual checklist for others
5. Monitor API usage patterns: alert on spike in API calls that could indicate key compromise
6. Implement emergency credential revocation process (within 1 hour) if compromise suspected
7. Test credential rotation quarterly in staging environment
8. Document how each service behaves when old credential still in use (grace period vs immediate failure)

**Priority:** HIGH - Affects system resilience

---

### 4. Attorney E2EE Key Management Complexity

**Issue:** Architecture requires attorneys to have public/private keypairs for E2EE (Tech Specs Part 1, section 2.2) but key recovery mechanism not specified.

**Files:** `Technical_Security_Specifications_Part1.md` (sections 2.2, 3.2, 4.2)

**Impact:**
- Attorney loses private key → cannot decrypt client recordings (service denial)
- Attorney device compromised → attacker reads all client communications
- No backup/recovery mechanism specified
- Key rotation for attorneys (if device compromised) has no documented procedure

**Problem Details:**
- Private key stored encrypted with password in database (section 4.2)
- Attorney login with email + password decrypts private key
- If attorney forgets password, key is permanently lost
- No specified recovery mechanism (security question, backup code, etc.)
- If attorney device compromised, private key exposed unless regularly rotated

**Fix Approach:**
1. Implement encrypted key backup mechanism:
   - Generate 10 backup codes (single-use) during key generation
   - Store backup codes encrypted with master key in safe place
   - Allow account recovery with 2+ backup codes + email verification
2. Document key rotation procedure:
   - Attorney can request new keypair in settings
   - Old key stored as "archived" for 90 days (decrypt old content)
   - After 90 days, old key deleted (clients must re-share if needed)
3. Implement device-specific key storage:
   - Mobile: Keychain/Keystore (auto-encrypted by OS)
   - Web: LocalStorage with additional encryption layer
   - No unsecured storage allowed
4. Add biometric unlock (Face ID, Touch ID) on mobile to reduce password typing
5. Document: what happens if attorney's private key is compromised (emergency key rotation, client re-keying)
6. Alert attorney if login from new device/location (log all key access events)

**Priority:** HIGH - Affects availability + security

---

## Known Bugs / Implementation Gaps

### 1. No Handling for Multi-Order Detection Ambiguity

**Issue:** Document Intelligence component specifies GPT-4 multi-order detector (section 4.1) but doesn't handle ambiguous cases where one PDF might contain 2-3 partial orders.

**Files:** `docs/edison-architecture.md` (section 4.1)

**Impact:**
- Ambiguous documents routed to HITL (human-in-the-loop) without clear guidance
- HITL operator may split incorrectly, creating invalid orders
- No specified confidence threshold for "definitely multiple orders"
- Could silently create incorrect order count in system

**Problem Details:**
- Some agency emails might say "continuing from last week" (implicit multiple orders)
- Excel files could have multiple tabs, each an order
- PDF might contain previous order + current order on same page
- No specification for when to treat as 1 vs 2 orders

**Fix Approach:**
1. Define clear multi-order detection rules in documentation
2. Add confidence scoring: confidence that N orders present
3. For ambiguous cases (confidence 40-80%), require HITL confirmation
4. Implement HITL UI: show confidence scores + show extracted orders side-by-side with source document
5. Add feedback loop: when HITL operator corrects multi-order detection, log to train GPT-4 prompt
6. Require multi-order decisions to have explicit user confirmation (no auto-routing)
7. Add validation: if user selects "2 orders", system validates both are valid before export

**Priority:** MEDIUM - Affects order accuracy

---

### 2. Revision Engine: Brand Change Deletion Not Reversible

**Issue:** Revision Engine rules specify brand change = delete existing order + create new (section 4.3, "Brand Change Processor"), but deletion is permanent in iDEAL OMS.

**Files:** `docs/edison-architecture.md` (section 4.3)

**Impact:**
- If brand change revision gets rejected for other reasons, original order is already deleted
- Operator must manually recreate original order (error-prone)
- No rollback mechanism if revision fails after deletion
- Historical record of original order lost

**Problem Details:**
- iDEAL OMS likely doesn't support "undelete" operations
- Brand change = order fundamentally different (can't modify, only delete+create)
- If operator submits brand change revision, system deletes original, then export fails for other reason
- No specification for recovery procedure

**Fix Approach:**
1. Change workflow: validate revision BEFORE deleting original order
2. For brand changes, implement "soft delete" in Edison (mark as superseded) even if iDEAL delete succeeds
3. Keep mapping: old order ID → new order ID (for audit trail)
4. If new order export fails, re-create original order in iDEAL (with warning to operator)
5. Add confirmation dialog: "This will delete original order in iDEAL. Confirm?" (make irreversibility explicit)
6. Add audit trail: all brand change operations logged with outcomes
7. Implement validation before export: all constraints still valid with new brand

**Priority:** MEDIUM - Affects data integrity

---

### 3. No Specification for Partial Exports or Transaction Rollback

**Issue:** Order Processing → Revision Engine → Integration Service pipeline has no documented behavior if integration service partially succeeds (e.g., exports to iDEAL but SharePoint archive fails).

**Files:** `docs/edison-architecture.md` (sections 4.2, 4.4)

**Impact:**
- Data inconsistency: iDEAL has order but local database doesn't reflect it
- SharePoint archive missing for some orders (audit trail incomplete)
- Iceberg data lake lag means discrepancy visible to analytics
- No specification for reconciliation if export partially fails

**Problem Details:**
- Integration Service (4.4) has multiple responsibilities: iDEAL export, SharePoint archive, data lake write
- If iDEAL export succeeds but SharePoint fails, order marked success but archive missing
- EventBridge async event to data lake means potential lag
- No specified SLA for when exports must be 100% complete

**Fix Approach:**
1. Implement transaction boundaries: Export = all-or-nothing unit
2. For iDEAL export: if export succeeds but archive/lake fails, retry with exponential backoff
3. After max retries, escalate to HITL: "Export succeeded but archive failed - verify manually"
4. Implement reconciliation job: daily check that all iDEAL orders are archived + in lake
5. Use SQS dead letter queue for exports that permanently fail
6. Document: which failures are retriable (temporary) vs permanent (requires intervention)
7. Add monitoring: alert if any export completes but archive doesn't within 2 hours
8. Implement rollback for critical failures: revoke order from iDEAL if archive fails permanently

**Priority:** HIGH - Affects data consistency

---

## Performance Bottlenecks

### 1. GPT-4 Extraction Latency (Document Intelligence Bottleneck)

**Issue:** All orders flow through GPT-4 extraction (section 4.1) with no documented API timeout or batch strategy.

**Files:** `docs/edison-architecture.md` (section 4.1)

**Impact:**
- If OpenAI API is slow, entire order ingestion pipeline backs up
- No SLA specified for extraction time (could be 30 sec to 2 min per document)
- Batch processing not mentioned; each document processed individually
- During peak hours (high volume DR campaigns), could hit OpenAI rate limits

**Problem Details:**
- Architecture targets 10K+ orders/day (section 7)
- OpenAI API has rate limits; no fallback documented if rate-limited
- Extraction → SQS Queue → Order Processing (section 3) assumes extraction completes first
- If extraction takes 1 min and 10K orders = 167 hours of wall-clock time

**Fix Approach:**
1. Implement timeout: max 30 seconds per document extraction
2. If GPT-4 timeout, escalate to HITL: "Extraction too slow, manual review needed"
3. Batch processing: group similar documents together in prompts (multiple small orders in one call)
4. Implement caching: if identical document seen before, reuse extraction (hash on document content)
5. Use OpenAI batch API (if available) for non-time-critical extractions
6. Monitor OpenAI usage: alert if approaching rate limits
7. Fallback to simpler rule-based extraction if GPT-4 rate-limited (reduced accuracy, full HITL)
8. Parallel extraction: queue multiple documents to OpenAI simultaneously (respect rate limits)

**Priority:** MEDIUM - Affects peak capacity

---

### 2. DynamoDB Query Patterns for Matching Algorithm

**Issue:** Matching Engine needs to query attorneys by availability, location, language, practice area but no documented DynamoDB access patterns.

**Files:** `docs/edison-architecture.md` (section 1, 4.2)

**Impact:**
- Inefficient queries could cause DynamoDB throttling
- On-demand billing could spike during high-volume periods
- No specified indexes for matching queries
- Real-time availability updates might require constant polling

**Problem Details:**
- Attorneys table (Tech Specs Part 1, section 4.2) has attributes: practice_areas[], languages[], is_available, bar_states[]
- Matching needs: GET attorneys WHERE is_available=true AND practice_area IN [legal_area] AND languages contains [user_language]
- No specification for how often availability updated (real-time vs periodic)
- Complex filter conditions could require expensive table scans

**Fix Approach:**
1. Design DynamoDB access patterns:
   - GSI: is_available (partition) + practice_areas (sort) for primary matching query
   - GSI: bar_states for geographic filtering
   - LSI: response_time_avg for tie-breaking (fastest responders first)
2. Implement caching: attorneys list updated every 5 minutes (not real-time)
3. Availability updates: use separate availability table with TTL (30 min window)
4. Avoid: querying by languages (complex array contains) - handle in application code
5. Monitor: CloudWatch metrics for DynamoDB throttling, add alerts
6. Load test: verify can match 100 new orders/minute without throttling
7. Implement fallback: if matching query slow, use simplified matching (geography only)

**Priority:** MEDIUM - Affects matching latency

---

### 3. WebSocket Connection Management for Chat Service

**Issue:** Chat Service (section 4) uses WebSocket API but no specification for handling connection lifecycle, message queuing, or scaling.

**Files:** `docs/edison-architecture.md` (section 4)

**Impact:**
- WebSocket connections could leak (memory leak in Lambda)
- If Lambda function disconnected, message loss for in-flight messages
- No specification for offline message queueing
- Scaling: AWS API Gateway WebSocket limited to certain connection count

**Problem Details:**
- Lambda WebSocket connections timeout; no clear TTL specified
- If attorney loses connection, current message drops
- No specification for client reconnection retry logic
- Chat state not persisted (if connection drops, no message history)

**Fix Approach:**
1. Implement connection lifecycle management:
   - Each WebSocket connection = DynamoDB record with TTL (4 hours)
   - On disconnect, mark connection stale; client must reconnect with fresh JWT
   - Clean up stale connections via TTL
2. Implement message queueing:
   - Messages persisted to database even if recipient not connected
   - Client queries for missed messages on reconnect
   - Messages auto-deleted after 7 days
3. Implement reconnection backoff:
   - Client documentation: retry with exponential backoff (1s, 2s, 4s, 8s)
   - Max backoff: 5 minutes
4. Implement heartbeat:
   - Ping every 30 seconds to detect stale connections
   - Client responds with pong
   - Missing pong = server closes connection
5. Monitor: CloudWatch metrics for connection count, message delivery rate
6. Load test: verify can support 1000 concurrent WebSocket connections
7. Document: chat is "best-effort", not guaranteed delivery (link to attorney portals for reliable communication)

**Priority:** MEDIUM - Affects chat reliability

---

## Fragile Areas

### 1. iDEAL OMS Integration Tightly Coupled

**Issue:** Order Processing Engine → Revision Engine → Integration Service all coupled to iDEAL OMS API format and behavior. If iDEAL API changes, entire system breaks.

**Files:** `docs/edison-architecture.md` (sections 4.2, 4.3, 4.4)

**Impact:**
- iDEAL version upgrade could require Edison code changes
- No specification for API versioning or compatibility
- Payload transformation logic (4.4) probably tightly coupled to specific iDEAL schema
- Revision business logic (4.3) embeds iDEAL constraints (e.g., can't modify aired units)

**Problem Details:**
- Payload Transformer (4.4) "transforms Edison JSON to iDEAL format" - how tightly coupled?
- Revision Engine rules depend on iDEAL behavior: "Rate/length change behavior depends on whether units have aired" (4.3)
- If iDEAL changes what's considered "aired", revision logic breaks
- No version pinning or compatibility layer documented

**Fix Approach:**
1. Create abstraction layer: Order Exporter interface between Edison and iDEAL
   - Allows swapping iDEAL implementation without affecting Order Processing
   - Document interface contract clearly
2. Implement API versioning strategy:
   - Support multiple iDEAL API versions simultaneously
   - Feature flagging: which features available in which API version
3. Create payload schema versioning:
   - Document each iDEAL API version's expected payload schema
   - Validate payload against schema before export (catch breaking changes early)
4. Implement iDEAL capability detection:
   - Query iDEAL API version on startup
   - Disable features not supported by current version
   - Alert operations if version too old
5. Create integration tests against iDEAL sandbox:
   - Test all export scenarios with actual iDEAL API
   - Quarterly: upgrade sandbox to new iDEAL version, run tests
6. Document: all iDEAL-specific business rules (aired units, rate constraints, etc.)
7. Implement graceful degradation: if iDEAL feature not supported, fail explicitly with HITL routing

**Priority:** HIGH - iDEAL integration is critical path

---

### 2. Privilege Protection Depends on Privilege Attorney Availability

**Issue:** Incident Response Playbook requires calling "Privilege Attorney" within 30 minutes for any privilege compromise (Playbook 2, Scenario A), but no specification for how to handle when privilege attorney unavailable.

**Files:** `Detailed_Incident_Response_Playbook.md` (Playbook 2, Scenario A)

**Impact:**
- 24/7 on-call rotation not specified
- If privilege attorney unreachable, privilege defense delayed
- Courts may interpret delay as waiver of privilege
- No specified backup procedure

**Problem Details:**
- Playbook assumes privilege attorney always reachable by phone
- No specification for time zone coverage (if attorney in Pacific, what about incidents at midnight?)
- What if privilege attorney unreachable for 2 hours?
- No specification for secondary privilege counsel

**Fix Approach:**
1. Establish privilege counsel on-call rotation:
   - 24/7 coverage across time zones (multiple counsel)
   - Backup counsel (at least 2 available at any time)
   - On-call contact numbers in BOTH playbook + PagerDuty
   - Auto-escalation to backup if primary unreachable >10 minutes
2. Create pre-approved response templates:
   - "Potential privilege compromise detected" notification (pre-approved language)
   - Can be sent immediately without attorney consultation (to preserve privilege)
   - Privilege attorney called separately for strategy/litigation decisions
3. Document: what to do if privilege attorney completely unavailable
   - Escalate to general counsel + outside counsel (simultaneously)
   - Assert privilege unilaterally (if legally sound in jurisdiction)
   - Follow up with attorney within 24 hours
4. Implement paging system: auto-page escalation if no response within 15 minutes
5. Quarterly drill: test privilege counsel call-out process

**Priority:** CRITICAL - Privilege defense = mission-critical

---

### 3. Password Reset Flow Creates Account Takeover Risk

**Issue:** Technical Specs Part 1 section 3.1 specifies email + password authentication but no specification for secure password reset flow, which is common attack vector.

**Files:** `Technical_Security_Specifications_Part1.md` (section 3.1)

**Impact:**
- Password reset link could be intercepted
- No specification for reset link expiration (could be exploitable)
- Attacker with email access could reset attorney password
- No specification for notifying attorney of password reset

**Problem Details:**
- Users authenticate with email + password; password reset likely goes to email
- If attacker compromises attorney email, can reset attorney password
- No specification for rate limiting password resets (attacker could reset repeatedly)
- No specification for verifying "you requested this reset" before allowing change

**Fix Approach:**
1. Implement secure password reset flow:
   - User enters email, receives reset link via email
   - Reset link contains cryptographically secure token (128 bits minimum)
   - Token valid for 1 hour only (then expires)
   - On reset, immediate notification email sent (with information about the reset)
   - Attorney can revoke reset link from notification email (in case unauthorized)
2. Implement rate limiting:
   - Max 3 reset requests per email per 15 minutes
   - After 3rd request, require solving CAPTCHA
   - Alert user if reset requested but not initiated by them
3. For attorneys, require 2FA for password reset:
   - Attorney enters email
   - System sends reset link to email
   - System also requires TOTP code (from authenticator app)
   - Reset only succeeds if both email link + TOTP provided
4. Implement notification:
   - Email notifying of password reset (attorney can respond "this wasn't me")
   - Include: timestamp, IP address, browser info
   - Option to immediately lock account (until attorney verifies via phone)
5. Monitor password resets: alert if >10 resets for same account in 24 hours
6. Document: what to do if attorney's email compromised (suspend attorney account until verified)

**Priority:** HIGH - Affects attorney account security

---

## Scaling Limits

### 1. DynamoDB On-Demand Billing Spike Risk

**Issue:** Architecture specifies DynamoDB on-demand mode (section 3) for 10K+ orders/day, but on-demand pricing unbounded if queries inefficient.

**Files:** `docs/edison-architecture.md` (section 7, 8)

**Impact:**
- Inefficient query could spike on-demand costs to $1000s/hour
- No budget controls or alerts specified
- Matching algorithm or analytics queries could cause surprise bills
- No specification for auto-scaling or circuit breakers

**Problem Details:**
- On-demand mode: billed per request, no reserved capacity
- If Matching Engine queries inefficiently, could cost $$
- If reporting query scans entire table, could cost $$$
- No specified alert if DynamoDB bill anomaly detected

**Fix Approach:**
1. Implement cost monitoring:
   - CloudWatch alarm if DynamoDB consumed capacity >10K units/minute (estimate: $10-30/hour)
   - Alert operations immediately
   - Automatic circuit breaker: if bill anomaly, queries auto-rejected with error
2. Implement query optimization:
   - All queries must have cost estimation before production
   - Require index coverage for all queries (no table scans)
   - Regular query audit: log all queries, check for table scans
3. Implement caching layer (Redis):
   - Attorney availability cached (update every 5 min)
   - Frequently accessed case metadata cached (1 hour TTL)
   - Reduces DynamoDB queries by 80%
4. Implement quota/rate limiting per customer:
   - Each attorney limited to 100 case queries/minute
   - Limit prevents runaway queries
5. Consider reserved capacity:
   - Estimate average usage: 10K orders/day = ~10 RCU/sec baseline
   - Use reserved capacity for baseline + on-demand for spikes
6. Quarterly cost review: analyze query patterns, optimize heavy queries

**Priority:** MEDIUM - Affects operational costs

---

### 2. Lambda Concurrent Execution Limits During Peak Load

**Issue:** Architecture uses Lambda for all processing (Ingestion, Document Intelligence, Order Processing, Integration) with no specified concurrency strategy.

**Files:** `docs/edison-architecture.md` (section 3, various components)

**Impact:**
- Peak load could hit Lambda concurrency limit (1000/account by default)
- System degradation if functions queue up waiting for concurrency
- No specification for priority queuing (urgent orders vs normal)
- No circuit breaker if concurrency exhausted

**Problem Details:**
- 10K orders/day = ~400 orders/hour peak
- Each order touches: Ingestion → Document Intelligence → Order Processing → Integration (4 Lambda invocations)
- Each invocation needs concurrency slot
- If peak is higher (campaign day), could hit limit

**Fix Approach:**
1. Request Lambda concurrency increase:
   - Baseline: 1000 concurrent (default)
   - Requested: 5000 concurrent (accommodate peaks)
   - Cost: ~$0.02/concurrent execution/month (cheap insurance)
2. Implement queue prioritization:
   - SQS FIFO queue with message group IDs
   - Urgent orders (emergency cases): separate queue, higher priority
   - Normal orders: standard queue
   - System processes urgent queue first
3. Implement circuit breaker:
   - If Lambda concurrency >80%, reject new orders with error
   - System degrades gracefully (not cascade failure)
   - Operations alerted immediately
4. Implement Lambda reserved concurrency:
   - Reserve 1000 concurrent for Order Processing (critical path)
   - Other functions use unreserved (spill over to shared)
   - Ensures order processing never blocked by other functions
5. Monitor Lambda duration:
   - If functions running slow, concurrency used longer
   - Alert if average duration >10 seconds (indicates resource contention)
6. Implement auto-scaling strategy:
   - If queue depth >500, spin up additional processing (already handled by Lambda auto-scaling)
   - Document expected scaling behavior

**Priority:** MEDIUM - Affects peak load handling

---

### 3. S3 Request Rate Limits for Encrypted Recordings

**Issue:** Architecture stores encrypted recordings in S3 (section 4.4) with no specification for handling S3 request rate limits (3500 PUT, 5500 GET per second per partition key).

**Files:** `docs/edison-architecture.md` (sections 4.1, 4.4)

**Impact:**
- If large number of recordings uploaded simultaneously, S3 throttles
- No specification for backoff/retry behavior
- User experience: recording upload fails during peak times
- No circuit breaker if S3 rate-limited

**Problem Details:**
- Each recording = multiple 30-second chunks (section 1.3) = multiple S3 PUT operations
- 100 simultaneous uploads = 300+ S3 operations/minute
- S3 partition key strategy not documented (default: timestamp-based could become hot)
- No specification for handling S3 throttling (503 SlowDown errors)

**Fix Approach:**
1. Optimize S3 partition key:
   - Current: probably timestamp-based (2024/01/15/10:30:45)
   - Problem: all uploads timestamp-ordered = hot partition
   - Fix: prefix with user_id + hash(timestamp) to spread across partitions
   - Example: `recordings/{user_id}/{hash}/{timestamp}/chunk-{n}`
2. Implement exponential backoff for S3 failures:
   - On 503 SlowDown: wait 1s, retry
   - If retry fails: wait 2s, retry
   - Max 5 retries before escalating to HITL
3. Implement client-side buffering:
   - Client buffers multiple chunks, uploads in batch (reduces requests)
   - Max batch: 10 chunks (300 seconds of recording)
4. Implement S3 request monitoring:
   - CloudWatch metrics for request rates, errors
   - Alert if > 80% of rate limit being used
   - Alert on 503 errors
5. Document retry strategy in mobile app:
   - User sees: "Network busy, retrying upload"
   - Clear messaging (not a crash)
6. Consider: multi-region upload strategy for redundancy
   - Upload to US-EAST-1 + US-WEST-2 simultaneously (insurance against regional outage)

**Priority:** MEDIUM - Affects upload reliability

---

## Missing Critical Features

### 1. Audit Trail for Attorney Access to Recordings

**Issue:** Technical Specs Part 1 section 4.2 defines audit_logs table but doesn't specify logging of recordings access (critical for privilege defense).

**Files:** `Technical_Security_Specifications_Part1.md` (section 4.2), `Detailed_Incident_Response_Playbook.md` (Privilege Playbook)

**Impact:**
- If recording accessed by unauthorized attorney, not logged
- Privilege defense requires proof attorney-client relationship (who accessed what when)
- In litigation, opposing counsel could argue unauthorized access
- No chain of custody for recordings

**Problem Details:**
- audit_logs table defined (section 4.2) but doesn't mention recording access
- How many times attorney accessed case?
- Which attorney accessed which recording?
- Was recording access before/after attorney accepted case?
- No specification for how long to retain audit logs

**Fix Approach:**
1. Extend audit_logs to track recording access:
   - Log every decrypt operation (decrypt_recording action)
   - Include: which attorney, which recording, when, from which device/IP
   - Include: duration attorney viewed recording (if viewable via app)
2. Immutable audit log:
   - Audit logs written once, never updated/deleted
   - Cryptographic signature on audit logs (prevents tampering)
   - Archive to S3 + Iceberg (separate backup)
3. Privilege proof generation:
   - Generate audit report proving attorney-client relationship
   - Report shows: attorney assigned to case, attorney accessed recording within X days of assignment
   - Report includes cryptographic verification
4. Retention:
   - Retain audit logs minimum 7 years (statute of limitations)
   - Separate retention policy for privilege-relevant logs (never auto-delete)
5. Access controls:
   - Only attorney assigned to case can access recording
   - System enforces: if attorney not assigned, recording access denied (logged as failed access attempt)
6. Monitor access:
   - Alert if recording accessed by attorney not assigned
   - Alert if recording accessed >10 times (unusual)
   - Alert if recording accessed outside normal business hours + high-risk jurisdiction

**Priority:** CRITICAL - Affects privilege defense + compliance

---

### 2. No Specification for User Data Deletion (Right to be Forgotten)

**Issue:** No documented process for users requesting data deletion (GDPR right to be forgotten, CCPA deletion right, etc.).

**Files:** Missing from all technical specs

**Impact:**
- GDPR violation if can't delete user data within 30 days
- CCPA violation if can't honor deletion requests
- No specification for what "deletion" means (recordings encrypted, can't decrypt)
- Compliance risk + fines up to $27M+ (4% revenue)

**Problem Details:**
- Recordings encrypted with attorney public key; user can't unencrypt
- Database contains references to encrypted content
- If user requests deletion, what happens to attorney's ability to read recording?
- No specification for cascading deletion (delete user → delete cases → delete recordings → delete audit logs)

**Fix Approach:**
1. Document deletion scope:
   - User-requested deletion: delete user account + metadata (but NOT recordings if attorney still has access)
   - Attorney-requested deletion: delete attorney's copy of recording (delete encryption key)
   - Force deletion (legal order): delete everything including recordings (complex, requires coordination)
2. Implement soft-delete for user data:
   - Mark user as deleted, but retain data for 90 days
   - During grace period, user can undelete account
   - After 90 days, permanently delete
3. For encrypted content:
   - User deletion doesn't delete S3 objects (attorney still needs access)
   - Document: user data deleted, but recordings retained per attorney's retention policy
   - Attorney responsible for attorney's copy deletion
4. Implement deletion API:
   - POST /api/user/delete - initiates deletion request
   - Returns deletion tracking ID
   - User can query status with ID
   - Email confirmation of deletion completion
5. Audit deletion:
   - All deletions logged (what, when, who, why)
   - Generate deletion report for compliance audits
6. Test deletion process:
   - Quarterly: test deletion of test user, verify all data deleted
   - Measure: time to complete deletion (should be <24 hours)

**Priority:** HIGH - Compliance requirement

---

### 3. No Specification for Bulk Operations Audit Trail

**Issue:** No documented way to audit if user/attorney performed bulk operation (e.g., bulk exported 100 cases, bulk updated availability).

**Files:** Missing from technical specs

**Impact:**
- Insider threat: staff could export entire user database undetected
- No alert on suspicious bulk operations
- Compliance: can't prove who did what in litigation
- No specification for preventing bulk data exfiltration

**Problem Details:**
- Matching engine could query all cases (if not restricted)
- DBA could export entire database (admin access)
- No specified controls on bulk operations
- No rate limiting on bulk queries

**Fix Approach:**
1. Classify bulk operations:
   - Bulk export (>10 records): requires audit flag
   - Bulk update (>10 records): requires audit flag
   - Bulk delete (>5 records): requires multi-factor confirmation
2. Implement explicit confirmation for bulk ops:
   - "You are about to export 100 cases. Confirm." (requires button click)
   - "This action is being logged for audit." (explicit notice)
3. Implement audit logging for bulk ops:
   - What was exported (query parameters, filters)
   - How many records (count)
   - Who, when, from where (IP, device)
   - Destination (downloaded, emailed, etc.)
4. Implement alerts:
   - Alert operations if any user exports >50 cases/day
   - Alert security team if admin performs export
   - Alert if export attempted during off-hours
5. Implement rate limiting:
   - Max 100 exports/day per user
   - Max 10 deletes/day per user
   - Throttle bulk queries (background jobs, not real-time)
6. Implement data masking for bulk exports:
   - Default: redact recording content (export metadata only)
   - Require special permission + 2FA to export content
   - Log permission grant/usage

**Priority:** MEDIUM - Affects insider threat detection

---

## Test Coverage Gaps

### 1. No Specification for Testing Privilege Assertions

**Issue:** Incident Response Playbook (Playbook 2) includes detailed privilege assertion procedures but no specification for testing that privilege is actually protected.

**Files:** `Detailed_Incident_Response_Playbook.md` (Playbook 2, Scenarios A-C)

**Impact:**
- Could test entire incident response but privilege defense still fails in real incident
- No proof that clawback procedures work
- Legal counsel can't validate privilege protection without testing
- Quarterly testing requirements not documented

**Problem Details:**
- "Clawback letter" (Scenario B) assumes email recall works - does it in your email system?
- "Assert privilege" requires identifying privileged documents - how validated?
- No specification for testing privilege detection (what if system misses privileged content?)

**Fix Approach:**
1. Implement privileged document detection test:
   - Mark sample recording as "TEST - PRIVILEGED"
   - Simulate accidental disclosure (email to test recipient)
   - Verify system sends clawback letter
   - Verify system doesn't allow further access
2. Implement privilege assertion test:
   - Simulate subpoena for specific recording
   - Verify system generates privilege log
   - Verify privilege assertion letter generated correctly
3. Implement email recall test:
   - Quarterly: send test email with privileged content
   - Verify email recall works (in your email system)
   - Verify clawback letter reaches recipient
   - Document: email recall effectiveness (success rate)
4. Implement data breach privilege test:
   - Simulate breach of recording S3 bucket
   - Verify encryption still prevents decryption (attacker can't read content)
   - Verify audit trail shows what was accessed
5. Annual legal review:
   - Privilege attorney reviews all incident response procedures
   - Verify procedures legally sound in jurisdiction(s) where White Panther operates
   - Update based on legal review findings

**Priority:** CRITICAL - Affects privilege defense

---

### 2. No Specification for Chaos Engineering (Failure Injection Testing)

**Issue:** Architecture specifies 99.9% uptime (section 7) and 99% export success (section 6.5) but no documented chaos testing to verify reliability.

**Files:** `docs/edison-architecture.md` (sections 6.5, 7)

**Impact:**
- Can't verify 99% export success rate actually achieved
- System behavior during failures not validated
- Cascading failure scenarios not tested (if DynamoDB down, what happens?)
- SLA claims unverified

**Problem Details:**
- Targets SLA but no specified test approach
- Production failures likely different from test failures
- No specification for automated failure injection

**Fix Approach:**
1. Implement chaos engineering framework:
   - Use chaos toolkit (open source) or similar
   - Regularly inject failures: network latency, service down, database unavailable
2. Test failures:
   - DynamoDB unavailable: verify graceful degradation (fall back to simpler matching)
   - Lambda concurrent limit: verify circuit breaker engages
   - S3 unavailable: verify retry logic works
   - OpenAI API timeout: verify extraction timeout handled
   - iDEAL OMS unreachable: verify queue and retry logic
3. Run chaos tests weekly (non-production environment):
   - Inject failures for 5 minutes
   - Measure system behavior: error rates, latency, recovery time
   - Verify no data loss
4. Document test results:
   - Keep record of failures, recovery times, lessons learned
   - Use to improve resilience
5. Production readiness gate:
   - Before production launch, run chaos tests quarterly
   - Verify no critical failures observed

**Priority:** MEDIUM - Affects reliability claims

---

### 3. No Load Testing Specification

**Issue:** Architecture targets 10K+ orders/day but no specified load testing approach to verify capacity.

**Files:** `docs/edison-architecture.md` (section 7, NFR-3)

**Impact:**
- Can't verify system handles 10K orders/day
- Peak load behavior unknown (what's peak load? 50 orders/minute? 500?)
- No specified service degradation plan if load exceeds capacity
- Performance during DR campaign peaks unknown

**Problem Details:**
- 10K orders/day could be evenly distributed or concentrated (campaign launch = all at once)
- No specification for what "10K orders/day" means in terms of concurrent load
- NFR-2 specifies <1 min export latency but not tested at scale
- No specification for when system should reject orders (graceful overload)

**Fix Approach:**
1. Define load targets:
   - Average load: 10K orders/day = ~7 orders/minute
   - Peak load: estimate 10x average = 70 orders/minute (during campaign launch)
   - Spike load: estimate 50x average = 350 orders/minute (emergency campaign)
2. Implement load test suite:
   - Test at average load (continuous 24 hours)
   - Test at peak load (30 minutes)
   - Test at spike load (5 minutes)
3. Load test components:
   - Document ingestion: verify can process 70 orders/min
   - Order processing: verify can process exports <1 min
   - Matching engine: verify can find available attorney <2 sec
   - Chat service: verify can handle 100 concurrent conversations
4. Load test tools:
   - Use Apache JMeter or similar
   - Generate realistic order data (varied document types, sizes)
   - Simulate network latency (not ideal conditions)
5. Monitor during load test:
   - Database performance: CPU, memory, connection count
   - Lambda: concurrent executions, duration, errors
   - API latency: p50, p95, p99 latency
   - Queue depth: are orders backing up?
6. Document results:
   - Can system handle 10K orders/day? Proof.
   - What's breaking point? (useful for capacity planning)
   - Recommendations for scaling

**Priority:** MEDIUM - Affects deployment readiness

---

## Summary Table

| Concern | Type | Priority | Impact |
|---------|------|----------|--------|
| GPT-4 hallucination risk | Tech Debt | HIGH | Order accuracy degradation |
| MCP implementation gaps | Tech Debt | MEDIUM | Phase 4 risk |
| Step Functions observability | Tech Debt | HIGH | Production debugging |
| Iceberg schema evolution | Tech Debt | MEDIUM | Analytics reliability |
| Key rotation strategy | Tech Debt | MEDIUM | Operational complexity |
| Zero-knowledge vs metadata | Security | HIGH | User privacy compromise |
| Privilege waiver prevention | Security | CRITICAL | Mission failure risk |
| Secrets rotation | Security | HIGH | System compromise |
| Attorney key management | Security | HIGH | Availability + security |
| Multi-order ambiguity | Known Bug | MEDIUM | Order accuracy |
| Revision brand change | Known Bug | MEDIUM | Data integrity |
| Partial export handling | Known Bug | HIGH | Data consistency |
| Document intelligence latency | Performance | MEDIUM | Peak capacity |
| DynamoDB access patterns | Performance | MEDIUM | Query performance |
| WebSocket management | Performance | MEDIUM | Chat reliability |
| iDEAL integration coupling | Fragile | HIGH | Integration resilience |
| Privilege counsel availability | Fragile | CRITICAL | Privilege defense |
| Password reset security | Fragile | HIGH | Account security |
| DynamoDB cost spike | Scaling | MEDIUM | Operational costs |
| Lambda concurrency limits | Scaling | MEDIUM | Peak load handling |
| S3 request rate limits | Scaling | MEDIUM | Upload reliability |
| Recording access audit trail | Missing Feature | CRITICAL | Privilege + compliance |
| Data deletion API | Missing Feature | HIGH | GDPR/CCPA compliance |
| Bulk operations audit | Missing Feature | MEDIUM | Insider threat |
| Privilege assertion testing | Test Gap | CRITICAL | Privilege validation |
| Chaos engineering | Test Gap | MEDIUM | Reliability verification |
| Load testing | Test Gap | MEDIUM | Capacity verification |

---

*Concerns audit: 2026-02-02*
