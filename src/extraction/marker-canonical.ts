// Maps every known raw name variant (lowercase, trimmed) → canonical key
export const CANONICAL_MAP: Record<string, string> = {
  // HbA1c
  'glycosylated hemoglobin': 'hba1c', 'glycosylated haemoglobin': 'hba1c',
  'hba1c': 'hba1c', 'hba1c %': 'hba1c', 'hb1ac': 'hba1c', 'ghb': 'hba1c',
  'glycated hemoglobin': 'hba1c', 'glycohaemoglobin': 'hba1c', 'a1c': 'hba1c',
  // Hemoglobin
  'hemoglobin': 'hemoglobin', 'haemoglobin': 'hemoglobin', 'hb': 'hemoglobin',
  'hgb': 'hemoglobin',
  // RBC
  'rbc': 'rbc', 'rbc count': 'rbc', 'red blood cell count': 'rbc', 'red blood cells': 'rbc',
  'erythrocytes': 'rbc',
  // HCT
  'hct': 'hct', 'haematocrit': 'hct', 'hematocrit': 'hct', 'pcv': 'hct',
  'packed cell volume': 'hct',
  // MCV
  'mcv': 'mcv', 'mean corpuscular volume': 'mcv',
  // MCH
  'mch': 'mch', 'mean corpuscular hemoglobin': 'mch', 'mean corpuscular haemoglobin': 'mch',
  // MCHC
  'mchc': 'mchc', 'mean corpuscular hemoglobin concentration': 'mchc',
  'mean corpuscular haemoglobin concentration': 'mchc',
  // RDW
  'rdw': 'rdw_cv', 'rdw-cv': 'rdw_cv', 'rdw cv': 'rdw_cv',
  'red cell distribution width': 'rdw_cv',
  // WBC
  'wbc': 'total_wbc', 'total leucocyte count': 'total_wbc', 'tlc': 'total_wbc',
  'total leukocyte count': 'total_wbc', 'total wbc': 'total_wbc',
  'white blood cells': 'total_wbc', 'white blood cell count': 'total_wbc',
  // Differential
  'neutrophils': 'neutrophils', 'neutrophil': 'neutrophils', 'seg': 'neutrophils',
  'lymphocytes': 'lymphocytes', 'lymphocyte': 'lymphocytes',
  'monocytes': 'monocytes', 'monocyte': 'monocytes',
  'eosinophils': 'eosinophils', 'eosinophil': 'eosinophils',
  'basophils': 'basophils', 'basophil': 'basophils',
  // Platelets
  'platelet count': 'platelet_count', 'platelets': 'platelet_count', 'plt': 'platelet_count',
  'thrombocytes': 'platelet_count',
  'mpv': 'mpv', 'mean platelet volume': 'mpv',
  'pdw': 'pdw', 'platelet distribution width': 'pdw',
  // Bilirubin
  'bilirubin total': 'bilirubin_total', 'bilirubin-total': 'bilirubin_total',
  'total bilirubin': 'bilirubin_total', 'serum bilirubin total': 'bilirubin_total',
  'bilirubin direct': 'bilirubin_direct', 'direct bilirubin': 'bilirubin_direct',
  'bilirubin-direct': 'bilirubin_direct', 'conjugated bilirubin': 'bilirubin_direct',
  'bilirubin indirect': 'bilirubin_indirect', 'indirect bilirubin': 'bilirubin_indirect',
  'unconjugated bilirubin': 'bilirubin_indirect',
  // Protein
  'total protein': 'protein_total', 'protein total': 'protein_total',
  'serum protein': 'protein_total', 'proteins total': 'protein_total',
  'albumin': 'albumin', 'serum albumin': 'albumin',
  'globulin': 'globulin', 'serum globulin': 'globulin',
  'a/g ratio': 'ag_ratio', 'albumin globulin ratio': 'ag_ratio', 'ag ratio': 'ag_ratio',
  // Liver enzymes
  'sgot': 'sgot', 'ast': 'sgot', 'aspartate transaminase': 'sgot',
  'aspartate aminotransferase': 'sgot', 'aspartate aminotransferase (sgot)': 'sgot',
  'sgpt': 'sgpt', 'alt': 'sgpt', 'alanine transaminase': 'sgpt',
  'alanine aminotransferase': 'sgpt', 'alanine transaminase (sgpt)': 'sgpt',
  'alkaline phosphatase': 'alkaline_phosphatase', 'alp': 'alkaline_phosphatase',
  'alk phosphatase': 'alkaline_phosphatase',
  'ggt': 'ggt', 'gamma gt': 'ggt', 'gamma-gt': 'ggt',
  'gamma glutamyltransferase': 'ggt', 'gamma glutamyl transferase': 'ggt',
  // Kidney
  'bun': 'bun', 'blood urea nitrogen': 'bun', 'urea nitrogen': 'bun',
  'urea': 'urea', 'blood urea': 'urea', 'serum urea': 'urea',
  'creatinine': 'creatinine', 'serum creatinine': 'creatinine',
  'uric acid': 'uric_acid', 'serum uric acid': 'uric_acid',
  'sodium': 'sodium', 'serum sodium': 'sodium', 'na': 'sodium',
  'potassium': 'potassium', 'serum potassium': 'potassium', 'k': 'potassium',
  'chloride': 'chloride', 'serum chloride': 'chloride', 'cl': 'chloride',
  'bun/creatinine ratio': 'bun_creatinine_ratio', 'bun creatinine ratio': 'bun_creatinine_ratio',
  // Lipid
  'cholesterol': 'total_cholesterol', 'total cholesterol': 'total_cholesterol',
  'cholesterol total': 'total_cholesterol', 'serum cholesterol': 'total_cholesterol',
  'triglycerides': 'triglycerides', 'triglyceride': 'triglycerides',
  'tg': 'triglycerides', 'serum triglycerides': 'triglycerides',
  'hdl': 'hdl', 'hdl cholesterol': 'hdl', 'hdl-c': 'hdl',
  'high density lipoprotein': 'hdl', 'hdl-cholesterol': 'hdl',
  'ldl': 'ldl', 'ldl cholesterol': 'ldl', 'ldl-c': 'ldl',
  'low density lipoprotein': 'ldl', 'ldl-cholesterol': 'ldl',
  'vldl': 'vldl', 'vldl cholesterol': 'vldl', 'vldl-c': 'vldl',
  'tc/hdl ratio': 'tc_hdl_ratio', 'cholesterol hdl ratio': 'tc_hdl_ratio',
  'cholesterol : hdl cholesterol': 'tc_hdl_ratio',
  'ldl/hdl ratio': 'ldl_hdl_ratio', 'ldl hdl ratio': 'ldl_hdl_ratio',
  'non hdl cholesterol': 'non_hdl_cholesterol', 'non-hdl cholesterol': 'non_hdl_cholesterol',
  // Thyroid
  't3': 't3_total', 't3 total': 't3_total', 'total t3': 't3_total', 'triiodothyronine': 't3_total',
  't4': 't4_total', 't4 total': 't4_total', 'total t4': 't4_total', 'thyroxine': 't4_total',
  'tsh': 'tsh', 'thyroid stimulating hormone': 'tsh', 'thyrotropin': 'tsh',
  'thyroid stimulating hormone - ultra sensitive': 'tsh',
  // Glucose
  'fasting blood glucose': 'fasting_glucose', 'fasting glucose': 'fasting_glucose',
  'fbs': 'fasting_glucose', 'glucose fasting': 'fasting_glucose',
  'fasting blood sugar': 'fasting_glucose', 'fbg': 'fasting_glucose',
  'estimated average glucose': 'estimated_avg_glucose', 'eag': 'estimated_avg_glucose',
  // Vitamins
  'vitamin d': 'vitamin_d', '25-oh vitamin d': 'vitamin_d', 'vitamin d3': 'vitamin_d',
  '25 hydroxy vitamin d': 'vitamin_d', 'vitamin d (25-oh)': 'vitamin_d',
  'vitamin b12': 'vitamin_b12', 'b12': 'vitamin_b12', 'cobalamin': 'vitamin_b12',
  'cyanocobalamin': 'vitamin_b12',
  'ferritin': 'ferritin', 'serum ferritin': 'ferritin',
  // Urine
  'specific gravity': 'specific_gravity', 'urine specific gravity': 'specific_gravity',
  'ph': 'ph', 'urine ph': 'ph',
};

export function canonicalise(rawName: string): string | null {
  const key = rawName.toLowerCase().trim().replace(/\s+/g, ' ');
  return CANONICAL_MAP[key] ?? null;
}
