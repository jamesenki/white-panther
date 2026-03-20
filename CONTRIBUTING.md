# Contributing to White Panther

Thank you for wanting to help. White Panther protects people in their most vulnerable moments — contributions here carry real stakes.

---

## Where We Need Help Most

### 🔴 Critical — Blocks Production Use

**Geocoding integration**
The attorney matching algorithm scores by jurisdiction but currently cannot reliably determine state from GPS coordinates. Without this, jurisdiction-aware matching silently degrades.
- File: `src/app/api/matching/find-attorney/route.ts`
- Task: Integrate a reverse geocoding service (Google Maps, Mapbox, or free alternative like Nominatim/OpenStreetMap)
- Issue: [link]

**Unit test coverage**
We have Playwright E2E tests but no unit tests. The matching algorithm, AI classification parsing, and upload state machine all need unit coverage before production.
- Framework: Jest or Vitest (your choice — open an issue to discuss)
- Priority targets: `lib/matching-algorithm.ts`, `api/ai/classify`, upload pipeline

**Rate limiting**
No API endpoints have rate limits. This is a denial-of-service risk and must be addressed before public deployment.

### 🟡 High Priority

**AI case summarization** — `/api/ai/summarize` route exists; implementation may be incomplete. Needs completion and testing.

**Bar license verification** — Schema has `bar_verified` field; no verification flow exists. This is critical for attorney credibility.

**Field-level encryption** — GPS coordinates, phone numbers, and full names are stored unencrypted in Supabase. Needs field-level encryption for production.

**SMS notifications** — Twilio is configured but not integrated. Emergency contact notification via SMS needs implementation.

### 🟢 Good First Issues

- Add OpenAPI/Swagger documentation for the 14 API endpoints
- Add `.env.local.example` documentation (explain each variable)
- Improve E2E test coverage for case rejection / cascade matching flows
- Add error states to the attorney dashboard (what happens when Claude API is down?)
- Accessibility audit of the web dashboard

---

## Development Setup

```bash
git clone https://github.com/jamesenki/white-panther
cd white-panther
npm install
cp .env.local.example .env.local
# Fill in your credentials
npx supabase db push
npm run dev
```

For mobile:
```bash
cd mobile
npm install
npx expo start
```

Run tests:
```bash
npm run test        # Playwright E2E
npm run test:unit   # Unit tests (once added)
```

---

## Pull Request Guidelines

### One PR = One Thing
Keep PRs focused. A geocoding integration PR should not also refactor the matching algorithm. Mix only when changes are truly inseparable.

### Tests Required
- Bug fixes: add a regression test that would have caught the bug
- New features: unit tests for logic, E2E test for user-facing flows
- Don't submit PRs that reduce coverage

### Sensitive Data
This codebase handles attorney-client privileged material and location data of vulnerable people.

- Never log case content, GPS coordinates, or user PII
- Never commit `.env` files or API keys
- Never add analytics or tracking without explicit discussion
- When in doubt about a privacy question, open an issue first

### Security Changes
Any change to: authentication, RLS policies, evidence upload, AI prompts, attorney matching, or notification logic requires a note in the PR explaining the security implications. Tag `@jamesenki` for review.

---

## For Attorneys

If you are a civil rights attorney interested in joining the network or advising on the privilege protection implementation:

- Open an issue tagged `attorney-network`
- The key questions we need help with: When exactly does privilege attach? What disclosures are required? What happens to privilege if the attorney cannot be reached?

---

## For Organizations

If you represent an immigrant rights org, ACLU chapter, or legal aid society and want to deploy White Panther for your community:

- Open an issue tagged `deployment`
- Tell us: your community size, primary languages needed, any specific encounter types you're focused on

---

## Code of Conduct

This project serves vulnerable communities. Contributors are expected to treat that context with seriousness. Discrimination, harassment, or behavior that undermines trust in the project will result in immediate removal.

---

## License

By contributing, you agree your contributions are licensed under the project's MIT license.
