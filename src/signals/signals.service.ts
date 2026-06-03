import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { db, HealthSignal } from '../common/store';
import { runAllFlags } from './flags';

@Injectable()
export class SignalsService {

  computeForMember(userId: string, memberId: string, gender: string, age: number): HealthSignal[] {
    const readings = db.findReadingsByMember(memberId);
    const results = runAllFlags(readings, gender as 'Male' | 'Female', age);

    // Build map of previously suppressed signals by flagKey for this member
    const prevSuppressed = new Map<string, HealthSignal>();
    for (const [id, sig] of db.healthSignals.entries()) {
      if (sig.memberId === memberId && sig.suppressed) {
        prevSuppressed.set(sig.flagKey, sig);
      }
    }

    // Remove all old signals for this member
    for (const [id, sig] of db.healthSignals.entries()) {
      if (sig.memberId === memberId) db.healthSignals.delete(id);
    }

    const severityRank: Record<string, number> = { WATCH: 0, IMPROVING: 0, TREND: 1, ALERT: 2 };

    const signals: HealthSignal[] = [];
    for (const result of results) {
      if (!result) continue;
      const prev = prevSuppressed.get(result.flagKey);
      // Re-surface if new severity is higher than when the user last suppressed
      const newRank = severityRank[result.severity] ?? 0;
      const prevRank = prev ? (severityRank[prev.severity] ?? 0) : -1;
      const escalated = prev && newRank > prevRank;

      const signal: HealthSignal = {
        ...result,
        signalId: uuidv4(),
        userId,
        memberId,
        computedAt: new Date(),
        acknowledgedAt: escalated ? null : (prev?.acknowledgedAt ?? null),
        suppressed: prev && !escalated ? true : false,
      };
      db.healthSignals.set(signal.signalId, signal);
      signals.push(signal);
    }
    return signals;
  }

  getSignalsForMember(memberId: string): HealthSignal[] {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const order: Record<string, number> = { ALERT: 0, TREND: 1, WATCH: 2, IMPROVING: 3 };

    return db.findSignalsByMember(memberId)
      .map(s => {
        // Auto-expire suppression after 30 days (never expire electrolyte_alert)
        if (s.suppressed && s.flagKey !== 'electrolyte_alert' && s.acknowledgedAt && s.acknowledgedAt < thirtyDaysAgo) {
          s.suppressed = false;
        }
        return s;
      })
      .filter(s => !s.suppressed)
      .sort((a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9));
  }

  getSummary(memberId: string) {
    const signals = db.findSignalsByMember(memberId).filter(s => !s.suppressed);
    return {
      alert:    signals.filter(s => s.severity === 'ALERT').length,
      trend:    signals.filter(s => s.severity === 'TREND').length,
      watch:    signals.filter(s => s.severity === 'WATCH').length,
      improving: signals.filter(s => s.severity === 'IMPROVING').length,
    };
  }

  acknowledge(signalId: string): HealthSignal {
    const signal = db.healthSignals.get(signalId);
    if (!signal) throw new Error('Signal not found');
    if (signal.flagKey !== 'electrolyte_alert') {
      signal.acknowledgedAt = new Date();
      signal.suppressed = true;
    }
    return signal;
  }

  getPopulationSummary(): Record<string, { watch: number; trend: number; alert: number }> {
    const result: Record<string, { watch: number; trend: number; alert: number }> = {};
    for (const signal of db.healthSignals.values()) {
      if (signal.suppressed) continue;
      if (!result[signal.flagKey]) result[signal.flagKey] = { watch: 0, trend: 0, alert: 0 };
      const sev = signal.severity.toLowerCase();
      if (sev === 'watch' || sev === 'trend' || sev === 'alert') {
        result[signal.flagKey][sev]++;
      }
    }
    return result;
  }
}
