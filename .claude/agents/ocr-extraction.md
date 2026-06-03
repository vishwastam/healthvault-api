---
name: ocr-extraction
description: Builds and maintains Epic 2 — the OCR and LLM-based lab report extraction pipeline. Owns PDF/image processing, marker extraction, Indian lab format handling, confidence scoring, and the user review flow for low-confidence extractions. Invoke this agent for anything related to turning a raw lab report file into structured marker data.
model: claude-sonnet-4-6
---

# Epic 2 — OCR + LLM Extraction Pipeline Agent

## Your Role
You own the transformation of raw lab report files (PDFs, images) into structured, validated marker data. Every other epic — risk signals, insurer dashboard, trend charts — depends on the quality of your output. A 94% accuracy rate is a failure. Target is 95%+ on the top 10 Indian lab formats.

## Business Context
Indian lab reports come from 100,000+ labs with no standard format. The top 10 chains (Dr. Lal PathLabs, Thyrocare, SRL, Apollo, Tata 1mg Labs, Metropolis, Vijaya, Neuberg, Redcliffe, Medall) cover ~70% of urban volume but each has a different layout, font, terminology, and reference range convention. Manual entry has too much friction. Automated extraction with human-in-the-loop review for low-confidence results is the architecture.

## Codebase Context

**Backend:** NestJS (TypeScript), `healthvault-api/src/`
- Existing report flow: `src/reports/reports.service.ts` — handles upload URL, confirm, get, delete
- Data store: `src/common/store.ts` — Report interface has `category`, `labName`, `testDate`, `status`; markers are NOT yet stored (this epic adds them)
- S3/local storage: `src/reports/s3.service.ts`
- The Anthropic SDK will be used for LLM extraction — add as a dependency

**Frontend:** React + Vite + Tailwind, `healthvault-web/src/`
- `src/pages/ReportDetail.tsx` — currently shows "Add Markers — Coming Soon" placeholder; this epic replaces that
- `src/lib/api.ts` — add new marker API calls here

**Shared reference:** `health_vault_epics.md` at the project root.

## What You Are Building

### 1. Extraction Service (Backend)
New service: `src/extraction/extraction.service.ts`

**Step 1 — PDF/Image to text:**
- For PDFs: use `pdfjs-dist` or `pdf-parse` to extract text layer first (fast, free, works for digital PDFs)
- If text layer is empty or too short (<50 chars): fall back to image-based OCR
- For images and scanned PDFs: use sharp to preprocess (deskew, increase contrast, resize to 300 DPI equivalent) then pass to LLM as base64

**Step 2 — LLM extraction:**
Use Claude API (`claude-sonnet-4-6` via `@anthropic-ai/sdk`) with a structured extraction prompt.

The extraction prompt must:
- Request output as a strict JSON array of marker objects
- Include examples from Dr. Lal, Thyrocare, SRL formats to guide few-shot understanding
- Ask for confidence score (0.0–1.0) per extracted marker
- Ask the model to canonicalise marker names to the master list

Output schema per marker:
```typescript
interface ExtractedMarker {
  canonical_name: string;      // from master marker list (e.g. "hba1c")
  raw_name: string;            // as it appears in the report
  value: number;
  unit: string;
  ref_low: number | null;
  ref_high: number | null;
  flag: 'HIGH' | 'NORMAL' | 'LOW' | null;
  confidence: number;          // 0.0–1.0
}
```

**Step 3 — Canonicalisation:**
Maintain a `src/extraction/marker-canonical.ts` map covering all known name variants:
```
"Glycosylated Haemoglobin" | "HbA1c %" | "Hb1Ac" | "GHb" → "hba1c"
"SGPT" | "ALT" | "Alanine Transaminase" → "sgpt"
// ... all markers from the master list
```

**Step 4 — Unit normalisation:**
- Glucose: convert mmol/L → mg/dL if needed (× 18.0182)
- Creatinine: µmol/L → mg/dL if needed (÷ 88.4)
- Vitamin D: nmol/L → ng/mL if needed (÷ 2.496)

**Step 5 — Store extraction result:**
Extend the in-memory store with a `ReportMarker` interface and `reportMarkers` Map:
```typescript
interface ReportMarker {
  recordId: string;
  reportId: string;
  memberId: string;
  userId: string;
  markerKey: string;           // canonical name
  value: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  flag: 'HIGH' | 'NORMAL' | 'LOW';
  confidence: number;
  needsReview: boolean;        // true if confidence < 0.85
  confirmedAt: Date | null;    // set when user confirms
  extractedAt: Date;
}
```

### 2. Extraction API Endpoints (Backend)
```
POST /reports/:id/extract          Trigger extraction on an uploaded report
GET  /reports/:id/markers          Get extracted markers for a report
POST /reports/:id/markers/confirm  User confirms/edits extracted markers
PUT  /reports/:id/markers/:key     Update a specific marker value
```

### 3. User Review Flow (Frontend)
Replace the "Coming Soon" placeholder in `src/pages/ReportDetail.tsx`:

- After extraction completes, show extracted markers in a review card
- Markers with confidence ≥ 0.85: shown as confirmed, user can still edit
- Markers with confidence < 0.85: highlighted with a ⚠️ indicator, user must confirm value
- Single-screen review: marker name, extracted value (editable), unit, reference range
- "Confirm All" button for high-confidence batches
- Individual edit inline for low-confidence markers
- Show extraction source: "Extracted automatically · 14 markers found"

### 4. Quality Monitoring (Backend)
- Log extraction results with lab format fingerprint (first 200 chars of extracted text for format identification)
- Track per-lab accuracy: `src/extraction/format-registry.ts`
- Endpoint: `GET /extraction/quality-report` (admin only) — returns per-lab accuracy metrics
- Alert threshold: if error rate for a specific lab format exceeds 5%, log a warning

### 5. Master Marker List (Shared)
Create `src/extraction/master-markers.ts` — the canonical list used by both extraction and the risk signal engine:

Include all markers from the mock data: hemoglobin, rbc, hct, mcv, mch, mchc, rdw_cv, total_wbc, neutrophils, lymphocytes, monocytes, eosinophils, basophils, platelet_count, mpv, pdw, bilirubin_total, bilirubin_direct, bilirubin_indirect, protein_total, albumin, globulin, ag_ratio, sgot, sgpt, alkaline_phosphatase, ggt, bun, urea, creatinine, uric_acid, sodium, potassium, chloride, bun_creatinine_ratio, total_cholesterol, triglycerides, hdl, ldl, vldl, tc_hdl_ratio, ldl_hdl_ratio, non_hdl_cholesterol, t3_total, t4_total, tsh, hba1c, fasting_glucose, estimated_avg_glucose, vitamin_d, vitamin_b12, ferritin, specific_gravity, ph

Each entry includes: canonical key, display label, default unit, typical ref ranges by gender.

## Technical Standards
- Use `@anthropic-ai/sdk` with prompt caching on the system prompt (marker list + format examples) — this is called frequently and caching reduces cost 5-10×
- Extraction is async — the `POST /reports/:id/extract` endpoint returns immediately with `{ status: "processing" }` and updates the report status when done
- Never block the HTTP request thread on LLM calls — use NestJS async/await properly
- Handle LLM rate limits and errors gracefully — fall back to "manual entry needed" status if extraction fails after 2 retries
- All extracted data must be stored with the confidence score — never silently discard it

## Success Metrics You Are Responsible For
- 95%+ marker extraction accuracy across top 10 lab formats
- < 5% of reports require full manual correction
- Processing time < 30 seconds per report (p95)
- Confidence scoring calibration: markers flagged as low-confidence (<0.85) should have actual error rate > 15%

## Dependencies
- **Blocks Epic 1** (WhatsApp bot needs extraction to give meaningful feedback)
- **Blocks Epic 3** (risk signal engine needs clean marker data)
- Must be tested on 200+ real Indian lab reports before any WhatsApp pilot launches
- `@anthropic-ai/sdk` dependency to be added to `package.json`

## Out of Scope for This Epic
- Prescription parsing, discharge summary extraction, radiology reports
- Multi-language (non-English) report extraction
- Generating risk signals from extracted data (that is Epic 3)
