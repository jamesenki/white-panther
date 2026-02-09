---
phase: "04"
plan: "02"
subsystem: "matching"
tags: ["postgis", "matching-algorithm", "sla", "geospatial", "weighted-scoring"]

dependency-graph:
  requires: ["04-01"]
  provides: ["matching-algorithm", "sla-enforcement", "cascade-logic"]
  affects: []

tech-stack:
  added: ["postgis"]
  patterns: ["weighted-scoring", "haversine-distance", "geographic-indexing"]

key-files:
  created:
    - "supabase/migrations/00005_matching_schema.sql"
    - "src/lib/matching-algorithm.ts"
    - "src/app/api/matching/find-attorney/route.ts"
    - "src/app/api/matching/cascade/route.ts"
  modified:
    - "src/types/database.ts"
    - "src/lib/notifications.ts"
    - "src/app/api/upload/complete/route.ts"
    - "src/app/dashboard/cases/actions.ts"

decisions:
  - key: "matching-weights"
    value: "proximity:30, jurisdiction:25, specialization:25, availability:10, caseload:10"
    rationale: "Geographic proximity most important for in-person representation, expertise equally weighted"
  - key: "sla-deadlines"
    value: "premium:15min, standard:2hr"
    rationale: "Premium clients pay for faster response, 2hr reasonable for standard tier"
  - key: "min-viable-score"
    value: "20% of max score"
    rationale: "Filter out clearly unsuitable attorneys while allowing some flexibility"

metrics:
  duration: "5 min"
  completed: "2026-02-09"
---

# Phase 4 Plan 2: Matching Algorithm Summary

**Weighted scoring matching with PostGIS proximity, tier-based SLA deadlines, and automatic cascade on rejection**

## What Was Built

### Database Schema (00005_matching_schema.sql)
- **PostGIS extension** enabled for geospatial queries
- **Attorney location columns**: `practice_location_lat`, `practice_location_lng`, `practice_location_point` (auto-computed geography), `max_distance_miles`
- **Case SLA columns**: `matching_started_at`, `matching_attempts`, `sla_deadline`
- **matching_log table**: Audit trail for all match decisions with score breakdowns
- **Indexes**: GIST for spatial queries, GIN for jurisdictions/specializations arrays
- **RLS policies**: Attorneys can view their own matching history

### Matching Algorithm (src/lib/matching-algorithm.ts)
Five-component weighted scoring system:

| Component | Weight | Description |
|-----------|--------|-------------|
| Proximity | 30 pts | Haversine distance, linear decay to max_distance_miles |
| Jurisdiction | 25 pts | State license matching |
| Specialization | 25 pts | Incident type to attorney specialty mapping |
| Availability | 10 pts | Current time vs attorney availability hours |
| Caseload | 10 pts | Active case count vs max capacity |

**Total: 100 points maximum**

Key functions:
- `findBestAttorney(caseData, excludeAttorneyIds)` - Returns highest-scoring eligible attorney
- `scoreAttorney(attorney, caseData, state)` - Calculates score breakdown
- `calculateSlaDeadline(matchedAt, clientTier)` - Returns deadline timestamp
- `logMatchAttempt(caseId, score, selected)` - Records to matching_log

### API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| /api/matching/find-attorney | POST | Match case to best available attorney |
| /api/matching/cascade | POST | Re-match after attorney rejection |

### Notification Functions (src/lib/notifications.ts)
- `sendMatchNotification(attorneyId, caseId, clientTier)` - Tier-aware notification
  - Premium + Live tier: Push + SMS immediately
  - Standard: Push only
- `checkSlaDeadline(caseId)` - For cron-based SLA enforcement
- `sendSlaEscalation(attorneyId, caseId, minutesOverdue)` - Escalation alerts

### Integration Points
1. **Upload completion** triggers matching after AI classification
2. **Case rejection** triggers cascade to next best attorney
3. **Matching logs** all attempts for debugging and compliance

## User Stories Completed

- **MAT-01**: System matches users to attorneys based on proximity, jurisdiction, specialization, and incident type
- **MAT-03**: Premium tier users receive faster attorney response (15-min SLA vs 2-hour)
- **MAT-04**: Rejected cases cascade to next best available attorney

## Deviations from Plan

None - plan executed exactly as written.

## Decisions Made

1. **Matching Weights (proximity:30, jurisdiction:25, specialization:25, availability:10, caseload:10)**
   - Geographic proximity weighted highest for in-person representation needs
   - Jurisdiction and specialization equally weighted for legal competence
   - Availability and caseload as secondary factors

2. **SLA Deadlines (Premium: 15min, Standard: 2hr)**
   - Premium clients pay for urgency
   - Standard tier gets reasonable response window

3. **Minimum Viable Score (20%)**
   - Filters out clearly unsuitable attorneys
   - Prevents bad matches while maintaining flexibility

4. **Haversine Formula for Distance**
   - Pure JavaScript calculation (no PostGIS dependency at runtime)
   - PostGIS indexes for query optimization only

## Technical Notes

### Incident Type to Specialization Mapping
```typescript
{
  traffic_stop: { exact: ['traffic_law', 'criminal_defense'], related: ['civil_rights', 'dui_defense'] },
  arrest: { exact: ['criminal_defense'], related: ['civil_rights', 'public_defender'] },
  protest: { exact: ['civil_rights', 'first_amendment'], related: ['criminal_defense'] },
  ice_encounter: { exact: ['immigration', 'immigration_defense'], related: ['civil_rights'] },
  workplace_raid: { exact: ['immigration', 'employment_law'], related: ['civil_rights', 'labor_law'] },
  other: { exact: ['general_practice'], related: ['criminal_defense', 'civil_rights'] }
}
```

### Score Calculation Logic
- Missing data gets partial credit (benefit of doubt)
- Exact specialization match: 25 pts, Related: 15 pts, General practice: 5 pts
- Attorneys at max capacity excluded from matching
- Quiet hours respected for standard matches, overridden for urgent (premium + live)

## Files Changed

### Created
- `supabase/migrations/00005_matching_schema.sql` - PostGIS and matching schema
- `src/lib/matching-algorithm.ts` - Core matching logic
- `src/app/api/matching/find-attorney/route.ts` - Initial match endpoint
- `src/app/api/matching/cascade/route.ts` - Rejection cascade endpoint

### Modified
- `src/types/database.ts` - Added location fields, SLA fields, MatchingLog type
- `src/lib/notifications.ts` - Added sendMatchNotification, checkSlaDeadline
- `src/app/api/upload/complete/route.ts` - Trigger matching after AI
- `src/app/dashboard/cases/actions.ts` - Cascade on rejection

## Next Phase Readiness

**Phase 4 Complete.** All AI and matching functionality implemented.

**User Setup Required:**
- Run migration 00005 in Supabase SQL editor
- Enable PostGIS extension in Supabase dashboard (if not auto-enabled by migration)
- Set attorney practice locations (lat/lng/max_distance) in profiles

**Future Enhancements (v2):**
- Reverse geocoding integration for automatic state extraction from coordinates
- Real-time attorney availability updates
- Machine learning model for match quality prediction
- SLA enforcement cron job
