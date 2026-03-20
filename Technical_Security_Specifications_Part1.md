# WHITE PANTHER PLATFORM
## TECHNICAL SECURITY SPECIFICATIONS
### Developer Implementation Guide v1.0

**Classification:** CONFIDENTIAL - INTERNAL USE ONLY  
**Date:** January 2026  
**Status:** REQUIRED FOR ALL DEVELOPMENT

---

## CRITICAL NOTICE

**This platform handles attorney-client privileged communications. Security failures could:**
- Waive attorney-client privilege for thousands of clients
- Expose vulnerable individuals to deportation or prosecution
- Violate federal and state data protection laws
- Result in civil and criminal liability
- Destroy the organization's mission

**EVERY requirement in this document is MANDATORY unless explicitly marked "OPTIONAL".**

**Before writing ANY code, READ this entire document.**

---

## TABLE OF CONTENTS

1. System Architecture Overview
2. Encryption Requirements
3. Authentication & Authorization
4. Data Storage & Database Design
5. API Security
6. Network Security
7. Client Application Security (Mobile & Web)
8. Third-Party Integrations
9. DevOps & Deployment
10. Monitoring & Logging
11. Incident Response
12. Testing & QA Requirements
13. Code Review Checklist
14. Compliance Requirements

---

## 1. SYSTEM ARCHITECTURE OVERVIEW

### 1.1 Architectural Principles

**PRINCIPLE 1: Zero-Knowledge Architecture**
- Platform CANNOT decrypt user content without user/attorney keys
- All privileged content encrypted end-to-end
- Platform only processes encrypted blobs + metadata

**PRINCIPLE 2: Privilege Separation**
- User data segregated from metadata
- Attorney portal separate from user app
- Admin functions operate on metadata only

**PRINCIPLE 3: Defense in Depth**
- Multiple layers of security
- Assume compromise at any layer
- Fail securely (deny by default)

**PRINCIPLE 4: Least Privilege**
- Components have minimum necessary permissions
- Time-limited credentials
- No standing administrative access

### 1.2 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT TIER                              │
├──────────────────┬──────────────────┬──────────────────────────┤
│   Mobile App     │   Attorney Web   │   Admin Portal           │
│   (iOS/Android)  │   Portal         │   (Metadata only)        │
│                  │                  │                          │
│   - React Native │   - React SPA    │   - React SPA            │
│   - E2EE Client  │   - E2EE Client  │   - No privileged access │
└──────────────────┴──────────────────┴──────────────────────────┘
                           │
                           │ HTTPS/TLS 1.3
                           │
┌─────────────────────────▼─────────────────────────────────────┐
│                    API GATEWAY LAYER                          │
├───────────────────────────────────────────────────────────────┤
│   - Rate limiting                                             │
│   - TLS termination                                           │
│   - JWT validation                                            │
│   - Request routing                                           │
│   - DDoS protection (CloudFlare)                              │
└───────────────────────────────────────────────────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
┌───────▼────────┐ ┌──────▼──────┐ ┌────────▼────────┐
│  Auth Service  │ │  API Service │ │ Matching Engine │
│                │ │              │ │                 │
│  - OAuth 2.0   │ │  - REST API  │ │  - Attorney     │
│  - JWT issuing │ │  - GraphQL   │ │    matching     │
│  - 2FA         │ │  - WebSocket │ │  - Availability │
└────────────────┘ └──────────────┘ └─────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
┌───────▼────────┐ ┌──────▼──────┐ ┌────────▼────────┐
│ Encryption Svc │ │  Storage Svc │ │  Analytics Svc  │
│                │ │              │ │                 │
│  - Key mgmt    │ │  - S3/Blob   │ │  - Metadata only│
│  - E2EE proxy  │ │  - Encrypted │ │  - Aggregated   │
└────────────────┘ └──────────────┘ └─────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────────────┐
│                      DATA TIER                                  │
├─────────────────┬──────────────────┬──────────────────────────┤
│  PostgreSQL     │   S3 / Object    │   Redis Cache            │
│  (Metadata)     │   Storage        │   (Sessions, temp data)  │
│                 │   (Encrypted     │                          │
│  - User accounts│   content)       │  - Encrypted             │
│  - Case metadata│                  │  - Short TTL             │
│  - No content   │  - Recordings    │                          │
│                 │  - Transcripts   │                          │
│                 │  - Documents     │                          │
└─────────────────┴──────────────────┴──────────────────────────┘
```

### 1.3 Data Flow: User Creates Recording

```
1. User presses "Record" button in mobile app
   ↓
2. App generates unique recording session ID
   ↓
3. App starts local recording (audio/video)
   ↓
4. Every 30 seconds: App encrypts chunk with user's public key
   ↓
5. App uploads encrypted chunk to Storage Service
   ↓
6. Storage Service stores encrypted blob in S3
   ↓
7. Storage Service returns chunk ID to app
   ↓
8. App continues until user stops recording
   ↓
9. App generates metadata: duration, timestamp, location (if permitted)
   ↓
10. App sends metadata to API Service (NOT the actual recording)
    ↓
11. API Service triggers matching algorithm with metadata
    ↓
12. Matching Engine selects best attorney
    ↓
13. Attorney receives notification with metadata + encrypted blob ID
    ↓
14. Attorney requests encrypted blob from Storage Service
    ↓
15. Attorney's client decrypts blob with attorney's private key
    ↓
16. Attorney views/hears recording

KEY: Platform NEVER has unencrypted recording content
```

### 1.4 Technology Stack (Recommended)

**Backend:**
- **Language:** Node.js (TypeScript) OR Python 3.11+
- **Framework:** Express.js OR FastAPI
- **Database:** PostgreSQL 14+ (encrypted at rest)
- **Object Storage:** AWS S3 (with SSE-C encryption)
- **Cache:** Redis 7+ (encrypted)
- **Message Queue:** RabbitMQ OR AWS SQS

**Frontend:**
- **Mobile:** React Native 0.72+ (iOS 14+, Android 10+)
- **Web (Attorney Portal):** React 18+ SPA
- **Web (Admin):** React 18+ SPA
- **State Management:** Redux OR Zustand
- **UI Components:** React Native Paper / Material-UI

**Infrastructure:**
- **Cloud Provider:** AWS (primary) OR Google Cloud (secondary)
- **CDN:** CloudFlare (with DDoS protection)
- **Container Orchestration:** Kubernetes OR AWS ECS
- **CI/CD:** GitHub Actions OR GitLab CI
- **Secrets Management:** AWS Secrets Manager OR HashiCorp Vault

**Security:**
- **WAF:** CloudFlare WAF OR AWS WAF
- **SIEM:** Splunk OR Datadog Security Monitoring
- **Vulnerability Scanning:** Snyk OR Aqua Security
- **Penetration Testing:** Annual by qualified firm

---

## 2. ENCRYPTION REQUIREMENTS

### 2.1 Encryption Standards (MANDATORY)

**Transport Layer (TLS):**
- **Minimum:** TLS 1.3
- **Cipher Suites (allowed):**
  - TLS_AES_256_GCM_SHA384
  - TLS_AES_128_GCM_SHA256
  - TLS_CHACHA20_POLY1305_SHA256
- **Cipher Suites (FORBIDDEN):**
  - Anything with SSLv3, TLS 1.0, TLS 1.1
  - RC4, DES, 3DES
  - MD5, SHA1 (for signatures)
- **Certificate:** 
  - 2048-bit RSA OR 256-bit ECDSA
  - From trusted CA (Let's Encrypt acceptable)
  - Automatic renewal
- **Perfect Forward Secrecy:** REQUIRED
- **Certificate Pinning:** REQUIRED in mobile apps

**Data at Rest:**
- **Algorithm:** AES-256-GCM
- **Key Size:** 256 bits
- **Mode:** Galois/Counter Mode (authenticated encryption)
- **IV/Nonce:** Unique per encryption operation, cryptographically random

**End-to-End Encryption (E2EE):**
- **Algorithm:** Hybrid encryption
  - Asymmetric: RSA-4096 OR Curve25519 (Ed25519)
  - Symmetric: AES-256-GCM
- **Key Exchange:** Elliptic Curve Diffie-Hellman (ECDH)
- **Implementation:** libsodium OR Web Crypto API

### 2.2 Key Management

**User Keys:**
```
User Registration:
1. Client generates RSA-4096 keypair (or Curve25519)
2. Private key encrypted with user password (PBKDF2-SHA256, 600,000 iterations)
3. Encrypted private key stored in database
4. Public key stored in database (unencrypted)
5. User password NEVER sent to server

Attorney Registration:
- Same process as user
- Attorney gets separate keypair for attorney role
```

**Server-Side Key Management:**
- **Key Storage:** AWS KMS OR HashiCorp Vault
- **Key Rotation:** Quarterly (automatic)
- **Key Access:** 
  - Application uses temporary credentials (STS)
  - No long-lived keys in code or config
  - Keys accessed via API only
- **Key Backup:** 
  - Encrypted backups in separate AWS region
  - Requires multi-party approval to restore
  - Tested quarterly

**Encryption Key Hierarchy:**
```
Master Key (AWS KMS)
    │
    ├──> Data Encryption Key (DEK) - rotated quarterly
    │       │
    │       ├──> User Content Encryption Key (per user)
    │       └──> Attorney Content Encryption Key (per attorney)
    │
    └──> Database Encryption Key (rotated quarterly)
```

### 2.3 Encryption Implementation Examples

**Encrypting User Recording (Client-Side):**

```typescript
// TypeScript (React Native)
import { generateKeyPair, encrypt } from '@noble/secp256k1';
import * as Crypto from 'expo-crypto';

async function encryptRecording(
  audioBlob: Blob, 
  attorneyPublicKey: string
): Promise<EncryptedBlob> {
  // 1. Generate random symmetric key for this recording
  const symmetricKey = await Crypto.getRandomBytesAsync(32); // AES-256
  
  // 2. Encrypt recording with symmetric key
  const iv = await Crypto.getRandomBytesAsync(16);
  const encrypted = await Crypto.digestStringAsync(
    Crypto.CryptoEncoding.BASE64,
    audioBlob,
    { 
      algorithm: Crypto.CryptoDigestAlgorithm.AES256,
      key: symmetricKey,
      iv: iv 
    }
  );
  
  // 3. Encrypt symmetric key with attorney's public key
  const encryptedKey = await encryptWithPublicKey(
    symmetricKey, 
    attorneyPublicKey
  );
  
  // 4. Return encrypted blob + encrypted key + IV
  return {
    ciphertext: encrypted,
    encryptedKey: encryptedKey,
    iv: iv,
    algorithm: 'AES-256-GCM',
    timestamp: Date.now()
  };
}
```

**Decrypting Recording (Attorney Client-Side):**

```typescript
async function decryptRecording(
  encryptedBlob: EncryptedBlob,
  attorneyPrivateKey: string
): Promise<Blob> {
  // 1. Decrypt symmetric key with attorney's private key
  const symmetricKey = await decryptWithPrivateKey(
    encryptedBlob.encryptedKey,
    attorneyPrivateKey
  );
  
  // 2. Decrypt recording with symmetric key
  const decrypted = await Crypto.decryptStringAsync(
    encryptedBlob.ciphertext,
    {
      algorithm: Crypto.CryptoDigestAlgorithm.AES256,
      key: symmetricKey,
      iv: encryptedBlob.iv
    }
  );
  
  return decrypted;
}
```

**Server-Side Encryption (for metadata only):**

```python
# Python (FastAPI backend)
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from cryptography.hazmat.backends import default_backend
import os

def encrypt_metadata(plaintext: str, kms_key_id: str) -> dict:
    """
    Encrypt metadata using AWS KMS
    NOTE: This is for metadata only, NOT privileged content
    """
    # 1. Get Data Encryption Key from KMS
    kms = boto3.client('kms')
    response = kms.generate_data_key(
        KeyId=kms_key_id,
        KeySpec='AES_256'
    )
    
    plaintext_key = response['Plaintext']
    encrypted_key = response['CiphertextBlob']
    
    # 2. Generate random IV
    iv = os.urandom(16)
    
    # 3. Encrypt metadata
    cipher = Cipher(
        algorithms.AES(plaintext_key),
        modes.GCM(iv),
        backend=default_backend()
    )
    encryptor = cipher.encryptor()
    ciphertext = encryptor.update(plaintext.encode()) + encryptor.finalize()
    
    # 4. Return encrypted data + encrypted key + IV + auth tag
    return {
        'ciphertext': ciphertext,
        'encrypted_key': encrypted_key,
        'iv': iv,
        'tag': encryptor.tag
    }
```

### 2.4 Cryptographic Randomness

**REQUIRED:**
- Use cryptographically secure random number generator (CSPRNG)
- NEVER use `Math.random()` or similar weak RNGs for security

**Acceptable:**
- **Node.js:** `crypto.randomBytes()`
- **Python:** `secrets` module OR `os.urandom()`
- **React Native:** `expo-crypto` `getRandomBytesAsync()`
- **Browser:** `window.crypto.getRandomValues()`

**Example (generating session token):**

```javascript
// CORRECT
const sessionToken = crypto.randomBytes(32).toString('hex');

// WRONG - NEVER DO THIS
const sessionToken = Math.random().toString(36);
```

### 2.5 Password Hashing

**User Passwords:**
- **Algorithm:** Argon2id (RECOMMENDED) OR bcrypt
- **Argon2id Parameters:**
  - Memory: 64 MB minimum
  - Iterations: 3 minimum
  - Parallelism: 4
- **bcrypt Parameters (if Argon2id unavailable):**
  - Work factor (cost): 12 minimum (14 recommended)
- **Salt:** Unique per user, cryptographically random, 16 bytes minimum

**Example:**

```python
import argon2

# Hashing password
ph = argon2.PasswordHasher(
    time_cost=3,
    memory_cost=65536,  # 64 MB
    parallelism=4,
    hash_len=32,
    salt_len=16
)

hashed = ph.hash("user_password_here")

# Verifying password
try:
    ph.verify(hashed, "user_password_here")
    # Password correct
except argon2.exceptions.VerifyMismatchError:
    # Password incorrect
    pass
```

---

## 3. AUTHENTICATION & AUTHORIZATION

### 3.1 Authentication Methods

**User Authentication:**
- **Primary:** Email + Password
- **2FA:** TOTP (Time-based One-Time Password)
  - REQUIRED for attorneys
  - OPTIONAL (but encouraged) for users
  - Implementation: Google Authenticator compatible (RFC 6238)
- **Biometric (Mobile):** Face ID / Touch ID / Fingerprint
  - Unlocks app only (doesn't replace password for sensitive operations)
- **Session Management:**
  - JWT tokens (see 3.2)
  - Session timeout: 30 minutes inactivity
  - Absolute timeout: 24 hours
  - Refresh tokens: 30 days (revocable)

**Attorney Authentication:**
- **Email + Password + 2FA (MANDATORY)**
- **Device Recognition:** New device requires email verification
- **IP Logging:** Suspicious IP triggers notification
- **Hardware Keys (OPTIONAL):** YubiKey support for high-security attorneys

**Admin Authentication:**
- **Email + Password + 2FA (MANDATORY)**
- **Hardware Key (REQUIRED for production access)**
- **IP Whitelist (RECOMMENDED)**

### 3.2 JSON Web Tokens (JWT)

**Token Structure:**

```javascript
// Access Token (short-lived)
{
  "header": {
    "alg": "RS256",  // MUST use RSA with SHA-256
    "typ": "JWT"
  },
  "payload": {
    "sub": "user_id_12345",         // Subject (user ID)
    "role": "user",                 // Role: user, attorney, admin
    "iat": 1234567890,              // Issued at
    "exp": 1234569690,              // Expires (30 min from iat)
    "jti": "unique_token_id",       // JWT ID (for revocation)
    "iss": "whitepanther.org",      // Issuer
    "aud": "whitepanther-api"       // Audience
  },
  "signature": "..."
}

// Refresh Token (long-lived)
{
  "payload": {
    "sub": "user_id_12345",
    "type": "refresh",
    "iat": 1234567890,
    "exp": 1237159890,              // Expires in 30 days
    "jti": "unique_refresh_token_id"
  }
}
```

**Token Security Requirements:**
- **Algorithm:** RS256 (RSA Signature with SHA-256)
  - NEVER use HS256 (symmetric) - key exposure = total compromise
- **Key Size:** 2048-bit RSA minimum (4096-bit recommended)
- **Key Rotation:** Quarterly
- **Token Storage (Client):**
  - **Web:** HttpOnly, Secure cookies (NOT localStorage)
  - **Mobile:** Keychain (iOS) / Keystore (Android)
- **Token Revocation:** 
  - Maintain revocation list (Redis with TTL)
  - Check on every request to sensitive endpoints

**Example Implementation (Node.js):**

```typescript
import jwt from 'jsonwebtoken';
import fs from 'fs';

const PRIVATE_KEY = fs.readFileSync('keys/private.pem');
const PUBLIC_KEY = fs.readFileSync('keys/public.pem');

function generateAccessToken(userId: string, role: string): string {
  return jwt.sign(
    {
      sub: userId,
      role: role,
      iss: 'whitepanther.org',
      aud: 'whitepanther-api'
    },
    PRIVATE_KEY,
    {
      algorithm: 'RS256',
      expiresIn: '30m',
      jwtid: generateUniqueId()
    }
  );
}

function verifyAccessToken(token: string): DecodedToken | null {
  try {
    return jwt.verify(token, PUBLIC_KEY, {
      algorithms: ['RS256'],
      issuer: 'whitepanther.org',
      audience: 'whitepanther-api'
    }) as DecodedToken;
  } catch (err) {
    // Token invalid or expired
    return null;
  }
}
```

### 3.3 Role-Based Access Control (RBAC)

**Roles:**

| Role | Permissions | Data Access |
|------|-------------|-------------|
| **User** | - Create recordings<br>- View own data<br>- Message assigned attorney<br>- Update own profile | - Own recordings (encrypted)<br>- Own metadata<br>- Own messages |
| **Attorney** | - View assigned cases<br>- Accept/decline cases<br>- Message assigned clients<br>- Upload case documents<br>- Update case status | - Assigned clients' recordings<br>- Assigned clients' metadata<br>- Own messages<br>- Case files for assigned cases |
| **Admin** | - View aggregate statistics<br>- Manage user accounts<br>- View system logs<br>- Configure platform | - Aggregate data ONLY<br>- User metadata (no content)<br>- System logs (sanitized)<br>- NO access to recordings |
| **Support** | - View error logs<br>- Reset passwords<br>- Assist with technical issues | - Error logs (sanitized)<br>- User account metadata (limited)<br>- NO access to recordings |

**Permission Enforcement (Example):**

```python
from enum import Enum
from functools import wraps

class Role(Enum):
    USER = "user"
    ATTORNEY = "attorney"
    ADMIN = "admin"
    SUPPORT = "support"

class Permission(Enum):
    VIEW_OWN_RECORDINGS = "view:own:recordings"
    VIEW_ASSIGNED_RECORDINGS = "view:assigned:recordings"
    VIEW_ANY_RECORDINGS = "view:any:recordings"  # NEVER GRANTED
    ACCEPT_CASES = "accept:cases"
    VIEW_ANALYTICS = "view:analytics"

# Permission matrix
PERMISSIONS = {
    Role.USER: [
        Permission.VIEW_OWN_RECORDINGS
    ],
    Role.ATTORNEY: [
        Permission.VIEW_ASSIGNED_RECORDINGS,
        Permission.ACCEPT_CASES
    ],
    Role.ADMIN: [
        Permission.VIEW_ANALYTICS
    ],
    Role.SUPPORT: []
}

def require_permission(permission: Permission):
    """Decorator to enforce permissions"""
    def decorator(func):
        @wraps(func)
        async def wrapper(request, *args, **kwargs):
            user_role = request.state.user.role
            
            if permission not in PERMISSIONS.get(user_role, []):
                raise PermissionDenied(
                    f"Role {user_role} lacks permission {permission}"
                )
            
            return await func(request, *args, **kwargs)
        return wrapper
    return decorator

# Usage
@app.get("/api/recordings/{recording_id}")
@require_permission(Permission.VIEW_ASSIGNED_RECORDINGS)
async def get_recording(recording_id: str, request: Request):
    # Additional check: is this recording assigned to this attorney?
    if not is_recording_assigned_to_attorney(
        recording_id, 
        request.state.user.id
    ):
        raise PermissionDenied("Recording not assigned to you")
    
    return fetch_encrypted_recording(recording_id)
```

### 3.4 Multi-Factor Authentication (2FA)

**Implementation: TOTP (Time-based One-Time Password)**

**Setup Flow:**
```
1. User enables 2FA in settings
2. Server generates secret key (32 random bytes, base32 encoded)
3. Server returns QR code with URI: 
   otpauth://totp/WhitePanther:user@example.com?secret=SECRETKEY&issuer=WhitePanther
4. User scans with authenticator app (Google Authenticator, Authy, etc.)
5. User enters current code to verify
6. Server validates code, enables 2FA
7. Server provides backup codes (10 codes, single-use)
```

**Login Flow with 2FA:**
```
1. User enters email + password
2. Server validates credentials
3. If 2FA enabled: Server requests TOTP code
4. User enters 6-digit code from authenticator
5. Server validates code (允许 ±1 time window for clock skew)
6. If valid: Issue access token
```

**Code Example (Python):**

```python
import pyotp
import qrcode

# Setup 2FA
def setup_2fa(user_id: str, email: str):
    # Generate secret
    secret = pyotp.random_base32()
    
    # Store secret (encrypted) in database
    store_2fa_secret(user_id, secret)
    
    # Generate provisioning URI
    totp = pyotp.TOTP(secret)
    uri = totp.provisioning_uri(
        name=email,
        issuer_name="White Panther"
    )
    
    # Generate QR code
    qr = qrcode.make(uri)
    
    return {
        'secret': secret,  # Show to user (they'll need for manual entry)
        'qr_code': qr,
        'backup_codes': generate_backup_codes(user_id, count=10)
    }

# Verify 2FA code
def verify_2fa(user_id: str, code: str) -> bool:
    secret = get_2fa_secret(user_id)
    totp = pyotp.TOTP(secret)
    
    # Verify code (allows ±1 time window = 30 seconds grace)
    return totp.verify(code, valid_window=1)
```

---

## 4. DATA STORAGE & DATABASE DESIGN

### 4.1 Database Schema Principles

**CRITICAL: Separate privileged content from metadata**

**Database: PostgreSQL (Metadata Only)**
- User accounts
- Case metadata (NO content)
- Attorney profiles
- Matching algorithm data
- Audit logs (sanitized)

**Object Storage: S3 (Privileged Content)**
- Recordings (encrypted)
- Transcripts (encrypted)
- Photos (encrypted)
- Documents (encrypted)

**Cache: Redis (Temporary Data)**
- Session tokens
- Rate limiting counters
- Temporary data (max TTL: 24 hours)

### 4.2 PostgreSQL Schema

**Users Table:**
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,  -- Argon2id or bcrypt
    role VARCHAR(50) NOT NULL CHECK (role IN ('user', 'attorney', 'admin', 'support')),
    
    -- User profile (non-privileged)
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    phone VARCHAR(20),
    language_preference VARCHAR(10) DEFAULT 'en',
    
    -- 2FA
    totp_secret_encrypted TEXT,  -- Encrypted with app encryption key
    totp_enabled BOOLEAN DEFAULT FALSE,
    backup_codes_hash TEXT[],     -- Hashed backup codes
    
    -- Security
    failed_login_attempts INT DEFAULT 0,
    account_locked_until TIMESTAMP,
    last_login_at TIMESTAMP,
    last_login_ip INET,
    
    -- Encryption keys (stored encrypted)
    public_key TEXT NOT NULL,  -- User's public key for E2EE
    private_key_encrypted TEXT NOT NULL,  -- User's private key, encrypted with password
    
    -- Metadata
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    deleted_at TIMESTAMP,  -- Soft delete
    
    -- Compliance
    terms_accepted_at TIMESTAMP,
    terms_version VARCHAR(20)
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_deleted_at ON users(deleted_at) WHERE deleted_at IS NULL;
```

**Attorneys Table (extends users):**
```sql
CREATE TABLE attorneys (
    id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    
    -- Licensing
    bar_number VARCHAR(50) NOT NULL,
    bar_states VARCHAR(2)[] NOT NULL,  -- Array of state codes
    bar_verified_at TIMESTAMP,
    
    -- Insurance
    malpractice_insurance_carrier VARCHAR(255),
    malpractice_policy_number VARCHAR(100),
    malpractice_verified_at TIMESTAMP,
    
    -- Practice areas
    practice_areas VARCHAR(50)[] NOT NULL,  -- immigration, civil_rights, criminal
    languages VARCHAR(10)[] NOT NULL,  -- en, es, zh, etc.
    
    -- Partnership tier
    tier VARCHAR(20) NOT NULL CHECK (tier IN ('basic', 'standard', 'premium')),
    
    -- Availability
    is_available BOOLEAN DEFAULT TRUE,
    availability_schedule JSONB,  -- Complex schedule data
    
    -- Performance metrics (for matching algorithm)
    response_time_avg_seconds INT,
    acceptance_rate DECIMAL(5,2),  -- 0.00 to 100.00
    client_satisfaction_avg DECIMAL(3,2),  -- 0.00 to 5.00
    
    -- Onboarding
    training_completed_at TIMESTAMP,
    agreement_signed_at TIMESTAMP,
    background_check_completed_at TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_attorneys_bar_states ON attorneys USING GIN(bar_states);
CREATE INDEX idx_attorneys_practice_areas ON attorneys USING GIN(practice_areas);
CREATE INDEX idx_attorneys_available ON attorneys(is_available) WHERE is_available = TRUE;
```

**Cases Table (Metadata Only - NO Privileged Content):**
```sql
CREATE TABLE cases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Relationships
    user_id UUID NOT NULL REFERENCES users(id),
    attorney_id UUID REFERENCES attorneys(id),  -- NULL until accepted
    
    -- Case type (for matching)
    case_type VARCHAR(50) NOT NULL,  -- immigration_detention, police_encounter, etc.
    legal_area VARCHAR(50) NOT NULL,  -- immigration, civil_rights, criminal
    
    -- Status
    status VARCHAR(50) NOT NULL DEFAULT 'pending' 
        CHECK (status IN ('pending', 'matched', 'accepted', 'active', 'closed', 'declined')),
    
    -- Timing
    encounter_started_at TIMESTAMP NOT NULL,
    encounter_ended_at TIMESTAMP,
    attorney_notified_at TIMESTAMP,
    attorney_accepted_at TIMESTAMP,
    case_closed_at TIMESTAMP,
    
    -- Location (approximate - no exact GPS)
    encounter_city VARCHAR(100),
    encounter_state VARCHAR(2),
    encounter_country VARCHAR(2) DEFAULT 'US',
    
    -- NO PRIVILEGED CONTENT IN THIS TABLE
    -- Recordings, transcripts, etc. stored in S3 with encrypted references
    
    -- Metadata only
    has_recording BOOLEAN DEFAULT FALSE,
    has_transcript BOOLEAN DEFAULT FALSE,
    has_photos BOOLEAN DEFAULT FALSE,
    
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_cases_user_id ON cases(user_id);
CREATE INDEX idx_cases_attorney_id ON cases(attorney_id);
CREATE INDEX idx_cases_status ON cases(status);
CREATE INDEX idx_cases_created_at ON cases(created_at DESC);
```

**Encrypted_Files Table (References to S3 Objects):**
```sql
CREATE TABLE encrypted_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- What case does this belong to?
    case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    
    -- What type of file?
    file_type VARCHAR(50) NOT NULL CHECK (file_type IN ('recording', 'transcript', 'photo', 'document')),
    
    -- S3 reference
    s3_bucket VARCHAR(255) NOT NULL,
    s3_key VARCHAR(512) NOT NULL,  -- Path to encrypted blob
    s3_version_id VARCHAR(255),     -- S3 versioning
    
    -- Encryption metadata
    encryption_algorithm VARCHAR(50) DEFAULT 'AES-256-GCM',
    encrypted_symmetric_key TEXT NOT NULL,  -- Symmetric key encrypted with attorney public key
    iv TEXT NOT NULL,  -- Initialization vector
    auth_tag TEXT,     -- Authentication tag (for GCM)
    
    -- File metadata (NOT content)
    file_size_bytes BIGINT,
    duration_seconds INT,  -- For audio/video
    mime_type VARCHAR(100),
    
    -- Access control
    accessible_by_user_id UUID REFERENCES users(id),
    accessible_by_attorney_id UUID REFERENCES attorneys(id),
    
    -- Chain of custody
    uploaded_by_user_id UUID REFERENCES users(id),
    uploaded_at TIMESTAMP DEFAULT NOW(),
    
    -- Retention
    delete_after TIMESTAMP,  -- Auto-delete date (if user set retention policy)
    
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_encrypted_files_case_id ON encrypted_files(case_id);
CREATE INDEX idx_encrypted_files_s3_key ON encrypted_files(s3_key);
```

**Audit_Logs Table:**
```sql
CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    
    -- Who did what?
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,  -- login, view_recording, accept_case, etc.
    
    -- Context
    resource_type VARCHAR(50),  -- case, recording, user, etc.
    resource_id UUID,
    
    -- How?
    ip_address INET,
    user_agent TEXT,
    
    -- Result
    success BOOLEAN NOT NULL,
    error_message TEXT,
    
    -- NO PRIVILEGED CONTENT - only metadata
    
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);

-- Partition by month for performance
CREATE TABLE audit_logs_2026_01 PARTITION OF audit_logs
    FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
```

### 4.3 Database Encryption

**PostgreSQL Encryption at Rest:**
```sql
-- Enable pgcrypto extension
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Example: Encrypting sensitive fields
CREATE TABLE sensitive_data (
    id UUID PRIMARY KEY,
    -- Sensitive field encrypted with app key from AWS KMS
    ssn_encrypted BYTEA,  -- Encrypted SSN (use only if absolutely necessary)
    credit_card_encrypted BYTEA
);

-- Insert encrypted data
INSERT INTO sensitive_data (id, ssn_encrypted) 
VALUES (
    gen_random_uuid(),
    pgp_sym_encrypt('123-45-6789', (SELECT key FROM encryption_keys WHERE key_name = 'app_key'))
);

-- Query encrypted data
SELECT 
    id, 
    pgp_sym_decrypt(ssn_encrypted, (SELECT key FROM encryption_keys WHERE key_name = 'app_key')) AS ssn
FROM sensitive_data;
```

**Transparent Data Encryption (TDE):**
- Enable TDE at PostgreSQL level OR AWS RDS encryption
- Encrypts entire database including backups
- Uses AWS KMS for key management

### 4.4 S3 Bucket Configuration

**Bucket Policy (Example):**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "DenyUnencryptedUploads",
      "Effect": "Deny",
      "Principal": "*",
      "Action": "s3:PutObject",
      "Resource": "arn:aws:s3:::whitepanther-recordings/*",
      "Condition": {
        "StringNotEquals": {
          "s3:x-amz-server-side-encryption": "AES256"
        }
      }
    },
    {
      "Sid": "DenyInsecureTransport",
      "Effect": "Deny",
      "Principal": "*",
      "Action": "s3:*",
      "Resource": [
        "arn:aws:s3:::whitepanther-recordings",
        "arn:aws:s3:::whitepanther-recordings/*"
      ],
      "Condition": {
        "Bool": {
          "aws:SecureTransport": "false"
        }
      }
    },
    {
      "Sid": "AllowApplicationAccess",
      "Effect": "Allow",
      "Principal": {
        "AWS": "arn:aws:iam::ACCOUNT-ID:role/WhitePantherAppRole"
      },
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::whitepanther-recordings/*"
    }
  ]
}
```

**S3 Encryption:**
- **Client-Side Encryption:** Files encrypted BEFORE upload (preferred)
- **Server-Side Encryption:** SSE-C (customer-provided keys) OR SSE-KMS
- **Bucket Default Encryption:** AES-256
- **TLS:** HTTPS required for all uploads/downloads

**S3 Access Logging:**
```
Enable access logs to separate bucket
Review logs quarterly for unusual access patterns
Alert on:
- Bulk downloads
- Access from unexpected IPs
- Failed auth attempts
```

---

## 5. API SECURITY

### 5.1 API Design Principles

**RESTful API Best Practices:**
- Use HTTPS for ALL endpoints (no HTTP)
- Use proper HTTP methods (GET, POST, PUT, DELETE, PATCH)
- Return appropriate status codes
- Version API (e.g., `/api/v1/...`)
- Rate limit ALL endpoints
- Validate ALL inputs
- Sanitize ALL outputs

**GraphQL API (if used):**
- Query depth limiting (max 5 levels)
- Query complexity scoring
- Persistent queries only (no arbitrary queries in production)
- Rate limiting per resolver

### 5.2 Input Validation

**CRITICAL: Never trust client input. Validate everything.**

**Validation Rules:**
```typescript
// Example: User registration input validation

import Joi from 'joi';

const registrationSchema = Joi.object({
  email: Joi.string()
    .email({ minDomainSegments: 2 })
    .required()
    .max(255),
    
  password: Joi.string()
    .min(12)  // Minimum 12 characters
    .max(128)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .required()
    .messages({
      'string.pattern.base': 'Password must contain uppercase, lowercase, number, and special character'
    }),
    
  first_name: Joi.string()
    .min(1)
    .max(100)
    .pattern(/^[a-zA-Z\s\-']+$/)  // Letters, spaces, hyphens, apostrophes only
    .required(),
    
  phone: Joi.string()
    .pattern(/^\+?[1-9]\d{1,14}$/)  // E.164 format
    .optional(),
    
  language_preference: Joi.string()
    .valid('en', 'es', 'zh', 'fr', 'ar')
    .default('en')
});

// Usage
function validateRegistration(data: unknown) {
  const { error, value } = registrationSchema.validate(data, {
    abortEarly: false,  // Return all errors
    stripUnknown: true  // Remove unknown fields
  });
  
  if (error) {
    throw new ValidationError(error.details);
  }
  
  return value;
}
```

**SQL Injection Prevention:**
```python
# CORRECT: Use parameterized queries
def get_user_by_email(email: str):
    query = "SELECT * FROM users WHERE email = %s"
    cursor.execute(query, (email,))  # Parameter binding
    return cursor.fetchone()

# WRONG: String concatenation - NEVER DO THIS
def get_user_by_email_WRONG(email: str):
    query = f"SELECT * FROM users WHERE email = '{email}'"  # SQL INJECTION VULNERABILITY!
    cursor.execute(query)
    return cursor.fetchone()
```

**XSS Prevention:**
```typescript
// CORRECT: Sanitize HTML output
import DOMPurify from 'dompurify';

function displayUserComment(comment: string) {
  const sanitized = DOMPurify.sanitize(comment, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p'],
    ALLOWED_ATTR: []
  });
  document.getElementById('comment').innerHTML = sanitized;
}

// WRONG: Direct HTML injection - NEVER DO THIS
function displayUserComment_WRONG(comment: string) {
  document.getElementById('comment').innerHTML = comment;  // XSS VULNERABILITY!
}
```

### 5.3 Rate Limiting

**Rate Limit Configuration:**

| Endpoint Category | Rate Limit | Window | Burst |
|------------------|------------|--------|-------|
| **Authentication** (login, register) | 5 requests | 15 min | N/A |
| **Password Reset** | 3 requests | 1 hour | N/A |
| **2FA Verify** | 5 requests | 5 min | N/A |
| **API - Public** (unauthenticated) | 10 requests | 1 min | N/A |
| **API - User** | 100 requests | 1 min | 200 |
| **API - Attorney** | 300 requests | 1 min | 500 |
| **Recording Upload** | 10 MB/min | 1 min | 50 MB |
| **File Download** | 100 MB/min | 1 min | 200 MB |

**Implementation (Redis + Express.js):**

```typescript
import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import Redis from 'ioredis';

const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: 6379,
  password: process.env.REDIS_PASSWORD
});

// Login rate limiter
const loginLimiter = rateLimit({
  store: new RedisStore({
    client: redis,
    prefix: 'rl:login:'
  }),
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 5,
  message: 'Too many login attempts, please try again later',
  standardHeaders: true,  // Return rate limit info in headers
  legacyHeaders: false
});

// API rate limiter (dynamic based on user role)
const apiLimiter = async (req, res, next) => {
  const user = req.user;
  const identifier = user ? `user:${user.id}` : `ip:${req.ip}`;
  
  const limit = user?.role === 'attorney' ? 300 : 100;
  
  const limiter = rateLimit({
    store: new RedisStore({
      client: redis,
      prefix: `rl:api:`
    }),
    windowMs: 60 * 1000,
    max: limit,
    keyGenerator: () => identifier
  });
  
  return limiter(req, res, next);
};

// Usage
app.post('/api/auth/login', loginLimiter, handleLogin);
app.use('/api', apiLimiter);
```

### 5.4 API Security Headers

**Required Security Headers:**

```typescript
import helmet from 'helmet';

app.use(helmet({
  // Content Security Policy
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],  // Minimize unsafe-inline
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https://api.whitepanther.org"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"]
    }
  },
  
  // HTTP Strict Transport Security
  hsts: {
    maxAge: 31536000,  // 1 year
    includeSubDomains: true,
    preload: true
  },
  
  // X-Frame-Options (clickjacking protection)
  frameguard: {
    action: 'deny'
  },
  
  // X-Content-Type-Options (MIME sniffing protection)
  noSniff: true,
  
  // Referrer Policy
  referrerPolicy: {
    policy: 'strict-origin-when-cross-origin'
  }
}));

// Additional custom headers
app.use((req, res, next) => {
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('X-Download-Options', 'noopen');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  next();
});
```

### 5.5 CORS Configuration

**Cross-Origin Resource Sharing:**

```typescript
import cors from 'cors';

const corsOptions = {
  // Whitelist of allowed origins
  origin: function (origin, callback) {
    const allowedOrigins = [
      'https://app.whitepanther.org',
      'https://attorney.whitepanther.org',
      'https://admin.whitepanther.org'
    ];
    
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  
  // Allowed methods
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  
  // Allowed headers
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'X-API-Version'
  ],
  
  // Expose headers
  exposedHeaders: [
    'X-RateLimit-Limit',
    'X-RateLimit-Remaining',
    'X-RateLimit-Reset'
  ],
  
  // Credentials
  credentials: true,
  
  // Preflight cache
  maxAge: 600  // 10 minutes
};

app.use(cors(corsOptions));
```

---

## 6. NETWORK SECURITY

### 6.1 Infrastructure Security

**VPC Configuration (AWS):**
```
- Public Subnet: Load balancers, NAT gateways
- Private Subnet: Application servers, API servers
- Isolated Subnet: Databases (no internet access)
- Bastion Host: Single point of SSH access (hardened)
```

**Security Groups:**
```
Load Balancer SG:
  Inbound: 443 (HTTPS) from 0.0.0.0/0
  Outbound: Ephemeral ports to App Server SG

App Server SG:
  Inbound: 8080 from Load Balancer SG only
  Outbound: 5432 to Database SG, 443 to internet (for AWS services)

Database SG:
  Inbound: 5432 from App Server SG only
  Outbound: None
```

### 6.2 DDoS Protection

**CloudFlare Configuration:**
- Enable DDoS protection (automatic)
- Enable WAF (Web Application Firewall)
- Rate limiting at edge
- Challenge suspicious traffic (CAPTCHA)
- Geographic restrictions (if applicable)

**WAF Rules:**
```
- Block known bad bots
- Rate limit by IP
- OWASP Top 10 protection
- SQL injection patterns
- XSS patterns
- Path traversal patterns
- Anomaly detection
```

### 6.3 API Gateway Security

**AWS API Gateway OR Kong:**
```yaml
# Kong configuration example
plugins:
  - name: rate-limiting
    config:
      minute: 100
      hour: 10000
      policy: local
      
  - name: request-size-limiting
    config:
      allowed_payload_size: 10  # MB
      
  - name: ip-restriction
    config:
      deny:  # Block known malicious IPs
        - 1.2.3.4
        - 5.6.7.8
        
  - name: bot-detection
    config:
      deny:
        - BadBot
        - Scrapy
```

---

**Continue to Part 2?** This document is getting long. Shall I continue with:
- Section 7: Client Application Security
- Section 8: Third-Party Integrations
- Section 9-14: DevOps, Monitoring, Testing, etc.

Or would you like me to create a separate document for the remaining sections?
