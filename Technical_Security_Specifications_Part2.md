# WHITE PANTHER PLATFORM
## TECHNICAL SECURITY SPECIFICATIONS - PART 2
### Client Security, Testing, DevOps & Compliance

**Classification:** CONFIDENTIAL - INTERNAL USE ONLY  
**Continued from Part 1**

---

## 7. CLIENT APPLICATION SECURITY (Mobile & Web)

### 7.1 Mobile App Security (React Native)

**Code Obfuscation:**
```javascript
// Use ProGuard (Android) and Strip (iOS) in production builds
// React Native CLI configuration

// android/app/proguard-rules.pro
-keepattributes *Annotation*
-keepattributes SourceFile,LineNumberTable
-keep public class * extends java.lang.Exception
-keep class com.whitepanther.** { *; }

// Obfuscate everything else
-repackageclasses ''
-allowaccessmodification
```

**Root/Jailbreak Detection:**
```typescript
import JailMonkey from 'jail-monkey';

async function checkDeviceSecurity() {
  const checks = {
    isJailBroken: JailMonkey.isJailBroken(),
    isDebuggedMode: __DEV__,  // React Native dev mode
    canMockLocation: await JailMonkey.canMockLocation(),
    hookDetected: JailMonkey.hookDetected(),
    isOnExternalStorage: JailMonkey.isOnExternalStorage()
  };
  
  if (checks.isJailBroken) {
    // Log incident
    logSecurityEvent('jailbreak_detected', checks);
    
    // Warn user (don't block - some legitimate reasons)
    Alert.alert(
      'Security Warning',
      'This device appears to be jailbroken/rooted. For your security, we recommend using a standard device.',
      [
        { text: 'Continue Anyway', style: 'cancel' },
        { text: 'Exit App', onPress: () => exitApp() }
      ]
    );
  }
  
  return checks;
}
```

**Secure Storage:**
```typescript
import * as SecureStore from 'expo-secure-store';
import * as Keychain from 'react-native-keychain';

// iOS: Keychain, Android: Keystore
async function storeSecureData(key: string, value: string) {
  try {
    await SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY
    });
  } catch (error) {
    console.error('Secure storage failed:', error);
    throw new Error('Failed to store sensitive data');
  }
}

// NEVER store sensitive data in:
// - AsyncStorage (unencrypted)
// - localStorage (web)
// - Realm (without encryption)
// - Plain files
```

**SSL Pinning:**
```typescript
// Certificate pinning to prevent MITM attacks

// iOS (Info.plist)
/*
<key>NSAppTransportSecurity</key>
<dict>
  <key>NSPinnedDomains</key>
  <dict>
    <key>api.whitepanther.org</key>
    <dict>
      <key>NSIncludesSubdomains</key>
      <true/>
      <key>NSPinnedLeafIdentities</key>
      <array>
        <dict>
          <key>SPKI-SHA256-BASE64</key>
          <string>YOUR_CERT_HASH_HERE</string>
        </dict>
      </array>
    </dict>
  </dict>
</dict>
*/

// Android (network_security_config.xml)
/*
<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <domain-config>
    <domain includeSubdomains="true">api.whitepanther.org</domain>
    <pin-set>
      <pin digest="SHA-256">YOUR_CERT_HASH_HERE</pin>
      <pin digest="SHA-256">BACKUP_CERT_HASH_HERE</pin>
    </pin-set>
  </domain-config>
</network-security-config>
*/
```

**Preventing Screen Capture (Privileged Content):**
```typescript
import { Platform } from 'react-native';

// Prevent screenshots when viewing privileged content
function enableScreenshotProtection() {
  if (Platform.OS === 'android') {
    const { NativeModules } = require('react-native');
    NativeModules.PreventScreenshot.forbid();
  }
  
  if (Platform.OS === 'ios') {
    // iOS: Use ScreenProtectorKit library
    const ScreenProtectorKit = require('react-native-screen-protector-kit');
    ScreenProtectorKit.enableSecureView();
  }
}

// Use when displaying recordings, transcripts
<RecordingPlayer 
  onWillDisplay={() => enableScreenshotProtection()}
  onWillHide={() => disableScreenshotProtection()}
/>
```

### 7.2 Web App Security (Attorney Portal)

**Content Security Policy (CSP):**
```html
<!-- Served via HTTP header OR meta tag -->
<meta 
  http-equiv="Content-Security-Policy" 
  content="
    default-src 'self';
    script-src 'self' 'sha256-HASH_OF_INLINE_SCRIPT';
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
    font-src 'self' https://fonts.gstatic.com;
    img-src 'self' data: https:;
    connect-src 'self' https://api.whitepanther.org wss://api.whitepanther.org;
    frame-ancestors 'none';
    base-uri 'self';
    form-action 'self';
  "
/>
```

**Subresource Integrity (SRI):**
```html
<!-- Verify integrity of external scripts -->
<script 
  src="https://cdn.example.com/library.js"
  integrity="sha384-HASH_OF_SCRIPT_FILE"
  crossorigin="anonymous">
</script>

<!-- Generate hashes -->
<!-- openssl dgst -sha384 -binary library.js | openssl base64 -A -->
```

**XSS Prevention (React):**
```typescript
// React automatically escapes JSX
// But be careful with these patterns:

// SAFE: React escapes by default
function UserProfile({ name }) {
  return <div>Hello, {name}!</div>;
}

// DANGEROUS: dangerouslySetInnerHTML
function UserBio({ bio }) {
  // ONLY use if bio is sanitized server-side
  return <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(bio) }} />;
}

// DANGEROUS: eval, Function constructor
// NEVER use eval() or new Function() with user input
```

**Clickjacking Prevention:**
```typescript
// Already handled by X-Frame-Options: DENY header
// But also use frame-ancestors CSP directive

// For iframes you DO want to allow (e.g., payment forms):
// Only allow specific trusted domains
<iframe 
  src="https://secure.stripe.com/payment"
  sandbox="allow-scripts allow-forms allow-same-origin"
  referrerpolicy="no-referrer"
/>
```

---

## 8. THIRD-PARTY INTEGRATIONS

### 8.1 Vendor Security Requirements

**ALL vendors must:**
- Sign Data Processing Agreement (DPA)
- Acknowledge attorney-client privilege
- Provide SOC 2 Type II report (or equivalent)
- Support encryption in transit and at rest
- Notify of breaches within 24 hours
- Allow audit rights
- Comply with GDPR/CCPA

### 8.2 AWS Services Configuration

**S3 Bucket Security:**
```bash
# Block public access (should be default)
aws s3api put-public-access-block \
  --bucket whitepanther-recordings \
  --public-access-block-configuration \
    BlockPublicAcls=true,\
    IgnorePublicAcls=true,\
    BlockPublicPolicy=true,\
    RestrictPublicBuckets=true

# Enable versioning
aws s3api put-bucket-versioning \
  --bucket whitepanther-recordings \
  --versioning-configuration Status=Enabled

# Enable logging
aws s3api put-bucket-logging \
  --bucket whitepanther-recordings \
  --bucket-logging-status \
    file://logging-config.json

# Enable default encryption
aws s3api put-bucket-encryption \
  --bucket whitepanther-recordings \
  --server-side-encryption-configuration \
    '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'
```

**IAM Policies (Least Privilege):**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowAppToReadWriteRecordings",
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::whitepanther-recordings/*",
      "Condition": {
        "StringEquals": {
          "s3:x-amz-server-side-encryption": "AES256"
        }
      }
    },
    {
      "Sid": "DenyUnencryptedUploads",
      "Effect": "Deny",
      "Action": "s3:PutObject",
      "Resource": "arn:aws:s3:::whitepanther-recordings/*",
      "Condition": {
        "StringNotEquals": {
          "s3:x-amz-server-side-encryption": "AES256"
        }
      }
    }
  ]
}
```

### 8.3 Twilio (Communications)

**Security Configuration:**
```javascript
const twilio = require('twilio');

// Use environment variables for credentials
const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// Verify webhook requests (prevent spoofing)
const twilio_signature = require('twilio').validateRequest;

app.post('/webhooks/twilio', (req, res) => {
  const signature = req.headers['x-twilio-signature'];
  const url = `https://${req.headers.host}${req.url}`;
  
  const isValid = twilio_signature(
    process.env.TWILIO_AUTH_TOKEN,
    signature,
    url,
    req.body
  );
  
  if (!isValid) {
    return res.status(403).send('Invalid signature');
  }
  
  // Process webhook
  // ...
});

// Encrypt call recordings
const call = await client.calls.create({
  url: 'https://api.whitepanther.org/twiml/connect-to-attorney',
  to: attorneyPhone,
  from: twilioNumber,
  record: true,
  recordingStatusCallback: 'https://api.whitepanther.org/webhooks/recording-complete',
  recordingEncryption: {
    enabled: true,
    publicKey: attorneyPublicKey  // Twilio encrypts with this key
  }
});
```

### 8.4 Payment Processing (Stripe)

**PCI Compliance:**
- NEVER store credit card numbers
- Use Stripe Elements (tokenization)
- Use Stripe.js (client-side)
- Never send card data to your servers

**Implementation:**
```typescript
// Client-side (React)
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';

const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLIC_KEY);

function PaymentForm() {
  const stripe = useStripe();
  const elements = useElements();
  
  const handleSubmit = async (event) => {
    event.preventDefault();
    
    // Create payment method (card never touches our servers)
    const { error, paymentMethod } = await stripe.createPaymentMethod({
      type: 'card',
      card: elements.getElement(CardElement),
      billing_details: {
        name: customerName,
        email: customerEmail
      }
    });
    
    if (error) {
      console.error(error);
      return;
    }
    
    // Send payment method ID to server
    const response = await fetch('/api/payments/process', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payment_method_id: paymentMethod.id,
        amount: amount
      })
    });
    
    // Handle response
  };
  
  return (
    <Elements stripe={stripePromise}>
      <form onSubmit={handleSubmit}>
        <CardElement />
        <button type="submit">Pay</button>
      </form>
    </Elements>
  );
}

// Server-side
import Stripe from 'stripe';
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

app.post('/api/payments/process', async (req, res) => {
  try {
    const { payment_method_id, amount } = req.body;
    
    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount,
      currency: 'usd',
      payment_method: payment_method_id,
      confirm: true,
      metadata: {
        user_id: req.user.id,
        case_id: req.body.case_id
      }
    });
    
    res.json({ success: true, payment_intent: paymentIntent });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Verify webhooks
app.post('/webhooks/stripe', async (req, res) => {
  const sig = req.headers['stripe-signature'];
  
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  
  // Handle event
  switch (event.type) {
    case 'payment_intent.succeeded':
      // Update database
      break;
    // ... other events
  }
  
  res.json({ received: true });
});
```

---

## 9. DEVOPS & DEPLOYMENT

### 9.1 CI/CD Pipeline Security

**GitHub Actions Workflow (Example):**
```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

env:
  NODE_VERSION: '18.x'
  
jobs:
  security-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      # Dependency vulnerability scan
      - name: Run Snyk
        uses: snyk/actions/node@master
        env:
          SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}
        with:
          args: --severity-threshold=high --fail-on=upgradable
      
      # Secret scanning
      - name: TruffleHog Scan
        uses: trufflesecurity/trufflehog@main
        with:
          path: ./
          base: main
          head: HEAD
      
      # SAST (Static Application Security Testing)
      - name: SonarCloud Scan
        uses: sonarsource/sonarcloud-github-action@master
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}
  
  build-and-test:
    needs: security-scan
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: ${{ env.NODE_VERSION }}
      
      - name: Install dependencies
        run: npm ci  # Use ci (not install) for reproducible builds
      
      - name: Run linter
        run: npm run lint
      
      - name: Run unit tests
        run: npm test
      
      - name: Run integration tests
        run: npm run test:integration
        env:
          DATABASE_URL: postgresql://test:test@localhost:5432/test
      
      - name: Build
        run: npm run build
      
      - name: Upload artifacts
        uses: actions/upload-artifact@v3
        with:
          name: build
          path: dist/
  
  deploy:
    needs: build-and-test
    runs-on: ubuntu-latest
    environment: production
    steps:
      - name: Download artifacts
        uses: actions/download-artifact@v3
        with:
          name: build
      
      # Deploy to Kubernetes
      - name: Deploy to EKS
        uses: aws-actions/amazon-eks-kubectl@v1
        with:
          cluster-name: whitepanther-prod
          args: apply -f k8s/deployment.yaml
        env:
          AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
      
      # Run smoke tests
      - name: Smoke tests
        run: |
          curl -f https://api.whitepanther.org/health || exit 1
      
      # Notify team
      - name: Notify Slack
        if: success()
        uses: slackapi/slack-github-action@v1
        with:
          payload: |
            {
              "text": "✅ Production deployment successful"
            }
        env:
          SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK }}
```

### 9.2 Secrets Management

**NEVER commit secrets to Git:**
```bash
# .gitignore
.env
.env.local
.env.production
*.pem
*.key
secrets/
config/secrets.yaml
```

**Use environment variables:**
```javascript
// config.js
module.exports = {
  database: {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,  // From AWS Secrets Manager
    database: process.env.DB_NAME
  },
  jwt: {
    secret: process.env.JWT_SECRET,  // From AWS Secrets Manager
    expiresIn: '30m'
  },
  stripe: {
    publicKey: process.env.STRIPE_PUBLIC_KEY,
    secretKey: process.env.STRIPE_SECRET_KEY  // From AWS Secrets Manager
  }
};
```

**Retrieve secrets at runtime:**
```javascript
const AWS = require('aws-sdk');
const secretsManager = new AWS.SecretsManager({ region: 'us-east-1' });

async function getSecret(secretName) {
  try {
    const data = await secretsManager.getSecretValue({
      SecretId: secretName
    }).promise();
    
    if ('SecretString' in data) {
      return JSON.parse(data.SecretString);
    } else {
      const buff = Buffer.from(data.SecretBinary, 'base64');
      return buff.toString('ascii');
    }
  } catch (error) {
    console.error('Failed to retrieve secret:', error);
    throw error;
  }
}

// Usage
const dbPassword = await getSecret('whitepanther/prod/database/password');
```

### 9.3 Container Security (Docker)

**Dockerfile Best Practices:**
```dockerfile
# Use specific version tags (not 'latest')
FROM node:18.17.1-alpine AS base

# Run as non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Install dependencies
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production && \
    npm cache clean --force

# Copy application code
COPY --chown=nodejs:nodejs . .

# Build application
RUN npm run build

# Remove dev dependencies and source code
RUN rm -rf src/ tests/

# Security: Scan for vulnerabilities
RUN npm audit --production

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js || exit 1

# Start application
CMD ["node", "dist/server.js"]
```

**Image Scanning:**
```bash
# Scan Docker image for vulnerabilities
docker scan whitepanther/api:latest

# Or use Trivy
trivy image whitepanther/api:latest

# Or use Snyk
snyk container test whitepanther/api:latest
```

### 9.4 Kubernetes Security

**Pod Security Policy:**
```yaml
apiVersion: policy/v1beta1
kind: PodSecurityPolicy
metadata:
  name: restricted
spec:
  privileged: false
  allowPrivilegeEscalation: false
  requiredDropCapabilities:
    - ALL
  volumes:
    - 'configMap'
    - 'emptyDir'
    - 'projected'
    - 'secret'
    - 'downwardAPI'
    - 'persistentVolumeClaim'
  hostNetwork: false
  hostIPC: false
  hostPID: false
  runAsUser:
    rule: 'MustRunAsNonRoot'
  seLinux:
    rule: 'RunAsAny'
  fsGroup:
    rule: 'RunAsAny'
  readOnlyRootFilesystem: true
```

**Network Policies:**
```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: api-network-policy
spec:
  podSelector:
    matchLabels:
      app: api
  policyTypes:
  - Ingress
  - Egress
  ingress:
  - from:
    - podSelector:
        matchLabels:
          app: load-balancer
    ports:
    - protocol: TCP
      port: 8080
  egress:
  - to:
    - podSelector:
        matchLabels:
          app: database
    ports:
    - protocol: TCP
      port: 5432
  - to:  # Allow DNS
    - namespaceSelector:
        matchLabels:
          name: kube-system
    ports:
    - protocol: UDP
      port: 53
```

---

## 10. MONITORING & LOGGING

### 10.1 Logging Requirements

**What to Log:**
- ✅ Authentication events (login, logout, failed attempts)
- ✅ Authorization failures (403s)
- ✅ API requests (method, path, status, duration)
- ✅ Database queries (sanitized, no data)
- ✅ Errors and exceptions
- ✅ Security events (2FA setup, password reset)
- ✅ File access (who accessed which file when)
- ✅ Configuration changes
- ✅ Deployment events

**What NOT to Log:**
- ❌ Passwords (plaintext or hashed)
- ❌ Session tokens / JWTs
- ❌ Credit card numbers
- ❌ Privileged content (recordings, transcripts)
- ❌ Attorney-client communications
- ❌ Personal identifying information (unless necessary)

**Log Format (Structured JSON):**
```javascript
{
  "timestamp": "2026-01-17T20:30:00.123Z",
  "level": "info",
  "service": "api",
  "version": "1.2.3",
  "environment": "production",
  "event": "api_request",
  "method": "POST",
  "path": "/api/cases/accept",
  "status_code": 200,
  "duration_ms": 145,
  "user_id": "uuid-here",
  "user_role": "attorney",
  "ip_address": "1.2.3.4",
  "user_agent": "Mozilla/5.0...",
  "request_id": "req-uuid-here"
}
```

**Example Implementation (Winston):**
```javascript
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { 
    service: 'api',
    version: process.env.APP_VERSION,
    environment: process.env.NODE_ENV
  },
  transports: [
    new winston.transports.File({ 
      filename: 'logs/error.log', 
      level: 'error' 
    }),
    new winston.transports.File({ 
      filename: 'logs/combined.log' 
    })
  ]
});

// Add Datadog transport for centralized logging
if (process.env.NODE_ENV === 'production') {
  logger.add(new winston.transports.Http({
    host: 'http-intake.logs.datadoghq.com',
    path: `/api/v2/logs?dd-api-key=${process.env.DATADOG_API_KEY}`,
    ssl: true
  }));
}

// Middleware to log all requests
app.use((req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    
    logger.info('api_request', {
      event: 'api_request',
      method: req.method,
      path: req.path,
      status_code: res.statusCode,
      duration_ms: duration,
      user_id: req.user?.id,
      user_role: req.user?.role,
      ip_address: req.ip,
      user_agent: req.get('user-agent'),
      request_id: req.id
    });
  });
  
  next();
});

// Log errors
app.use((err, req, res, next) => {
  logger.error('unhandled_error', {
    event: 'unhandled_error',
    error_message: err.message,
    error_stack: err.stack,
    request_id: req.id,
    user_id: req.user?.id
  });
  
  res.status(500).json({ error: 'Internal server error' });
});
```

### 10.2 Security Monitoring & Alerting

**Alert on:**
- Multiple failed login attempts (>5 in 15 min from same IP)
- Unusual API access patterns (e.g., attorney accessing 100+ cases in 1 min)
- Database errors (connection failures, query errors)
- Failed permission checks (403s from authenticated users)
- Unexpected file access (admin trying to access recordings)
- New device login for attorney
- Password reset requests
- 2FA disable attempts
- Bulk data downloads
- API rate limit violations

**Implementation (Example with Datadog):**
```javascript
// datadog-alerts.yaml
monitors:
  - name: "High Failed Login Rate"
    type: "metric alert"
    query: "sum(last_15m):sum:app.login.failed{*}.as_count() > 20"
    message: |
      Multiple failed login attempts detected.
      Possible brute force attack.
      @slack-security-alerts
    
  - name: "Unusual Case Access Pattern"
    type: "metric alert"
    query: "sum(last_5m):sum:app.case.accessed{role:attorney} by {user_id}.as_count() > 50"
    message: |
      Attorney {{user_id.name}} accessed >50 cases in 5 minutes.
      Possible data exfiltration attempt.
      @slack-security-alerts @security-team@whitepanther.org
    
  - name: "Database Connection Errors"
    type: "log alert"
    query: 'logs("service:api status:error").index("*").rollup("count").last("10m") > 10'
    message: |
      High rate of database errors.
      Check database health immediately.
      @slack-engineering-alerts @on-call-engineer
```

### 10.3 Application Performance Monitoring (APM)

**Datadog APM Integration:**
```javascript
// Initialize Datadog tracer
const tracer = require('dd-trace').init({
  service: 'whitepanther-api',
  env: process.env.NODE_ENV,
  version: process.env.APP_VERSION,
  logInjection: true,
  runtimeMetrics: true,
  profiling: true
});

// Instrument Express
const app = express();
app.use(require('express-http-proxy-middleware'));

// Custom instrumentation
app.post('/api/cases/:id/accept', async (req, res) => {
  const span = tracer.scope().active();
  span.setTag('attorney_id', req.user.id);
  span.setTag('case_id', req.params.id);
  
  try {
    const result = await acceptCase(req.params.id, req.user.id);
    span.setTag('result', 'success');
    res.json(result);
  } catch (error) {
    span.setTag('error', true);
    span.setTag('error.msg', error.message);
    throw error;
  }
});
```

---

## 11. INCIDENT RESPONSE

### 11.1 Security Incident Classification

| Severity | Definition | Examples | Response Time |
|----------|------------|----------|---------------|
| **P0 - Critical** | Active attack, data breach, privilege waived | - Unauthorized access to recordings<br>- Mass data exfiltration<br>- Production systems down | **15 minutes** |
| **P1 - High** | Significant security risk | - Vulnerability disclosed<br>- Attempted breach<br>- Privilege at risk | **1 hour** |
| **P2 - Medium** | Security issue, contained | - Failed attack attempt<br>- Security misconfiguration<br>- Vendor incident | **4 hours** |
| **P3 - Low** | Minor security concern | - Suspicious activity<br>- Policy violation<br>- Security question | **24 hours** |

### 11.2 Incident Response Playbook

**Phase 1: Detection & Triage (0-15 min)**

1. **Alert received** (automated OR manual report)
2. **Assess severity** (P0/P1/P2/P3)
3. **Page on-call engineer** (if P0/P1)
4. **Create incident ticket** (Jira/Linear)
5. **Open war room** (Slack channel #incident-YYYY-MM-DD)

**Phase 2: Containment (15 min - 2 hours)**

1. **Stop the bleeding:**
   - Isolate affected systems
   - Disable compromised accounts
   - Block malicious IPs
   - Revoke leaked credentials
   - Take affected servers offline if necessary

2. **Preserve evidence:**
   - Snapshot VMs
   - Export logs
   - Screenshot admin panels
   - Document timeline

3. **Notify stakeholders:**
   - Legal counsel (ALWAYS for P0/P1)
   - CEO/CTO
   - Affected attorneys (if privilege impacted)
   - Insurance carrier (if needed)

**Phase 3: Eradication (2-24 hours)**

1. **Root cause analysis:**
   - How did attacker get in?
   - What vulnerability was exploited?
   - How long have they had access?
   - What data was accessed/exfiltrated?

2. **Remove threat:**
   - Patch vulnerability
   - Remove backdoors
   - Rotate all credentials
   - Update firewall rules

**Phase 4: Recovery (24-72 hours)**

1. **Restore services:**
   - Bring systems back online
   - Verify integrity
   - Monitor closely for re-infection

2. **Verify security:**
   - Re-scan for vulnerabilities
   - Penetration test affected systems
   - Review all access logs

**Phase 5: Notification (24-72 hours)**

**Legal Obligations:**
- **Attorneys:** Notify IMMEDIATELY (privilege holder)
- **Clients:** Notify through attorneys within 72 hours
- **State AGs:** Notify per state breach laws (usually 72 hours)
- **Regulators:** Notify if required (bar associations, etc.)

**Notification Template (Attorney):**
```
Subject: URGENT: Security Incident - Immediate Action Required

Dear [Attorney Name],

This is [Your Name], CTO of White Panther. I'm writing to inform you of a security incident that may affect your clients.

WHAT HAPPENED:
[Brief description of incident]

WHAT DATA WAS AFFECTED:
[Specific data types, number of cases]

ATTORNEY-CLIENT PRIVILEGE:
[Impact on privilege, if any]

WHAT WE'VE DONE:
[Containment and remediation steps]

WHAT YOU SHOULD DO:
1. Review attached list of affected cases
2. Notify affected clients per your ethical obligations
3. Contact us with any questions: [phone], [email]
4. Consider asserting privilege if third parties request data

We deeply apologize for this incident and are committed to supporting you and your clients.

[Contact information]
[Incident ID for reference]
```

**Phase 6: Post-Incident (1-4 weeks)**

1. **Post-mortem:**
   - What went wrong?
   - What went right?
   - What should we change?
   - No-blame culture

2. **Improvements:**
   - Implement security fixes
   - Update policies
   - Additional training
   - Architectural changes

3. **Documentation:**
   - Incident report (detailed)
   - Timeline
   - Lessons learned
   - Action items

---

## 12. TESTING & QA REQUIREMENTS

### 12.1 Security Testing Checklist

**Before EVERY production deployment:**

- [ ] **Unit tests pass** (100% of security-critical code)
- [ ] **Integration tests pass** (API, database, auth)
- [ ] **Dependency scan** (Snyk OR npm audit)
- [ ] **SAST scan** (SonarQube, CodeQL)
- [ ] **Container scan** (Trivy, Snyk Container)
- [ ] **Secrets scan** (TruffleHog, GitGuardian)
- [ ] **OWASP ZAP scan** (automated)
- [ ] **Privilege tests** (verify no unauthorized access)

**Quarterly:**

- [ ] **Penetration test** (external firm)
- [ ] **Vulnerability assessment** (full stack)
- [ ] **Social engineering test** (phishing simulation)
- [ ] **Disaster recovery drill** (restore from backup)
- [ ] **Incident response drill** (tabletop exercise)

### 12.2 Automated Security Tests

**Example (Jest + Supertest):**
```typescript
// tests/security/authentication.test.ts

describe('Authentication Security', () => {
  
  test('should reject weak passwords', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test@example.com',
        password: 'weak',  // Too short, no special chars
        role: 'user'
      });
    
    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/password/i);
  });
  
  test('should rate limit login attempts', async () => {
    // Attempt 6 logins (limit is 5)
    for (let i = 0; i < 6; i++) {
      await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'wrongpassword'
        });
    }
    
    // 6th attempt should be rate limited
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@example.com',
        password: 'evenifcorrect'
      });
    
    expect(response.status).toBe(429);  // Too Many Requests
  });
  
  test('should invalidate JWT after logout', async () => {
    // Login to get token
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'ValidP@ssw0rd' });
    
    const token = loginRes.body.access_token;
    
    // Logout
    await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`);
    
    // Try to use token after logout
    const response = await request(app)
      .get('/api/user/profile')
      .set('Authorization', `Bearer ${token}`);
    
    expect(response.status).toBe(401);  // Unauthorized
  });
});

describe('Authorization Security', () => {
  
  test('user should not access attorney-only endpoint', async () => {
    const userToken = await getTokenForRole('user');
    
    const response = await request(app)
      .post('/api/cases/:id/accept')  // Attorney-only
      .set('Authorization', `Bearer ${userToken}`);
    
    expect(response.status).toBe(403);  // Forbidden
  });
  
  test('attorney should only access assigned cases', async () => {
    const attorney1Token = await getTokenForAttorney('attorney-1');
    const attorney2CaseId = 'case-belonging-to-attorney-2';
    
    const response = await request(app)
      .get(`/api/cases/${attorney2CaseId}/recording`)
      .set('Authorization', `Bearer ${attorney1Token}`);
    
    expect(response.status).toBe(403);
  });
});

describe('Input Validation', () => {
  
  test('should prevent SQL injection in email parameter', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: "admin' OR '1'='1",  // SQL injection attempt
        password: 'password'
      });
    
    // Should fail gracefully, not execute SQL
    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/invalid email/i);
  });
  
  test('should sanitize XSS in user input', async () => {
    const token = await getValidUserToken();
    
    const response = await request(app)
      .put('/api/user/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        bio: '<script>alert("XSS")</script>Harmless text'
      });
    
    expect(response.status).toBe(200);
    
    // Verify script was stripped
    const profile = await getUserProfile();
    expect(profile.bio).not.toContain('<script>');
    expect(profile.bio).toContain('Harmless text');
  });
});
```

---

## 13. CODE REVIEW CHECKLIST

**Before approving ANY pull request:**

### Security Checklist

- [ ] **No hardcoded secrets** (API keys, passwords, tokens)
- [ ] **Input validation** on all user inputs
- [ ] **Output encoding** to prevent XSS
- [ ] **Parameterized queries** (no string concatenation for SQL)
- [ ] **Authentication required** for protected endpoints
- [ ] **Authorization checks** (not just authentication)
- [ ] **Sensitive data encrypted** (in transit and at rest)
- [ ] **Error messages don't leak info** (stack traces, paths)
- [ ] **Logging doesn't include sensitive data** (passwords, tokens, PII)
- [ ] **Dependencies up to date** (no known vulnerabilities)
- [ ] **HTTPS enforced** (no HTTP endpoints)
- [ ] **CORS configured properly** (not `*` in production)
- [ ] **Rate limiting** on public endpoints
- [ ] **Tests include security cases**

### Privilege Protection Checklist

- [ ] **Privileged content never logged**
- [ ] **Encryption applied before storage**
- [ ] **Access controls enforced** (RBAC)
- [ ] **Audit trail created** for access
- [ ] **No plaintext privileged data** in database
- [ ] **Client-side encryption** for recordings/transcripts
- [ ] **Platform cannot decrypt** (zero-knowledge)

### Code Quality Checklist

- [ ] **Code follows style guide**
- [ ] **No commented-out code** (use version control)
- [ ] **Functions are small** (<50 lines)
- [ ] **Variable names are descriptive**
- [ ] **Comments explain WHY, not WHAT**
- [ ] **Error handling is comprehensive**
- [ ] **Tests have good coverage** (>80% for critical code)
- [ ] **No TODOs in production code** (create tickets instead)

---

## 14. COMPLIANCE REQUIREMENTS

### 14.1 GDPR Compliance (if serving EU users)

**Required Features:**
- [ ] Cookie consent banner
- [ ] Privacy policy (clear, accessible)
- [ ] Data export functionality (JSON format)
- [ ] Data deletion (complete, irreversible)
- [ ] Breach notification (within 72 hours)
- [ ] Data Processing Agreements with vendors
- [ ] Data Protection Impact Assessment (DPIA)
- [ ] Right to rectification (users can update data)
- [ ] Right to restriction (users can limit processing)

**Implementation:**
```typescript
// GDPR: Right to Data Portability
app.get('/api/user/data-export', authenticateUser, async (req, res) => {
  const userId = req.user.id;
  
  // Gather all user data
  const userData = {
    profile: await getUserProfile(userId),
    cases: await getUserCases(userId),
    messages: await getUserMessages(userId),
    // Do NOT include encrypted content (user already has access)
  };
  
  // Create JSON file
  res.setHeader('Content-Disposition', `attachment; filename=user-data-${userId}.json`);
  res.setHeader('Content-Type', 'application/json');
  res.json(userData);
});

// GDPR: Right to Erasure
app.delete('/api/user/account', authenticateUser, async (req, res) => {
  const userId = req.user.id;
  
  // Warn user
  if (!req.body.confirmed) {
    return res.json({
      message: 'This will permanently delete all your data. Confirm with confirmed=true'
    });
  }
  
  // Check for active cases
  const activeCases = await getActiveCases(userId);
  if (activeCases.length > 0) {
    return res.status(400).json({
      error: 'Cannot delete account with active cases. Close cases first.'
    });
  }
  
  // Delete all user data
  await deleteUserRecordings(userId);  // From S3
  await deleteUserMessages(userId);
  await deleteUserCases(userId);
  await deleteUserProfile(userId);
  
  // Log deletion (anonymized)
  await logEvent('user_deleted', { user_id_hash: hash(userId) });
  
  res.json({ message: 'Account deleted successfully' });
});
```

### 14.2 CCPA Compliance (California)

**Required Features:**
- [ ] "Do Not Sell My Info" link (even if you don't sell)
- [ ] Privacy policy with categories of data collected
- [ ] Data disclosure (what data collected, why, with whom shared)
- [ ] Opt-out mechanism (for data selling, which we don't do)
- [ ] Non-discrimination (can't charge more for opting out)

---

## APPENDIX: QUICK REFERENCE

### Encryption Quick Reference

| Use Case | Algorithm | Key Size |
|----------|-----------|----------|
| Transport (HTTPS) | TLS 1.3 | 2048+ bit RSA |
| Data at Rest (DB) | AES-GCM | 256 bit |
| E2EE (Recordings) | RSA + AES | 4096 bit + 256 bit |
| Password Hashing | Argon2id | N/A |
| Session Tokens | JWT (RS256) | 2048+ bit RSA |

### Port Quick Reference

| Service | Port | Protocol | Firewall |
|---------|------|----------|----------|
| HTTPS | 443 | TCP | Open |
| PostgreSQL | 5432 | TCP | Internal only |
| Redis | 6379 | TCP | Internal only |
| Kubernetes API | 6443 | TCP | Internal only |

### Security Contacts

| Role | Contact |
|------|---------|
| Security Lead | security@whitepanther.org |
| On-Call Engineer | oncall@whitepanther.org |
| Legal Counsel | legal@whitepanther.org |
| Incident Commander | incidents@whitepanther.org |

---

**END OF TECHNICAL SECURITY SPECIFICATIONS**

**Questions?** Contact engineering@whitepanther.org

**Last Updated:** January 2026  
**Version:** 1.0  
**Next Review:** April 2026
