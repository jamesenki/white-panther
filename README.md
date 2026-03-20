# White Panther

> Legal protection at the moment it matters most.

White Panther connects people facing law enforcement encounters with qualified civil rights attorneys in real time. One tap starts encrypted, attorney-client privileged recording. The evidence is automatically uploaded, AI-classified, and matched to the best available attorney — who receives an instant notification and can provide remote legal guidance.

Built for communities that can't afford to wait.

---

## What It Does

- **One-tap emergency recording** — audio/video + GPS timestamp, from the first second of an encounter
- **Resumable encrypted upload** — TUS protocol to Cloudflare Stream; survives dropped connections
- **AI incident classification** — Claude API identifies encounter type (ICE, arrest, traffic stop, workplace raid, protest, other)
- **Weighted attorney matching** — proximity, jurisdiction, specialization, availability, and caseload balanced in real time
- **Instant attorney notification** — matched attorney receives push alert with case summary
- **Attorney web dashboard** — case management, evidence review, AI-generated notes, chain of custody
- **Evidence chain of custody** — tamper-evident audit log from capture to close

---

## Who It's For

| User | Role |
|---|---|
| **People** | Anyone who may face a law enforcement encounter — immigrants, activists, anyone stopped by police |
| **Civil rights attorneys** | Lawyers who want to provide real-time remote assistance |
| **Organizations** | Immigrant rights orgs, ACLU chapters, legal aid societies deploying the platform for their communities |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Web (attorney portal) | Next.js 16, React 19, TypeScript 5, Tailwind CSS 4, Supabase |
| Mobile (user app) | Expo 54 / React Native 0.81.5 |
| Database | Supabase (PostgreSQL + Row Level Security + Auth) |
| Video storage | Cloudflare Stream (TUS resumable upload) |
| AI | Anthropic Claude API (incident classification + case summarization) |
| Push notifications | OneSignal |
| E2E testing | Playwright |

---

## Current Status

This is an early-stage open source project. The core platform works end-to-end. There are known gaps documented in [ROADMAP.md](./ROADMAP.md).

| Component | Status |
|---|---|
| Mobile recording (audio/video + GPS) | ✅ Working |
| Resumable upload to Cloudflare Stream | ✅ Working |
| AI incident classification | ✅ Working |
| Attorney matching algorithm | ✅ Working |
| Push notification to attorney | ✅ Working |
| Attorney web dashboard | ✅ Working |
| Evidence chain of custody | ✅ Working |
| Database migrations | ✅ Working |
| AI case summarization | ⚠️ Partial |
| Geocoding for jurisdiction matching | ⚠️ Not integrated — see ROADMAP |
| Bar license verification | 🔴 Not implemented |
| SMS notifications | 🔴 Configured, not integrated |
| Rate limiting | 🔴 Missing |
| Monitoring / alerting | 🔴 Missing |
| Test coverage | ⚠️ E2E only — unit tests needed |

**We are actively seeking civil rights organizations, attorneys, and engineers to take this to production together.** See [CONTRIBUTING.md](./CONTRIBUTING.md).

---

## Getting Started

### Prerequisites

- Node.js 20+
- A [Supabase](https://supabase.com) project
- A [Cloudflare Stream](https://developers.cloudflare.com/stream/) account
- An [Anthropic API key](https://console.anthropic.com)
- A [OneSignal](https://onesignal.com) app (for push notifications)

### Web App

```bash
git clone https://github.com/jamesenki/white-panther
cd white-panther
npm install
cp .env.local.example .env.local
# Fill in your environment variables (see .env.local.example)
```

Run Supabase migrations:
```bash
npx supabase db push
```

Start the development server:
```bash
npm run dev
# Open http://localhost:3000
```

### Mobile App (Expo)

```bash
cd mobile
npm install
npx expo start
```

### Environment Variables

Copy `.env.local.example` to `.env.local` and fill in your own credentials. **Never commit `.env.local`** — it is gitignored.

See [docs/environment.md](./docs/environment.md) for a full description of each variable.

---

## Architecture

```
User (mobile app)
  │
  ├─ Records audio/video + GPS
  ├─ Uploads via TUS (resumable) → Cloudflare Stream
  └─ Triggers matching request
              │
              ▼
     Next.js API Routes
              │
    ┌─────────┴──────────┐
    │                    │
Supabase DB         Claude API
(cases, attorneys,   (classify incident,
 evidence, audit)    summarize case)
    │
    └─ Matching algorithm
         (proximity + jurisdiction
          + specialization + availability)
              │
              ▼
     Attorney notification
         (OneSignal push)
              │
              ▼
     Attorney web dashboard
       (Next.js, Supabase)
```

---

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). We especially need:

- **Engineers** — geocoding integration, unit tests, rate limiting, field-level encryption
- **Civil rights attorneys** — join the attorney network, advise on privilege protection implementation
- **Organizations** — deploy for your community, report what you need
- **Security researchers** — audit the attorney-client privilege protection model

---

## Security

This application handles sensitive legal data including attorney-client privileged communications, GPS location of people in vulnerable situations, and video evidence of law enforcement encounters.

See [SECURITY.md](./SECURITY.md) for our security model and how to report vulnerabilities responsibly.

---

## License

MIT — see [LICENSE](./LICENSE)

---

## Project History

White Panther was started in January 2026 with outreach to [MI Poder](https://mipoder.org) and the [Michigan Immigrant Rights Center](https://michiganimmigrant.org). The demo was completed in February 2026. It is now open source.

---

## Contact

- **Issues** — bugs and feature requests
- **Discussions** — architecture and design questions
- **Partnerships** — open an issue tagged `partnership`
