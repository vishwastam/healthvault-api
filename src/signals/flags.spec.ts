import { MarkerReading } from '../common/store';
import {
  flag1_diabetesProgression,
  flag2_earlyRenalStress,
  flag3_dyslipidaemia,
  flag11_electrolyteAlert,
  flag12_metabolicSyndromeCluster,
} from './flags';

function r(
  markerKey: string,
  value: number,
  testDate: string,
  memberId = 'm1',
  extra: Partial<MarkerReading> = {},
): MarkerReading {
  return {
    recordId: Math.random().toString(),
    reportId: 'r1',
    memberId,
    userId: 'u1',
    markerKey,
    value,
    unit: '',
    refLow: null,
    refHigh: null,
    flag: 'NORMAL',
    confidence: 1.0,
    needsReview: false,
    testDate,
    extractedAt: new Date(),
    confirmedAt: new Date(),
    ...extra,
  };
}

// ── Flag 1: Diabetes Progression ────────────────────────────────────────────

describe('flag1_diabetesProgression', () => {
  it('no_data → returns null when no readings', () => {
    expect(flag1_diabetesProgression([], 'Male', 40)).toBeNull();
  });

  it('no_data → returns null when only fasting_glucose readings (no hba1c)', () => {
    const readings = [r('fasting_glucose', 110, '2024-01-01')];
    expect(flag1_diabetesProgression(readings, 'Male', 40)).toBeNull();
  });

  it('clear_trigger → ALERT when hba1c >= 6.5', () => {
    const readings = [r('hba1c', 6.8, '2024-01-01')];
    const result = flag1_diabetesProgression(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('ALERT');
    expect(result!.flagKey).toBe('diabetes_progression');
  });

  it('clear_trigger → TREND when 2 consecutive hba1c both >= 5.7', () => {
    const readings = [
      r('hba1c', 5.8, '2024-01-01'),
      r('hba1c', 5.9, '2024-04-01'),
    ];
    const result = flag1_diabetesProgression(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('TREND');
  });

  it('clear_trigger → TREND when delta between hba1c readings >= 0.3', () => {
    const readings = [
      r('hba1c', 5.2, '2024-01-01'),
      r('hba1c', 5.6, '2024-04-01'),
    ];
    const result = flag1_diabetesProgression(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('TREND');
  });

  it('clear_trigger → WATCH when single hba1c >= 5.7 AND fasting_glucose >= 100 within 90 days', () => {
    const readings = [
      r('hba1c', 5.8, '2024-01-01'),
      r('fasting_glucose', 105, '2024-02-01'),
    ];
    const result = flag1_diabetesProgression(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('WATCH');
  });

  it('below_threshold → returns null when hba1c < 5.7 and no fbs trigger', () => {
    const readings = [
      r('hba1c', 5.4, '2024-01-01'),
      r('fasting_glucose', 95, '2024-01-15'),
    ];
    expect(flag1_diabetesProgression(readings, 'Male', 40)).toBeNull();
  });

  it('below_threshold → ALERT takes priority over TREND', () => {
    const readings = [
      r('hba1c', 5.8, '2024-01-01'),
      r('hba1c', 6.5, '2024-04-01'),
    ];
    const result = flag1_diabetesProgression(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('ALERT');
  });
});

// ── Flag 2: Early Renal Stress ───────────────────────────────────────────────

describe('flag2_earlyRenalStress', () => {
  it('no_data → returns null when no creatinine readings', () => {
    expect(flag2_earlyRenalStress([], 'Male', 40)).toBeNull();
  });

  it('no_data → returns null when only one creatinine reading', () => {
    const readings = [r('creatinine', 1.0, '2024-01-01')];
    expect(flag2_earlyRenalStress(readings, 'Male', 40)).toBeNull();
  });

  it('no_data → returns null when 2 creatinine readings less than 30 days apart', () => {
    const readings = [
      r('creatinine', 1.0, '2024-01-01'),
      r('creatinine', 1.2, '2024-01-20'),
    ];
    expect(flag2_earlyRenalStress(readings, 'Male', 40)).toBeNull();
  });

  it('clear_trigger → ALERT when latest creatinine > ULN for male (1.2)', () => {
    const readings = [
      r('creatinine', 0.9, '2024-01-01'),
      r('creatinine', 1.3, '2024-02-15'),
    ];
    const result = flag2_earlyRenalStress(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('ALERT');
    expect(result!.flagKey).toBe('early_renal_stress');
  });

  it('clear_trigger → ALERT when pctChange >= 25 between consecutive readings', () => {
    const readings = [
      r('creatinine', 0.8, '2024-01-01'),
      r('creatinine', 1.02, '2024-02-15'),
    ];
    // pctChange = (1.02 - 0.8) / 0.8 * 100 = 27.5%
    const result = flag2_earlyRenalStress(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('ALERT');
  });

  it('clear_trigger → TREND when pctChange >= 15 (within range)', () => {
    const readings = [
      r('creatinine', 0.8, '2024-01-01'),
      r('creatinine', 0.93, '2024-02-15'),
    ];
    // pctChange = (0.93 - 0.8) / 0.8 * 100 = 16.25%
    const result = flag2_earlyRenalStress(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('TREND');
  });

  it('below_threshold → returns null when creatinine stable and within range', () => {
    const readings = [
      r('creatinine', 0.8, '2024-01-01'),
      r('creatinine', 0.85, '2024-02-15'),
    ];
    // pctChange = 6.25% — below 15%
    expect(flag2_earlyRenalStress(readings, 'Male', 40)).toBeNull();
  });

  it('below_threshold → uses female ULN of 1.0', () => {
    const readings = [
      r('creatinine', 0.7, '2024-01-01'),
      r('creatinine', 0.9, '2024-02-15'),
    ];
    // latest 0.9 < 1.0 ULN for Female, pctChange = 28.6% → ALERT
    const result = flag2_earlyRenalStress(readings, 'Female', 35);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('ALERT');
  });
});

// ── Flag 3: Dyslipidaemia ────────────────────────────────────────────────────

describe('flag3_dyslipidaemia', () => {
  it('no_data → returns null when no lipid readings', () => {
    expect(flag3_dyslipidaemia([], 'Male', 40)).toBeNull();
  });

  it('no_data → returns null when ldl below all thresholds', () => {
    const readings = [r('ldl', 100, '2024-01-01')];
    expect(flag3_dyslipidaemia(readings, 'Male', 40)).toBeNull();
  });

  it('clear_trigger → ALERT when latest ldl >= 160', () => {
    const readings = [r('ldl', 165, '2024-01-01')];
    const result = flag3_dyslipidaemia(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('ALERT');
    expect(result!.flagKey).toBe('dyslipidaemia');
  });

  it('clear_trigger → ALERT when total_cholesterol >= 240', () => {
    const readings = [r('total_cholesterol', 245, '2024-01-01')];
    const result = flag3_dyslipidaemia(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('ALERT');
  });

  it('clear_trigger → TREND when ldl >= 130 on 2 consecutive readings', () => {
    const readings = [
      r('ldl', 132, '2024-01-01'),
      r('ldl', 138, '2024-04-01'),
    ];
    const result = flag3_dyslipidaemia(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('TREND');
  });

  it('clear_trigger → WATCH when tg/hdl > 3.5', () => {
    const readings = [
      r('triglycerides', 200, '2024-01-01'),
      r('hdl', 35, '2024-01-01'),
    ];
    // tg/hdl = 200/35 = 5.71 > 3.5
    const result = flag3_dyslipidaemia(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('WATCH');
  });

  it('clear_trigger → WATCH when tg >= 150 and hdl < threshold within 7 days (female)', () => {
    const readings = [
      r('triglycerides', 155, '2024-01-01'),
      r('hdl', 45, '2024-01-03'),
    ];
    // Female threshold = 50, hdl 45 < 50
    const result = flag3_dyslipidaemia(readings, 'Female', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('WATCH');
  });

  it('below_threshold → returns null when ldl between 130-159 on single reading', () => {
    const readings = [r('ldl', 140, '2024-01-01')];
    expect(flag3_dyslipidaemia(readings, 'Male', 40)).toBeNull();
  });
});

// ── Flag 11: Electrolyte Alert ───────────────────────────────────────────────

describe('flag11_electrolyteAlert', () => {
  it('no_data → returns null when no electrolyte readings', () => {
    expect(flag11_electrolyteAlert([], 'Male', 40)).toBeNull();
  });

  it('no_data → returns null when potassium and sodium are in normal range', () => {
    const readings = [
      r('potassium', 4.0, '2024-01-01'),
      r('sodium', 140, '2024-01-01'),
    ];
    expect(flag11_electrolyteAlert(readings, 'Male', 40)).toBeNull();
  });

  it('clear_trigger → ALERT when potassium < 3.5', () => {
    const readings = [r('potassium', 3.2, '2024-01-01')];
    const result = flag11_electrolyteAlert(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('ALERT');
    expect(result!.flagKey).toBe('electrolyte_alert');
  });

  it('clear_trigger → ALERT when potassium > 5.1', () => {
    const readings = [r('potassium', 5.5, '2024-01-01')];
    const result = flag11_electrolyteAlert(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('ALERT');
  });

  it('clear_trigger → ALERT when sodium < 136', () => {
    const readings = [r('sodium', 130, '2024-01-01')];
    const result = flag11_electrolyteAlert(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('ALERT');
  });

  it('clear_trigger → ALERT when sodium > 145', () => {
    const readings = [r('sodium', 150, '2024-01-01')];
    const result = flag11_electrolyteAlert(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('ALERT');
  });

  it('clear_trigger → adds renal-cardiac note when potassium > 5.5 AND creatinine trending up', () => {
    const readings = [
      r('potassium', 5.7, '2024-01-01'),
      r('creatinine', 0.9, '2023-12-01'),
      r('creatinine', 1.1, '2024-01-01'),
    ];
    const result = flag11_electrolyteAlert(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.consumerSummary).toContain('kidney function');
  });

  it('below_threshold → returns null when potassium exactly at boundary (3.5)', () => {
    const readings = [r('potassium', 3.5, '2024-01-01')];
    expect(flag11_electrolyteAlert(readings, 'Male', 40)).toBeNull();
  });

  it('below_threshold → returns null when sodium exactly at boundary (136)', () => {
    const readings = [r('sodium', 136, '2024-01-01')];
    expect(flag11_electrolyteAlert(readings, 'Male', 40)).toBeNull();
  });
});

// ── Flag 12: Metabolic Syndrome Cluster ─────────────────────────────────────

describe('flag12_metabolicSyndromeCluster', () => {
  it('no_data → returns null when no readings', () => {
    expect(flag12_metabolicSyndromeCluster([], 'Male', 40)).toBeNull();
  });

  it('no_data → returns null when missing one marker type', () => {
    const readings = [
      r('triglycerides', 160, '2024-01-01'),
      r('hdl', 35, '2024-01-01'),
      // no fasting_glucose
    ];
    expect(flag12_metabolicSyndromeCluster(readings, 'Male', 40)).toBeNull();
  });

  it('no_data → returns null when readings are > 90 days apart', () => {
    const readings = [
      r('triglycerides', 160, '2024-01-01'),
      r('hdl', 35, '2024-01-01'),
      r('fasting_glucose', 110, '2024-06-01'), // > 90 days from tg
    ];
    expect(flag12_metabolicSyndromeCluster(readings, 'Male', 40)).toBeNull();
  });

  it('clear_trigger → ALERT when all 3 criteria met within 90 days', () => {
    const readings = [
      r('triglycerides', 160, '2024-01-01'),
      r('hdl', 35, '2024-01-05'),  // < male threshold 40
      r('fasting_glucose', 105, '2024-01-10'),
    ];
    const result = flag12_metabolicSyndromeCluster(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('ALERT');
    expect(result!.flagKey).toBe('metabolic_syndrome_cluster');
  });

  it('clear_trigger → WATCH when only 2 criteria met within 90 days', () => {
    const readings = [
      r('triglycerides', 160, '2024-01-01'),
      r('hdl', 35, '2024-01-05'),  // < male threshold 40
      r('fasting_glucose', 90, '2024-01-10'), // below 100 threshold
    ];
    const result = flag12_metabolicSyndromeCluster(readings, 'Male', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('WATCH');
  });

  it('clear_trigger → uses female HDL threshold of 50', () => {
    const readings = [
      r('triglycerides', 160, '2024-01-01'),
      r('hdl', 45, '2024-01-05'),  // < female threshold 50
      r('fasting_glucose', 105, '2024-01-10'),
    ];
    const result = flag12_metabolicSyndromeCluster(readings, 'Female', 40);
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('ALERT');
  });

  it('below_threshold → returns null when only 1 criterion met', () => {
    const readings = [
      r('triglycerides', 160, '2024-01-01'),     // tg >= 150 ✓
      r('hdl', 50, '2024-01-05'),     // hdl >= 40 (male) ✗
      r('fasting_glucose', 90, '2024-01-10'), // fbs < 100 ✗
    ];
    expect(flag12_metabolicSyndromeCluster(readings, 'Male', 40)).toBeNull();
  });
});
