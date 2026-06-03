interface FormatLog {
  labName: string;
  fingerprint: string;   // first 200 chars of extracted text
  markerCount: number;
  lowConfidenceCount: number;
  userCorrectedCount: number;
  timestamp: Date;
}

class FormatRegistry {
  private logs: FormatLog[] = [];

  record(log: Omit<FormatLog, 'timestamp'>): void {
    this.logs.push({ ...log, timestamp: new Date() });
    const recent = this.logs.filter(l => l.labName === log.labName).slice(-20);
    const errRate = recent.length
      ? recent.reduce((s, l) => s + l.userCorrectedCount, 0) /
        recent.reduce((s, l) => s + Math.max(l.markerCount, 1), 0)
      : 0;
    if (errRate > 0.05) {
      console.warn(`[ExtractionQuality] High correction rate for lab "${log.labName}": ${(errRate * 100).toFixed(1)}%`);
    }
  }

  getReport() {
    const byLab: Record<string, { total: number; corrected: number; lowConf: number; rate: string }> = {};
    for (const log of this.logs) {
      if (!byLab[log.labName]) byLab[log.labName] = { total: 0, corrected: 0, lowConf: 0, rate: '0%' };
      byLab[log.labName].total += log.markerCount;
      byLab[log.labName].corrected += log.userCorrectedCount;
      byLab[log.labName].lowConf += log.lowConfidenceCount;
    }
    for (const [lab, stats] of Object.entries(byLab)) {
      stats.rate = stats.total ? `${((stats.corrected / stats.total) * 100).toFixed(1)}%` : '0%';
    }
    return { byLab, totalReports: this.logs.length };
  }
}

export const formatRegistry = new FormatRegistry();
