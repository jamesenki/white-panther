# External Integrations

**Analysis Date:** 2026-02-02

## APIs & External Services

**Document Intelligence:**
- OpenAI GPT-4 API - Intelligent field extraction and multi-order detection
  - SDK/Client: openai-python or openai-js
  - Auth: OPENAI_API_KEY environment variable
- Amazon Textract - OCR and document parsing for PDF/image processing
  - SDK/Client: boto3 (AWS SDK Python) or aws-sdk-js-v3
  - Auth: AWS IAM role

**Business Systems:**
- iDEAL OMS (Order Management System) - Receives confirmed orders, returns status IDs
  - SDK/Client: HTTPS REST client (likely custom-built)
  - Auth: OAuth or API key (credentials in AWS Secrets Manager)
  - Endpoints: Order export, status callbacks, unit status queries
- Microsoft SharePoint - Document archival by client/network/order type
  - SDK/Client: Microsoft Graph API client
  - Auth: Service principal or OAuth token from Azure AD
  - Endpoints: Document upload and folder creation

**Master Data Systems:**
- Agency, Advertiser, Brand, Network, and Selling Title validation
  - SDK/Client: REST API client (likely internal or purchased)
  - Auth: API key or OAuth (credentials in Secrets Manager)

## Data Storage

**Databases:**
- Amazon DynamoDB - Primary database for orders, revisions, approval states, workflow state
  - Connection: AWS SDK with IAM role-based authentication
  - Client: boto3 DynamoDB or aws-sdk-js-v3 DynamoDB
  - Tables: Orders, Revisions, WorkflowState, ApprovalChains

**File Storage:**
- Amazon S3 - Document storage (PDFs, Excel files), data lake, archives
  - Connection: AWS SDK with IAM role-based authentication
  - Buckets: Documents, DataLake (Iceberg format), Archives
  - Lifecycle policies: 12-month retention with archival to Glacier

**Data Lake:**
- Apache Iceberg on S3 - Unified Reporting analytics data lake
  - Format: Apache Iceberg (ACID transactions, schema evolution)
  - Connection: Iceberg SDK on S3
  - Data sync: CDC from DynamoDB with <15 minute lag
  - Consumer: Unified Reporting enterprise analytics

**Caching:**
- Amazon ElastiCache - Extraction result caching for reduced API costs
  - Type: Redis or Memcached
  - TTL: Based on document expiry windows
  - Use case: GPT-4 extraction results, master data lookups

## Authentication & Identity

**Portal Auth:**
- Amazon Cognito - User identity and access management
  - Implementation: Cognito user pools with custom groups (DR Ops, Sales, Admins)
  - Session management: Tokens stored in browser, refreshed via API

**API Auth:**
- OAuth 2.0 - API Gateway authorizers
  - Token validation: Custom Lambda authorizer or Cognito user pool
  - Scope-based access control: admin, operator, viewer roles

**System-to-System:**
- AWS Secrets Manager - Credential storage for iDEAL, SharePoint, GPT-4
  - No hardcoded credentials in code
  - Rotation policy: 90-day rotation for API keys

## Email & Notifications

**Email Intake:**
- Microsoft Outlook/Exchange - Ingestion of DR orders via email
  - SDK/Client: Email-to-Lambda integration (custom Mail-API handler)
  - Protocol: SMTP or Exchange Online API

**Email Output:**
- Amazon SES - Outbound notifications to users and stakeholders
  - SDK/Client: boto3 SES or aws-sdk-js-v3 SES
  - Templates: Order confirmation, approval requests, error notifications

## Monitoring & Observability

**Error Tracking:**
- Not explicitly specified in architecture (CloudWatch Logs recommended)

**Logs:**
- Amazon CloudWatch - All Lambda logs, API request/response logs
  - Retention: 30 days for live logs, archived to S3 for historical analysis
  - Log groups per Lambda function and service

**Distributed Tracing:**
- AWS X-Ray - Request tracing across Lambda, API Gateway, and Step Functions
  - Segment recording: All critical paths and errors

**Alerting:**
- PagerDuty Integration - Critical incident alerts
  - Triggers: High error rates, export failures, SLA violations

## CI/CD & Deployment

**Hosting:**
- AWS Regions (multi-AZ) - All services deployed across availability zones
- CloudFront CDN - Web portal distribution and caching
- AWS WAF - Web application firewall on API Gateway

**Deployment:**
- AWS Lambda - All microservices (Ingestion, Document Intelligence, Order Processing, Integration, Chat, Notifications)
- AWS Step Functions - Workflow orchestration
- Amazon API Gateway - REST endpoints and WebSocket APIs for chat
- AWS SAM or Serverless Framework - Infrastructure definition

**Serverless Specifics:**
- Lambda provisioned concurrency - Portal actions <2s NFR requirement
- Lambda auto-scaling - 10K+ orders/day capacity
- SQS - Processing queue for order ingestion backlog
- EventBridge - Event-driven async communication between services

## Event Streaming

**Event Bus:**
- Amazon EventBridge - Async event distribution for status changes, order updates
  - Producers: Order Processing Engine, Integration Service
  - Consumers: Notification Service, Data Lake Writer, Chat Service

**Message Queues:**
- Amazon SQS - Order processing backlog queue
- Amazon SQS Dead Letter Queue (DLQ) - Failed export handling
  - Retry policy: Configurable retry count and exponential backoff

## Environment Configuration

**Required Environment Variables:**
```
AWS_REGION                    # AWS region (e.g., us-east-1)
DYNAMODB_ORDERS_TABLE         # DynamoDB table name
DYNAMODB_REVISIONS_TABLE      # DynamoDB revisions table
S3_DOCUMENTS_BUCKET           # S3 bucket for documents
S3_DATALAKE_BUCKET           # S3 bucket for Iceberg data lake
ELASTICACHE_ENDPOINT         # ElastiCache Redis/Memcached endpoint
IDEAL_API_URL                # iDEAL OMS API endpoint
SHAREPOINT_TENANT_ID         # SharePoint tenant ID
COGNITO_USER_POOL_ID         # Cognito user pool ID
COGNITO_CLIENT_ID            # Cognito client ID
EVENTBRIDGE_BUS_NAME         # EventBridge event bus
SQS_PROCESSING_QUEUE_URL     # SQS queue URL
SQS_DLQ_URL                  # Dead Letter Queue URL
```

**Secrets (AWS Secrets Manager):**
```
ideal-api-credentials        # iDEAL OMS API key/OAuth token
sharepoint-credentials       # SharePoint service principal credentials
openai-api-key              # OpenAI GPT-4 API key
master-data-api-key         # Master data system credentials
```

**Secrets Location:**
- AWS Secrets Manager for all production credentials
- Local .env.local (development only, never committed)
- Lambda environment variables for non-sensitive config

## Webhooks & Callbacks

**Incoming:**
- iDEAL OMS Status Callbacks - Order status updates and confirmation IDs
  - Endpoint: `POST /callbacks/ideal/status`
  - Authentication: HMAC signature validation
  - Payload: Order ID, status, iDEAL Deal ID, timestamp

**Outgoing:**
- Email notifications to order submitters and approvers
- EventBridge events to Unified Reporting for analytics sync
- WebSocket notifications to chat service for real-time updates

## API Rate Limits

**MCP Agentic Layer:**
- Rate limiting per user/API key (details TBD in Phase 4)
- OAuth token validation before each request

## Retention Policies

**Data Retention:**
- S3 documents: 12-month retention with Glacier archival
- DynamoDB: TTL-based deletion after 12 months
- CloudWatch Logs: 30 days hot, archived to S3
- Audit trail: Indefinite retention in S3 for compliance

---

*Integration audit: 2026-02-02*
*Status: Designed architecture - implementation phase 1 pending*
