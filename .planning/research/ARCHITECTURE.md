# Architecture Patterns

**Domain:** Civil Rights Protection / Legal Tech Platform
**Researched:** 2026-02-02
**Confidence:** MEDIUM

## Executive Summary

Civil rights legal tech platforms are fundamentally evidence management systems with real-time human matching. The architecture must prioritize three critical requirements: (1) **reliable upload under adverse conditions** (the core value proposition), (2) **attorney-client privilege compliance** at the data architecture level, and (3) **immediate evidence protection** upon successful upload.

Modern 2026 patterns converge on a **microservices architecture** with event-driven async processing, offline-first mobile clients, and cloud-native infrastructure. The key insight: treat video upload as a distributed transaction with checkpoint-based resumability, and architect data isolation as a zero-trust cryptographic boundary rather than application-level access control.

## Recommended Architecture

### High-Level Structure

```
┌─────────────────────┐
│   Mobile Apps       │
│  (iOS/Android)      │ ← Offline-first, chunked upload
│                     │   Background service persistence
└──────────┬──────────┘
           │ HTTPS/WSS
           ↓
┌─────────────────────┐
│   API Gateway       │ ← Single entry point
│  (Kong/Ambassador)  │   Auth, routing, rate limiting
└──────────┬──────────┘
           │
           ↓
    ┌──────┴──────────────────────────────────┐
    │                                          │
    ↓                                          ↓
┌─────────────┐                    ┌──────────────────┐
│ Auth Service│                    │  Web Dashboard   │
│  (OAuth2)   │                    │   (Attorneys)    │
└─────────────┘                    └──────────────────┘
           │
           ↓
┌─────────────────────────────────────────────────────┐
│            Backend Microservices                    │
├──────────────┬──────────────┬──────────────────────┤
│ Upload Svc   │ Matching Svc │ Notification Svc     │
│ Video Svc    │ Case Svc     │ AI Classification Svc│
└──────────────┴──────────────┴──────────────────────┘
           │
           ↓
    ┌──────┴──────────────────┐
    │                          │
    ↓                          ↓
┌──────────┐          ┌────────────────┐
│Event Bus │          │ Database Layer │
│(Kafka/   │          │ (PostgreSQL +  │
│ SQS)     │          │  Vector DB)    │
└──────────┘          └────────────────┘
           │
           ↓
┌─────────────────────┐
│  Object Storage     │
│  (S3/GCS)           │ ← Video blobs, encrypted at rest
│  + CDN              │   Metadata in DB
└─────────────────────┘
```

## Component Boundaries

### 1. Mobile Client Layer

**Responsibility:**
- Capture video/photo evidence with metadata (location, timestamp, device info)
- Implement offline-first architecture with local persistence
- Execute chunked upload with checkpoint-based resumability
- Handle background upload continuation even if app killed
- Provide real-time upload progress and status

**Communicates With:**
- API Gateway (primary)
- Object Storage (pre-signed URL direct upload)

**Technology:**
- React Native or Flutter for cross-platform
- Room (Android) / Core Data (iOS) for local persistence
- `react-native-background-upload` library for iOS/Android background uploads
- WorkManager (Android) / Background Tasks (iOS) for persistent operations

**Critical Pattern:**
```
Upload Flow:
1. User records video → saved to local DB immediately
2. Video chunked into 500KB segments
3. Each chunk uploaded with exponential backoff retry
4. Checkpoint saved after each successful chunk
5. If app killed/network lost → WorkManager resumes from checkpoint
6. Final "upload complete" event triggers backend processing
```

**Source:** [React Native Background Upload Guide](https://copyprogramming.com/howto/react-native-background-upload), [Offline-First Architecture Android](https://developer.android.com/topic/architecture/data-layer/offline-first)

---

### 2. API Gateway

**Responsibility:**
- Single entry point for all client requests
- Authentication and authorization enforcement (JWT validation)
- Request routing to appropriate backend microservices
- Rate limiting and DDoS protection
- Protocol translation (REST → internal gRPC if needed)
- TLS termination

**Communicates With:**
- Mobile clients (inbound)
- Web dashboard (inbound)
- All backend microservices (outbound)
- Auth service (token validation)

**Technology:**
- Kong Gateway or Ambassador (cloud-native, Kubernetes-ready)
- Service discovery integration (Consul/Kubernetes DNS)

**Pattern:**
API Gateway implements the **Backend for Frontend (BFF)** pattern, with mobile-optimized endpoints vs. web-optimized endpoints handled separately if payload optimization needed.

**Source:** [API Gateway Microservices Pattern](https://microservices.io/patterns/apigateway.html), [Azure API Gateway Architecture](https://learn.microsoft.com/en-us/azure/architecture/microservices/design/gateway)

---

### 3. Authentication Service

**Responsibility:**
- User registration and login (users, attorneys, admins)
- OAuth2/OIDC authentication flow implementation
- JWT-based access token issuance
- Token refresh and revocation
- Multi-factor authentication (MFA) for attorneys
- Session management

**Communicates With:**
- API Gateway (token validation)
- User database (credential storage)
- All services via JWT propagation (identity context)

**Technology:**
- Auth0, Keycloak, or custom OAuth2 implementation
- Asymmetric JWT signing (RS256) with public key distribution

**Critical Security Pattern:**
- Short-lived access tokens (5-15 minutes)
- Longer-lived refresh tokens (24-48 hours)
- Token includes: user_id, role (user/attorney/admin), tenant_id, permissions
- Every service validates JWT signature independently (no central auth bottleneck)

**Source:** [Authentication in Microservices Part 2](https://microservices.io/post/architecture/2025/05/28/microservices-authn-authz-part-2-authentication.html), [JWT Authorization Part 3](https://microservices.io/post/architecture/2025/07/22/microservices-authn-authz-part-3-jwt-authorization.html)

---

### 4. Upload Service

**Responsibility:**
- Coordinate multi-part upload process
- Generate pre-signed S3/GCS URLs for direct client upload
- Track upload progress and checkpoint state
- Emit "upload complete" event when all chunks received
- Handle upload failures and cleanup incomplete uploads
- Calculate and verify file integrity (SHA256 hash)

**Communicates With:**
- Mobile clients (via API Gateway)
- Object Storage (pre-signed URL generation, verification)
- Event Bus (emit "video.uploaded" event)
- Database (upload metadata, status tracking)

**Technology:**
- Node.js or Go (high concurrency for upload coordination)
- PostgreSQL for upload metadata and status
- AWS S3 Multipart Upload API or Google Cloud Storage resumable uploads

**Critical Pattern: Direct Upload with Pre-Signed URLs**
```
Flow:
1. Client requests upload initiation → Upload Service
2. Service generates pre-signed URL (expires in 1 hour)
3. Client uploads chunks directly to S3/GCS (bypasses server bandwidth)
4. Client notifies Service after each chunk completion (checkpoint)
5. Service verifies all chunks received
6. Service triggers S3 "Complete Multipart Upload"
7. Service emits "video.uploaded" event to Event Bus
```

This pattern offloads bandwidth from application servers while maintaining control over authorization and tracking.

**Source:** [Video Infrastructure Chunked Uploads](https://cloudinary.com/guides/video/video-infrastructure), [Mobile Video Upload Architecture](https://impacttechlab.com/future-proof-your-app-the-2026-blueprint-for-unbeatable-mobile-app-architecture/)

---

### 5. Video Processing Service

**Responsibility:**
- Trigger on "video.uploaded" event
- Generate multiple quality renditions (480p, 720p, 1080p)
- Extract thumbnail frames for preview
- Calculate video duration and technical metadata
- Run integrity checks (format validation, corruption detection)
- Apply DRM or watermarking if required

**Communicates With:**
- Event Bus (consumes "video.uploaded", emits "video.processed")
- Object Storage (read source video, write processed versions)
- Database (update video metadata with processing results)

**Technology:**
- FFmpeg for transcoding (GPU-accelerated if available)
- AWS Lambda + MediaConvert, or self-hosted with Docker + GPU instances
- Queue-based processing (SQS/RabbitMQ) for backpressure handling

**Architecture Note (2026 Trend):**
Video transcoding is CPU/GPU intensive. Major platforms (Google, Meta) now use custom ASICs (VPUs) for 20-33x efficiency over CPUs. For White Panther MVP, use managed services (AWS MediaConvert) to avoid infrastructure complexity. Scale to custom solution only if volume justifies it.

**Source:** [Video Transcoding Pipeline Architecture](https://www.linode.com/docs/reference-architecture/video-transcoding/), [2026 Video Processing Infrastructure](https://www.newscaststudio.com/2026/01/05/rescuing-video-infrastructure-from-the-energy-crisis-cloud-compute/)

---

### 6. AI Classification Service

**Responsibility:**
- Analyze video/photo content for incident type classification
- Extract text from images (OCR for badge numbers, signs)
- Detect entities (faces, vehicles, locations)
- Generate summarization of incident details
- Flag high-priority cases based on severity indicators
- Run sentiment analysis on audio transcription (if applicable)

**Communicates With:**
- Event Bus (consumes "video.processed")
- Object Storage (read video/image files)
- Database (store AI-generated metadata, classifications)
- External AI APIs (OpenAI, Anthropic, or self-hosted LLMs)

**Technology:**
- RAG (Retrieval-Augmented Generation) architecture for legal context grounding
- Vector database (Pinecone, Weaviate, or Chroma) for embeddings
- OpenAI GPT-4, Claude Opus, or fine-tuned open-source models
- OCR: Tesseract or cloud vision APIs (AWS Rekognition, Google Vision)

**Critical Pattern: RAG for Legal Classification**
```
Flow:
1. Video metadata + extracted text → generate embedding
2. Query vector DB for similar past cases (semantic search)
3. Retrieve top-K relevant legal precedents/incident types
4. Pass context + incident data to LLM for classification
5. LLM outputs: incident_type, severity, suggested_attorney_specialization
6. Human attorney reviews and confirms classification
```

RAG prevents hallucination by grounding AI in verified legal databases rather than open internet.

**Source:** [AI Legal Document Summarization](https://pmc.ncbi.nlm.nih.gov/articles/PMC11508070/), [RAG for Legal AI](https://arxiv.org/html/2502.20364), [Legal AI Classification 2026](https://www.textcontrol.com/blog/2026/01/12/ai-ready-legal-documents-what-to-fix-before-adding-ai/)

---

### 7. Matching Service

**Responsibility:**
- Real-time matching of cases with available attorneys
- Multi-criteria weighted scoring (location, specialization, availability, caseload, rating)
- Dynamic re-ranking based on attorney response rates
- Queue management for unmatched cases
- Attorney notification triggering

**Communicates With:**
- Event Bus (consumes "case.created")
- Database (attorney profiles, availability, case metadata)
- Notification Service (trigger attorney notifications)

**Technology:**
- Real-time scoring algorithm with dynamic weights
- PostgreSQL with PostGIS extension for geospatial queries
- Redis for attorney availability cache (fast lookups)

**Matching Algorithm Architecture:**
```
Scoring Function (per attorney):
score = (w1 * proximity_score) +
        (w2 * specialization_match) +
        (w3 * availability_score) +
        (w4 * historical_response_rate) +
        (w5 * current_caseload_inverse)

Where weights (w1-w5) are configurable and sum to 1.0

Dynamic Weight Adjustment:
- If case is time-sensitive (e.g., in-custody), increase w1 (proximity)
- If case requires niche expertise, increase w2 (specialization)
- Weights updated based on successful match outcomes over time
```

**Pattern:**
1. Case created → Matching Service calculates scores for all eligible attorneys
2. Top 5 attorneys notified simultaneously (parallel offers)
3. First to accept gets case (others receive "case filled" notification)
4. If no acceptance within 15 minutes → expand radius, re-rank, notify next batch

**Source:** [Real-Time Matching Algorithms](https://www.researchgate.net/publication/334423099_Real-Time_Map_Matching_A_New_Algorithm_Integrating_Spatio-Temporal_Proximity_and_Improved_Weighted_Circle), [Weighted Matching Architecture](https://techrseries.com/featured/developing-real-time-candidate-matching-algorithms-for-specialized-roles-in-education/)

---

### 8. Case Management Service

**Responsibility:**
- CRUD operations for cases (create, read, update, delete)
- Case lifecycle management (open → assigned → in-progress → resolved → closed)
- Evidence attachment to cases (video, photos, documents)
- Case notes and attorney-client communication logs
- Case search and filtering for attorneys

**Communicates With:**
- API Gateway (inbound REST/GraphQL API)
- Database (case data, relationships to users/attorneys)
- Event Bus (emit "case.created", "case.updated", "case.assigned")
- Object Storage (retrieve evidence URLs)

**Technology:**
- Node.js/Express or Go/Gin for API
- PostgreSQL for relational case data
- GraphQL (optional) for flexible attorney dashboard queries

**Critical Data Model:**
```
Cases Table:
- id (UUID)
- user_id (FK → users)
- attorney_id (FK → attorneys, nullable until assigned)
- incident_type (enum or FK)
- incident_timestamp
- location (PostGIS geography)
- status (enum: pending, assigned, active, resolved, closed)
- ai_classification_json (JSONB)
- created_at, updated_at

Evidence Table:
- id (UUID)
- case_id (FK → cases)
- type (video, photo, document)
- storage_key (S3/GCS object key)
- upload_status (uploading, processing, ready, failed)
- metadata_json (JSONB: duration, resolution, file_size)
- created_at
```

---

### 9. Notification Service

**Responsibility:**
- Multi-channel notification delivery (push, SMS, email)
- Attorney alerting for new case matches (time-sensitive)
- User status updates (case assigned, attorney message received)
- Retry logic for failed deliveries
- Notification preference management
- SLA tracking for critical notifications

**Communicates With:**
- Event Bus (consumes notification trigger events)
- Database (user preferences, device tokens)
- External providers (FCM for push, Twilio for SMS, SendGrid for email)

**Technology:**
- MagicBell, Courier, or Knock for unified notification infrastructure
- Firebase Cloud Messaging (FCM) for mobile push
- Twilio for SMS
- SendGrid/Postmark for email

**SLA Requirements:**
- **Critical notifications** (new case for attorney): <3 seconds delivery
- **Transactional notifications** (case status updates): <30 seconds
- **Uptime guarantee**: 99.5%+ (Airship standard) or 99.99% (MagicBell enterprise)

**Architecture Pattern: Async with At-Least-Once Delivery**
```
Flow:
1. Event Bus → Notification Service receives trigger
2. Service looks up user notification preferences
3. Enqueues notification jobs to appropriate channels (push, SMS, email)
4. Worker processes queue with exponential backoff retry (max 3 attempts)
5. Failed deliveries after retries → dead letter queue for manual investigation
6. Success/failure logged to database for SLA tracking
```

**Source:** [Push Notification Architecture 2026](https://www.courier.com/blog/top-push-notification-platforms), [Notification System Design](https://www.magicbell.com/blog/notification-system-design), [SLA Guarantees](https://knock.app/blog/evaluating-the-best-push-notifications-providers)

---

### 10. Event Bus (Message Queue)

**Responsibility:**
- Asynchronous inter-service communication
- Event distribution (pub/sub model)
- Guaranteed message delivery with retries
- Event ordering (within partition/topic)
- Event replay for debugging or data recovery

**Communicates With:**
- All backend services (producers and consumers)

**Technology:**
- **Apache Kafka** for high-throughput, durable event log (preferred for production scale)
- **AWS SQS + SNS** for simpler managed queue service (good for MVP)
- **RabbitMQ** for flexible routing patterns

**Event Topics:**
- `video.uploaded` → triggers Video Processing Service
- `video.processed` → triggers AI Classification Service
- `case.created` → triggers Matching Service
- `case.assigned` → triggers Notification Service
- `attorney.accepted` → triggers Case Management Service

**Pattern: Event-Driven Architecture with Eventual Consistency**
Services react to events asynchronously. This decouples services (upload doesn't wait for AI processing) and improves resilience (if AI service is down, events queue up and process when it recovers).

**Source:** [Event-Driven Architecture Guide](https://www.confluent.io/learn/event-driven-architecture/), [Message Queues in EDA](https://medium.com/@vishipatil/message-queues-event-driven-architecture-building-systems-that-scale-asynchronously-4a2a17cc1726)

---

### 11. Database Layer

**Responsibility:**
- Primary data storage for all structured data (users, attorneys, cases, metadata)
- Geospatial queries for attorney proximity matching
- Full-text search for case search
- Transactional consistency where required (case assignment)
- Vector embeddings for AI similarity search

**Technology:**
- **PostgreSQL** (primary relational database)
  - PostGIS extension for geospatial queries
  - JSONB columns for flexible metadata
  - Row-level security for multi-tenant isolation
- **Vector Database** (Pinecone, Weaviate, or pgvector extension)
  - Store embeddings for AI classification similarity search
- **Redis** (optional)
  - Cache attorney availability
  - Rate limiting counters
  - Session storage

**Multi-Tenant Data Isolation:**
Every table includes `tenant_id` (or user_id/attorney_id as proxy). All queries filtered by tenant context from JWT. PostgreSQL Row-Level Security (RLS) policies enforce isolation at database level (defense in depth).

**Pattern: Separate Schema Per Tenant (for enterprise scale)**
For future scale, consider separate PostgreSQL schemas per organization (if White Panther expands to multiple civil rights orgs using the platform). MVP uses shared schema with row-level tenant_id filtering.

**Source:** [Multi-Tenant SaaS Architecture](https://frontegg.com/blog/saas-multitenancy), [Data Isolation Strategies](https://medium.com/@niteshthakur498/designing-a-multi-tenant-saas-application-data-isolation-strategies-dea298a1309b)

---

### 12. Object Storage + CDN

**Responsibility:**
- Video and photo blob storage (immutable once uploaded)
- Encryption at rest (AES-256)
- Lifecycle policies (archive to cold storage after 2 years)
- Pre-signed URL generation for authenticated access
- CDN distribution for fast video playback globally

**Technology:**
- **AWS S3** or **Google Cloud Storage** (object storage)
- **CloudFront** (AWS) or **Cloud CDN** (GCP) for content delivery
- **Bucket structure:**
  - `videos/raw/{case_id}/{upload_id}.mp4` (original uploads)
  - `videos/processed/{case_id}/{resolution}.mp4` (transcoded versions)
  - `thumbnails/{case_id}/{frame_number}.jpg`

**Pattern: Metadata in Database, Blobs in Object Storage**
Never store video blobs in PostgreSQL. Store only the S3 object key (path) in database. Object storage is optimized for large files, databases are not.

**Attorney-Client Privilege Compliance:**
- Encryption at rest (S3 SSE-KMS with customer-managed keys)
- Encryption in transit (TLS 1.3)
- Access logs enabled and monitored
- No third-party AI training on customer data (contractual guarantee with cloud provider)
- Separate buckets per environment (dev, staging, prod) with strict IAM policies

**Source:** [Object Storage Architecture](https://www.ibm.com/think/topics/object-storage), [Video Metadata Database Pattern](https://lakefs.io/blog/object-storage/), [AI Object Storage Metadata](https://www.cockroachlabs.com/blog/scalable-metadata-management-ai-object-storage/)

---

## Data Flow

### Critical Path: Evidence Upload to Attorney Notification

```
1. USER RECORDS VIDEO (Mobile App)
   ↓
2. Video saved to local DB (offline-first)
   ↓
3. Upload Service generates pre-signed S3 URL
   ↓
4. Mobile app uploads chunks directly to S3 with checkpoints
   ↓ (background service continues even if app killed)
5. Upload Service verifies all chunks → emits "video.uploaded" event
   ↓
6. Video Processing Service transcodes + thumbnails → emits "video.processed"
   ↓
7. AI Classification Service analyzes → stores classification in DB
   ↓
8. Case Management Service creates case record → emits "case.created"
   ↓
9. Matching Service calculates attorney scores → selects top 5 → emits "match.found"
   ↓
10. Notification Service sends push notifications to 5 attorneys (parallel)
    ↓
11. First attorney accepts → Case Management updates case.attorney_id
    ↓
12. Notification Service notifies user "attorney assigned"
```

**Total latency target (upload complete to attorney notified): <60 seconds**
- Video processing: ~30s (parallel with AI classification)
- AI classification: ~20s
- Matching: <5s (cached attorney data)
- Notification delivery: <3s (SLA requirement)

---

### Secondary Flow: Attorney Views Case Dashboard

```
1. Attorney opens web dashboard
   ↓
2. API Gateway validates JWT → routes to Case Management Service
   ↓
3. Case Management queries PostgreSQL for attorney's assigned cases
   ↓
4. For each case, fetch video thumbnail URL from Object Storage (pre-signed URL)
   ↓
5. Return JSON response with case list + video preview URLs
   ↓
6. Attorney clicks case → fetch full case details + generate pre-signed video playback URL
   ↓
7. Video streams from CDN (CloudFront) to web player
```

**Latency target: <500ms for case list load**

---

## Attorney-Client Privilege Compliance Architecture

### Zero-Trust Data Isolation

2026 best practice: **cryptographic isolation over application-level access control**.

**Implementation:**
1. **Encryption at rest:** Every video encrypted with unique per-case key
2. **Key management:** AWS KMS or Google Cloud KMS, keys never stored with data
3. **Access logging:** Immutable audit trail (who accessed what, when)
4. **Row-level security:** PostgreSQL RLS enforces attorney can only query their assigned cases
5. **No shared access:** Admins cannot view case evidence without explicit attorney authorization

**Data Architecture Rules:**
- `cases` table includes `assigned_attorney_id` (FK to attorneys)
- API queries MUST filter: `WHERE assigned_attorney_id = {jwt.user_id}`
- Database enforces via RLS: `CREATE POLICY attorney_isolation ON cases USING (assigned_attorney_id = current_user_id())`
- Object Storage bucket policies: only pre-signed URLs generated by authorized service calls

**Compliance Verification:**
- Automated tests verify cross-attorney data leakage impossible
- Quarterly security audits of access logs
- Incident response plan for privilege breach (automatic case re-encryption, attorney notification)

**Legal Standard:**
ABA Model Rule 1.6 requires "reasonable efforts to prevent inadvertent or unauthorized disclosure." 2026 standard = encryption + MFA + audit trails + zero-trust architecture.

**Source:** [Attorney-Client Privilege Cloud Compliance](https://www.aaepa.com/2025/12/protecting-client-data-in-2026-what-attorneys-must-understand-about-software-security/), [AI Governance Data Layer Security](https://www.confidencial.io/post/ai-governance-law-firms-data-layer-security), [Legal Tech Security Architecture](https://blog.legaltechmg.com/future-ready-products)

---

## Scalability Considerations

| Concern | At 100 users | At 10K users | At 1M users |
|---------|--------------|--------------|-------------|
| **Upload bandwidth** | Single region, standard S3 | CloudFront + multi-region S3 buckets | Direct S3 upload + Transfer Acceleration |
| **Video processing** | AWS Lambda + MediaConvert | Dedicated EC2 GPU instances + queue | Custom ASICs or managed GPU clusters |
| **Database** | Single PostgreSQL instance (RDS) | Read replicas + connection pooling | Sharded by geography or org, Citus extension |
| **Matching latency** | Simple query per case | Cached attorney availability in Redis | Pre-computed match scores, updated hourly |
| **Notification delivery** | Direct FCM/Twilio calls | Queue-based batch processing | Dedicated notification platform (MagicBell) |
| **AI classification** | OpenAI API calls | Self-hosted LLM + GPU inference | Fine-tuned model + batch processing pipeline |

**MVP (Attorney portal first):** Start with 10K user architecture. Simpler than over-engineering for scale you don't have.

---

## Patterns to Follow

### Pattern 1: Offline-First Mobile Architecture
**What:** Local database is source of truth. Sync to cloud when network available.
**When:** Any mobile app with unreliable connectivity (civil rights incidents often occur in areas with poor signal or during phone seizure risk).
**Example:**
```typescript
// Local-first upload queue
class UploadQueue {
  async enqueue(video: LocalVideo) {
    await db.videos.add({ ...video, status: 'pending' });
    this.processQueue(); // attempt upload
  }

  async processQueue() {
    const pending = await db.videos.where('status').equals('pending').toArray();
    for (const video of pending) {
      try {
        await this.uploadWithRetry(video);
        await db.videos.update(video.id, { status: 'completed' });
      } catch (e) {
        // WorkManager will retry in background
        await db.videos.update(video.id, { status: 'failed', error: e.message });
      }
    }
  }
}
```

**Source:** [Building Offline-First Apps](https://think-it.io/insights/offline-apps), [Android Offline-First Guide](https://androidengineers.substack.com/p/the-complete-guide-to-offline-first)

---

### Pattern 2: Chunked Upload with Checkpointing
**What:** Split large files into small chunks (500KB). Upload each chunk independently. Save checkpoint after each success.
**When:** Large file uploads over unreliable networks.
**Example:**
```javascript
async function uploadVideo(file, onProgress) {
  const chunkSize = 500 * 1024; // 500KB
  const totalChunks = Math.ceil(file.size / chunkSize);

  // Resume from last checkpoint
  let startChunk = await getLastCheckpoint(file.id) || 0;

  for (let i = startChunk; i < totalChunks; i++) {
    const chunk = file.slice(i * chunkSize, (i + 1) * chunkSize);
    await uploadChunk(chunk, i, file.id);
    await saveCheckpoint(file.id, i + 1); // Persist progress
    onProgress((i + 1) / totalChunks);
  }

  await completeUpload(file.id);
}
```

**Source:** [React Native Background Upload](https://copyprogramming.com/howto/react-native-background-upload)

---

### Pattern 3: Event-Driven Async Processing
**What:** Services communicate via events on a message bus, not direct API calls.
**When:** Long-running processes (video transcoding, AI analysis) that shouldn't block user-facing requests.
**Example:**
```python
# Upload Service emits event after upload completes
event_bus.publish('video.uploaded', {
  'case_id': case_id,
  'video_key': s3_key,
  'timestamp': datetime.utcnow()
})

# Video Processing Service subscribes
@event_bus.subscribe('video.uploaded')
def process_video(event):
  video_key = event['video_key']
  transcode(video_key)
  event_bus.publish('video.processed', {
    'case_id': event['case_id'],
    'resolutions': ['480p', '720p', '1080p']
  })
```

**Source:** [Event-Driven Architecture Guide](https://www.confluent.io/learn/event-driven-architecture/)

---

### Pattern 4: Pre-Signed URLs for Direct Upload
**What:** Backend generates time-limited signed URL. Client uploads directly to object storage (S3/GCS) without proxying through backend server.
**When:** Large file uploads (saves backend bandwidth and reduces latency).
**Example:**
```python
# Backend generates pre-signed URL
import boto3
s3 = boto3.client('s3')
url = s3.generate_presigned_url(
  'put_object',
  Params={'Bucket': 'white-panther-videos', 'Key': video_key},
  ExpiresIn=3600  # 1 hour
)
return {'upload_url': url}

# Client uploads directly
fetch(upload_url, {
  method: 'PUT',
  body: video_blob,
  headers: {'Content-Type': 'video/mp4'}
})
```

**Source:** [Video Infrastructure Direct Upload](https://cloudinary.com/guides/video/video-infrastructure)

---

### Pattern 5: RAG for AI Classification
**What:** Retrieve relevant context from vector database before querying LLM. Grounds AI in authoritative sources.
**When:** Legal/medical/technical domains where accuracy is critical and hallucination is unacceptable.
**Example:**
```python
# Generate embedding for incident description
embedding = openai.embeddings.create(input=incident_text)

# Query vector DB for similar past cases
similar_cases = vector_db.query(embedding, top_k=5)

# Pass context to LLM
prompt = f"""
Based on these similar past cases:
{similar_cases}

Classify this new incident:
{incident_text}

Output: incident_type, severity, recommended_attorney_specialization
"""
classification = openai.chat.completions.create(
  model="gpt-4",
  messages=[{"role": "user", "content": prompt}]
)
```

**Source:** [RAG for Legal AI](https://arxiv.org/html/2502.20364)

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Storing Video Blobs in Database
**What:** Saving video files as BYTEA in PostgreSQL instead of object storage.
**Why bad:**
- Database bloat (videos are GBs, not KBs)
- Slow queries (entire video loaded into memory for metadata queries)
- Expensive backups (duplicating GB of video data)
- No CDN caching

**Instead:** Store video in S3/GCS. Store only the object key (string path) in database.

---

### Anti-Pattern 2: Synchronous Video Processing
**What:** Upload endpoint waits for video transcoding to complete before returning response to client.
**Why bad:**
- Client timeout (transcoding takes 30+ seconds)
- Backend server blocked (can't handle other requests)
- Poor user experience (user stares at loading spinner)

**Instead:** Upload endpoint returns immediately after saving to S3. Emit event to trigger async processing. Client polls for status or receives push notification when processing completes.

---

### Anti-Pattern 3: Monolithic Backend
**What:** Single codebase handling auth, upload, video processing, matching, notifications.
**Why bad:**
- Tight coupling (change to matching logic requires redeploying entire app)
- Scaling inflexibility (can't scale video processing independently from API)
- Reliability risk (bug in notification code crashes entire backend)

**Instead:** Microservices with clear boundaries. Each service deployable and scalable independently.

---

### Anti-Pattern 4: Application-Level Multi-Tenancy Without Database Enforcement
**What:** Relying solely on application code to filter queries by attorney_id. No database-level isolation.
**Why bad:**
- Single bug in `WHERE` clause leaks all cases across attorneys
- No defense in depth
- Regulatory compliance failure (attorney-client privilege breach)

**Instead:** PostgreSQL Row-Level Security (RLS) policies enforce tenant isolation at database level. Even if application code is buggy, database blocks unauthorized access.

**Source:** [Multi-Tenant Data Isolation](https://medium.com/@justhamade/architecting-secure-multi-tenant-data-isolation-d8f36cb0d25e)

---

### Anti-Pattern 5: Long-Lived JWT Tokens
**What:** Access tokens valid for 24+ hours to "reduce token refresh burden."
**Why bad:**
- Compromised token grants prolonged unauthorized access
- No way to revoke token (JWT is self-contained, no server state)
- Violates security best practices

**Instead:** Short-lived access tokens (5-15 minutes) + longer refresh tokens. Revoke refresh tokens on logout. For critical actions (viewing privileged evidence), require re-authentication.

**Source:** [JWT in Microservices Best Practices](https://dzone.com/articles/using-jwt-in-a-microservice-architecture)

---

## Build Order Implications

Based on architectural dependencies, suggested build order:

### Phase 1: Core Infrastructure
**Why first:** Foundation for all other components.
- API Gateway (Kong or basic Express gateway)
- Authentication Service (Auth0 integration or OAuth2 server)
- Database (PostgreSQL with initial schema)
- Object Storage (S3 bucket + IAM policies)

---

### Phase 2: Attorney Portal (Web Dashboard)
**Why second:** Client requested this first. Tests core flows without mobile complexity.
- Case Management Service (CRUD API)
- Simple case creation (admin can manually create test cases)
- Attorney dashboard (list cases, view details, accept/reject)
- Video playback (pre-signed S3 URLs)

**At end of Phase 2:** Attorneys can log in, see cases, view video evidence.

---

### Phase 3: Upload Pipeline
**Why third:** Enables mobile app to submit evidence.
- Upload Service (pre-signed URL generation, chunked upload coordination)
- Video Processing Service (transcode to multiple resolutions)
- Event Bus integration (Kafka or SQS)

**At end of Phase 3:** Mock mobile client can upload videos. Attorneys see processed videos.

---

### Phase 4: Mobile App (MVP)
**Why fourth:** Depends on backend upload pipeline being stable.
- React Native/Flutter app
- Offline-first local database
- Background upload with checkpointing
- User registration and auth

**At end of Phase 4:** Real users can record and upload evidence from phones.

---

### Phase 5: Matching + Notifications
**Why fifth:** Requires attorneys and cases to exist in system.
- Matching Service (geospatial queries, weighted scoring)
- Notification Service (FCM push, SMS, email)
- Real-time attorney assignment flow

**At end of Phase 5:** Full value chain works end-to-end (user uploads → attorney notified → attorney accepts).

---

### Phase 6: AI Classification
**Why sixth:** Nice-to-have, not MVP blocker. Requires training data (real cases).
- AI Classification Service (OpenAI integration or self-hosted LLM)
- Vector database for similarity search
- RAG pipeline for grounded classification

**At end of Phase 6:** System auto-classifies incident types, suggests attorney specializations.

---

### Phase 7: Advanced Features
**Why seventh:** Post-MVP enhancements.
- Attorney-client secure messaging
- Case notes and collaboration
- Analytics dashboard (for admins)
- Advanced search (full-text, filters)

---

## Ensuring Upload Reliability (Critical Path)

Upload reliability is the core value proposition. If video doesn't upload, evidence is lost.

### Reliability Strategy

**1. Offline-First Architecture**
- Video saved to local device immediately after recording
- Upload queue persists even if app crashes or phone restarts
- User can close app; upload continues in background

**2. Chunked Upload with Checkpointing**
- Large videos split into 500KB chunks
- Each chunk uploaded independently
- Checkpoint saved after each successful chunk
- If network drops, resume from last checkpoint (not from beginning)

**3. Exponential Backoff Retry**
- Failed chunk retries with increasing delay: 1s, 2s, 4s, 8s, 16s (max 5 attempts)
- Transient network errors (timeout, 503) auto-retry
- Permanent errors (401 unauthorized, 400 bad request) fail immediately and alert user

**4. Background Service Persistence**
- iOS: Use Background Tasks framework (limited to 30s in background, but enough for checkpoint)
- Android: Use WorkManager (guaranteed delivery even if app killed, phone restarted)
- Both platforms: OS can suspend/kill app, but WorkManager/Background Tasks resume on next opportunity

**5. Network Condition Detection**
- Detect WiFi vs cellular (pause large uploads on cellular if user preference)
- Detect low battery (pause uploads if <10% battery, auto-resume when plugged in)
- User control: manual pause/resume

**6. Upload Status Visibility**
- Real-time progress indicator (chunk 47/200 uploaded)
- Notification when upload completes (even if app closed)
- Retry notification if upload fails after max retries (prompt user to retry on WiFi)

**7. Server-Side Verification**
- Upload Service verifies all chunks received
- Checksums validated (SHA256 of each chunk matches expected)
- If chunks missing or corrupted, client re-uploads specific chunks (not entire file)

**8. Adverse Condition Simulation Testing**
- Automated tests simulate: network dropout mid-upload, app killed, phone restart, battery drain
- Verify upload resumes correctly in all scenarios
- Chaos engineering: randomly kill services, drop packets, introduce latency

### Fallback: If All Else Fails

If upload fails after 24 hours of retries (extreme case: user in jail without phone access, phone seized):
- Video remains in local database
- When user regains phone access, app auto-resumes upload
- If phone lost/destroyed: evidence lost (but this is unavoidable without cloud sync before seizure)

**Mitigation:** Educate users to upload immediately during/after incident if possible. Prioritize WiFi. Keep phone charged.

**Source:** [Mobile Background Upload Best Practices](https://copyprogramming.com/howto/react-native-background-upload), [WorkManager for Persistent Operations](https://medium.com/@quokkalabs135/how-to-build-resilient-offline-first-mobile-apps-with-seamless-syncing-adc98fb72909)

---

## Architecture Confidence Assessment

| Component | Confidence | Rationale |
|-----------|------------|-----------|
| Mobile upload reliability | **MEDIUM** | Well-documented patterns (chunked upload, WorkManager), but complex to implement correctly. Needs extensive testing. |
| Attorney-client privilege compliance | **MEDIUM** | Architecture follows 2026 best practices (encryption, RLS, audit logs), but legal compliance requires lawyer review of actual implementation. |
| Real-time matching | **HIGH** | Straightforward weighted scoring algorithm. PostgreSQL + PostGIS handles geospatial queries. Redis cache for speed. |
| Video processing pipeline | **HIGH** | Established pattern (event-driven, S3, FFmpeg/MediaConvert). Well-supported by cloud providers. |
| AI classification | **MEDIUM** | RAG architecture is solid, but accuracy depends on training data quality. Requires attorney validation in MVP. |
| Multi-tenant isolation | **HIGH** | PostgreSQL RLS is battle-tested for multi-tenancy. Row-level tenant_id filtering is standard pattern. |
| Notification SLA | **MEDIUM** | Depends on third-party reliability (FCM, Twilio). 99.5% uptime is industry standard, but not guaranteed without SLA contracts. |
| Scalability to 1M users | **LOW** | Architecture designed for 10K users. Scaling to 1M requires sharding, caching, CDN, and infrastructure expertise not yet validated. |

---

## Dependencies and Critical Path

**Dependency Graph:**
```
API Gateway → All services depend on this
Auth Service → All services validate JWTs from this
Database → Upload, Case, Matching services depend on this
Object Storage → Upload and Video Processing depend on this
Event Bus → Video Processing, AI, Matching depend on this

Critical path for MVP:
Auth → Case Management → Upload Service → Object Storage
  ↓
Attorney Portal can view cases (Phase 2 complete)
  ↓
Mobile App → Upload Service → Video Processing
  ↓
End-to-end upload flow works (Phase 4 complete)
  ↓
Matching Service → Notification Service
  ↓
Real-time attorney assignment (Phase 5 complete = MVP done)
```

---

## Open Questions

1. **Upload reliability in extreme adversarial conditions:** If police seize phone during upload, can OS background task continue? (Need device testing with actual law enforcement interaction simulation)

2. **Attorney-client privilege if cloud provider receives subpoena:** Does encryption + KMS prevent cloud provider from accessing video? (Requires legal counsel review of AWS/GCP compliance guarantees)

3. **AI classification accuracy with limited training data:** MVP launches with <100 cases. Is that enough to train useful classification model? (May need to start with rule-based classification, upgrade to ML later)

4. **Real-time matching during high-volume incidents:** If 500 cases created in 1 hour (e.g., large protest), can matching service handle load? (Need load testing at 10x expected volume)

5. **Cross-jurisdiction attorney licensing:** If case in California but nearest attorney licensed in Nevada, legal? (Product/legal question, not technical architecture)

---

## Sources

**Technology Trends:**
- [Legal Technology Trends 2026](https://www.rev.com/blog/legal-technology-trends)
- [Legal Tech AI Stack 2026](https://blog.legaltechmg.com/future-ready-products)
- [2026 Mobile App Architecture Blueprint](https://impacttechlab.com/future-proof-your-app-the-2026-blueprint-for-unbeatable-mobile-app-architecture/)

**Security & Compliance:**
- [Attorney-Client Privilege Cloud Compliance](https://www.aaepa.com/2025/12/protecting-client-data-in-2026-what-attorneys-must-understand-about-software-security/)
- [AI Governance for Law Firms Data Layer Security](https://www.confidencial.io/post/ai-governance-law-firms-data-layer-security)
- [Digital Evidence Chain of Custody](https://online.champlain.edu/blog/chain-custody-digital-forensics)
- [Azure Forensics Chain of Custody Architecture](https://learn.microsoft.com/en-us/azure/architecture/example-scenario/forensics/)

**Architecture Patterns:**
- [API Gateway in Microservices](https://microservices.io/patterns/apigateway.html)
- [Event-Driven Architecture Guide](https://www.confluent.io/learn/event-driven-architecture/)
- [Multi-Tenant SaaS Architecture](https://frontegg.com/blog/saas-multitenancy)
- [Multi-Tenant Data Isolation Strategies](https://medium.com/@niteshthakur498/designing-a-multi-tenant-saas-application-data-isolation-strategies-dea298a1309b)

**Upload & Video Processing:**
- [React Native Background Upload](https://copyprogramming.com/howto/react-native-background-upload)
- [Offline-First Architecture Android](https://developer.android.com/topic/architecture/data-layer/offline-first)
- [Building Offline-First Apps](https://think-it.io/insights/offline-apps)
- [Video Infrastructure Guide](https://cloudinary.com/guides/video/video-infrastructure)
- [Video Transcoding Architecture](https://www.linode.com/docs/reference-architecture/video-transcoding/)
- [2026 Video Processing Infrastructure](https://www.newscaststudio.com/2026/01/05/rescuing-video-infrastructure-from-the-energy-crisis-cloud-compute/)

**AI & Classification:**
- [AI Legal Document Summarization](https://pmc.ncbi.nlm.nih.gov/articles/PMC11508070/)
- [RAG for Legal AI](https://arxiv.org/html/2502.20364)
- [AI-Ready Legal Documents 2026](https://www.textcontrol.com/blog/2026/01/12/ai-ready-legal-documents-what-to-fix-before-adding-ai/)

**Authentication & Authorization:**
- [Authentication in Microservices Part 2](https://microservices.io/post/architecture/2025/05/28/microservices-authn-authz-part-2-authentication.html)
- [JWT Authorization in Microservices Part 3](https://microservices.io/post/architecture/2025/07/22/microservices-authn-authz-part-3-jwt-authorization.html)
- [Using JWT in Microservices](https://dzone.com/articles/using-jwt-in-a-microservice-architecture)

**Notifications & Matching:**
- [Top Push Notification Platforms 2026](https://www.courier.com/blog/top-push-notification-platforms)
- [Notification System Design](https://www.magicbell.com/blog/notification-system-design)
- [Real-Time Matching Algorithms](https://www.researchgate.net/publication/334423099_Real-Time_Map_Matching_A_New_Algorithm_Integrating_Spatio-Temporal_Proximity_and_Improved_Weighted_Circle)
- [Developing Real-Time Candidate Matching Algorithms](https://techrseries.com/featured/developing-real-time-candidate-matching-algorithms-for-specialized-roles-in-education/)

**Object Storage & Databases:**
- [Object Storage Architecture](https://www.ibm.com/think/topics/object-storage)
- [Video Metadata Database Pattern](https://lakefs.io/blog/object-storage/)
- [AI Object Storage Metadata Management](https://www.cockroachlabs.com/blog/scalable-metadata-management-ai-object-storage/)

---

## Summary

White Panther's architecture follows 2026 best practices for legal tech platforms: **microservices with event-driven async processing**, **offline-first mobile clients**, and **zero-trust multi-tenant data isolation**. The critical innovation is **chunked upload with checkpointing** combined with **background service persistence** to ensure evidence uploads even under adversarial conditions (network dropout, app killed, phone seizure).

The build order prioritizes **attorney portal first** (Phase 2) to validate core workflows, then **upload pipeline** (Phase 3), then **mobile app** (Phase 4), then **matching + notifications** (Phase 5) for end-to-end MVP. AI classification (Phase 6) deferred until sufficient training data exists.

Key architectural decisions:
1. **Pre-signed URLs for direct S3 upload** (saves backend bandwidth)
2. **Event bus (Kafka/SQS) for async processing** (video transcoding, AI classification)
3. **PostgreSQL with Row-Level Security for multi-tenant isolation** (attorney-client privilege compliance)
4. **RAG architecture for AI classification** (prevents hallucination by grounding in legal databases)
5. **Managed services for MVP** (AWS MediaConvert, Auth0, MagicBell) to accelerate time-to-market

The architecture is **production-ready for 10K users**, with clear scaling paths identified for 1M+ users (sharding, CDN, custom video processing). Confidence is MEDIUM overall due to complexity of mobile upload reliability and legal compliance requirements, but patterns are well-documented and implementations exist in production at similar platforms (ACLU Mobile Justice, legal evidence management systems).
