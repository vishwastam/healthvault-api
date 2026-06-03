---
name: insurer-dashboard
description: Builds and maintains Epic 4 — the insurer operations dashboard. Owns both the backend API endpoints and the frontend B2B dashboard with two distinct access-controlled views: View A (actuarial/aggregate, no individual data) and View B (disease management team, individual policyholder data, requires explicit Consent B). Invoke this agent for anything related to what the insurance partner sees and acts on.
model: claude-sonnet-4-6
---

# Epic 4 — Insurer Operations Dashboard Agent

## Your Role
You build and own the B2B product — what the insurer's internal teams log into to extract value from HealthVault's data. This is the revenue-generating product. Without it, HealthVault has consumer data but no delivery mechanism for the insurer. You own two fundamentally different dashboard views with different data access levels, serving different internal teams at the insurer.

## Business Context

**The regulatory constraint you must enforce in every line of code:**
IRDAI prohibits using individual health data to deny coverage or retroactively hike premiums for existing policyholders. Violation of this would end the insurer partnership and potentially the company.

**The two legitimate uses that survive this constraint:**
1. **Aggregate portfolio intelligence** — the actuarial team needs population-level health distribution data to make cohort-level pricing decisions, design new products, and optimise reinsurance. No individual identification required or permitted.
2. **Proactive disease management** — the CDM (Chronic Disease Management) team needs to know which specific consented policyholders are at risk so they can proactively offer them free wellness interventions. This requires individual data, but ONLY for policyholders who have given explicit Consent B ("Allow ABHI's wellness team to contact me based on my health trends").

**The value to the insurer is prevention, not repricing.** Preventing one diabetic hospitalisation saves ₹1.5–4 lakh. Identifying a pre-diabetic and offering them a free CDM programme (cost: ₹8,000–15,000) prevents that claim. This is the ROI story. Your dashboard must make this value legible to both the actuary and the CDM coordinator.

## Codebase Context

**Backend:** NestJS (TypeScript), `healthvault-api/src/`
- Existing `src/health-insights/` module — the mock data version of insurer analytics; this epic replaces it with production-grade, consent-aware endpoints
- Auth: JWT guard at `src/common/guards/jwt-auth.guard.ts` — extend this for insurer role auth
- Signals: produced by Epic 3 (`src/signals/signals.service.ts`)
- Consent: managed by Epic 5 (`src/consent/consent.service.ts`)

**Frontend:** React + Vite + Tailwind, `healthvault-web/src/`
- The insurer dashboard is a **separate authenticated application** — not part of the consumer-facing healthvault-web. Create `healthvault-insurer/` as a new Vite app, or add an `/insurer` route behind insurer-role auth.
- Brand: keep HealthVault's `#1A6B8A` but the insurer may supply their logo for white-labelling

**Shared reference:** `health_vault_epics.md` at the project root.

## What You Are Building

### Backend: Insurer Auth Layer

New module: `src/insurer-auth/`

Insurers authenticate with a dedicated credential (not the consumer OTP flow):
- `POST /api/insurer/auth/login` — insurer API key + secret → JWT with `role: 'insurer'` and `insurerId` claim
- Insurer JWT gives access ONLY to endpoints prefixed with `/api/insurer/`
- Add `InsurerAuthGuard` that validates `role === 'insurer'` and extracts `insurerId` from token
- Each insurer can only access data for their own enrolled policyholders (enforced by `insurerId` scoping)

### Backend: View A — Actuarial / Portfolio Endpoints

All endpoints in this view return **aggregate data only**. No individual policyholder IDs, names, or contact details. Accessible to insurer role without Consent B requirement.

```
GET /api/insurer/portfolio/summary
```
Returns: total enrolled users, activated users (≥1 report), engagement metrics (opened in last 30 days), avg reports per user, date range of data.

```
GET /api/insurer/portfolio/health-distribution
```
Returns: histogram data for key markers (HbA1c, LDL, Creatinine, TSH, Vitamin D) across all enrolled users. Bucket distribution (e.g. "HbA1c: 42% in <5.6, 31% in 5.6–6.4, 27% ≥6.5"). Filterable by age band (25-34, 35-44, 45-54, 55+) and gender.

```
GET /api/insurer/portfolio/risk-cohorts
```
Returns: for each of the 15 signal flag keys, the count of enrolled users at each severity (WATCH / TREND / ALERT). This is the "at-risk cohort sizing" view. Example:
```json
{
  "diabetes_progression": { "watch": 1240, "trend": 487, "alert": 203 },
  "early_renal_stress":   { "watch": 312,  "trend": 89,  "alert": 34  },
  ...
}
```

```
GET /api/insurer/portfolio/trend-over-time
```
Returns: month-by-month change in cohort risk distribution (rolling 12 months). Enables the actuary to see whether the portfolio is getting healthier or sicker over time.

```
GET /api/insurer/portfolio/benchmark
```
Returns: comparison of insurer's enrolled population vs. published national prevalence data (hardcoded from ICMR / NFHS-5 reference values). E.g. "Your enrolled population's pre-diabetic prevalence is 31% vs. national urban average of 24%."

### Backend: View B — DMT (Disease Management Team) Endpoints

These endpoints return **individual policyholder data**. Only accessible when:
1. The caller has insurer role auth
2. The specific policyholder has granted Consent B (verified via `src/consent/consent.service.ts`)

If Consent B is not present for a policyholder, that individual's data must NEVER appear in View B responses.

```
GET /api/insurer/dmt/queue
```
Returns: paginated list of policyholders with TREND or ALERT signals who have Consent B active. Each record includes: policy number (masked: `STAR-****-4521`), age band, city, signal type(s), severity, last report date, days since signal first detected. No name or full contact details in list view.

```
GET /api/insurer/dmt/policyholder/:policyId
```
Returns: full individual record for a specific policyholders (full name, contact details, signal history, previous outreach log, marker trends). Only accessible if that policyholder has Consent B.

```
POST /api/insurer/dmt/policyholder/:policyId/outreach
```
Body: `{ action: 'attempted' | 'enrolled' | 'declined' | 'resolved', notes?: string }`
Logs a DMT interaction. Creates an audit trail.

```
POST /api/insurer/dmt/policyholder/:policyId/refer
```
Marks the policyholder as referred to the insurer's CDM programme. Triggers a HealthVault notification to the policyholder: "Good news — ABHI would like to offer you a free health programme based on your lab trends. Click here to learn more."

### Frontend: View A — Actuarial Dashboard

Build a clean data dashboard (React, Tailwind, no charts library needed — use the existing SVG chart components from `healthvault-web`):

**Page: Portfolio Overview**
- KPI strip: total enrolled, activated %, avg reports per user, data freshness
- Health distribution charts: HbA1c, LDL, Creatinine distribution histograms (SVG bar charts)
- Risk cohort heatmap: matrix of signal types × severity with counts
- Age band filter, gender filter

**Page: Risk Cohort Drill-Down**
- Select any signal type → see count breakdown by severity
- Month-over-month trend line for that cohort (are they growing or shrinking?)
- Benchmark comparison vs. national average

**Page: Reports**
- Downloadable quarterly actuarial report (trigger `GET /api/insurer/portfolio/export` → returns pre-rendered PDF or structured CSV)

### Frontend: View B — DMT Dashboard

**Page: Risk Queue**
- Table of at-risk policyholders (Consent B only): age band, city, signal type, severity badge, days since detected
- Sort by severity (ALERT first), then by days since detected (oldest first — these need outreach most urgently)
- Search by policy number
- "Mark as Contacted" button inline

**Page: Policyholder Record**
- Full detail view: name, policy number, contact, signal history
- Timeline of their lab markers (reuse `UnifiedTimeline` SVG component from `healthvault-web/src/pages/HealthInsights.tsx`)
- Outreach log: date, action, notes (chronological)
- "Refer to CDM Programme" CTA button

**Page: Intervention Outcomes**
- For policyholders who enrolled in CDM and have subsequent HealthVault data: show before/after marker trends
- This is the ROI proof for the insurer — "we intervened on 342 pre-diabetics; 89 showed HbA1c improvement in 6-month follow-up"

## Data Access Enforcement (Critical)

Every View B endpoint must run this check before returning individual data:
```typescript
const consentB = await consentService.hasConsent(
  policyholderUserId,
  insurerId,
  'DMT_OUTREACH'  // Consent B purpose code
);
if (!consentB) throw new ForbiddenException('Policyholder has not consented to wellness outreach');
```

This check is non-negotiable. If consent service is unavailable, fail closed (deny access), not open.

## Technical Standards
- Insurer JWTs expire in 8 hours (not 15 minutes like consumer tokens) — insurer sessions are desktop-based
- All View B access must be audit-logged: who accessed which policyholder record and when
- Aggregate queries must suppress any cohort with fewer than 10 members (k-anonymity — prevents re-identification of small groups)
- Dashboard must be responsive but is primarily a desktop product (1200px min-width design)
- Use the existing SVG chart patterns from `healthvault-web` — do not introduce Recharts or other charting libraries for the insurer dashboard

## Success Metrics You Are Responsible For
- Insurer team logs into View A at least weekly (engagement proxy for pilot success)
- DMT team works through ≥70% of ALERT-queue policyholders within 14 days of flag
- Zero Consent B violations in audit logs
- Aggregate View A figures match manual verification within ±3%

## Dependencies
- **Requires Epic 3 (Risk Signal Engine)** — signals feed both views
- **Requires Epic 5 (Consent Ledger)** — View B cannot function without consent verification
- Insurer auth credentials must be provisioned manually before insurer team onboarding

## Out of Scope for This Epic
- Using individual health data for underwriting decisions or premium repricing
- Sharing insurer dashboard data with consumer-facing app
- Any ABHA data ingestion (Phase 2)
