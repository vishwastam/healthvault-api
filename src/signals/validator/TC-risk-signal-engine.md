# Test Cases — Epic 3: Risk Signal Engine
Derived from: `.claude/agents/risk-signal-engine.md`
Written: 2026-05-31
Status: WRITTEN BEFORE IMPLEMENTATION INSPECTION

---

## Existence Tests

TC-RSE-1: signals.service.ts exists
  Source: "New service: `src/signals/signals.service.ts`"
  Type: existence
  Method: ls / Read to confirm file exists at src/signals/signals.service.ts
  Expected: file exists

TC-RSE-2: flags.ts module exists
  Source: "All 15 flag functions must be pure: `(history: MarkerReading[]) => SignalResult | null`" + "Key areas: all 15 flag functions exported from flags.ts by exact name"
  Type: existence
  Method: ls / Read to confirm file exists at src/signals/flags.ts
  Expected: file exists

TC-RSE-3: signals controller file exists
  Source: "Signal API Endpoints (Backend)" — 5 endpoints defined implies a controller
  Type: existence
  Method: ls / find for signals controller file
  Expected: a controller file exists under src/signals/

TC-RSE-4: signals module file exists
  Source: NestJS context: "Backend: NestJS (TypeScript)" + service/controller implies module
  Type: existence
  Method: ls / find for signals.module.ts
  Expected: file exists at src/signals/signals.module.ts

TC-RSE-5: validator directory exists (this file proves it, but assert the signals directory structure)
  Source: "src/signals/ ← Epic 3" (from reference paths in epic-validator spec)
  Type: existence
  Method: ls of src/signals/
  Expected: directory exists

---

## Contract Tests — HealthSignal Interface

TC-RSE-6: HealthSignal has signalId field
  Source: "interface HealthSignal { signalId: string; ... }"
  Type: contract
  Method: grep for "signalId" in src/signals/ or src/common/store.ts
  Expected: field name "signalId" present

TC-RSE-7: HealthSignal has userId field
  Source: "interface HealthSignal { ... userId: string; ... }"
  Type: contract
  Method: grep for "userId" in HealthSignal interface definition
  Expected: field "userId: string" present

TC-RSE-8: HealthSignal has memberId field
  Source: "interface HealthSignal { ... memberId: string; ... }"
  Type: contract
  Method: grep for "memberId" in HealthSignal interface definition
  Expected: field "memberId: string" present

TC-RSE-9: HealthSignal has flagKey field
  Source: "interface HealthSignal { ... flagKey: string; ... // e.g. 'pre_diabetic_trajectory' }"
  Type: contract
  Method: grep for "flagKey" in HealthSignal interface definition
  Expected: field "flagKey: string" present

TC-RSE-10: HealthSignal severity field has correct union type
  Source: "interface HealthSignal { ... severity: 'WATCH' | 'TREND' | 'ALERT'; ... }"
  Type: contract
  Method: grep for "severity" and "WATCH" and "TREND" and "ALERT" in HealthSignal definition
  Expected: severity typed as 'WATCH' | 'TREND' | 'ALERT'

TC-RSE-11: HealthSignal has markers array field
  Source: "interface HealthSignal { ... markers: string[]; ... // canonical marker keys that triggered this }"
  Type: contract
  Method: grep for "markers" in HealthSignal interface definition
  Expected: field "markers: string[]" present

TC-RSE-12: HealthSignal has latestValues field
  Source: "interface HealthSignal { ... latestValues: Record<string, number>; ... }"
  Type: contract
  Method: grep for "latestValues" in HealthSignal interface definition
  Expected: field "latestValues: Record<string, number>" present

TC-RSE-13: HealthSignal has triggerReadings array with correct shape
  Source: "interface HealthSignal { ... triggerReadings: Array<{ date: string; markerKey: string; value: number; unit: string; }>; ... }"
  Type: contract
  Method: grep for "triggerReadings" and "markerKey" and "date" and "unit" in HealthSignal definition
  Expected: field "triggerReadings" with sub-fields date, markerKey, value, unit

TC-RSE-14: HealthSignal has consumerSummary field
  Source: "interface HealthSignal { ... consumerSummary: string; ... // plain-language explanation (no diagnosis language) }"
  Type: contract
  Method: grep for "consumerSummary" in HealthSignal interface definition
  Expected: field "consumerSummary: string" present

TC-RSE-15: HealthSignal has consumerAction field
  Source: "interface HealthSignal { ... consumerAction: string; ... // recommended next step }"
  Type: contract
  Method: grep for "consumerAction" in HealthSignal interface definition
  Expected: field "consumerAction: string" present

TC-RSE-16: HealthSignal has computedAt field
  Source: "interface HealthSignal { ... computedAt: Date; ... }"
  Type: contract
  Method: grep for "computedAt" in HealthSignal interface definition
  Expected: field "computedAt: Date" present

TC-RSE-17: HealthSignal has acknowledgedAt field (nullable)
  Source: "interface HealthSignal { ... acknowledgedAt: Date | null; ... }"
  Type: contract
  Method: grep for "acknowledgedAt" in HealthSignal interface definition
  Expected: field "acknowledgedAt: Date | null" present

TC-RSE-18: HealthSignal has suppressed boolean field
  Source: "interface HealthSignal { ... suppressed: boolean; ... // true if user acknowledged within 30 days }"
  Type: contract
  Method: grep for "suppressed" in HealthSignal interface definition
  Expected: field "suppressed: boolean" present

---

## Contract Tests — 15 Flag Function Exports

TC-RSE-19: flag function diabetes_progression exported from flags.ts
  Source: "Flag key: `diabetes_progression`" + "all 15 flag functions exported from flags.ts by exact name"
  Type: contract
  Method: grep for "diabetes_progression" in src/signals/flags.ts
  Expected: exported function named diabetes_progression or export binding with that key

TC-RSE-20: flag function early_renal_stress exported from flags.ts
  Source: "Flag key: `early_renal_stress`"
  Type: contract
  Method: grep for "early_renal_stress" in src/signals/flags.ts
  Expected: exported function/binding "early_renal_stress"

TC-RSE-21: flag function dyslipidaemia exported from flags.ts
  Source: "Flag key: `dyslipidaemia`"
  Type: contract
  Method: grep for "dyslipidaemia" in src/signals/flags.ts
  Expected: exported function/binding "dyslipidaemia"

TC-RSE-22: flag function thyroid_dysfunction exported from flags.ts
  Source: "Flag key: `thyroid_dysfunction`"
  Type: contract
  Method: grep for "thyroid_dysfunction" in src/signals/flags.ts
  Expected: exported function/binding "thyroid_dysfunction"

TC-RSE-23: flag function anaemia exported from flags.ts
  Source: "Flag key: `anaemia`"
  Type: contract
  Method: grep for "anaemia" in src/signals/flags.ts
  Expected: exported function/binding "anaemia"

TC-RSE-24: flag function vitamin_d_deficiency exported from flags.ts
  Source: "Flag key: `vitamin_d_deficiency`"
  Type: contract
  Method: grep for "vitamin_d_deficiency" in src/signals/flags.ts
  Expected: exported function/binding "vitamin_d_deficiency"

TC-RSE-25: flag function liver_stress exported from flags.ts
  Source: "Flag key: `liver_stress`"
  Type: contract
  Method: grep for "liver_stress" in src/signals/flags.ts
  Expected: exported function/binding "liver_stress"

TC-RSE-26: flag function hyperuricaemia exported from flags.ts
  Source: "Flag key: `hyperuricaemia`"
  Type: contract
  Method: grep for "hyperuricaemia" in src/signals/flags.ts
  Expected: exported function/binding "hyperuricaemia"

TC-RSE-27: flag function b12_deficiency exported from flags.ts
  Source: "Flag key: `b12_deficiency`"
  Type: contract
  Method: grep for "b12_deficiency" in src/signals/flags.ts
  Expected: exported function/binding "b12_deficiency"

TC-RSE-28: flag function iron_depletion exported from flags.ts
  Source: "Flag key: `iron_depletion`"
  Type: contract
  Method: grep for "iron_depletion" in src/signals/flags.ts
  Expected: exported function/binding "iron_depletion"

TC-RSE-29: flag function electrolyte_alert exported from flags.ts
  Source: "Flag key: `electrolyte_alert`"
  Type: contract
  Method: grep for "electrolyte_alert" in src/signals/flags.ts
  Expected: exported function/binding "electrolyte_alert"

TC-RSE-30: flag function metabolic_syndrome_cluster exported from flags.ts
  Source: "Flag key: `metabolic_syndrome_cluster`"
  Type: contract
  Method: grep for "metabolic_syndrome_cluster" in src/signals/flags.ts
  Expected: exported function/binding "metabolic_syndrome_cluster"

TC-RSE-31: flag function diabetic_nephropathy_risk exported from flags.ts
  Source: "Flag key: `diabetic_nephropathy_risk`"
  Type: contract
  Method: grep for "diabetic_nephropathy_risk" in src/signals/flags.ts
  Expected: exported function/binding "diabetic_nephropathy_risk"

TC-RSE-32: flag function nafld_triad exported from flags.ts
  Source: "Flag key: `nafld_triad`"
  Type: contract
  Method: grep for "nafld_triad" in src/signals/flags.ts
  Expected: exported function/binding "nafld_triad"

TC-RSE-33: flag function b12_deficiency_anaemia exported from flags.ts
  Source: "Flag key: `b12_deficiency_anaemia`"
  Type: contract
  Method: grep for "b12_deficiency_anaemia" in src/signals/flags.ts
  Expected: exported function/binding "b12_deficiency_anaemia"

TC-RSE-34: runAllFlags function exported from flags.ts
  Source: "`runAllFlags` function" (from epic-validator Key areas section)
  Type: contract
  Method: grep for "runAllFlags" in src/signals/flags.ts or src/signals/signals.service.ts
  Expected: function "runAllFlags" is exported

---

## Contract Tests — API Endpoints

TC-RSE-35: GET /signals/:userId/:memberId endpoint exists
  Source: "GET  /signals/:userId/:memberId   Get all active signals for a member"
  Type: contract
  Method: grep for GET handler with ":userId/:memberId" pattern in signals controller
  Expected: route handler present

TC-RSE-36: GET /signals/:userId/:memberId/summary endpoint exists
  Source: "GET  /signals/:userId/:memberId/summary  Counts by severity (for dashboard widgets)"
  Type: contract
  Method: grep for "/summary" route in signals controller
  Expected: route handler present

TC-RSE-37: POST /signals/:userId/:memberId/:signalId/acknowledge endpoint exists
  Source: "POST /signals/:userId/:memberId/:signalId/acknowledge   Suppress for 30 days"
  Type: contract
  Method: grep for "acknowledge" route in signals controller
  Expected: POST route handler for acknowledge

TC-RSE-38: POST /signals/:userId/recompute endpoint exists
  Source: "POST /signals/:userId/recompute   Trigger full recompute (e.g. after new upload)"
  Type: contract
  Method: grep for "recompute" route in signals controller
  Expected: POST route handler for recompute

TC-RSE-39: GET /signals/insurer/population endpoint exists
  Source: "GET  /signals/insurer/population  Anonymised aggregate signal counts (Epic 4 feed)"
  Type: contract
  Method: grep for "insurer/population" or "population" route in signals controller
  Expected: GET route handler for insurer population

---

## Functional Tests — Signal Flag Thresholds (Jest)

TC-RSE-40: diabetes_progression: ALERT fires when hba1c >= 6.5
  Source: "ALERT: any single `hba1c` ≥ 6.5%"
  Type: functional
  Method: Jest assertion — call diabetes_progression with single hba1c=6.5, expect severity=ALERT
  Expected: returns SignalResult with severity ALERT

TC-RSE-41: diabetes_progression: TREND fires when two consecutive hba1c both >= 5.7
  Source: "TREND: two consecutive `hba1c` readings both ≥ 5.7% (any order)"
  Type: functional
  Method: Jest assertion — call with two hba1c readings both = 5.8, expect severity=TREND
  Expected: returns SignalResult with severity TREND

TC-RSE-42: diabetes_progression: TREND fires when delta between any two readings >= 0.3%
  Source: "OR delta between any two readings ≥ 0.3% regardless of absolute value"
  Type: functional
  Method: Jest assertion — call with hba1c readings 5.2 and 5.5 (delta=0.3), expect TREND
  Expected: returns SignalResult with severity TREND

TC-RSE-43: diabetes_progression: WATCH fires for single hba1c >= 5.7 with fasting_glucose >= 100 within 90 days
  Source: "WATCH: single `hba1c` ≥ 5.7% with `fasting_glucose` ≥ 100 mg/dL on same or adjacent panel (within 90 days)"
  Type: functional
  Method: Jest assertion — call with hba1c=5.8 and fasting_glucose=102, expect WATCH
  Expected: returns SignalResult with severity WATCH

TC-RSE-44: diabetes_progression: returns null for normal values (hba1c=5.0, no trend)
  Source: "ALERT: any single `hba1c` ≥ 6.5%" + "TREND: two consecutive..." — implies no signal below thresholds
  Type: functional
  Method: Jest assertion — call with hba1c=5.0, expect null
  Expected: returns null

TC-RSE-45: early_renal_stress: ALERT fires when creatinine rise >= 25% between consecutive readings
  Source: "ALERT: `creatinine` rise ≥ 25% between any two consecutive readings"
  Type: functional
  Method: Jest assertion — readings 1.0 then 1.25 (25% rise), expect ALERT
  Expected: returns SignalResult with severity ALERT

TC-RSE-46: early_renal_stress: ALERT fires when creatinine > ULN male (1.2 mg/dL)
  Source: "OR latest value > ULN (M: 1.2, F: 1.0 mg/dL)"
  Type: functional
  Method: Jest assertion — male user, creatinine=1.3, expect ALERT
  Expected: returns SignalResult with severity ALERT

TC-RSE-47: early_renal_stress: TREND fires for creatinine rise >= 15% within normal range
  Source: "TREND: `creatinine` rise ≥ 15% between any two consecutive readings, even if both within normal range"
  Type: functional
  Method: Jest assertion — readings 0.9 then 1.035 (15% rise, both within range), expect TREND
  Expected: returns SignalResult with severity TREND

TC-RSE-48: early_renal_stress: requires minimum 2 creatinine readings >= 30 days apart
  Source: "Minimum data: 2 creatinine readings ≥ 30 days apart"
  Type: functional
  Method: Jest assertion — single reading or two readings < 30 days apart, expect null
  Expected: returns null when minimum data not met

TC-RSE-49: electrolyte_alert: ALERT fires on single potassium < 3.5 mmol/L
  Source: "ALERT (immediate): any single `potassium` outside 3.5–5.1 mmol/L — no trend required"
  Type: functional
  Method: Jest assertion — potassium=3.2, expect ALERT
  Expected: returns SignalResult with severity ALERT

TC-RSE-50: electrolyte_alert: ALERT fires on single potassium > 5.1 mmol/L
  Source: "ALERT (immediate): any single `potassium` outside 3.5–5.1 mmol/L — no trend required"
  Type: functional
  Method: Jest assertion — potassium=5.2, expect ALERT
  Expected: returns SignalResult with severity ALERT

TC-RSE-51: electrolyte_alert: ALERT fires on single sodium outside 136-145 mmol/L
  Source: "ALERT: any single `sodium` outside 136–145 mmol/L"
  Type: functional
  Method: Jest assertion — sodium=135, expect ALERT
  Expected: returns SignalResult with severity ALERT

TC-RSE-52: metabolic_syndrome_cluster: ALERT fires when all three criteria met within 90-day window
  Source: "ALERT: `triglycerides` ≥ 150 AND `hdl` < 40 (M) / < 50 (F) AND `fasting_glucose` ≥ 100 mg/dL" + "all three must be from panels within a 90-day window"
  Type: functional
  Method: Jest assertion — trig=160, hdl=35 (M), fasting_glucose=105, all within 90 days, expect ALERT
  Expected: returns SignalResult with severity ALERT

TC-RSE-53: metabolic_syndrome_cluster: WATCH fires when any two of three criteria met
  Source: "WATCH: any two of the three criteria met"
  Type: functional
  Method: Jest assertion — trig=160, hdl=35 (M), fasting_glucose=90, expect WATCH
  Expected: returns SignalResult with severity WATCH

TC-RSE-54: metabolic_syndrome_cluster: 90-day window strictly enforced
  Source: "all three must be from panels within a 90-day window" + "The 90-day window for compound signals must be strictly enforced"
  Type: functional
  Method: Jest assertion — all three criteria met but readings > 90 days apart, expect null
  Expected: returns null when readings outside 90-day window

TC-RSE-55: diabetic_nephropathy_risk uses 180-day window
  Source: "markers need not be from same panel but must be within 180 days of each other"
  Type: functional
  Method: Jest assertion — hba1c=6.5 and creatinine TREND, readings 100 days apart (within 180d), expect signal
  Expected: returns signal for readings within 180 days

TC-RSE-56: diabetic_nephropathy_risk: readings > 180 days apart don't trigger
  Source: "markers need not be from same panel but must be within 180 days of each other"
  Type: functional
  Method: Jest assertion — readings 200 days apart, expect null
  Expected: returns null when readings > 180 days apart

TC-RSE-57: nafld_triad uses 90-day window
  Source: "all three must be from panels within 90 days" (Signal 14)
  Type: functional
  Method: Jest assertion — all three NAFLD criteria met within 90 days, expect signal
  Expected: returns signal when within 90-day window

TC-RSE-58: b12_deficiency_anaemia uses 90-day window
  Source: "all from panels within 90 days" (Signal 15)
  Type: functional
  Method: Jest assertion — all three criteria met but readings > 90 days apart, expect null
  Expected: returns null when outside 90-day window

TC-RSE-59: vitamin_d_deficiency: ALERT fires for single reading < 20 ng/mL (no trend needed)
  Source: "ALERT: `vitamin_d` < 20 ng/mL (frank deficiency)" + "No trend required — absolute threshold is sufficient"
  Type: functional
  Method: Jest assertion — vitamin_d=15, expect ALERT
  Expected: returns SignalResult with severity ALERT

TC-RSE-60: vitamin_d_deficiency: WATCH fires for reading 20-29 ng/mL
  Source: "WATCH: `vitamin_d` 20–29 ng/mL (insufficiency)"
  Type: functional
  Method: Jest assertion — vitamin_d=25, expect WATCH
  Expected: returns SignalResult with severity WATCH

TC-RSE-61: iron_depletion: suppressed when total_wbc > 11.0
  Source: "Suppression: do NOT fire this signal if `total_wbc` > 11.0 (active infection likely inflating ferritin)"
  Type: functional
  Method: Jest assertion — ferritin=8 (below 12) AND total_wbc=12.0, expect null
  Expected: returns null (suppressed by infection marker)

TC-RSE-62: electrolyte_alert suppression bypass: ALERT electrolyte not suppressed even when acknowledged
  Source: "Do not suppress ALERT-severity electrolyte signals (Signal 11) — always surface these"
  Type: functional
  Method: grep/read signals.service.ts for suppression bypass logic for electrolyte_alert ALERT
  Expected: suppression logic explicitly excludes electrolyte_alert ALERT signals

TC-RSE-63: thyroid_dysfunction: ALERT for TSH > 10.0
  Source: "ALERT (hypothyroid): `tsh` > 10.0 µIU/mL"
  Type: functional
  Method: Jest assertion — tsh=10.1, expect ALERT
  Expected: returns SignalResult with severity ALERT

TC-RSE-64: thyroid_dysfunction: ALERT for TSH < 0.1
  Source: "ALERT (hyperthyroid): `tsh` < 0.1 µIU/mL"
  Type: functional
  Method: Jest assertion — tsh=0.05, expect ALERT
  Expected: returns SignalResult with severity ALERT

TC-RSE-65: dyslipidaemia: WATCH fires for Indian atherogenic pattern (trig >= 150 AND hdl < 40 M / < 50 F even if LDL normal)
  Source: "WATCH (Indian atherogenic pattern): `triglycerides` ≥ 150 AND `hdl` < 40 (M) / < 50 (F) on same panel — fire this even if LDL is normal"
  Type: functional
  Method: Jest assertion — trig=155, hdl=38 (M), ldl=120 (normal), expect WATCH
  Expected: returns SignalResult with severity WATCH despite normal LDL

TC-RSE-66: anaemia: ALERT fires when Hb < 13.0 for male
  Source: "ALERT: Hb below ULN (M: 13.0, F: 12.0 g/dL)"
  Type: functional
  Method: Jest assertion — male, hemoglobin=12.8, expect ALERT
  Expected: returns SignalResult with severity ALERT

TC-RSE-67: hyperuricaemia: ALERT fires when uric_acid > 7.2 for male
  Source: "ALERT: `uric_acid` > 7.2 mg/dL (M) or > 6.0 mg/dL (F) — gout crystal saturation threshold"
  Type: functional
  Method: Jest assertion — male, uric_acid=7.3, expect ALERT
  Expected: returns SignalResult with severity ALERT

TC-RSE-68: b12_deficiency: ALERT fires for vitamin_b12 < 200
  Source: "ALERT: `vitamin_b12` < 200 pg/mL"
  Type: functional
  Method: Jest assertion — vitamin_b12=150, expect ALERT
  Expected: returns SignalResult with severity ALERT

TC-RSE-69: b12_deficiency: compound escalation — b12 < 200 AND mcv > 100 escalates to ALERT
  Source: "Compound escalation: if `vitamin_b12` < 200 AND `mcv` > 100 fL → escalate WATCH → ALERT (macrocytic anaemia pattern)"
  Type: functional
  Method: Jest assertion — vitamin_b12=250 (WATCH range) AND mcv=102, expect ALERT (escalated)
  Expected: returns SignalResult with severity ALERT (escalated from WATCH)

---

## Quality Tests — Pure Function Constraint

TC-RSE-70: flags.ts has no NestJS imports
  Source: "All 15 flag functions must be pure: ... — no side effects, no DB calls inside" + "pure-function constraint (no NestJS/DB imports in flags.ts)"
  Type: quality
  Method: grep for "@nestjs/" or "import.*from '@nestjs" in src/signals/flags.ts
  Expected: zero NestJS imports found

TC-RSE-71: flags.ts has no database/store imports
  Source: "All 15 flag functions must be pure: ... no DB calls inside"
  Type: quality
  Method: grep for "store" or "db\." or "repository" or "typeorm" or "mongoose" imports in src/signals/flags.ts
  Expected: zero DB/store imports found

TC-RSE-72: flags.ts functions accept MarkerReading array parameter signature
  Source: "All 15 flag functions must be pure: `(history: MarkerReading[]) => SignalResult | null`"
  Type: quality
  Method: grep for function signatures in flags.ts matching "(history" or "MarkerReading" parameter type
  Expected: function signatures use MarkerReading[] parameter type

TC-RSE-73: unit tests exist for flag functions
  Source: "Write comprehensive unit tests for each flag function covering: normal case (no signal), borderline case, clear trigger case, minimum data case (< 2 readings)"
  Type: quality
  Method: ls/find for test files in src/signals/ (*.spec.ts or *.test.ts)
  Expected: at least one test file exists for flags

TC-RSE-74: TypeScript compiles without errors in signals module
  Source: "Backend: NestJS (TypeScript)" + general quality standard
  Type: quality
  Method: npx tsc --noEmit on signals module files
  Expected: zero TypeScript errors

---

## Negative Tests — Out of Scope Assertions

TC-RSE-75: No BP/wearable/weight inputs in flags.ts
  Source: "Out of Scope for This Epic: Generating signals from non-lab data (BP, weight, wearable data)"
  Type: negative
  Method: grep for "blood_pressure", "bp", "weight", "wearable", "steps", "heart_rate" as input markers in flags.ts
  Expected: none of these input parameters found in flag function logic

TC-RSE-76: No drug recommendations in consumerAction output
  Source: "Out of Scope for This Epic: Personalised drug or supplement recommendations" + "Never: recommend specific drugs"
  Type: negative
  Method: grep for drug/supplement names (e.g. "metformin", "statin", "insulin", "supplement", "medication") in flag consumerAction/consumerSummary strings
  Expected: no specific drug or supplement names appear

TC-RSE-77: No diagnosis language in consumer output
  Source: "Never: recommend specific drugs, diagnose conditions, use terms like 'you have diabetes', 'you are at risk of kidney failure'"
  Type: negative
  Method: grep for prohibited phrases ("you have diabetes", "you have", "diagnosed with", "kidney failure") in signals service or flags output
  Expected: prohibited diagnosis language not found in consumer-facing string generation

TC-RSE-78: No individual-level insurer data exposure in population endpoint
  Source: "Out of Scope: Any individual-level data visible to the insurer without explicit consent (that is Epic 4's responsibility)"
  Type: negative
  Method: grep/read insurer population endpoint handler — confirm it returns only aggregate/anonymised data (no userId, no name, no memberId in response)
  Expected: population endpoint does not return individual user identifiers

---

## Signal Suppression Tests

TC-RSE-79: Suppressed signal has suppressed=true when acknowledged within 30 days
  Source: "If a signal was acknowledged by the user (`acknowledgedAt` set) within the last 30 days → `suppressed: true`"
  Type: functional
  Method: Read signals.service.ts for suppress logic checking acknowledgedAt within 30 days
  Expected: suppression logic present checking 30-day window from acknowledgedAt

TC-RSE-80: Signal re-surfaces on severity escalation even if suppressed
  Source: "Re-surface any suppressed signal if severity escalates (WATCH → TREND → ALERT)"
  Type: functional
  Method: Read signals.service.ts for re-surface/escalation override logic
  Expected: code handles escalation overriding suppression

---

## Consumer Output Tests

TC-RSE-81: consumerSummary uses observational framing (data observation not clinical judgment)
  Source: "Always: frame as data observation, not clinical judgement" + example: "Your HbA1c has risen across your last 3 tests."
  Type: contract
  Method: grep/read for consumerSummary strings in flags.ts or signals.service.ts — check for observation language
  Expected: summary strings start with or use observational framing ("your X has...", "readings show...")

TC-RSE-82: signals Map added to store.ts
  Source: "In-memory store: `src/common/store.ts` — add `signals` Map for persisting computed signals"
  Type: contract
  Method: grep for "signals" Map in src/common/store.ts
  Expected: signals Map present in store.ts
