# WHITE PANTHER APP
## DETAILED INCIDENT RESPONSE PLAYBOOK
### Comprehensive Security & Emergency Response Protocols

**Version 1.0 | January 2026**  
**Classification: CONFIDENTIAL - Internal Use Only**

---

## QUICK REFERENCE GUIDE

### EMERGENCY CONTACTS (24/7)

| Role | Primary | Backup | Phone |
|------|---------|--------|-------|
| **Incident Commander** | CTO | CEO | [On-call rotation] |
| **Privilege Attorney** | [Firm name] | [Backup counsel] | [Emergency line] |
| **Legal Counsel** | General Counsel | External counsel | [Phone] |
| **Security Lead** | Security Engineer | Senior Dev | [Phone] |
| **PR/Communications** | Comms Director | CEO | [Phone] |

### SEVERITY LEVELS & RESPONSE TIMES

- **P0 (CRITICAL)**: 15-minute response - Privilege breach, platform down, active attack
- **P1 (HIGH)**: 1-hour response - Security incident, partial outage
- **P2 (MEDIUM)**: 4-hour response - Contained incident, subset affected
- **P3 (LOW)**: 24-hour response - Minor issue, no immediate risk

### INCIDENT DECLARATION

**Slack:** Post in #incidents channel: `@incident P0 [description]`  
**Phone:** Call Incident Commander: [Number]  
**Email:** incidents@whitepanther.org

---

## TABLE OF CONTENTS

**PART 1: Framework (pp. 1-5)**
- Classification & Response Team
- Communication Protocols

**PART 2: Playbooks (pp. 6-25)**
- Data Breach
- Privilege Compromise  
- Platform Outage
- Legal Demands
- User Safety Emergency
- Insider Threat

**PART 3: Procedures (pp. 26-30)**
- Detection, Investigation, Recovery
- Post-Incident Review

**PART 4: Appendices (pp. 31-40)**
- Templates, Contacts, Logs

---

## PART 1: INCIDENT RESPONSE FRAMEWORK

### INCIDENT CLASSIFICATION

**P0 - CRITICAL (15-minute response)**

**Examples:**
- Unauthorized access to privileged attorney-client recordings
- Complete platform outage (all users unable to access)
- Active data breach with privileged content exposed
- Law enforcement seizure of servers
- Credible threat to user safety due to platform compromise
- Mass deletion of user data

**Actions:**
- Incident Commander mobilizes immediately
- All hands on deck
- War room opened (Zoom)
- CEO/Board notified within 1 hour
- External counsel engaged
- 30-minute status updates

---

**P1 - HIGH (1-hour response)**

**Examples:**
- Attempted unauthorized access (blocked)
- Partial platform outage (>20% users affected)
- Vulnerability discovered that could lead to privilege breach
- Subpoena received for user data
- DDoS attack degrading service
- Individual user safety concern

**Actions:**
- Incident Commander assembles core team
- War room opened
- Affected parties notified within 4 hours
- Hourly status updates
- CEO briefed

---

**P2 - MEDIUM (4-hour response)**

**Examples:**
- Third-party vendor security incident (contained)
- Minor service degradation (<20% users)
- Bug exposing metadata (not privileged content)
- Suspicious activity (not confirmed as attack)
- Failed penetration test finding

**Actions:**
- Response team investigates
- Slack communication
- Daily updates until resolved
- Post-incident review

---

**P3 - LOW (24-hour response)**

**Examples:**
- Multiple failed login attempts
- Minor bug affecting individual users
- Expired SSL certificate
- Non-critical third-party service down

**Actions:**
- Assigned to on-call engineer
- Slack updates
- Resolution tracked in ticketing system

---

### RESPONSE TEAM ROLES

**INCIDENT COMMANDER (IC)**

**Primary:** CTO  
**Backup:** CEO, Operations Manager

**Responsibilities:**
✓ Declare incident and severity level  
✓ Assemble response team  
✓ Make critical decisions  
✓ Coordinate all response activities  
✓ Approve external communications  
✓ Declare incident resolved  

**Authority:**
- Can order system shutdown
- Can authorize emergency spending
- Can override normal processes
- Final decision on all incident matters

---

**TECHNICAL LEAD**

**Primary:** Security Engineer  
**Backup:** Senior Backend Engineer

**Responsibilities:**
✓ Lead technical investigation  
✓ Implement containment measures  
✓ Coordinate system recovery  
✓ Preserve forensic evidence  
✓ Conduct root cause analysis  

---

**LEGAL COUNSEL**

**Primary:** Privilege Attorney (external)  
**Backup:** General Counsel

**Responsibilities:**
✓ Assess legal implications  
✓ Protect attorney-client privilege  
✓ Advise on notification requirements  
✓ Interface with law enforcement  
✓ Litigation strategy  

---

**COMMUNICATIONS LEAD**

**Primary:** Communications Director  
**Backup:** Executive Director

**Responsibilities:**
✓ Draft user/attorney notifications  
✓ Manage media inquiries  
✓ Update status page  
✓ Internal communications  
✓ Stakeholder updates  

---

**SUPPORT COORDINATOR**

**Primary:** Support Manager  
**Backup:** Community Engagement Director

**Responsibilities:**
✓ Handle user inquiries  
✓ Create support FAQs  
✓ Monitor support channels  
✓ Escalate critical issues  
✓ Track user impact  

---

## PART 2: INCIDENT PLAYBOOKS

### PLAYBOOK 1: DATA BREACH

**Definition:** Unauthorized access to user data, recordings, or attorney-client communications

**Severity:** P0 if privileged content, P1 if PII only

---

#### PHASE 1: IMMEDIATE RESPONSE (0-30 min)

**Actions:**

1. **Declare Incident**
   - IC declares severity
   - Opens #incident-[number] Slack channel
   - Opens Zoom war room (P0/P1)

2. **Assemble Team**
   - Technical Lead
   - Legal Counsel
   - Communications Lead

3. **Preserve Evidence**
   ```
   # Immediate commands
   - Snapshot all logs
   - Image affected systems
   - Freeze database backups
   - Document everything
   ```

4. **Stop the Bleeding**
   - Revoke all active sessions
   - Disable compromised accounts
   - Block attacker IPs (if known)
   - Enable enhanced logging

---

#### PHASE 2: ASSESSMENT (30 min - 2 hours)

**Critical Questions:**

**1. What data was accessed?**

Check these locations:
- [ ] User database (PII)
- [ ] S3 buckets (encrypted recordings)
- [ ] Application logs
- [ ] Database backups
- [ ] Attorney portal data
- [ ] Payment information

**Privileged Content = P0 ESCALATION**

**2. How many affected?**
- Query access logs
- Identify affected user IDs
- Generate affected attorney list
- Determine geographic scope

**3. How did breach occur?**
- [ ] SQL injection?
- [ ] Stolen credentials?
- [ ] Insider threat?
- [ ] API vulnerability?
- [ ] Third-party compromise?
- [ ] Physical access?

**4. When did it start?**
- Review logs for initial access
- Determine dwell time
- Identify all actions taken

**5. Is threat contained?**
- [ ] Attacker evicted?
- [ ] Backdoors removed?
- [ ] Vulnerability patched?

---

#### PHASE 3: CONTAINMENT (2-6 hours)

**Technical Containment:**

```bash
# Revoke all sessions
./scripts/revoke_all_sessions.sh

# Reset all passwords
./scripts/mass_password_reset.sh

# Rotate all secrets
./scripts/rotate_secrets.sh --all

# Block suspicious IPs
./scripts/firewall_block.sh [IP_LIST]

# Isolate affected systems
./scripts/network_isolate.sh [SYSTEMS]
```

**If Privileged Content Accessed:**

**IMMEDIATE ACTIONS:**

1. **Call Privilege Attorney** (within 30 min)
   - Phone: [Emergency line]
   - Explain situation
   - Get immediate guidance

2. **Notify Affected Attorneys** (within 1 hour)
   - Phone call (don't email)
   - Explain: "Potential privilege compromise"
   - Provide: What happened, what exposed, next steps
   - Document: Time of call, attorney response

3. **Notify Affected Users** (through attorneys)
   - Attorneys contact their clients
   - We don't contact users directly (attorney-client relationship)

4. **Assert Privilege**
   - Send demand letter to attacker (if identified)
   - Assert attorney-client privilege over all accessed materials
   - Threaten litigation for privilege violation
   - Notify law enforcement

5. **Insurance Notification**
   - Call cyber insurance carrier within 6 hours
   - Provide preliminary details
   - Engage forensics firm (may be required)

---

#### PHASE 4: ERADICATION (6-24 hours)

**Root Cause Analysis:**

Document in incident log:
- Exact vulnerability or attack vector
- How long vulnerability existed
- Whether other systems vulnerable
- Full timeline of attacker actions

**Remediation Steps:**

1. **Patch Vulnerability**
   - [ ] Code fix deployed
   - [ ] Security review of fix
   - [ ] Verification testing

2. **Remove Attacker Access**
   - [ ] All backdoors removed
   - [ ] Malware cleaned
   - [ ] Persistence mechanisms eliminated
   - [ ] Verified with security scan

3. **Strengthen Defenses**
   - [ ] Additional monitoring deployed
   - [ ] Security controls enhanced
   - [ ] Access controls tightened
   - [ ] Logging improved

**Forensics:**

Engage external forensics firm (required for P0):
- [ ] System imaging complete
- [ ] Log analysis
- [ ] Malware analysis
- [ ] Attribution attempt
- [ ] Expert report for potential litigation

---

#### PHASE 5: RECOVERY (24-72 hours)

**System Restoration:**

1. **Verify Clean State**
   ```bash
   # Security scan
   ./scripts/security_scan.sh --full
   
   # Integrity check
   ./scripts/verify_integrity.sh
   
   # Vulnerability scan
   nmap -sV --script vuln [SYSTEMS]
   ```

2. **Restore Service**
   - [ ] Gradual rollout (10% → 50% → 100%)
   - [ ] Monitor closely for issues
   - [ ] Keep enhanced logging enabled
   - [ ] War room remains active

3. **User Communication**
   
   **If Notification Required:**
   
   Send within 72 hours:
   
   ```
   Subject: Important Security Notice
   
   Dear White Panther User,
   
   We are writing to inform you of a security incident that occurred
   on [DATE]. We take this matter very seriously and want you to have
   the facts.
   
   WHAT HAPPENED:
   [Clear, factual description without jargon]
   
   WHAT INFORMATION WAS INVOLVED:
   [Specific data types - be transparent]
   
   WHAT WE DID IMMEDIATELY:
   - Secured our systems within [X] hours
   - Eliminated the vulnerability
   - Engaged cybersecurity experts
   - Notified law enforcement
   
   WHAT WE'RE DOING GOING FORWARD:
   - Enhanced security monitoring
   - Additional protections implemented
   - Ongoing investigation
   
   WHAT YOU SHOULD DO:
   1. Change your password immediately: [LINK]
   2. Enable two-factor authentication: [LINK]
   3. Review your account activity
   4. Contact us with questions: security@whitepanther.org
   
   We deeply regret this incident. Your trust is our top priority,
   and we are committed to earning it back.
   
   Sincerely,
   [CEO Name]
   ```

4. **Regulatory Compliance**

   **State Breach Notification Laws:**
   - [ ] Identify all states with affected residents
   - [ ] Notify Attorneys General (if >500/state)
   - [ ] Mail letters to affected individuals
   - [ ] Submit online forms where required

   **Timeline:**
   - Most states: Within 30-45 days
   - California: "Without unreasonable delay"
   - NY: "Without unreasonable delay"

---

#### PHASE 6: POST-INCIDENT (1-4 weeks)

**Week 1: Initial Review**

Hold post-incident meeting within 5 days:

**Agenda:**
1. Timeline reconstruction
2. What went well
3. What went wrong
4. What was surprising
5. Action items

**Attendees:**
- All response team members
- CEO
- Board representative (for P0)

**Deliverable:**
Post-incident report (template in Appendix)

---

**Week 2-4: Improvements**

Implement action items:
- [ ] Security enhancements
- [ ] Process improvements
- [ ] Training conducted
- [ ] Playbook updates
- [ ] Third-party audit (for P0)

**Final Report:**
- Distribute to Board
- Share with insurance
- File with regulators (if required)
- Lessons learned document

---

### PLAYBOOK 2: ATTORNEY-CLIENT PRIVILEGE COMPROMISE

**THIS IS OUR HIGHEST PRIORITY INCIDENT TYPE**

**Definition:** Any scenario where attorney-client privileged materials are at risk of disclosure to unauthorized parties

**Severity:** ALWAYS P0

---

#### PRIVILEGE THREAT SCENARIOS

**Scenario A: Subpoena/Warrant for User Recordings**

**Immediate Response (within 1 hour):**

1. **DO NOT COMPLY without attorney authorization**

2. **Call Privilege Attorney immediately**
   - Phone: [Emergency line]
   - Explain: What was requested, by whom, timeframe
   - Get immediate instructions

3. **Notify Affected Attorney**
   - Phone call within 30 minutes
   - Explain situation fully
   - The attorney is the privilege holder—they decide

4. **Provide Privilege Log Only**
   - List documents/recordings without content
   - Assert attorney-client privilege
   - Do NOT produce actual materials

**Sample Privilege Assertion Letter:**

```
[Date]

[Requesting Party]
[Address]

Re: Response to [Subpoena/Warrant] - Assertion of Attorney-Client Privilege

Dear [Name]:

We are in receipt of your [subpoena/warrant] dated [DATE] requesting 
[DESCRIPTION]. We write to inform you that the requested materials 
are protected by the attorney-client privilege and work product doctrine.

White Panther operates as an agent of licensed attorneys who provide 
legal representation to clients. All recordings, transcripts, and 
communications on our platform are made at the direction of attorneys 
for the purpose of legal representation. As such, they are protected 
by attorney-client privilege from the moment of creation.

Pursuant to [STATE] law, we assert attorney-client privilege over all 
requested materials and decline to produce them. Attached is a privilege 
log identifying the materials without waiving privilege.

We are prepared to litigate this matter if necessary to protect our 
clients' constitutional right to counsel.

Please contact our counsel with any questions:
[Privilege Attorney Name]
[Contact Information]

Sincerely,
[Your Name]
White Panther, Inc.
```

5. **If Court Orders Production:**
   - Seek protective order
   - Narrow scope as much as possible
   - Require in camera review
   - File motion to quash if appropriate
   - Appeal if necessary

**We will defend privilege to the Supreme Court if required.**

---

**Scenario B: Accidental Disclosure by Staff**

**Example:** Staff member accidentally emails privileged recording to wrong person

**Immediate Actions (within 15 minutes):**

1. **Attempt to Recall**
   - Email recall (if same system)
   - Contact recipient immediately
   - Request deletion and confirmation

2. **Notify Legal Counsel**
   - Phone call, not email
   - Full facts

3. **Notify Affected Attorney**
   - Within 30 minutes
   - Explain what happened
   - Get instructions

4. **Document**
   - Who sent
   - What was disclosed
   - To whom
   - When discovered
   - Actions taken

5. **Assess Privilege Waiver**
   - Was it inadvertent?
   - Was it reasonable precaution?
   - Did we promptly remedy?
   - Under FRE 502(b), may not be waiver if:
     * Disclosure was inadvertent
     * Holder took reasonable steps to prevent
     * Holder promptly took steps to rectify

6. **Send Clawback Letter**

```
URGENT - ATTORNEY-CLIENT PRIVILEGED MATERIAL

Dear [Recipient],

You were inadvertently provided with attorney-client privileged 
material belonging to White Panther, Inc. and our client.

This disclosure was inadvertent and does not constitute a waiver 
of privilege. Under FRE 502(b) and [STATE] law, we hereby assert 
attorney-client privilege.

You are REQUIRED to:
1. Delete all copies immediately
2. Do not review, copy, or distribute
3. Confirm deletion in writing within 24 hours
4. Return any physical materials

Failure to comply may result in legal action.

[Attorney Name]
[Contact]
```

---

**Scenario C: Data Breach Exposing Privileged Content**

**See Data Breach Playbook + these additional steps:**

**Additional P0 Requirements:**

1. **Privilege Assertion Against Attacker**
   - Send cease and desist
   - Demand deletion/return
   - Threaten criminal charges
   - Threaten civil suit for privilege violation

2. **Law Enforcement Notification**
   - File criminal complaint
   - Provide evidence of violation
   - Request seizure of devices
   - Cooperate with investigation

3. **Court Action if Needed**
   - Emergency TRO to prevent dissemination
   - Preliminary injunction
   - Permanent injunction
   - Damages lawsuit

4. **Affected Client Notification**
   - Attorneys contact their clients (not us)
   - Explain: privilege may be compromised
   - Advise: potential impact on their case
   - Discuss: litigation options

**We treat privilege breaches as existential threats to our mission.**

---

### PLAYBOOK 3: PLATFORM OUTAGE / DDoS

**Definition:** Service unavailable to users due to technical failure or attack

**Severity:**
- P0: Complete outage (100% users unable to access)
- P1: Major outage (>20% users affected)
- P2: Partial outage (<20% users affected)

---

#### DETECTION

**How We Know:**
- Automated monitoring alerts (Datadog, PagerDuty)
- User reports (support tickets, social media)
- Health check failures
- Error rate spikes

**Alert Triggers:**
- 5xx error rate >5%
- API response time >3 seconds
- Failed health checks >3 consecutive
- User complaints >10 in 10 minutes

---

#### IMMEDIATE RESPONSE (0-15 minutes)

1. **Declare Incident**
   ```
   @incident P0 Platform Outage
   Users unable to access app
   Started: ~10 minutes ago
   IC: [CTO Name]
   ```

2. **Open War Room**
   - All engineers join immediately
   - Status page updated: "Investigating"

3. **Initial Triage**
   ```bash
   # Check basics
   curl https://api.whitepanther.org/health
   
   # Database
   psql -c "SELECT 1;"
   
   # S3
   aws s3 ls
   
   # Load balancer
   aws elbv2 describe-target-health
   ```

4. **Is this a DDoS?**
   - Traffic patterns unusual?
   - Cloudflare under attack?
   - Similar source IPs?

---

#### DDoS RESPONSE (If Applicable)

**Indicators:**
- Traffic spike 10x+ normal
- Requests from similar IPs
- Request patterns (same endpoints)
- Geographic anomalies

**Mitigation:**

1. **Enable Cloudflare "Under Attack" Mode**
   ```
   - Login to Cloudflare
   - Security > Settings
   - Security Level: "Under Attack"
   ```

2. **Block Attack Patterns**
   ```
   # Block by country (if attack sourced from one country)
   # Block by user agent
   # Block by request pattern
   # Enable rate limiting
   ```

3. **Scale Up Infrastructure**
   ```
   # Auto-scaling should handle, but manually if needed
   aws autoscaling set-desired-capacity --auto-scaling-group-name [NAME] --desired-capacity 20
   ```

4. **Contact Cloudflare**
   - Enterprise support line
   - Request additional mitigation

---

#### OUTAGE TROUBLESHOOTING (Not DDoS)

**Common Causes & Fixes:**

**1. Database Issues**
```bash
# Check connections
SELECT count(*) FROM pg_stat_activity;

# Check slow queries
SELECT * FROM pg_stat_statements ORDER BY total_time DESC LIMIT 10;

# If maxed connections
# Kill idle connections or scale up database
```

**2. Code Deployment Gone Wrong**
```bash
# Rollback immediately
kubectl rollout undo deployment/white-panther-api

# Or deploy previous version
./deploy.sh --version v1.2.3
```

**3. AWS Service Outage**
```bash
# Check AWS status
curl https://status.aws.amazon.com/

# Failover to backup region if configured
./failover.sh --region us-west-2
```

**4. Certificate Expiration**
```bash
# Check cert
echo | openssl s_client -connect api.whitepanther.org:443 | openssl x509 -noout -dates

# Renew via certbot
certbot renew --force-renewal
```

**5. S3 Bucket Issues**
```bash
# Check bucket access
aws s3 ls s3://white-panther-recordings/

# Check bucket policy
aws s3api get-bucket-policy --bucket white-panther-recordings
```

---

#### RECOVERY

**Gradual Rollout:**

Don't restore all at once—risk re-breaking:

```bash
# 10% traffic
./traffic.sh --percent 10
# Monitor for 10 minutes

# 50% traffic
./traffic.sh --percent 50
# Monitor for 10 minutes

# 100% traffic
./traffic.sh --percent 100
```

**Status Page Updates:**

- "Identified" - We know what's wrong
- "Monitoring" - Fix deployed, watching
- "Resolved" - All clear

---

#### COMMUNICATION

**Internal:**
- Updates in #incident channel every 15 min (P0) or 30 min (P1)

**External:**

**Status Page:**
```
🔴 INVESTIGATING
We are currently investigating an issue affecting platform availability.
Updates every 15 minutes.
Last updated: [TIME]

🟡 IDENTIFIED
We have identified the issue and are implementing a fix.
Estimated resolution: [TIME]
Last updated: [TIME]

🟢 RESOLVED
All systems operational.
Root cause: [BRIEF EXPLANATION]
Last updated: [TIME]
```

**Email/In-App (if >30 min outage):**
```
Subject: Service Restored - White Panther Platform

We want to let you know that the platform issue has been resolved.

What happened: [Brief explanation]
Impact: [How many users, for how long]
What we did: [How we fixed it]

We apologize for any inconvenience. If you experienced any issues
during this time, please contact support@whitepanther.org.
```

---

### PLAYBOOK 4: USER SAFETY EMERGENCY

**Definition:** Credible threat to a user's physical safety related to their use of White Panther

**Severity:** P0

---

#### SCENARIOS

**A. User reports they're being targeted for using the app**

**Example:** User detained, says ICE knew about app, found evidence of account access

**B. Data breach leads to ICE/police targeting**

**Example:** Breach exposed user locations/immigration status, users subsequently detained

**C. Attorney reports client in imminent danger**

**Example:** Attorney gets call from client during encounter, client in custody

---

#### RESPONSE PROTOCOL

**Immediate Actions (within 15 minutes):**

1. **Assess Credibility**
   - Is this a real threat?
   - What's the evidence?
   - How imminent?

2. **If Credible:**
   
   **Alert Incident Commander**
   ```
   @incident P0 User Safety Emergency
   [Brief description]
   IC: [Name]
   ```

3. **Gather Facts**
   - User's name (real name, not just username)
   - Location
   - What happened
   - Current status (detained? at home? in hiding?)
   - Who is threatening them
   - What do they need

4. **Activate Legal Support**
   - If attorney network member is involved, they take lead
   - If no attorney involved yet, emergency referral
   - Legal counsel assesses liability

5. **User Assistance**

   **If User in Detention:**
   - Get attorney to detention facility ASAP
   - File habeas corpus if appropriate
   - Bond hearing representation
   - Coordinate with bail fund partners

   **If User in Hiding:**
   - Connect to sanctuary resources
   - Legal consultation on options
   - Safety planning

   **If User Facing Retaliation:**
   - Document everything
   - Legal options (restraining order, civil rights claim)
   - Law enforcement notification (if appropriate)

6. **Platform Security Assessment**
   - Was this due to platform compromise?
   - Are other users at risk?
   - Do we need to take platform offline?

7. **Communication**
   - DO NOT publicly discuss individual user situations
   - Coordinate with user's attorney
   - Internal team only (strict confidentiality)

---

#### IF MULTIPLE USERS AT RISK (Mass targeting scenario)

**Emergency Actions:**

1. **Alert All Users at Risk**
   - In-app alert
   - Email
   - SMS (if available)
   - Push notification

   ```
   URGENT SECURITY ALERT
   
   We have reason to believe that [THREAT DESCRIPTION].
   
   If you are in [LOCATION/SITUATION], take these steps immediately:
   
   1. [SAFETY INSTRUCTION]
   2. [SAFETY INSTRUCTION]
   3. Contact our emergency line: [NUMBER]
   
   Do NOT ignore this alert.
   ```

2. **Mobilize Attorney Network**
   - Mass email to all attorneys
   - Emergency hotline setup
   - Coordinate response

3. **Partner Coordination**
   - Alert community partners
   - Coordinate sanctuary space if needed
   - Coordinate with bail funds

4. **Media Strategy**
   - Public statement (if appropriate)
   - Media advocacy to stop targeting
   - Call out bad actors

5. **Legal Action**
   - Emergency TRO against government agency (if appropriate)
   - Civil rights lawsuit
   - Coordinate with ACLU, other orgs

---

### PLAYBOOK 5: INSIDER THREAT

**Definition:** Current or former employee/contractor misuses access

**Severity:** P0 if data accessed, P1 if attempted

---

#### DETECTION

**Red Flags:**
- Unusual data access patterns
- Downloading large amounts of data
- Accessing data unrelated to job
- After-hours access
- Use of unauthorized tools
- Access after termination

**Automated Alerts:**
- Database queries >1000 records
- S3 downloads >100MB
- Access from unusual location
- Access outside normal hours
- Failed permission attempts >5

---

#### RESPONSE (Suspected Insider)

**DO:**
✓ Investigate quietly
✓ Preserve evidence
✓ Consult with legal counsel before confronting
✓ Document everything

**DON'T:**
❌ Confront immediately (gives time to destroy evidence)
❌ Revoke access before evidence preserved (alerts them)
❌ Discuss with other staff (leaks)

---

**Investigation Steps:**

1. **Preserve Evidence**
   ```bash
   # Snapshot all logs
   # Image employee's laptop (if company-owned)
   # Preserve email/Slack
   # Don't alert employee
   ```

2. **Analyze Activity**
   - What data was accessed?
   - When (pattern)?
   - From where (IP addresses)?
   - Downloaded/exported?
   - Sent anywhere?

3. **Assess Damage**
   - What's the worst case?
   - How many users affected?
   - Was privileged content accessed?

4. **Legal Consultation**
   - Grounds for termination?
   - Criminal referral?
   - Civil lawsuit?

5. **If Confirmed:**

   **Immediate:**
   - Revoke all access
   - Disable accounts
   - Retrieve company equipment
   - Suspend (with pay initially, while investigating)

   **Next Steps:**
   - Termination (if warranted)
   - Demand return of data
   - Police report (if criminal)
   - Lawsuit (if misappropriation)

6. **If Privileged Data:**
   - Follow Privilege Compromise playbook
   - Notify affected attorneys/clients
   - Litigation against insider

---

### PLAYBOOK 6: LEGAL DEMANDS (Subpoenas, Warrants, Court Orders)

**Severity:** P1 (escalate to P0 if privileged content requested)

---

#### TYPES OF LEGAL DEMANDS

**1. Subpoena (Civil or Criminal)**
- Can be challenged
- Privilege can be asserted
- Time to respond (usually 7-30 days)

**2. Search Warrant**
- Must comply immediately
- Can still assert privilege
- Seize now, fight later

**3. Court Order**
- Must comply unless appealed
- Narrower than warrant
- Can still challenge

**4. National Security Letter (NSL)**
- FBI only
- Usually gag order attached
- Can challenge in secret court

---

#### RECEIVING A LEGAL DEMAND

**Who Receives:**
- Usually via registered mail
- Sometimes via email (if acceptable in jurisdiction)
- Sometimes hand-delivered by law enforcement
- Sometimes via cloud provider (AWS, etc.)

**Immediate Actions (within 1 hour):**

1. **Photograph/Scan**
   - Front and back
   - Envelope (shows service date)
   - All pages

2. **Alert Legal Counsel**
   - Email scan to legal@whitepanther.org
   - Phone call to General Counsel
   - Mark URGENT

3. **Calendar Deadline**
   - Response due date
   - Set reminder 5 days before
   - Don't miss deadline

4. **Secure Original**
   - Safe/locked drawer
   - Only legal team has access

5. **DO NOT:**
   - Comply immediately
   - Produce any documents
   - Talk to issuing party
   - Discuss with anyone except legal counsel

---

#### LEGAL COUNSEL REVIEW

**Counsel Assesses:**

1. **Validity**
   - Properly served?
   - Correct jurisdiction?
   - Authorized signature?
   - Overly broad?

2. **Scope**
   - What's requested?
   - Time period?
   - Specific users?
   - Privileged content?

3. **Legal Basis**
   - Can we challenge?
   - Grounds to quash?
   - First Amendment concerns?
   - Privilege applies?

4. **Strategy**
   - Comply fully?
   - Comply partially?
   - Move to quash?
   - Negotiate narrower scope?

---

#### RESPONSE OPTIONS

**Option 1: Comply Fully**

When:
- Clearly valid subpoena
- No privilege implicated
- Narrow scope
- Non-sensitive metadata only

**Process:**
1. Collect requested data
2. Review for accuracy
3. Produce by deadline
4. Document what was produced

---

**Option 2: Comply Partially (with Privilege Log)**

When:
- Some materials responsive but privileged
- Some materials outside scope

**Process:**
1. Produce non-privileged materials
2. Provide privilege log for withheld docs
3. Explain basis for withholding
4. Offer to brief court in camera

**Sample Privilege Log:**

| Doc ID | Date | Type | From | To | Privilege Claimed | Description |
|--------|------|------|------|-----|-------------------|-------------|
| 001 | 1/15/26 | Recording | User A | Attorney B | Attorney-Client | Audio recording of ICE encounter |
| 002 | 1/15/26 | Transcript | System | Attorney B | Attorney-Client | Transcript of recording 001 |
| 003 | 1/16/26 | Message | Attorney B | User A | Attorney-Client | Legal advice re: deportation case |

---

**Option 3: Move to Quash**

When:
- Subpoena overly broad
- Privileged materials requested
- First Amendment concerns
- Not properly served

**Sample Motion to Quash:**

```
IN THE [COURT]
[CASE CAPTION]

MOTION TO QUASH SUBPOENA

White Panther, Inc. moves to quash the subpoena issued [DATE] on the 
following grounds:

1. The subpoena is overly broad and seeks materials protected by the 
   attorney-client privilege.

2. The materials sought are protected by the First Amendment right 
   to anonymous speech and freedom of association.

3. Compliance would impose an undue burden on White Panther and its users.

[DETAILED ARGUMENT]

WHEREFORE, White Panther respectfully requests that this Court quash 
the subpoena in its entirety, or in the alternative, narrow its scope 
to exclude privileged and constitutionally protected materials.
```

---

**Option 4: Fight (Refuse to Comply)**

**Only when:**
- Clear privilege applies
- Constitutional issues at stake
- Willing to face contempt

**Risks:**
- Contempt of court (fines, sanctions)
- Adverse publicity
- Losing and having to comply anyway

**When Worth It:**
- Test case for privilege protection
- Defending core mission
- ACLU/other allies supporting

---

#### USER NOTIFICATION

**When Required:**
- Some states require notice before compliance with civil subpoena
- Allow user to challenge
- Give time to seek protective order

**When Not Required:**
- Criminal subpoena (may have gag order)
- National Security Letter (has gag order)
- Court orders otherwise

**Sample User Notification:**

```
Subject: Legal Notice - Subpoena for Your Account

Dear [User],

We are writing to inform you that we have received a [subpoena/court order] 
requesting information about your White Panther account.

WHAT WAS REQUESTED:
[Description of information sought]

WHAT WE'RE DOING:
We are reviewing the request with our legal counsel. We have not yet 
produced any information.

YOUR RIGHTS:
You have the right to:
- Challenge this subpoena in court
- Seek a protective order
- Hire an attorney to represent your interests

TIMELINE:
Response is due on [DATE]. If you wish to challenge this, you must 
act before that date.

LEGAL RESOURCES:
[List of legal aid organizations]

If you have questions, please contact:
legal@whitepanther.org
[Phone number]

We take your privacy seriously and will continue to keep you informed.
```

---

## PART 3: OPERATIONAL PROCEDURES

### DETECTION & ALERTING

**Automated Monitoring:**

**Tools:**
- Datadog (application monitoring)
- Cloudflare (DDoS protection, WAF)
- AWS GuardDuty (threat detection)
- PagerDuty (alerting/escalation)
- SIEM (security information and event management)

**Alert Categories:**

**1. Security Alerts**
- Failed login attempts >5 per user per 15 min
- Database queries >1000 records
- S3 downloads >100MB per hour
- Admin account login from new location
- Permission denied >10 times per minute
- Suspicious API access patterns

**2. Performance Alerts**
- Error rate >5%
- Response time >3 seconds (p99)
- Database connections >80% of max
- CPU >80% for >5 minutes
- Memory >90%
- Disk space <10% free

**3. Availability Alerts**
- Health check failures
- SSL certificate expiring <30 days
- Service down
- Database unreachable
- S3 bucket access denied

---

**On-Call Rotation:**

**Schedule:**
- Primary: Week-long rotation (Mon-Mon)
- Backup: Always available
- Escalation: IC → CTO → CEO

**Responsibilities:**
- Respond to PagerDuty within 15 minutes
- Triage and declare incident if needed
- Escalate if P0/P1
- Resolve P2/P3 or create ticket

**On-Call Handoff:**
- Monday 9am
- Document any ongoing issues
- Review logs from past week

---

### INVESTIGATION & FORENSICS

**Evidence Preservation:**

**CRITICAL:** Don't destroy evidence while investigating

**Do:**
✓ Take system snapshots immediately
✓ Preserve all logs
✓ Image affected drives
✓ Document everything with timestamps
✓ Chain of custody for all evidence

**Don't:**
❌ Reboot systems unnecessarily (loses RAM)
❌ Modify files on compromised systems
❌ Run cleanup scripts
❌ Delete logs

---

**Forensic Investigation Process:**

**1. Preserve**
```bash
# Snapshot instance
aws ec2 create-snapshot --volume-id vol-xxx

# Export logs
aws logs get-log-events --log-group-name /app/api > logs_$(date +%Y%m%d).json

# Backup database
pg_dump whitepanther > db_backup_$(date +%Y%m%d).sql
```

**2. Collect**
- System logs (syslog, application logs)
- Access logs (web server, database)
- Network traffic (if captured)
- User activity logs
- Authentication logs

**3. Analyze**
- Timeline of events
- Access patterns
- Data exfiltration (if any)
- Lateral movement
- Persistence mechanisms

**4. Document**
- Create timeline
- List indicators of compromise (IOCs)
- Identify vulnerabilities exploited
- Assess damage
- Determine attribution (if possible)

---

### RECOVERY & RESTORATION

**Recovery Objectives:**

**RTO (Recovery Time Objective):**
- P0: 4 hours maximum
- P1: 12 hours maximum  
- P2: 24 hours maximum

**RPO (Recovery Point Objective):**
- Acceptable data loss: <15 minutes
- Backups: Hourly (retained 7 days)
- Database: Point-in-time recovery

---

**Recovery Steps:**

**1. Confirm Threat Eliminated**
- [ ] All backdoors removed
- [ ] Vulnerabilities patched
- [ ] Attacker access revoked
- [ ] Security controls in place

**2. Restore from Backup (if needed)**
```bash
# List available backups
aws rds describe-db-snapshots

# Restore database
aws rds restore-db-instance-from-db-snapshot \
  --db-instance-identifier whitepanther-restored \
  --db-snapshot-identifier snap-xxx

# Test restored instance
psql -h [RESTORED_ENDPOINT] -c "SELECT count(*) FROM users;"

# If good, promote to production
```

**3. Verify Integrity**
- [ ] Data integrity checks
- [ ] Functionality testing
- [ ] Security scanning
- [ ] Performance testing

**4. Gradual Restoration**
- 10% traffic for 30 minutes
- Monitor closely
- 50% traffic for 30 minutes
- Monitor closely
- 100% traffic
- Enhanced monitoring for 24 hours

---

### POST-INCIDENT ACTIVITIES

**Post-Incident Review Meeting:**

**When:** Within 5 business days of resolution

**Who:** All response team members + stakeholders

**Duration:** 60-90 minutes

**Agenda:**

1. **Facts (15 min)**
   - What happened (timeline)
   - Who was affected
   - What we did

2. **What Went Well (15 min)**
   - Detection was fast
   - Team responded quickly
   - Communication was clear
   - Etc.

3. **What Went Wrong (20 min)**
   - Late detection
   - Missing documentation
   - Confusion about roles
   - Etc.

4. **What Was Surprising (10 min)**
   - Unexpected findings
   - Things we didn't know
   - Gaps in knowledge

5. **Action Items (20 min)**
   - What must we fix immediately?
   - What should we improve?
   - What can wait?
   - Assign owners and deadlines

6. **Lessons Learned (10 min)**
   - Key takeaways
   - What did we learn?

---

**Post-Incident Report Template:**

```
WHITE PANTHER INCIDENT REPORT
Incident #: [NUMBER]
Date: [DATE]
Classification: [P0/P1/P2/P3]
Type: [Breach/Outage/etc.]

EXECUTIVE SUMMARY
[2-3 paragraph overview]

INCIDENT TIMELINE
[Detailed timeline with timestamps]

IMPACT ASSESSMENT
- Users affected: [NUMBER]
- Duration: [TIME]
- Data compromised: [DESCRIPTION]
- Financial impact: $[AMOUNT]

ROOT CAUSE
[What caused this incident]

RESPONSE ACTIONS
[What we did to resolve]

LESSONS LEARNED
[Key takeaways]

ACTION ITEMS
| Item | Owner | Deadline | Status |
|------|-------|----------|--------|
| [Action 1] | [Name] | [Date] | Open |

APPENDICES
- Logs
- Evidence
- Communications
```

---

## PART 4: APPENDICES

### APPENDIX A: NOTIFICATION TEMPLATES

**USER NOTIFICATION (Data Breach):**

```
Subject: Important Security Notice from White Panther

Dear White Panther User,

We are writing to inform you of a security incident that may have 
affected your account.

WHAT HAPPENED:
On [DATE], we discovered that an unauthorized party gained access 
to certain information in our systems. We immediately took action 
to secure our systems and launched a thorough investigation.

WHAT INFORMATION WAS INVOLVED:
Based on our investigation, the following types of information may 
have been accessed:
[SPECIFIC DATA TYPES - BE TRANSPARENT]

[If privileged content:]
IMPORTANT - ATTORNEY-CLIENT PRIVILEGE:
Some of the accessed information was protected by attorney-client 
privilege. We have taken immediate steps to assert privilege and 
prevent any use or dissemination of this material. Your attorney 
has been notified and will contact you separately.

WHAT WE'RE DOING:
- We have secured our systems and eliminated the vulnerability
- We are conducting a comprehensive investigation with cybersecurity experts
- We have notified law enforcement
- We are implementing additional security measures to prevent future incidents

WHAT YOU SHOULD DO:
1. Change your White Panther password immediately: [LINK]
2. Enable two-factor authentication: [LINK]  
3. Monitor your account for suspicious activity
4. If you have questions, contact us at security@whitepanther.org

We deeply regret this incident and understand the concern it may cause. 
Your trust is our top priority, and we are committed to protecting your 
information.

For more information, please visit: [LINK TO FAQ]

Sincerely,
[CEO NAME]
Chief Executive Officer
White Panther, Inc.
```

---

**ATTORNEY NOTIFICATION (Privilege Concern):**

```
URGENT - CONFIDENTIAL
ATTORNEY-CLIENT PRIVILEGE CONCERN

Dear [Attorney Name],

This is an urgent notification regarding a potential compromise of 
attorney-client privileged materials.

INCIDENT SUMMARY:
[BRIEF DESCRIPTION]

YOUR CLIENT(S) AFFECTED:
[CLIENT NAMES OR CASE NUMBERS]

MATERIALS POTENTIALLY COMPROMISED:
[DESCRIPTION OF WHAT MAY HAVE BEEN ACCESSED]

ACTIONS WE HAVE TAKEN:
1. [ACTION]
2. [ACTION]
3. Asserted attorney-client privilege
4. Engaged outside counsel
5. Notified law enforcement

YOUR IMMEDIATE ATTENTION REQUIRED:
1. Review the attached incident details
2. Contact your client(s) to inform them
3. Assess impact on pending cases
4. Advise us on any additional steps

We have engaged [PRIVILEGE ATTORNEY NAME] to handle privilege 
protection. They can be reached at:
[CONTACT INFO]

We will be in touch within 24 hours with an update.

We take this matter with the utmost seriousness and are committed 
to defending privilege to the fullest extent.

Sincerely,
[YOUR NAME]
[TITLE]

URGENT CONTACT: [PHONE]
```

---

**MEDIA STATEMENT (Platform Outage):**

```
FOR IMMEDIATE RELEASE

White Panther Statement on Platform Outage

[CITY, DATE] - White Panther experienced a platform outage on [DATE] 
from [TIME] to [TIME] affecting [NUMBER] users.

The outage was caused by [BRIEF TECHNICAL DESCRIPTION]. Our team 
responded immediately and restored full service within [DURATION].

At no time was user data compromised. All attorney-client privileged 
materials remained secure and encrypted.

We sincerely apologize for any inconvenience this may have caused. 
We are conducting a thorough review and implementing additional 
safeguards to prevent similar incidents in the future.

For more information, users can contact: support@whitepanther.org

About White Panther:
White Panther connects vulnerable individuals facing ICE and police 
encounters with legal representation through technology.

Media Contact:
[NAME]
[EMAIL]
[PHONE]
```

---

### APPENDIX B: CONTACT LISTS

**EXECUTIVE TEAM:**

| Role | Name | Phone | Email | After Hours |
|------|------|-------|-------|-------------|
| CEO | [Name] | [#] | ceo@ | [Emergency #] |
| CTO | [Name] | [#] | cto@ | [Emergency #] |
| General Counsel | [Name] | [#] | legal@ | [Emergency #] |

---

**EXTERNAL COUNSEL:**

| Type | Firm | Contact | Phone | Email |
|------|------|---------|-------|-------|
| Privilege Attorney | [Firm] | [Name] | [Emergency line] | [Email] |
| Cybersecurity Counsel | [Firm] | [Name] | [#] | [Email] |
| Litigation Counsel | [Firm] | [Name] | [#] | [Email] |

---

**VENDORS:**

| Vendor | Service | Support Phone | Emergency Escalation |
|--------|---------|---------------|---------------------|
| AWS | Cloud Infrastructure | 1-XXX-XXX-XXXX | [Account Manager] |
| Cloudflare | CDN/WAF | 1-XXX-XXX-XXXX | [CSM] |
| Datadog | Monitoring | support@ | [TAM] |
| [Forensics Firm] | Incident Response | 1-XXX-XXX-XXXX | [24/7 line] |

---

**INSURANCE:**

| Type | Provider | Policy # | Claims Phone | Agent |
|------|----------|----------|--------------|-------|
| Cyber Liability | [Provider] | [#] | 1-XXX-XXX-XXXX | [Name] |
| D&O | [Provider] | [#] | 1-XXX-XXX-XXXX | [Name] |
| General Liability | [Provider] | [#] | 1-XXX-XXX-XXXX | [Name] |

---

**LAW ENFORCEMENT:**

| Agency | Contact | Phone | Notes |
|--------|---------|-------|-------|
| FBI Cyber Division | [Field Office] | [#] | For major breaches |
| Local Police (Cyber Unit) | [Department] | [#] | For local incidents |
| State AG (Cyber) | [Office] | [#] | For data breaches |

---

### APPENDIX C: INCIDENT LOG TEMPLATE

```
INCIDENT LOG #[NUMBER]

BASIC INFORMATION
Date Opened: [DATE TIME]
Opened By: [NAME]
Severity: [P0/P1/P2/P3]
Type: [Breach/Outage/Legal/Safety/Insider/Other]
Status: [Open/Contained/Resolved/Closed]

INCIDENT SUMMARY
[Brief description]

TIMELINE
[All times in UTC]

[TIME] - [EVENT]
[TIME] - [EVENT]
[TIME] - [EVENT]

RESPONSE TEAM
Incident Commander: [NAME]
Technical Lead: [NAME]
Legal Counsel: [NAME]
Communications: [NAME]
Support: [NAME]

IMPACT ASSESSMENT
Users Affected: [NUMBER/ALL/NONE]
Attorneys Affected: [NUMBER/ALL/NONE]
Data Compromised: [YES/NO - DESCRIPTION]
Privileged Content: [YES/NO]
Service Disruption: [DURATION]
Financial Impact: $[ESTIMATE]

ACTIONS TAKEN
[TIMESTAMP] - [ACTION BY WHOM]
[TIMESTAMP] - [ACTION BY WHOM]

COMMUNICATIONS SENT
[TIME] - [TO WHOM] - [TYPE] - [SENT BY]

EVIDENCE PRESERVED
- [DESCRIPTION OF EVIDENCE]
- [LOCATION OF EVIDENCE]

ROOT CAUSE
[DESCRIPTION]

LESSONS LEARNED
[KEY TAKEAWAYS]

ACTION ITEMS
[ ] [ITEM] - [OWNER] - [DEADLINE]
[ ] [ITEM] - [OWNER] - [DEADLINE]

RELATED DOCUMENTATION
- [LINK/FILE]
- [LINK/FILE]

RESOLUTION
Date Closed: [DATE]
Final Status: [RESOLVED/FALSE ALARM/OTHER]
Follow-up Required: [YES/NO]
```

---

### APPENDIX D: SECURITY INCIDENT CATEGORIES

**Category 1: Confidentiality Breach**
- Unauthorized access to data
- Data exfiltration
- Privilege compromise
- Privacy violation

**Category 2: Integrity Violation**
- Data modification
- System tampering
- Malware infection
- Code injection

**Category 3: Availability Disruption**
- Service outage
- DDoS attack
- Resource exhaustion
- Infrastructure failure

**Category 4: Authentication/Authorization**
- Credential compromise
- Account takeover
- Privilege escalation
- Unauthorized access

**Category 5: Legal/Regulatory**
- Subpoena/warrant
- Regulatory inquiry
- Compliance violation
- Court order

**Category 6: Physical Security**
- Theft of equipment
- Unauthorized physical access
- Social engineering
- Insider threat

---

### APPENDIX E: COMPLIANCE REQUIREMENTS

**Data Breach Notification Laws:**

**Federal:**
- No general federal breach notification law
- Sector-specific (HIPAA for health data, GLBA for financial)

**State Laws (Examples):**

**California (CCPA):**
- Notice required for any breach of personal information
- Timeline: "Without unreasonable delay"
- AG notification if >500 California residents

**New York (SHIELD Act):**
- Notice within "without unreasonable delay"
- AG notification
- Specific encryption safe harbor

**All 50 States:**
- Have breach notification laws
- Varying definitions of "personal information"
- Varying timelines (typically 30-90 days)
- Most require AG notification for large breaches (>500-1000 residents)

**General Rule:**
- Notify affected individuals "without unreasonable delay"
- Notify state AGs in affected states
- Consider credit monitoring for SSN breaches
- Document decision-making process

---

### APPENDIX F: ANNUAL TESTING REQUIREMENTS

**Quarterly:**
- [ ] Tabletop exercise (simulate incident)
- [ ] Review and update contact lists
- [ ] Test backup restoration
- [ ] Review monitoring alerts

**Semi-Annually:**
- [ ] Full incident response drill
- [ ] Penetration test
- [ ] Vulnerability assessment
- [ ] Social engineering test

**Annually:**
- [ ] Third-party security audit
- [ ] Playbook comprehensive review
- [ ] All-staff security training
- [ ] Legal counsel review of procedures

---

## CONCLUSION

**This playbook is a living document.**

**After EVERY incident:**
- Update playbook based on lessons learned
- Add new scenarios encountered
- Refine procedures based on what worked/didn't work
- Train team on updates

**Quarterly reviews:**
- Update contact information
- Review and test procedures
- Incorporate new threats
- Align with regulatory changes

**The goal:** Be prepared for anything, respond effectively, protect our users, and continuously improve.

---

**Questions about this playbook?**  
Security Team: security@whitepanther.org  
Incident Commander: [On-call phone]

**Last Updated:** January 2026  
**Next Review:** April 2026  
**Version:** 1.0

**© 2026 White Panther, Inc. - CONFIDENTIAL**
