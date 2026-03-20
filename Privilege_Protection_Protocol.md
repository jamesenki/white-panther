# WHITE PANTHER APP
## PRIVILEGE PROTECTION PROTOCOL
### Security & Confidentiality Procedures Manual

**Version 1.0**  
**Effective Date:** ________________  
**Last Updated:** January 2026

---

## TABLE OF CONTENTS

1. Purpose & Scope
2. Legal Foundation
3. Technical Security Requirements
4. Operational Procedures
5. User Data Handling
6. Attorney Access Controls
7. Incident Response
8. Compliance & Auditing
9. Training Requirements
10. Appendices

---

## 1. PURPOSE & SCOPE

### 1.1 Purpose

This Privilege Protection Protocol establishes mandatory procedures to preserve attorney-client privilege and maintain confidentiality of all user communications, recordings, and data transmitted through the White Panther App platform.

### 1.2 Scope

This protocol applies to:
- All White Panther App employees, contractors, and vendors
- All attorney network partners
- All systems, databases, and infrastructure
- All user data, recordings, transcripts, and communications

### 1.3 Policy Statement

**The White Panther App operates as an agent and communication tool for attorneys in the Attorney Network. All user data is attorney-client privileged communication and must be treated with the highest level of confidentiality and security.**

---

## 2. LEGAL FOUNDATION

### 2.1 Attorney-Client Privilege Structure

**Platform Role:** The White Panther App functions as a necessary intermediary to facilitate attorney-client communications, similar to:
- Stenographers (who record attorney-client communications)
- Interpreters (who facilitate communication between non-English speaking clients and attorneys)
- Paralegals and legal assistants (who assist attorneys in case preparation)
- Secure legal messaging platforms (e.g., CloudLex, Clio)

**Legal Basis:**
- Attorney-client privilege protects communications made in confidence for the purpose of obtaining legal advice
- Privilege extends to agents necessary to facilitate the attorney-client relationship
- Third parties who assist in legal representation do not destroy privilege if their involvement is necessary

**Key Requirement:** Platform must NOT access, read, analyze, or use privileged content for any purpose other than transmitting it securely to the attorney.

### 2.2 User Agreement Structure

**At signup, users:**
1. Retain the White Panther Attorney Network for future legal services
2. Authorize attorneys to use the Platform as their communication and evidence-gathering tool
3. Acknowledge that all recordings/communications are made in furtherance of legal representation
4. Understand the Platform operates on behalf of their attorneys

**Result:** Attorney-client relationship pre-exists any encounter, and all Platform activities are attorney-directed.

---

## 3. TECHNICAL SECURITY REQUIREMENTS

### 3.1 Encryption Standards

**MANDATORY - NO EXCEPTIONS:**

#### In Transit (TLS/SSL)
- Minimum: TLS 1.3
- All data transmitted between app and servers MUST be encrypted
- Certificate pinning enabled
- Perfect Forward Secrecy (PFS) required

#### At Rest (AES-256)
- All stored data encrypted with AES-256
- Separate encryption keys per user
- Key management via AWS KMS or equivalent HSM
- Keys rotated quarterly

#### End-to-End Encryption
- Zero-knowledge architecture: Platform cannot decrypt content
- Only matched attorney can decrypt assigned case materials
- User has master key backup for data recovery

**Implementation Checklist:**
- [ ] TLS 1.3 configured on all endpoints
- [ ] AES-256 encryption for all databases
- [ ] End-to-end encryption tested and verified
- [ ] Key rotation automated
- [ ] Encryption key backup procedures documented

### 3.2 Access Controls

**Role-Based Access Control (RBAC)**

| Role | Access Level | Data Visibility |
|------|--------------|-----------------|
| User | Own data only | Full access to own recordings, transcripts, case materials |
| Matched Attorney | Assigned cases only | Full access to assigned client materials |
| Platform Admin | Metadata only | Can see: user count, case count, attorney count. CANNOT see: content, names, recordings |
| Support Staff | None | No access to privileged content. Can only see technical error logs (sanitized) |
| Developers | Test data only | Access only to synthetic/test data, never production |

**Zero-Knowledge Architecture:**
- Platform databases store encrypted blobs
- Platform cannot decrypt without user/attorney keys
- Administrative functions operate on metadata only
- No "master key" that decrypts all user data

**Implementation Checklist:**
- [ ] RBAC system configured
- [ ] Zero-knowledge architecture verified
- [ ] Admin access limited to metadata
- [ ] Support staff access restricted
- [ ] Developer environment isolated from production

### 3.3 Data Storage

**Storage Requirements:**

1. **Segregated Storage**
   - User content (recordings, transcripts) stored separately from metadata
   - Encrypted content in dedicated S3 buckets (or equivalent)
   - Access logs separate from content storage

2. **Geographic Restrictions**
   - Data stored only in US-based data centers
   - No replication to foreign jurisdictions
   - Compliance with state data residency laws

3. **Retention Policies**
   - User controls retention (can delete anytime)
   - Default retention: 7 years (statute of limitations)
   - Auto-delete option after case closure
   - Secure deletion (crypto-shredding + overwrite)

4. **Backup Procedures**
   - Encrypted backups only
   - Backups maintain same privilege protection
   - 30-day backup retention for disaster recovery
   - Backups stored in separate facility/region

**Implementation Checklist:**
- [ ] Segregated storage configured
- [ ] US-only data centers verified
- [ ] Retention policies programmed
- [ ] Backup encryption tested
- [ ] Deletion procedures verified secure

### 3.4 Audit Logging

**Required Logs (Metadata Only):**

**What to log:**
- User login/logout (timestamp, IP address)
- Attorney access to cases (which attorney, which case, when)
- Data downloads (who, what case, when)
- Encryption key usage
- Failed login attempts
- System errors (sanitized - no content)

**What NOT to log:**
- Recording content or transcripts
- Attorney-client communications
- Case details or facts
- Any privileged information

**Log Security:**
- Logs encrypted at rest
- Tamper-evident (cryptographic hashing)
- Retained for 1 year minimum
- Access restricted to security team only

**Implementation Checklist:**
- [ ] Audit logging system configured
- [ ] Logs exclude privileged content
- [ ] Log encryption enabled
- [ ] Tamper detection active
- [ ] Access controls on logs enforced

---

## 4. OPERATIONAL PROCEDURES

### 4.1 Employee Access Policy

**CRITICAL RULE: Platform employees NEVER access user content**

**Allowed Activities:**
- Monitor system health (server uptime, disk space)
- Review error logs (sanitized)
- Manage user accounts (create, disable, password reset)
- Generate aggregate statistics (number of users, number of cases)

**Prohibited Activities:**
- Reading recordings or transcripts
- Viewing user case details
- Accessing attorney communications
- Sharing user information internally or externally

**Exception Process:**
If attorney explicitly requests Platform assistance (e.g., technical issue accessing case), Platform may access ONLY with:
1. Written authorization from attorney
2. Specific, limited scope (e.g., "fix recording upload error for Case #12345")
3. Minimum necessary access
4. Logged and reported

**Violation Consequences:**
- First violation: Written warning + retraining
- Second violation: Suspension pending investigation
- Third violation or intentional breach: Immediate termination + legal action

### 4.2 Vendor Management

**Third-Party Vendors (AWS, Twilio, etc.):**

**Required Contract Terms:**
1. **Data Processing Agreement (DPA)**
   - Vendor is data processor, not controller
   - Vendor CANNOT access or use data for own purposes
   - Vendor CANNOT share data with others
   - Vendor CANNOT use data for AI training

2. **Confidentiality Obligations**
   - Vendor agrees to maintain confidentiality
   - Vendor employees sign NDAs
   - Vendor implements appropriate security measures

3. **Attorney-Client Privilege Acknowledgment**
   - Vendor acknowledges data is privileged
   - Vendor agrees to cooperate in privilege protection
   - Vendor will notify Platform of any subpoena/legal demand

4. **Security Requirements**
   - SOC 2 Type II certification required
   - Encryption in transit and at rest
   - Regular security audits
   - Incident notification within 24 hours

**Prohibited Vendors:**
- ❌ Consumer platforms (Google Drive, Dropbox for storage)
- ❌ AI services that train on user data (OpenAI, Claude without DPA)
- ❌ Analytics platforms that access raw data (Google Analytics on content)
- ❌ Vendors with data sharing in Terms of Service

**Approved Vendors (Examples):**
- ✅ AWS with DPA (infrastructure)
- ✅ Twilio with DPA (communications)
- ✅ Stripe (payment processing - no access to legal data)
- ✅ Private Sentry instance (error logging - sanitized)

**Implementation Checklist:**
- [ ] All vendors have signed DPAs
- [ ] Vendor security certifications verified
- [ ] Vendor list documented and approved
- [ ] Vendor access audited quarterly
- [ ] Vendor incident response tested

### 4.3 Subpoena & Legal Demand Response

**If Platform receives a subpoena, court order, or legal demand for user data:**

**IMMEDIATE ACTIONS (Within 24 hours):**

1. **DO NOT COMPLY immediately**
2. **Notify affected attorney** (not user - let attorney handle)
3. **Notify Platform legal counsel**
4. **Preserve evidence** (don't delete, but don't produce)

**Response Process:**

**Step 1: Privilege Assertion**
- Platform asserts attorney-client privilege on behalf of attorney
- Provide privilege log (list of documents withheld, no content)
- Challenge subpoena if overly broad or improper

**Step 2: Attorney Notification**
- Attorney has right to assert privilege
- Attorney decides whether to produce or resist
- Platform follows attorney's instructions

**Step 3: Court Review**
- If parties dispute privilege, court conducts in camera review
- Platform provides materials to court (sealed)
- Court determines privilege

**Step 4: Limited Production**
- Produce ONLY what court orders after privilege review
- Redact privileged portions
- Maintain privilege for remainder

**Example Privilege Log:**

| Document ID | Date | Type | Withheld Basis |
|-------------|------|------|----------------|
| Recording-00123 | 01/15/2026 | Audio recording of ICE encounter | Attorney-client privilege |
| Transcript-00123 | 01/15/2026 | Transcript of recording | Attorney-client privilege, work product |
| Attorney-Note-00123 | 01/15/2026 | Attorney's case notes | Attorney-client privilege, work product |

**Do NOT provide:**
- Content of recordings
- Transcripts
- Attorney communications
- Case strategy

**May provide (if court orders):**
- Metadata (date, time, duration - but NOT content)
- User account information (name, email - if not privileged)
- Platform usage logs (technical, no content)

**Implementation Checklist:**
- [ ] Legal demand response protocol documented
- [ ] Attorney notification list current
- [ ] Privilege log template prepared
- [ ] Legal counsel retained
- [ ] Staff trained on protocol

---

## 5. USER DATA HANDLING

### 5.1 Data Collection

**Collect ONLY what's necessary:**

**Essential Data:**
- User profile (name, email, phone, location, immigration status)
- Recordings and photos from encounters
- Transcripts (auto-generated)
- User-attorney communications
- Case status and notes

**Prohibited Data Collection:**
- Social Security Numbers (unless absolutely necessary for case)
- Financial information (beyond payment processing)
- Browsing history or app usage beyond functional analytics
- Location tracking when app not in use
- Contacts or phone data beyond emergency contacts

### 5.2 Data Minimization

**Automatic Deletion:**
- Temporary files deleted after 24 hours
- Processing logs deleted after 30 days
- Failed uploads deleted immediately
- Draft communications deleted after sending

**User Control:**
- User can delete recordings anytime
- User can delete entire account
- User can export all data (privilege warning displayed)

### 5.3 Data Sharing

**PROHIBITED - Never share user data with:**
- ❌ Other users (even family members without explicit consent)
- ❌ Marketing partners
- ❌ Analytics companies
- ❌ Research institutions
- ❌ Government (except valid legal process after privilege review)
- ❌ AI training datasets

**ALLOWED - May share data only with:**
- ✅ Matched attorney (assigned case)
- ✅ User's emergency contacts (if user configured)
- ✅ User's designated family member (with explicit consent)
- ✅ Court (after privilege determination)

**Sharing Procedures:**
- All sharing logged
- User notification (except where legally prohibited)
- Minimum necessary data
- Secure transmission only

---

## 6. ATTORNEY ACCESS CONTROLS

### 6.1 Attorney Onboarding Security

**Before attorney gets access:**

1. **Verification**
   - Bar license verification
   - Malpractice insurance verification
   - Background check
   - Reference check

2. **Training (MANDATORY)**
   - Privilege protection procedures
   - Platform security features
   - Confidentiality obligations
   - Incident reporting

3. **Agreement Execution**
   - Attorney Partnership Agreement signed
   - Confidentiality addendum signed
   - Acknowledgment of privilege responsibilities

4. **Technical Setup**
   - Two-factor authentication (2FA) enabled
   - Strong password requirements
   - Device encryption verified
   - Secure email configured

**Implementation Checklist:**
- [ ] Attorney verification process documented
- [ ] Training module created
- [ ] Agreement templates finalized
- [ ] 2FA enforcement enabled
- [ ] Attorney portal security tested

### 6.2 Attorney Portal Security

**Access Requirements:**
- 2FA required (TOTP app or hardware key, NOT SMS)
- Password: Minimum 12 characters, complexity requirements
- Session timeout: 30 minutes of inactivity
- Device recognition (new device requires verification)
- IP address logging

**Case Access:**
- Attorney sees ONLY assigned cases
- Auto-logout after session
- Cannot download case materials to unsecured devices
- Watermarking on documents (attorney name, date, "Confidential")

**Prohibited Actions:**
- Sharing login credentials
- Accessing from public computers
- Downloading to personal devices (unless encrypted)
- Sharing case materials with non-privileged parties

### 6.3 Attorney Offboarding

**When attorney leaves network:**

**Immediate Actions:**
1. Disable portal access
2. Revoke API keys
3. Remove from attorney matching pool
4. Notify active clients

**Data Transition:**
1. Attorney retains access to active case materials for 90 days
2. Attorney downloads needed materials securely
3. After 90 days, attorney access fully revoked
4. Case materials archived (encrypted)

**Final Steps:**
1. Exit interview
2. Confirmation of no remaining privileged data on personal devices
3. Reminder of continuing confidentiality obligations
4. Certificate of data deletion (if applicable)

---

## 7. INCIDENT RESPONSE

### 7.1 Security Incident Definition

**Security incident includes:**
- Unauthorized access to privileged data
- Data breach or leak
- Loss of device containing user data
- Suspected hacking or intrusion
- Accidental disclosure of privileged information
- Vendor security incident affecting our data
- Employee violation of protocol

### 7.2 Incident Response Team

**Team Members:**
- Security Lead (incident commander)
- CTO (technical response)
- General Counsel (legal analysis)
- CEO (external communications)
- Affected attorney (privilege holder)

### 7.3 Incident Response Procedure

**Phase 1: Detection & Containment (0-2 hours)**

1. **Detect incident**
   - Automated alerts
   - Employee report
   - Vendor notification
   - Attorney report

2. **Immediate containment**
   - Isolate affected systems
   - Disable compromised accounts
   - Stop data flow if ongoing
   - Preserve evidence

3. **Assess scope**
   - What data affected?
   - How many users?
   - Which attorneys?
   - Privilege implications?

**Phase 2: Investigation (2-24 hours)**

1. **Root cause analysis**
   - How did incident occur?
   - Technical vs. human error?
   - Vendor involved?
   - Systemic issue?

2. **Impact assessment**
   - Was privileged data accessed/disclosed?
   - To whom was it disclosed?
   - Can privilege be salvaged?
   - Legal exposure?

3. **Evidence collection**
   - System logs
   - Access records
   - Employee interviews
   - Vendor communications

**Phase 3: Notification (24-72 hours)**

1. **Attorney notification (PRIORITY)**
   - Notify affected attorneys immediately
   - Attorneys notify affected clients
   - Attorney decides further action

2. **Regulatory notification**
   - State Attorney General (if required by state breach law)
   - Bar disciplinary authorities (if attorney ethics violation)
   - Law enforcement (if criminal activity)

3. **User notification**
   - Through attorney (preferred)
   - Direct (if attorney unavailable)
   - Clear, non-technical language
   - Remediation steps offered

**Phase 4: Remediation (72 hours - 30 days)**

1. **Immediate fixes**
   - Patch vulnerabilities
   - Reset compromised credentials
   - Update security controls
   - Retrain staff

2. **Long-term improvements**
   - System architecture changes
   - Policy updates
   - Additional security layers
   - Enhanced monitoring

3. **Privilege repair (if possible)**
   - Claw back disclosed information
   - Seek protective orders
   - Document mitigation efforts
   - Consult privilege counsel

**Phase 5: Review & Lessons Learned (30 days)**

1. **Post-incident review**
   - What went wrong?
   - What went right?
   - How to prevent recurrence?

2. **Protocol updates**
   - Revise procedures
   - Update training
   - Enhance controls

3. **Board/stakeholder report**
   - Incident summary
   - Response effectiveness
   - Improvement plan

### 7.4 Incident Severity Levels

| Level | Definition | Examples | Response Time |
|-------|------------|----------|---------------|
| **Critical** | Privilege waived or imminent danger | Privileged data publicly disclosed; active hack | Immediate (minutes) |
| **High** | Significant risk to privilege | Employee accessed 10+ case files; vendor breach | Within 2 hours |
| **Medium** | Potential privilege risk, contained | Single case accessed by wrong attorney; minor data leak | Within 24 hours |
| **Low** | Technical issue, no privilege impact | System outage; failed login attempts | Within 1 week |

**Implementation Checklist:**
- [ ] Incident response plan documented
- [ ] Response team identified and trained
- [ ] Emergency contact list current
- [ ] Incident simulation/tabletop exercise conducted
- [ ] Incident reporting system implemented

---

## 8. COMPLIANCE & AUDITING

### 8.1 Regular Audits

**Quarterly Security Audits:**
- Review access logs
- Test encryption
- Verify backups
- Check vendor compliance
- Employee training status

**Annual Penetration Testing:**
- Hire external security firm
- Test for vulnerabilities
- Attempt privilege breach
- Document findings
- Remediate issues

**Annual Legal Compliance Review:**
- Review with privilege counsel
- Update Terms of Service
- Verify attorney agreements
- Check regulatory changes
- Update protocols

### 8.2 Compliance Checklist

**Monthly:**
- [ ] Review access logs
- [ ] Verify encryption status
- [ ] Check vendor security
- [ ] Update threat intelligence

**Quarterly:**
- [ ] Security audit
- [ ] Policy review
- [ ] Training completion check
- [ ] Incident review

**Annually:**
- [ ] Penetration test
- [ ] Legal compliance review
- [ ] Attorney agreement renewal
- [ ] Platform security certification (SOC 2)

### 8.3 Documentation Requirements

**Required Documentation:**
- This protocol (updated annually)
- Incident response plan
- Vendor DPAs
- Attorney agreements
- Training records
- Audit reports
- Incident logs

**Retention:**
- 7 years minimum
- Encrypted storage
- Access restricted to legal/security team

---

## 9. TRAINING REQUIREMENTS

### 9.1 Employee Training

**All Employees (Onboarding + Annual):**
- Privilege protection basics
- Confidentiality obligations
- Data handling procedures
- Incident reporting
- What NOT to do

**Technical Team (Quarterly):**
- Security best practices
- Encryption implementation
- Secure coding
- Threat detection

**Support Team (Quarterly):**
- Handling user inquiries without accessing content
- Escalation procedures
- Privacy preservation

**Management (Bi-annual):**
- Legal obligations
- Risk management
- Incident command
- Vendor oversight

### 9.2 Attorney Training

**Onboarding (Required before access):**
- Platform security features
- Privilege preservation
- Client confidentiality
- Secure communications
- Incident reporting

**Annual Refresher:**
- Protocol updates
- Threat landscape
- Best practices
- Case studies

**Certification:**
- Attorneys must pass quiz (90% minimum)
- Certificate of completion
- Renewal annually

### 9.3 Training Records

**Documentation:**
- Who trained
- When trained
- Topics covered
- Assessment results
- Certification status

**Tracking:**
- Training management system
- Automated reminders
- Compliance dashboard
- Reports to management

---

## 10. APPENDICES

### Appendix A: Glossary

**Attorney-Client Privilege:** Legal protection for confidential communications between attorney and client made for purpose of obtaining legal advice.

**Zero-Knowledge Architecture:** System design where service provider cannot access user data even though it's stored on their servers.

**End-to-End Encryption (E2EE):** Encryption where only sender and intended recipient can decrypt; intermediaries cannot.

**Work Product Doctrine:** Legal protection for materials prepared in anticipation of litigation.

**Data Processing Agreement (DPA):** Contract requiring vendor to process data only as instructed, maintain confidentiality.

**Privilege Log:** List of documents withheld from production based on privilege claim.

### Appendix B: Contact Information

**Security Incident Hotline:** 1-800-XXX-XXXX (24/7)

**Security Team Email:** security@whitepanther.org

**Legal Counsel:** [Name, Firm, Contact]

**Privilege Counsel:** [Name, Firm, Contact]

**CTO:** [Name, Email, Phone]

**General Counsel:** [Name, Email, Phone]

### Appendix C: Technical Specifications

**Encryption:**
- Algorithm: AES-256-GCM
- Key Size: 256 bits
- Transport: TLS 1.3
- Key Management: AWS KMS

**Access Control:**
- Authentication: OAuth 2.0 + JWT
- 2FA: TOTP (RFC 6238)
- Session Management: 30-minute timeout
- Password Policy: 12+ chars, complexity required

**Audit Logging:**
- Format: JSON
- Storage: Elasticsearch
- Retention: 1 year
- Access: Security team only

### Appendix D: Incident Report Template

```
SECURITY INCIDENT REPORT

Incident ID: _______________
Date/Time Detected: _______________
Reported By: _______________
Severity Level: [ ] Critical [ ] High [ ] Medium [ ] Low

INCIDENT DESCRIPTION:
[What happened?]

AFFECTED SYSTEMS/DATA:
[What systems/data were affected?]

PRIVILEGE IMPLICATIONS:
[ ] Privileged data disclosed
[ ] Privileged data accessed by unauthorized party
[ ] No privilege impact

AFFECTED USERS/ATTORNEYS:
[List of affected parties]

CONTAINMENT ACTIONS TAKEN:
[What was done to stop/contain incident?]

INVESTIGATION FINDINGS:
[Root cause, how it occurred]

REMEDIATION PLAN:
[Steps to fix and prevent recurrence]

NOTIFICATIONS:
[ ] Attorneys notified
[ ] Users notified
[ ] Regulators notified
[ ] Law enforcement notified

PREPARED BY: _______________
DATE: _______________
REVIEWED BY: _______________ (General Counsel)
```

### Appendix E: Privilege Protection Checklist for Developers

**Before deploying any code:**

- [ ] No logging of privileged content
- [ ] Encryption verified (in transit + at rest)
- [ ] Access controls tested
- [ ] No data sharing with third parties
- [ ] Sensitive data sanitized in error messages
- [ ] Debug logging disabled in production
- [ ] Test data only in non-production
- [ ] Code review completed (security focus)
- [ ] Threat model updated
- [ ] Documentation updated

---

## DOCUMENT CONTROL

**Version History:**

| Version | Date | Changes | Approved By |
|---------|------|---------|-------------|
| 1.0 | January 2026 | Initial version | [Name] |

**Review Schedule:**
- **Next Review:** July 2026
- **Review Frequency:** Semi-annual
- **Responsible Party:** General Counsel + CTO

**Distribution:**
- All employees (required reading)
- All attorneys (required reading)
- Board of Directors
- Legal counsel
- Key vendors

**Acknowledgment Required:**
All employees and attorneys must sign acknowledgment of receipt and understanding of this protocol.

---

**CONFIDENTIAL - ATTORNEY WORK PRODUCT**
**DO NOT DISTRIBUTE OUTSIDE ORGANIZATION**

