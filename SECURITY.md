# Security Policy

White Panther handles attorney-client privileged communications, GPS location data, and video evidence of law enforcement encounters involving vulnerable people. Security is not an afterthought here — it is the product.

---

## Our Security Model

### Attorney-Client Privilege
Evidence is created under attorney-client privilege from the moment of capture. The platform is designed so that:
- Evidence is encrypted in transit (TLS) from device to Cloudflare Stream
- Supabase Row Level Security (RLS) ensures attorneys can only access cases assigned to them
- Chain of custody audit logs are tamper-evident and include IP, user agent, and timestamps for every access event

**Known limitation:** The privilege protection model has not yet been reviewed by legal counsel. We are actively seeking attorney review of the implementation. If you are a civil rights attorney or legal technologist with expertise in this area, please open an issue.

### Data We Collect
| Data | Where Stored | Protection |
|---|---|---|
| Video/audio recordings | Cloudflare Stream | TLS in transit; Cloudflare at-rest encryption |
| GPS coordinates | Supabase (PostgreSQL) | RLS enforced; field-level encryption not yet implemented |
| Attorney profile (name, bar number, jurisdictions) | Supabase | RLS enforced |
| Case metadata | Supabase | RLS enforced |
| Access audit logs | Supabase | Append-only; RLS enforced |

### Known Gaps (in progress)
- **Field-level encryption** for GPS coordinates and PII — not yet implemented; relying on RLS only
- **Bar license verification** — field exists in schema; no automated verification flow
- **Certificate pinning** on mobile app — not yet implemented
- **Rate limiting** — not yet implemented on API endpoints

---

## Reporting a Vulnerability

**Do not open a public GitHub issue for security vulnerabilities.**

Security issues in this codebase have the potential to expose people in vulnerable legal situations, break attorney-client privilege, or compromise evidence. Please treat disclosures accordingly.

### How to Report
Email: [add security contact email]

Include:
- Description of the vulnerability
- Steps to reproduce
- Potential impact (especially: does it affect privilege, expose user identity/location, or compromise evidence?)
- Your preferred credit (name, handle, or anonymous)

### What to Expect
- Acknowledgment within 48 hours
- Assessment within 7 days
- Fix timeline communicated within 14 days
- Credit in CHANGELOG when the fix ships (unless you prefer anonymous)

### Scope
In scope:
- Anything that could break attorney-client privilege
- Authentication or authorization bypass
- Evidence tampering or chain-of-custody compromise
- Location or identity exposure of users
- Attorney impersonation

Out of scope:
- Issues requiring physical access to a device
- Social engineering attacks
- Bugs already documented in ROADMAP.md

---

## Environment & Secrets

**Never commit `.env.local` or any file containing real API keys.**

The `.gitignore` blocks `.env*` files except `.env.local.example`. Before contributing:
- Confirm you are not committing secrets with `git diff --staged`
- Consider installing [secretlint](https://github.com/secretlint/secretlint): `npx secretlint --init`

If you believe a secret was accidentally committed to the repository, contact the maintainers immediately via the security email above. Do not attempt to clean it yourself — coordinate to ensure service credentials are rotated first.

---

## Dependency Security

Run `npm audit` before submitting PRs. Address any critical or high vulnerabilities. PRs that introduce new dependencies with known high/critical CVEs will not be merged.

---

## For Deployment

Organizations deploying White Panther should:
1. Rotate all API keys from the defaults / examples
2. Enable Supabase audit logging
3. Configure Cloudflare WAF rules for the API domain
4. Implement rate limiting at the edge before API endpoints
5. Review Supabase RLS policies before going live with real users
6. Have a legal review of the privilege protection model for your jurisdiction

See [docs/deployment.md] for full deployment security checklist.
