export interface MarkerMeta {
  key: string;
  label: string;
  unit: string;
  panel: string;
  refRanges: {
    Male:   { low: number; high: number };
    Female: { low: number; high: number };
    Default?: { low: number; high: number };
  };
}

export const MASTER_MARKERS: MarkerMeta[] = [
  // CBC
  { key: 'hemoglobin',      label: 'Hemoglobin',          unit: 'g/dL',        panel: 'CBC',
    refRanges: { Male: { low: 13.0, high: 17.0 }, Female: { low: 12.0, high: 15.0 } } },
  { key: 'rbc',             label: 'RBC Count',            unit: 'mili/cu.mm',  panel: 'CBC',
    refRanges: { Male: { low: 4.5, high: 5.5 }, Female: { low: 3.8, high: 4.8 } } },
  { key: 'hct',             label: 'Haematocrit (HCT)',    unit: '%',           panel: 'CBC',
    refRanges: { Male: { low: 40, high: 50 }, Female: { low: 36, high: 46 } } },
  { key: 'mcv',             label: 'MCV',                  unit: 'fL',          panel: 'CBC',
    refRanges: { Male: { low: 83, high: 101 }, Female: { low: 83, high: 101 } } },
  { key: 'mch',             label: 'MCH',                  unit: 'pg',          panel: 'CBC',
    refRanges: { Male: { low: 27, high: 32 }, Female: { low: 27, high: 32 } } },
  { key: 'mchc',            label: 'MCHC',                 unit: 'g/dL',        panel: 'CBC',
    refRanges: { Male: { low: 31.5, high: 34.5 }, Female: { low: 31.5, high: 34.5 } } },
  { key: 'rdw_cv',          label: 'RDW-CV',               unit: '%',           panel: 'CBC',
    refRanges: { Male: { low: 11.5, high: 14 }, Female: { low: 11.5, high: 14 } } },
  { key: 'total_wbc',       label: 'Total WBC Count',      unit: '10^3/µL',     panel: 'CBC',
    refRanges: { Male: { low: 4, high: 10 }, Female: { low: 4, high: 10 } } },
  { key: 'neutrophils',     label: 'Neutrophils',          unit: '%',           panel: 'CBC',
    refRanges: { Male: { low: 40, high: 80 }, Female: { low: 40, high: 80 } } },
  { key: 'lymphocytes',     label: 'Lymphocytes',          unit: '%',           panel: 'CBC',
    refRanges: { Male: { low: 20, high: 40 }, Female: { low: 20, high: 40 } } },
  { key: 'monocytes',       label: 'Monocytes',            unit: '%',           panel: 'CBC',
    refRanges: { Male: { low: 2, high: 10 }, Female: { low: 2, high: 10 } } },
  { key: 'eosinophils',     label: 'Eosinophils',          unit: '%',           panel: 'CBC',
    refRanges: { Male: { low: 1, high: 6 }, Female: { low: 1, high: 6 } } },
  { key: 'basophils',       label: 'Basophils',            unit: '%',           panel: 'CBC',
    refRanges: { Male: { low: 0, high: 2 }, Female: { low: 0, high: 2 } } },
  { key: 'platelet_count',  label: 'Platelet Count',       unit: '10^3/µL',     panel: 'CBC',
    refRanges: { Male: { low: 150, high: 410 }, Female: { low: 150, high: 410 } } },
  { key: 'mpv',             label: 'MPV',                  unit: 'fL',          panel: 'CBC',
    refRanges: { Male: { low: 6.5, high: 12 }, Female: { low: 6.5, high: 12 } } },
  { key: 'pdw',             label: 'PDW',                  unit: 'fL',          panel: 'CBC',
    refRanges: { Male: { low: 9, high: 17 }, Female: { low: 9, high: 17 } } },
  // LFT
  { key: 'bilirubin_total', label: 'Total Bilirubin',      unit: 'mg/dL',       panel: 'LFT',
    refRanges: { Male: { low: 0.3, high: 1.2 }, Female: { low: 0.3, high: 1.2 } } },
  { key: 'bilirubin_direct',label: 'Direct Bilirubin',     unit: 'mg/dL',       panel: 'LFT',
    refRanges: { Male: { low: 0, high: 0.5 }, Female: { low: 0, high: 0.5 } } },
  { key: 'bilirubin_indirect',label:'Indirect Bilirubin',  unit: 'mg/dL',       panel: 'LFT',
    refRanges: { Male: { low: 0.2, high: 0.8 }, Female: { low: 0.2, high: 0.8 } } },
  { key: 'protein_total',   label: 'Total Protein',        unit: 'g/dL',        panel: 'LFT',
    refRanges: { Male: { low: 6.2, high: 8.1 }, Female: { low: 6.4, high: 8.3 } } },
  { key: 'albumin',         label: 'Albumin',              unit: 'g/dL',        panel: 'LFT',
    refRanges: { Male: { low: 3.2, high: 4.6 }, Female: { low: 3.5, high: 5.0 } } },
  { key: 'globulin',        label: 'Globulin',             unit: 'g/dL',        panel: 'LFT',
    refRanges: { Male: { low: 2.1, high: 3.9 }, Female: { low: 2.1, high: 3.9 } } },
  { key: 'ag_ratio',        label: 'A/G Ratio',            unit: 'Ratio',       panel: 'LFT',
    refRanges: { Male: { low: 0.8, high: 2.1 }, Female: { low: 0.8, high: 2.1 } } },
  { key: 'sgot',            label: 'SGOT (AST)',           unit: 'U/L',         panel: 'LFT',
    refRanges: { Male: { low: 11, high: 34 }, Female: { low: 11, high: 34 } } },
  { key: 'sgpt',            label: 'SGPT (ALT)',           unit: 'U/L',         panel: 'LFT',
    refRanges: { Male: { low: 0, high: 45 }, Female: { low: 0, high: 34 } } },
  { key: 'alkaline_phosphatase', label: 'Alkaline Phosphatase', unit: 'U/L',   panel: 'LFT',
    refRanges: { Male: { low: 50, high: 116 }, Female: { low: 46, high: 122 } } },
  { key: 'ggt',             label: 'GGT',                  unit: 'U/L',         panel: 'LFT',
    refRanges: { Male: { low: 12, high: 55 }, Female: { low: 9, high: 38 } } },
  // KFT
  { key: 'bun',             label: 'BUN',                  unit: 'mg/dL',       panel: 'KFT',
    refRanges: { Male: { low: 7.0, high: 18.7 }, Female: { low: 7.0, high: 18.7 } } },
  { key: 'urea',            label: 'Urea',                 unit: 'mg/dL',       panel: 'KFT',
    refRanges: { Male: { low: 14.9, high: 40.0 }, Female: { low: 14.9, high: 40.0 } } },
  { key: 'creatinine',      label: 'Creatinine',           unit: 'mg/dL',       panel: 'KFT',
    refRanges: { Male: { low: 0.7, high: 1.2 }, Female: { low: 0.5, high: 1.0 } } },
  { key: 'uric_acid',       label: 'Uric Acid',            unit: 'mg/dL',       panel: 'KFT',
    refRanges: { Male: { low: 3.5, high: 7.2 }, Female: { low: 2.6, high: 6.0 } } },
  { key: 'sodium',          label: 'Sodium',               unit: 'mmol/L',      panel: 'KFT',
    refRanges: { Male: { low: 136, high: 145 }, Female: { low: 136, high: 145 } } },
  { key: 'potassium',       label: 'Potassium',            unit: 'mmol/L',      panel: 'KFT',
    refRanges: { Male: { low: 3.5, high: 5.1 }, Female: { low: 3.5, high: 5.1 } } },
  { key: 'chloride',        label: 'Chloride',             unit: 'mmol/L',      panel: 'KFT',
    refRanges: { Male: { low: 98, high: 107 }, Female: { low: 98, high: 107 } } },
  { key: 'bun_creatinine_ratio', label: 'BUN/Creatinine Ratio', unit: 'Ratio', panel: 'KFT',
    refRanges: { Male: { low: 12, high: 20 }, Female: { low: 12, high: 20 } } },
  // Lipid
  { key: 'total_cholesterol', label: 'Total Cholesterol',  unit: 'mg/dL',       panel: 'Lipid',
    refRanges: { Male: { low: 0, high: 199 }, Female: { low: 0, high: 199 } } },
  { key: 'triglycerides',   label: 'Triglycerides',        unit: 'mg/dL',       panel: 'Lipid',
    refRanges: { Male: { low: 0, high: 149 }, Female: { low: 0, high: 149 } } },
  { key: 'hdl',             label: 'HDL Cholesterol',      unit: 'mg/dL',       panel: 'Lipid',
    refRanges: { Male: { low: 40, high: 999 }, Female: { low: 50, high: 999 } } },
  { key: 'ldl',             label: 'LDL Cholesterol',      unit: 'mg/dL',       panel: 'Lipid',
    refRanges: { Male: { low: 0, high: 99 }, Female: { low: 0, high: 99 } } },
  { key: 'vldl',            label: 'VLDL',                 unit: 'mg/dL',       panel: 'Lipid',
    refRanges: { Male: { low: 0, high: 30 }, Female: { low: 0, high: 30 } } },
  { key: 'tc_hdl_ratio',    label: 'TC:HDL Ratio',         unit: 'Ratio',       panel: 'Lipid',
    refRanges: { Male: { low: 0, high: 4.0 }, Female: { low: 0, high: 4.0 } } },
  { key: 'ldl_hdl_ratio',   label: 'LDL:HDL Ratio',        unit: 'Ratio',       panel: 'Lipid',
    refRanges: { Male: { low: 0, high: 2.5 }, Female: { low: 0, high: 2.5 } } },
  { key: 'non_hdl_cholesterol', label: 'Non-HDL Cholesterol', unit: 'mg/dL',   panel: 'Lipid',
    refRanges: { Male: { low: 0, high: 129 }, Female: { low: 0, high: 129 } } },
  // Thyroid
  { key: 't3_total',        label: 'T3 Total',             unit: 'ng/mL',       panel: 'Thyroid',
    refRanges: { Male: { low: 0.35, high: 1.93 }, Female: { low: 0.35, high: 1.93 } } },
  { key: 't4_total',        label: 'T4 Total',             unit: 'µg/dL',       panel: 'Thyroid',
    refRanges: { Male: { low: 4.87, high: 11.72 }, Female: { low: 4.87, high: 11.72 } } },
  { key: 'tsh',             label: 'TSH',                  unit: 'µIU/mL',      panel: 'Thyroid',
    refRanges: { Male: { low: 0.35, high: 4.94 }, Female: { low: 0.35, high: 4.94 } } },
  // Diabetes
  { key: 'hba1c',           label: 'HbA1c',                unit: '%',           panel: 'Diabetes',
    refRanges: { Male: { low: 4.0, high: 5.6 }, Female: { low: 4.0, high: 5.6 } } },
  { key: 'fasting_glucose', label: 'Fasting Blood Glucose', unit: 'mg/dL',     panel: 'Diabetes',
    refRanges: { Male: { low: 70, high: 99 }, Female: { low: 70, high: 99 } } },
  { key: 'estimated_avg_glucose', label: 'Est. Avg Glucose', unit: 'mg/dL',    panel: 'Diabetes',
    refRanges: { Male: { low: 70, high: 125 }, Female: { low: 70, high: 125 } } },
  // Vitamins & Iron
  { key: 'vitamin_d',       label: 'Vitamin D (25-OH)',    unit: 'ng/mL',       panel: 'Vitamins',
    refRanges: { Male: { low: 30, high: 100 }, Female: { low: 30, high: 100 } } },
  { key: 'vitamin_b12',     label: 'Vitamin B12',          unit: 'pg/mL',       panel: 'Vitamins',
    refRanges: { Male: { low: 200, high: 900 }, Female: { low: 200, high: 900 } } },
  { key: 'ferritin',        label: 'Ferritin',             unit: 'ng/mL',       panel: 'Vitamins',
    refRanges: { Male: { low: 24, high: 336 }, Female: { low: 12, high: 150 } } },
  // Urine
  { key: 'specific_gravity', label: 'Specific Gravity',   unit: '',            panel: 'Urine',
    refRanges: { Male: { low: 1.003, high: 1.035 }, Female: { low: 1.003, high: 1.035 } } },
  { key: 'ph',              label: 'pH',                   unit: '',            panel: 'Urine',
    refRanges: { Male: { low: 4.6, high: 8.0 }, Female: { low: 4.6, high: 8.0 } } },
];

export const MARKER_KEYS = new Set(MASTER_MARKERS.map(m => m.key));

export function getMarkerMeta(key: string): MarkerMeta | undefined {
  return MASTER_MARKERS.find(m => m.key === key);
}
