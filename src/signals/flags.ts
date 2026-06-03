import { MarkerReading, HealthSignal } from '../common/store';

type FlagResult = Omit<HealthSignal, 'signalId' | 'userId' | 'memberId' | 'computedAt' | 'acknowledgedAt' | 'suppressed'> | null;

const EPSILON = 1e-9;
function gte(a: number, b: number): boolean { return a >= b - EPSILON; }
function lte(a: number, b: number): boolean { return a <= b + EPSILON; }

function forMarker(readings: MarkerReading[], key: string): MarkerReading[] {
  return readings.filter(r => r.markerKey === key).sort((a, b) => a.testDate.localeCompare(b.testDate));
}

function daysBetween(a: string, b: string): number {
  return Math.abs(new Date(a).getTime() - new Date(b).getTime()) / (1000 * 60 * 60 * 24);
}

function withinDays(a: string, b: string, n: number): boolean {
  return daysBetween(a, b) <= n;
}

function pctChange(older: number, newer: number): number {
  return older === 0 ? 0 : ((newer - older) / older) * 100;
}

function latest(readings: MarkerReading[]): MarkerReading | undefined {
  return readings.length ? readings[readings.length - 1] : undefined;
}

// ── Flag 1: Diabetes Progression ────────────────────────────────────────────

export function flag1_diabetesProgression(
  readings: MarkerReading[],
  gender: 'Male' | 'Female',
  age: number,
): FlagResult {
  const hba1c = forMarker(readings, 'hba1c');
  const fbs = forMarker(readings, 'fasting_glucose');

  if (!hba1c.length) return null;

  let severity: 'ALERT' | 'TREND' | 'WATCH' | null = null;
  let triggerReadings: Array<{ date: string; markerKey: string; value: number; unit: string }> = [];

  // ALERT: any hba1c >= 6.5
  const alertReadings = hba1c.filter(r => gte(r.value, 6.5));
  if (alertReadings.length > 0) {
    severity = 'ALERT';
    triggerReadings = alertReadings.map(r => ({ date: r.testDate, markerKey: r.markerKey, value: r.value, unit: r.unit }));
  }

  // TREND: 2+ consecutive hba1c >= 5.7 OR delta >= 0.3 between any two
  if (!severity) {
    let trendFired = false;
    let trendTriggers: typeof triggerReadings = [];

    // 2+ consecutive >= 5.7
    for (let i = 0; i < hba1c.length - 1; i++) {
      if (gte(hba1c[i].value, 5.7) && gte(hba1c[i + 1].value, 5.7)) {
        trendFired = true;
        trendTriggers = [hba1c[i], hba1c[i + 1]].map(r => ({ date: r.testDate, markerKey: r.markerKey, value: r.value, unit: r.unit }));
        break;
      }
    }

    // delta >= 0.3 between any two
    if (!trendFired) {
      for (let i = 0; i < hba1c.length - 1; i++) {
        if (gte(Math.abs(hba1c[i + 1].value - hba1c[i].value), 0.3)) {
          trendFired = true;
          trendTriggers = [hba1c[i], hba1c[i + 1]].map(r => ({ date: r.testDate, markerKey: r.markerKey, value: r.value, unit: r.unit }));
          break;
        }
      }
    }

    if (trendFired) {
      severity = 'TREND';
      triggerReadings = trendTriggers;
    }
  }

  // WATCH: single hba1c >= 5.7 AND any fasting_glucose >= 100 within 90 days
  if (!severity) {
    const watchHba1c = hba1c.find(r => gte(r.value, 5.7));
    if (watchHba1c) {
      const nearFbs = fbs.find(f => gte(f.value, 100) && withinDays(f.testDate, watchHba1c.testDate, 90));
      if (nearFbs) {
        severity = 'WATCH';
        triggerReadings = [
          { date: watchHba1c.testDate, markerKey: watchHba1c.markerKey, value: watchHba1c.value, unit: watchHba1c.unit },
          { date: nearFbs.testDate, markerKey: nearFbs.markerKey, value: nearFbs.value, unit: nearFbs.unit },
        ];
      }
    }
  }

  if (!severity) return null;

  const latestHba1c = latest(hba1c);
  const latestValues: Record<string, number> = {};
  if (latestHba1c) latestValues['hba1c'] = latestHba1c.value;
  const latestFbs = latest(fbs);
  if (latestFbs) latestValues['fasting_glucose'] = latestFbs.value;

  let consumerSummary: string;
  if (severity === 'ALERT') {
    consumerSummary = 'Your HbA1c is in the diabetic range and requires medical attention.';
  } else if (severity === 'TREND') {
    consumerSummary = 'Your HbA1c has been rising across recent tests and is approaching the pre-diabetic range.';
  } else {
    consumerSummary = 'Your HbA1c and fasting blood sugar together suggest early metabolic risk.';
  }

  return {
    flagKey: 'diabetes_progression',
    severity,
    markers: ['hba1c', 'fasting_glucose'],
    latestValues,
    triggerReadings,
    consumerSummary,
    consumerAction: 'Discuss with your doctor and consider a repeat test in 3 months.',
  };
}

// ── Flag 2: Early Renal Stress ───────────────────────────────────────────────

export function flag2_earlyRenalStress(
  readings: MarkerReading[],
  gender: 'Male' | 'Female',
  age: number,
): FlagResult {
  const creatinine = forMarker(readings, 'creatinine');
  const bunRatio = forMarker(readings, 'bun_creatinine_ratio');

  // Need 2+ creatinine readings >= 30 days apart
  if (creatinine.length < 2) return null;
  let hasSpread = false;
  for (let i = 0; i < creatinine.length - 1; i++) {
    if (daysBetween(creatinine[i].testDate, creatinine[i + 1].testDate) >= 30) {
      hasSpread = true;
      break;
    }
  }
  if (!hasSpread) return null;

  const uln = gender === 'Male' ? 1.2 : 1.0;
  const latestCr = latest(creatinine)!;

  let severity: 'ALERT' | 'TREND' | null = null;
  let triggerReadings: Array<{ date: string; markerKey: string; value: number; unit: string }> = [];

  // ALERT: pctChange >= 25 between consecutive OR latest > ULN
  for (let i = 0; i < creatinine.length - 1; i++) {
    const pct = pctChange(creatinine[i].value, creatinine[i + 1].value);
    if (gte(pct, 25)) {
      severity = 'ALERT';
      triggerReadings = [creatinine[i], creatinine[i + 1]].map(r => ({ date: r.testDate, markerKey: r.markerKey, value: r.value, unit: r.unit }));
      break;
    }
  }
  if (!severity && latestCr.value > uln) {
    severity = 'ALERT';
    triggerReadings = [{ date: latestCr.testDate, markerKey: latestCr.markerKey, value: latestCr.value, unit: latestCr.unit }];
  }

  // TREND: pctChange >= 15
  if (!severity) {
    for (let i = 0; i < creatinine.length - 1; i++) {
      const pct = pctChange(creatinine[i].value, creatinine[i + 1].value);
      if (gte(pct, 15)) {
        severity = 'TREND';
        triggerReadings = [creatinine[i], creatinine[i + 1]].map(r => ({ date: r.testDate, markerKey: r.markerKey, value: r.value, unit: r.unit }));
        break;
      }
    }
  }

  if (!severity) return null;

  const latestValues: Record<string, number> = { creatinine: latestCr.value };
  const latestBun = latest(bunRatio);
  if (latestBun) latestValues['bun_creatinine_ratio'] = latestBun.value;

  let consumerSummary = 'Your kidney marker (creatinine) shows an upward trend, even within the normal range.';
  if (latestBun && latestBun.value > 20) {
    consumerSummary += ' Your BUN/creatinine ratio is also elevated, which may indicate dehydration or reduced kidney filtering.';
  }

  return {
    flagKey: 'early_renal_stress',
    severity,
    markers: ['creatinine', 'bun_creatinine_ratio'],
    latestValues,
    triggerReadings,
    consumerSummary,
    consumerAction: 'A kidney function panel is recommended at your next doctor visit.',
  };
}

// ── Flag 3: Dyslipidaemia ────────────────────────────────────────────────────

export function flag3_dyslipidaemia(
  readings: MarkerReading[],
  gender: 'Male' | 'Female',
  age: number,
): FlagResult {
  const ldl = forMarker(readings, 'ldl');
  const totalChol = forMarker(readings, 'total_cholesterol');
  const tg = forMarker(readings, 'triglycerides');
  const hdl = forMarker(readings, 'hdl');

  const latestLdl = latest(ldl);
  const latestTc = latest(totalChol);
  const latestTg = latest(tg);
  const latestHdl = latest(hdl);

  let severity: 'ALERT' | 'TREND' | 'WATCH' | null = null;
  let triggerReadings: Array<{ date: string; markerKey: string; value: number; unit: string }> = [];
  let consumerSummary = '';

  // ALERT: latest ldl >= 160 OR latest total_cholesterol >= 240
  if (latestLdl && latestLdl.value >= 160) {
    severity = 'ALERT';
    consumerSummary = 'Your LDL cholesterol is significantly elevated.';
    triggerReadings = [{ date: latestLdl.testDate, markerKey: latestLdl.markerKey, value: latestLdl.value, unit: latestLdl.unit }];
  } else if (latestTc && latestTc.value >= 240) {
    severity = 'ALERT';
    consumerSummary = 'Your LDL cholesterol is significantly elevated.';
    triggerReadings = [{ date: latestTc.testDate, markerKey: latestTc.markerKey, value: latestTc.value, unit: latestTc.unit }];
  }

  // TREND: ldl >= 130 on 2 consecutive readings
  if (!severity) {
    for (let i = 0; i < ldl.length - 1; i++) {
      if (ldl[i].value >= 130 && ldl[i + 1].value >= 130) {
        severity = 'TREND';
        consumerSummary = 'Your LDL cholesterol has been elevated across recent tests.';
        triggerReadings = [ldl[i], ldl[i + 1]].map(r => ({ date: r.testDate, markerKey: r.markerKey, value: r.value, unit: r.unit }));
        break;
      }
    }
  }

  // WATCH: (tg >= 150 AND hdl < threshold on readings within 7 days) OR (tg/hdl > 3.5)
  if (!severity) {
    const hdlThreshold = gender === 'Male' ? 40 : 50;
    let watchFired = false;

    if (latestTg && latestHdl) {
      // Check tg/hdl ratio
      if (latestTg.value / latestHdl.value > 3.5) {
        watchFired = true;
        triggerReadings = [
          { date: latestTg.testDate, markerKey: latestTg.markerKey, value: latestTg.value, unit: latestTg.unit },
          { date: latestHdl.testDate, markerKey: latestHdl.markerKey, value: latestHdl.value, unit: latestHdl.unit },
        ];
      }

      // Check tg >= 150 AND hdl < threshold within 7 days
      if (!watchFired) {
        for (const tgReading of tg) {
          if (tgReading.value >= 150) {
            const nearHdl = hdl.find(h => h.value < hdlThreshold && withinDays(h.testDate, tgReading.testDate, 7));
            if (nearHdl) {
              watchFired = true;
              triggerReadings = [
                { date: tgReading.testDate, markerKey: tgReading.markerKey, value: tgReading.value, unit: tgReading.unit },
                { date: nearHdl.testDate, markerKey: nearHdl.markerKey, value: nearHdl.value, unit: nearHdl.unit },
              ];
              break;
            }
          }
        }
      }
    }

    if (watchFired) {
      severity = 'WATCH';
      consumerSummary = 'Your triglyceride and HDL pattern suggests an atherogenic lipid profile common in South Asian populations.';
    }
  }

  if (!severity) return null;

  const latestValues: Record<string, number> = {};
  if (latestLdl) latestValues['ldl'] = latestLdl.value;
  if (latestTc) latestValues['total_cholesterol'] = latestTc.value;
  if (latestTg) latestValues['triglycerides'] = latestTg.value;
  if (latestHdl) latestValues['hdl'] = latestHdl.value;

  return {
    flagKey: 'dyslipidaemia',
    severity,
    markers: ['ldl', 'total_cholesterol', 'triglycerides', 'hdl'],
    latestValues,
    triggerReadings,
    consumerSummary,
    consumerAction: 'A fasting lipid panel and cardiovascular risk review with your doctor is recommended.',
  };
}

// ── Flag 4: Thyroid Dysfunction ──────────────────────────────────────────────

export function flag4_thyroidDysfunction(
  readings: MarkerReading[],
  gender: 'Male' | 'Female',
  age: number,
): FlagResult {
  const tsh = forMarker(readings, 'tsh');
  if (!tsh.length) return null;

  const latestTsh = latest(tsh)!;
  let severity: 'ALERT' | 'TREND' | 'WATCH' | null = null;
  let triggerReadings: Array<{ date: string; markerKey: string; value: number; unit: string }> = [];
  let consumerSummary = '';

  // ALERT: tsh > 10.0 (hypo) OR tsh < 0.1 (hyper)
  if (latestTsh.value > 10.0) {
    severity = 'ALERT';
    consumerSummary = 'Your TSH is significantly elevated, suggesting thyroid underactivity.';
    triggerReadings = [{ date: latestTsh.testDate, markerKey: latestTsh.markerKey, value: latestTsh.value, unit: latestTsh.unit }];
  } else if (latestTsh.value < 0.1) {
    severity = 'ALERT';
    consumerSummary = 'Your TSH is critically low, suggesting thyroid overactivity.';
    triggerReadings = [{ date: latestTsh.testDate, markerKey: latestTsh.markerKey, value: latestTsh.value, unit: latestTsh.unit }];
  }

  // TREND: tsh >= 4.0 on 2 consecutive readings
  if (!severity) {
    for (let i = 0; i < tsh.length - 1; i++) {
      if (tsh[i].value >= 4.0 && tsh[i + 1].value >= 4.0) {
        severity = 'TREND';
        consumerSummary = 'Your TSH has been trending upward, suggesting subclinical thyroid stress.';
        triggerReadings = [tsh[i], tsh[i + 1]].map(r => ({ date: r.testDate, markerKey: r.markerKey, value: r.value, unit: r.unit }));
        break;
      }
    }
  }

  // WATCH: single tsh >= 4.0 OR tsh < 0.35 on 2 consecutive readings
  if (!severity) {
    if (latestTsh.value >= 4.0) {
      severity = 'WATCH';
      consumerSummary = 'Your TSH has been trending upward, suggesting subclinical thyroid stress.';
      triggerReadings = [{ date: latestTsh.testDate, markerKey: latestTsh.markerKey, value: latestTsh.value, unit: latestTsh.unit }];
    } else {
      // tsh < 0.35 on 2 consecutive readings
      for (let i = 0; i < tsh.length - 1; i++) {
        if (tsh[i].value < 0.35 && tsh[i + 1].value < 0.35) {
          severity = 'WATCH';
          consumerSummary = 'Your TSH has been consistently low across recent tests, suggesting possible subclinical thyroid overactivity.';
          triggerReadings = [tsh[i], tsh[i + 1]].map(r => ({ date: r.testDate, markerKey: r.markerKey, value: r.value, unit: r.unit }));
          break;
        }
      }
    }
  }

  if (!severity) return null;

  return {
    flagKey: 'thyroid_dysfunction',
    severity,
    markers: ['tsh'],
    latestValues: { tsh: latestTsh.value },
    triggerReadings,
    consumerSummary,
    consumerAction: 'Discuss your thyroid results with your doctor.',
  };
}

// ── Flag 5: Anaemia ──────────────────────────────────────────────────────────

export function flag5_anaemia(
  readings: MarkerReading[],
  gender: 'Male' | 'Female',
  age: number,
): FlagResult {
  const hb = forMarker(readings, 'hemoglobin');
  const mcv = forMarker(readings, 'mcv');
  if (!hb.length) return null;

  const uln = gender === 'Male' ? 13.0 : 12.0;
  const latestHb = latest(hb)!;

  let severity: 'ALERT' | 'WATCH' | null = null;
  let triggerReadings: Array<{ date: string; markerKey: string; value: number; unit: string }> = [];
  let consumerSummary = '';

  // ALERT: latest hb < ULN
  if (latestHb.value < uln) {
    severity = 'ALERT';
    consumerSummary = 'Your haemoglobin level is below the normal range for your gender.';
    triggerReadings = [{ date: latestHb.testDate, markerKey: latestHb.markerKey, value: latestHb.value, unit: latestHb.unit }];
  }

  // WATCH: hb declining >= 1.0 between consecutive readings
  if (!severity) {
    for (let i = 0; i < hb.length - 1; i++) {
      if (hb[i].value - hb[i + 1].value >= 1.0) {
        severity = 'WATCH';
        consumerSummary = 'Your haemoglobin has been declining and may benefit from monitoring.';
        triggerReadings = [hb[i], hb[i + 1]].map(r => ({ date: r.testDate, markerKey: r.markerKey, value: r.value, unit: r.unit }));
        break;
      }
    }
  }

  if (!severity) return null;

  // Add mcv subtype note
  const latestMcv = latest(mcv);
  if (latestMcv) {
    if (latestMcv.value < 80) {
      consumerSummary += ' The pattern (low MCV) suggests iron-deficiency or thalassaemia trait.';
    } else if (latestMcv.value > 100) {
      consumerSummary += ' The pattern (high MCV) suggests B12 or folate deficiency anaemia.';
    }
  }

  const latestValues: Record<string, number> = { hemoglobin: latestHb.value };
  if (latestMcv) latestValues['mcv'] = latestMcv.value;

  return {
    flagKey: 'anaemia',
    severity,
    markers: ['hemoglobin', 'mcv'],
    latestValues,
    triggerReadings,
    consumerSummary,
    consumerAction: 'A complete blood count review with your doctor is recommended.',
  };
}

// ── Flag 6: Vitamin D Deficiency ─────────────────────────────────────────────

export function flag6_vitaminDDeficiency(
  readings: MarkerReading[],
  gender: 'Male' | 'Female',
  age: number,
): FlagResult {
  const vitD = forMarker(readings, 'vitamin_d');
  if (!vitD.length) return null;

  const latestVitD = latest(vitD)!;
  let severity: 'ALERT' | 'WATCH' | 'IMPROVING' | null = null;
  let triggerReadings: Array<{ date: string; markerKey: string; value: number; unit: string }> = [];
  let consumerSummary = '';

  // IMPROVING: need 2+ readings, previous < 30 AND current >= 30
  if (vitD.length >= 2) {
    const prev = vitD[vitD.length - 2];
    if (prev.value < 30 && latestVitD.value >= 30) {
      severity = 'IMPROVING';
      consumerSummary = 'Your Vitamin D level is improving and has reached the normal range.';
      triggerReadings = [
        { date: prev.testDate, markerKey: prev.markerKey, value: prev.value, unit: prev.unit },
        { date: latestVitD.testDate, markerKey: latestVitD.markerKey, value: latestVitD.value, unit: latestVitD.unit },
      ];
      return {
        flagKey: 'vitamin_d_deficiency',
        severity,
        markers: ['vitamin_d'],
        latestValues: { vitamin_d: latestVitD.value },
        triggerReadings,
        consumerSummary,
        consumerAction: 'Speak with your doctor about correcting your Vitamin D levels and safe sun exposure.',
      };
    }
  }

  // ALERT: latest < 20
  if (latestVitD.value < 20) {
    severity = 'ALERT';
    consumerSummary = 'Your Vitamin D level is deficient.';
    triggerReadings = [{ date: latestVitD.testDate, markerKey: latestVitD.markerKey, value: latestVitD.value, unit: latestVitD.unit }];
  }
  // WATCH: latest 20-29
  else if (latestVitD.value >= 20 && latestVitD.value < 30) {
    severity = 'WATCH';
    consumerSummary = 'Your Vitamin D level is insufficient.';
    triggerReadings = [{ date: latestVitD.testDate, markerKey: latestVitD.markerKey, value: latestVitD.value, unit: latestVitD.unit }];
  }

  if (!severity) return null;

  return {
    flagKey: 'vitamin_d_deficiency',
    severity,
    markers: ['vitamin_d'],
    latestValues: { vitamin_d: latestVitD.value },
    triggerReadings,
    consumerSummary,
    consumerAction: 'Speak with your doctor about correcting your Vitamin D levels and safe sun exposure.',
  };
}

// ── Flag 7: Liver Stress ─────────────────────────────────────────────────────

export function flag7_liverStress(
  readings: MarkerReading[],
  gender: 'Male' | 'Female',
  age: number,
): FlagResult {
  const sgpt = forMarker(readings, 'sgpt');
  if (!sgpt.length) return null;

  const uln = gender === 'Male' ? 45 : 34;
  const latestSgpt = latest(sgpt)!;

  let severity: 'ALERT' | 'TREND' | 'WATCH' | null = null;
  let triggerReadings: Array<{ date: string; markerKey: string; value: number; unit: string }> = [];
  let consumerSummary = '';

  // ALERT: sgpt > 3 * ULN
  if (latestSgpt.value > 3 * uln) {
    severity = 'ALERT';
    consumerSummary = 'Your liver enzyme (SGPT/ALT) is significantly elevated.';
    triggerReadings = [{ date: latestSgpt.testDate, markerKey: latestSgpt.markerKey, value: latestSgpt.value, unit: latestSgpt.unit }];
  }

  // TREND: sgpt above ULN on 2 consecutive readings
  if (!severity) {
    for (let i = 0; i < sgpt.length - 1; i++) {
      if (sgpt[i].value > uln && sgpt[i + 1].value > uln) {
        severity = 'TREND';
        consumerSummary = 'Your liver enzyme has been persistently elevated.';
        triggerReadings = [sgpt[i], sgpt[i + 1]].map(r => ({ date: r.testDate, markerKey: r.markerKey, value: r.value, unit: r.unit }));
        break;
      }
    }
  }

  // WATCH: sgpt rising >= 30% between consecutive within-range readings
  if (!severity) {
    for (let i = 0; i < sgpt.length - 1; i++) {
      if (sgpt[i].value <= uln && sgpt[i + 1].value <= uln) {
        const pct = pctChange(sgpt[i].value, sgpt[i + 1].value);
        if (pct >= 30) {
          severity = 'WATCH';
          consumerSummary = 'Your liver enzyme is trending upward within the normal range.';
          triggerReadings = [sgpt[i], sgpt[i + 1]].map(r => ({ date: r.testDate, markerKey: r.markerKey, value: r.value, unit: r.unit }));
          break;
        }
      }
    }
  }

  if (!severity) return null;

  return {
    flagKey: 'liver_stress',
    severity,
    markers: ['sgpt'],
    latestValues: { sgpt: latestSgpt.value },
    triggerReadings,
    consumerSummary,
    consumerAction: 'A liver function review with your doctor is advised.',
  };
}

// ── Flag 8: Hyperuricaemia ───────────────────────────────────────────────────

export function flag8_hyperuricaemia(
  readings: MarkerReading[],
  gender: 'Male' | 'Female',
  age: number,
): FlagResult {
  const uricAcid = forMarker(readings, 'uric_acid');
  if (!uricAcid.length) return null;

  const uln = gender === 'Male' ? 7.2 : 6.0;
  const watchThreshold = gender === 'Male' ? 6.0 : 5.5;
  const latestUa = latest(uricAcid)!;

  let severity: 'ALERT' | 'WATCH' | null = null;
  let triggerReadings: Array<{ date: string; markerKey: string; value: number; unit: string }> = [];
  let consumerSummary = '';

  // ALERT: latest > ULN
  if (latestUa.value > uln) {
    severity = 'ALERT';
    consumerSummary = 'Your uric acid level is above the normal range.';
    triggerReadings = [{ date: latestUa.testDate, markerKey: latestUa.markerKey, value: latestUa.value, unit: latestUa.unit }];
  }

  // WATCH: upward trend crossing watchThreshold
  if (!severity) {
    for (let i = 0; i < uricAcid.length - 1; i++) {
      if (uricAcid[i].value < watchThreshold && uricAcid[i + 1].value >= watchThreshold) {
        severity = 'WATCH';
        consumerSummary = 'Your uric acid is trending upward.';
        triggerReadings = [uricAcid[i], uricAcid[i + 1]].map(r => ({ date: r.testDate, markerKey: r.markerKey, value: r.value, unit: r.unit }));
        break;
      }
    }
  }

  if (!severity) return null;

  return {
    flagKey: 'hyperuricaemia',
    severity,
    markers: ['uric_acid'],
    latestValues: { uric_acid: latestUa.value },
    triggerReadings,
    consumerSummary,
    consumerAction: 'Discuss uric acid management with your doctor, especially if you experience joint pain.',
  };
}

// ── Flag 9: B12 Deficiency ───────────────────────────────────────────────────

export function flag9_b12Deficiency(
  readings: MarkerReading[],
  gender: 'Male' | 'Female',
  age: number,
): FlagResult {
  const b12 = forMarker(readings, 'vitamin_b12');
  const mcv = forMarker(readings, 'mcv');
  if (!b12.length) return null;

  const latestB12 = latest(b12)!;
  const latestMcv = latest(mcv);

  let severity: 'ALERT' | 'WATCH' | null = null;
  let triggerReadings: Array<{ date: string; markerKey: string; value: number; unit: string }> = [];
  let consumerSummary = '';

  // ALERT: b12 < 200 (escalate if also mcv > 100)
  if (latestB12.value < 200) {
    severity = 'ALERT';
    consumerSummary = 'Your Vitamin B12 level is deficient.';
    triggerReadings = [{ date: latestB12.testDate, markerKey: latestB12.markerKey, value: latestB12.value, unit: latestB12.unit }];
    if (latestMcv && latestMcv.value > 100) {
      consumerSummary += ' The elevated MCV confirms macrocytic anaemia due to B12 deficiency.';
    }
  }
  // WATCH: b12 200-300
  else if (latestB12.value >= 200 && latestB12.value <= 300) {
    severity = 'WATCH';
    consumerSummary = 'Your Vitamin B12 level is insufficient.';
    triggerReadings = [{ date: latestB12.testDate, markerKey: latestB12.markerKey, value: latestB12.value, unit: latestB12.unit }];
    // Compound escalation: WATCH + mcv > 100 → ALERT
    const mvcReadings = forMarker(readings, 'mcv');
    const latestMcvForEscalation = mvcReadings.length ? mvcReadings[mvcReadings.length - 1].value : null;
    if (latestMcvForEscalation !== null && latestMcvForEscalation > 100) {
      severity = 'ALERT';
      consumerSummary = 'Your Vitamin B12 level is insufficient and combined with enlarged red cell size suggests early B12-deficiency anaemia.';
    }
  }

  if (!severity) return null;

  const latestValues: Record<string, number> = { vitamin_b12: latestB12.value };
  if (latestMcv) latestValues['mcv'] = latestMcv.value;

  return {
    flagKey: 'b12_deficiency',
    severity,
    markers: ['vitamin_b12', 'mcv'],
    latestValues,
    triggerReadings,
    consumerSummary,
    consumerAction: 'Speak with your doctor about your B12 levels, especially if you follow a vegetarian diet.',
  };
}

// ── Flag 10: Iron Depletion ──────────────────────────────────────────────────

export function flag10_ironDepletion(
  readings: MarkerReading[],
  gender: 'Male' | 'Female',
  age: number,
): FlagResult {
  const ferritin = forMarker(readings, 'ferritin');
  const wbc = forMarker(readings, 'total_wbc');
  if (!ferritin.length) return null;

  const latestFerritin = latest(ferritin)!;

  // Return null if total_wbc > 11.0 within 7 days of ferritin reading
  const nearWbc = wbc.find(w => w.value > 11.0 && withinDays(w.testDate, latestFerritin.testDate, 7));
  if (nearWbc) return null;

  const isMenstruating = gender === 'Female' && age >= 15 && age <= 50;

  let severity: 'ALERT' | 'WATCH' | null = null;
  let triggerReadings: Array<{ date: string; markerKey: string; value: number; unit: string }> = [];
  let consumerSummary = '';

  // ALERT: ferritin < 12
  if (latestFerritin.value < 12) {
    severity = 'ALERT';
    consumerSummary = 'Your iron stores (ferritin) are critically low.';
    triggerReadings = [{ date: latestFerritin.testDate, markerKey: latestFerritin.markerKey, value: latestFerritin.value, unit: latestFerritin.unit }];
  }
  // WATCH: ferritin < 30 (menstruating female) or < 20 (others)
  else {
    const watchThreshold = isMenstruating ? 30 : 20;
    if (latestFerritin.value < watchThreshold) {
      severity = 'WATCH';
      consumerSummary = 'Your iron stores (ferritin) are low, which can occur before anaemia develops.';
      triggerReadings = [{ date: latestFerritin.testDate, markerKey: latestFerritin.markerKey, value: latestFerritin.value, unit: latestFerritin.unit }];
    }
  }

  if (!severity) return null;

  return {
    flagKey: 'iron_depletion',
    severity,
    markers: ['ferritin'],
    latestValues: { ferritin: latestFerritin.value },
    triggerReadings,
    consumerSummary,
    consumerAction: 'A dietary review and iron panel with your doctor is recommended.',
  };
}

// ── Flag 11: Electrolyte Alert ───────────────────────────────────────────────

export function flag11_electrolyteAlert(
  readings: MarkerReading[],
  gender: 'Male' | 'Female',
  age: number,
): FlagResult {
  const potassium = forMarker(readings, 'potassium');
  const sodium = forMarker(readings, 'sodium');
  const creatinine = forMarker(readings, 'creatinine');

  const latestK = latest(potassium);
  const latestNa = latest(sodium);

  if (!latestK && !latestNa) return null;

  let triggered = false;
  let triggerReadings: Array<{ date: string; markerKey: string; value: number; unit: string }> = [];

  if (latestK && (latestK.value < 3.5 || latestK.value > 5.1)) {
    triggered = true;
    triggerReadings.push({ date: latestK.testDate, markerKey: latestK.markerKey, value: latestK.value, unit: latestK.unit });
  }

  if (latestNa && (latestNa.value < 136 || latestNa.value > 145)) {
    triggered = true;
    triggerReadings.push({ date: latestNa.testDate, markerKey: latestNa.markerKey, value: latestNa.value, unit: latestNa.unit });
  }

  if (!triggered) return null;

  const latestValues: Record<string, number> = {};
  if (latestK) latestValues['potassium'] = latestK.value;
  if (latestNa) latestValues['sodium'] = latestNa.value;

  let consumerSummary = 'Your electrolyte levels are outside the normal range.';

  // Add renal-cardiac note if potassium > 5.5 AND creatinine trending up
  if (latestK && latestK.value > 5.5 && creatinine.length >= 2) {
    const latestCr = latest(creatinine)!;
    const prevCr = creatinine[creatinine.length - 2];
    if (latestCr.value > prevCr.value) {
      consumerSummary += ' High potassium combined with rising creatinine may indicate reduced kidney function affecting heart rhythm — this requires prompt medical attention.';
    }
  }

  return {
    flagKey: 'electrolyte_alert',
    severity: 'ALERT',
    markers: ['potassium', 'sodium'],
    latestValues,
    triggerReadings,
    consumerSummary,
    consumerAction: 'Please discuss this with your doctor promptly — electrolyte imbalances can affect heart rhythm.',
  };
}

// ── Flag 12: Metabolic Syndrome Cluster [COMPOUND] ──────────────────────────

export function flag12_metabolicSyndromeCluster(
  readings: MarkerReading[],
  gender: 'Male' | 'Female',
  age: number,
): FlagResult {
  const tgReadings = forMarker(readings, 'triglycerides');
  const hdlReadings = forMarker(readings, 'hdl');
  const fbsReadings = forMarker(readings, 'fasting_glucose');

  if (!tgReadings.length || !hdlReadings.length || !fbsReadings.length) return null;

  const hdlThreshold = gender === 'Male' ? 40 : 50;

  // Find readings all within 90 days of each other
  let bestWindow: { tg: MarkerReading; hdl: MarkerReading; fbs: MarkerReading } | null = null;

  for (const tg of tgReadings) {
    for (const hdl of hdlReadings) {
      for (const fbs of fbsReadings) {
        if (withinDays(tg.testDate, hdl.testDate, 90) &&
            withinDays(tg.testDate, fbs.testDate, 90) &&
            withinDays(hdl.testDate, fbs.testDate, 90)) {
          bestWindow = { tg, hdl, fbs };
          break;
        }
      }
      if (bestWindow) break;
    }
    if (bestWindow) break;
  }

  if (!bestWindow) return null;

  const { tg, hdl, fbs } = bestWindow;

  const tgHigh = tg.value >= 150;
  const hdlLow = hdl.value < hdlThreshold;
  const fbsHigh = fbs.value >= 100;

  const criteriaCount = [tgHigh, hdlLow, fbsHigh].filter(Boolean).length;

  if (criteriaCount < 2) return null;

  const severity = criteriaCount === 3 ? 'ALERT' : 'WATCH';

  const triggerReadings = [
    { date: tg.testDate, markerKey: tg.markerKey, value: tg.value, unit: tg.unit },
    { date: hdl.testDate, markerKey: hdl.markerKey, value: hdl.value, unit: hdl.unit },
    { date: fbs.testDate, markerKey: fbs.markerKey, value: fbs.value, unit: fbs.unit },
  ];

  const consumerSummary = severity === 'ALERT'
    ? 'Multiple metabolic markers together indicate metabolic syndrome — a significant risk factor for diabetes and cardiovascular disease.'
    : 'Two metabolic risk factors together suggest early metabolic syndrome risk.';

  return {
    flagKey: 'metabolic_syndrome_cluster',
    severity,
    markers: ['triglycerides', 'hdl', 'fasting_glucose'],
    latestValues: { triglycerides: tg.value, hdl: hdl.value, fasting_glucose: fbs.value },
    triggerReadings,
    consumerSummary,
    consumerAction: 'A comprehensive metabolic review with your doctor is strongly recommended.',
  };
}

// ── Flag 13: Diabetic Nephropathy Risk [COMPOUND] ───────────────────────────

export function flag13_diabeticNephropathyRisk(
  readings: MarkerReading[],
  gender: 'Male' | 'Female',
  age: number,
): FlagResult {
  const hba1cReadings = forMarker(readings, 'hba1c');
  const creatinineReadings = forMarker(readings, 'creatinine');

  if (!hba1cReadings.length || creatinineReadings.length < 2) return null;

  const uln = gender === 'Male' ? 1.2 : 1.0;

  // Within 180 days
  const latestHba1c = latest(hba1cReadings)!;
  const latestCr = latest(creatinineReadings)!;

  if (!withinDays(latestHba1c.testDate, latestCr.testDate, 180)) return null;

  const prevCr = creatinineReadings[creatinineReadings.length - 2];
  const crPct = pctChange(prevCr.value, latestCr.value);

  let severity: 'ALERT' | 'WATCH' | null = null;
  let triggerReadings: Array<{ date: string; markerKey: string; value: number; unit: string }> = [];
  let consumerSummary = '';

  // ALERT: hba1c >= 6.5 AND (creatinine rise >= 15% OR > ULN)
  if (latestHba1c.value >= 6.5 && (crPct >= 15 || latestCr.value > uln)) {
    severity = 'ALERT';
    consumerSummary = 'A combination of your blood sugar and kidney markers together warrants close monitoring.';
    triggerReadings = [
      { date: latestHba1c.testDate, markerKey: latestHba1c.markerKey, value: latestHba1c.value, unit: latestHba1c.unit },
      { date: latestCr.testDate, markerKey: latestCr.markerKey, value: latestCr.value, unit: latestCr.unit },
    ];
  }
  // WATCH: hba1c >= 5.7 AND creatinine rising >= 10%
  else if (latestHba1c.value >= 5.7 && crPct >= 10) {
    severity = 'WATCH';
    consumerSummary = 'A combination of your blood sugar and kidney markers together warrants close monitoring.';
    triggerReadings = [
      { date: latestHba1c.testDate, markerKey: latestHba1c.markerKey, value: latestHba1c.value, unit: latestHba1c.unit },
      { date: latestCr.testDate, markerKey: latestCr.markerKey, value: latestCr.value, unit: latestCr.unit },
    ];
  }

  if (!severity) return null;

  return {
    flagKey: 'diabetic_nephropathy_risk',
    severity,
    markers: ['hba1c', 'creatinine'],
    latestValues: { hba1c: latestHba1c.value, creatinine: latestCr.value },
    triggerReadings,
    consumerSummary,
    consumerAction: 'Your doctor should review both your blood sugar management and kidney function together.',
  };
}

// ── Flag 14: NAFLD Triad [COMPOUND] ─────────────────────────────────────────

export function flag14_nafldTriad(
  readings: MarkerReading[],
  gender: 'Male' | 'Female',
  age: number,
): FlagResult {
  const sgptReadings = forMarker(readings, 'sgpt');
  const tgReadings = forMarker(readings, 'triglycerides');
  const hba1cReadings = forMarker(readings, 'hba1c');

  if (!sgptReadings.length || !tgReadings.length || !hba1cReadings.length) return null;

  const uln = gender === 'Male' ? 45 : 34;

  const latestSgpt = latest(sgptReadings)!;
  const latestTg = latest(tgReadings)!;
  const latestHba1c = latest(hba1cReadings)!;

  // Within 90 days
  if (!withinDays(latestSgpt.testDate, latestTg.testDate, 90) ||
      !withinDays(latestSgpt.testDate, latestHba1c.testDate, 90) ||
      !withinDays(latestTg.testDate, latestHba1c.testDate, 90)) {
    return null;
  }

  let severity: 'ALERT' | 'TREND' | null = null;
  let triggerReadings: Array<{ date: string; markerKey: string; value: number; unit: string }> = [];

  // ALERT: sgpt above ULN on 2 readings AND tg >= 200 AND hba1c >= 6.0
  const sgptAboveUln = sgptReadings.filter(r => r.value > uln);
  if (sgptAboveUln.length >= 2 && latestTg.value >= 200 && latestHba1c.value >= 6.0) {
    severity = 'ALERT';
    triggerReadings = [
      { date: latestSgpt.testDate, markerKey: latestSgpt.markerKey, value: latestSgpt.value, unit: latestSgpt.unit },
      { date: latestTg.testDate, markerKey: latestTg.markerKey, value: latestTg.value, unit: latestTg.unit },
      { date: latestHba1c.testDate, markerKey: latestHba1c.markerKey, value: latestHba1c.value, unit: latestHba1c.unit },
    ];
  }

  // TREND: sgpt rising >= 30% AND tg >= 150 AND hba1c >= 5.7
  if (!severity && sgptReadings.length >= 2) {
    const prevSgpt = sgptReadings[sgptReadings.length - 2];
    const sgptPct = pctChange(prevSgpt.value, latestSgpt.value);
    if (sgptPct >= 30 && latestTg.value >= 150 && latestHba1c.value >= 5.7) {
      severity = 'TREND';
      triggerReadings = [
        { date: latestSgpt.testDate, markerKey: latestSgpt.markerKey, value: latestSgpt.value, unit: latestSgpt.unit },
        { date: latestTg.testDate, markerKey: latestTg.markerKey, value: latestTg.value, unit: latestTg.unit },
        { date: latestHba1c.testDate, markerKey: latestHba1c.markerKey, value: latestHba1c.value, unit: latestHba1c.unit },
      ];
    }
  }

  if (!severity) return null;

  return {
    flagKey: 'nafld_triad',
    severity,
    markers: ['sgpt', 'triglycerides', 'hba1c'],
    latestValues: { sgpt: latestSgpt.value, triglycerides: latestTg.value, hba1c: latestHba1c.value },
    triggerReadings,
    consumerSummary: 'A pattern of liver enzyme, triglyceride, and blood sugar levels together suggests possible metabolic liver stress.',
    consumerAction: 'A liver ultrasound and metabolic review with your doctor is recommended.',
  };
}

// ── Flag 15: B12 Deficiency Anaemia [COMPOUND] ──────────────────────────────

export function flag15_b12DeficiencyAnaemia(
  readings: MarkerReading[],
  gender: 'Male' | 'Female',
  age: number,
): FlagResult {
  const b12Readings = forMarker(readings, 'vitamin_b12');
  const hbReadings = forMarker(readings, 'hemoglobin');
  const mcvReadings = forMarker(readings, 'mcv');

  if (!b12Readings.length || !hbReadings.length || !mcvReadings.length) return null;

  const hbUln = gender === 'Male' ? 13.0 : 12.0;

  const latestB12 = latest(b12Readings)!;
  const latestHb = latest(hbReadings)!;
  const latestMcv = latest(mcvReadings)!;

  // Within 90 days
  if (!withinDays(latestB12.testDate, latestHb.testDate, 90) ||
      !withinDays(latestB12.testDate, latestMcv.testDate, 90) ||
      !withinDays(latestHb.testDate, latestMcv.testDate, 90)) {
    return null;
  }

  // ALERT: b12 < 200 AND hb < ULN AND mcv > 100
  if (latestB12.value < 200 && latestHb.value < hbUln && latestMcv.value > 100) {
    return {
      flagKey: 'b12_deficiency_anaemia',
      severity: 'ALERT',
      markers: ['vitamin_b12', 'hemoglobin', 'mcv'],
      latestValues: { vitamin_b12: latestB12.value, hemoglobin: latestHb.value, mcv: latestMcv.value },
      triggerReadings: [
        { date: latestB12.testDate, markerKey: latestB12.markerKey, value: latestB12.value, unit: latestB12.unit },
        { date: latestHb.testDate, markerKey: latestHb.markerKey, value: latestHb.value, unit: latestHb.unit },
        { date: latestMcv.testDate, markerKey: latestMcv.markerKey, value: latestMcv.value, unit: latestMcv.unit },
      ],
      consumerSummary: 'A combination of low B12, low haemoglobin, and enlarged red cell size confirms B12-deficiency anaemia.',
      consumerAction: 'Please discuss B12 treatment options with your doctor. This is a treatable condition.',
    };
  }

  return null;
}

// ── Run All Flags ────────────────────────────────────────────────────────────

export function runAllFlags(
  readings: MarkerReading[],
  gender: 'Male' | 'Female',
  age: number,
): FlagResult[] {
  return [
    flag1_diabetesProgression(readings, gender, age),
    flag2_earlyRenalStress(readings, gender, age),
    flag3_dyslipidaemia(readings, gender, age),
    flag4_thyroidDysfunction(readings, gender, age),
    flag5_anaemia(readings, gender, age),
    flag6_vitaminDDeficiency(readings, gender, age),
    flag7_liverStress(readings, gender, age),
    flag8_hyperuricaemia(readings, gender, age),
    flag9_b12Deficiency(readings, gender, age),
    flag10_ironDepletion(readings, gender, age),
    flag11_electrolyteAlert(readings, gender, age),
    flag12_metabolicSyndromeCluster(readings, gender, age),
    flag13_diabeticNephropathyRisk(readings, gender, age),
    flag14_nafldTriad(readings, gender, age),
    flag15_b12DeficiencyAnaemia(readings, gender, age),
  ];
}

// Spec-compliant named exports (flagKey aliases)
export {
  flag1_diabetesProgression      as diabetes_progression,
  flag2_earlyRenalStress         as early_renal_stress,
  flag3_dyslipidaemia            as dyslipidaemia,
  flag4_thyroidDysfunction       as thyroid_dysfunction,
  flag5_anaemia                  as anaemia,
  flag6_vitaminDDeficiency       as vitamin_d_deficiency,
  flag7_liverStress              as liver_stress,
  flag8_hyperuricaemia           as hyperuricaemia,
  flag9_b12Deficiency            as b12_deficiency,
  flag10_ironDepletion           as iron_depletion,
  flag11_electrolyteAlert        as electrolyte_alert,
  flag12_metabolicSyndromeCluster as metabolic_syndrome_cluster,
  flag13_diabeticNephropathyRisk as diabetic_nephropathy_risk,
  flag14_nafldTriad              as nafld_triad,
  flag15_b12DeficiencyAnaemia    as b12_deficiency_anaemia,
};
