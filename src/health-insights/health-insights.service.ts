import { Injectable, OnModuleInit, NotFoundException, Logger } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';

export interface MarkerValue { v: number; u: string; lo: number; hi: number; f: string }
export interface PanelReport  { date: string; m: Record<string, MarkerValue> }
export interface Panel        { name: string; icon: string; color: string; reports: PanelReport[] }
export interface User         { id: string; name: string; gender: string; age: number; city: string; lab: string; panels: Record<string, Panel> }

const CRITICAL = new Set([
  'hba1c','hemoglobin','total_cholesterol','tsh','creatinine',
  'vitamin_d','ldl','sgpt','platelet_count','fasting_glucose','vitamin_b12',
]);

const TREND_ORDER = [
  'hba1c','hemoglobin','total_cholesterol','tsh',
  'vitamin_d','ldl','creatinine','fasting_glucose','sgpt','ferritin',
];

@Injectable()
export class HealthInsightsService implements OnModuleInit {
  private readonly log = new Logger(HealthInsightsService.name);
  private users: User[] = [];
  private userMap = new Map<string, User>();

  onModuleInit() {
    const path = join(process.cwd(), '..', 'healthvault-web', 'src', 'data', 'healthData.json');
    try {
      const { users } = JSON.parse(readFileSync(path, 'utf-8'));
      this.users = users;
      for (const u of users) this.userMap.set(u.id, u);
      this.log.log(`Loaded ${users.length} users from health data`);
    } catch (e) {
      this.log.error(`Could not load healthData.json from ${path}: ${e.message}`);
    }
  }

  listUsers() {
    return this.users.map(({ id, name, gender, age, city, lab }) => ({ id, name, gender, age, city, lab }));
  }

  getUser(id: string): User {
    const u = this.userMap.get(id);
    if (!u) throw new NotFoundException('User not found');
    return u;
  }

  getUserSummary(id: string) {
    const u = this.getUser(id);

    let totalW = 0, normalW = 0;
    const alerts: Array<{ panelKey: string; panelName: string; panelIcon: string; panelColor: string; marker: string; value: number; unit: string; refLow: number; refHigh: number; flag: string; date: string }> = [];
    let latestDate = '';
    let totalReports = 0;

    for (const [pk, panel] of Object.entries(u.panels)) {
      totalReports += panel.reports.length;
      const latest = panel.reports[panel.reports.length - 1];
      if (latest.date > latestDate) latestDate = latest.date;
      for (const [mk, m] of Object.entries(latest.m)) {
        const w = CRITICAL.has(mk) ? 2 : 1;
        totalW += w;
        if (m.f === 'N') normalW += w;
        else alerts.push({ panelKey: pk, panelName: panel.name, panelIcon: panel.icon, panelColor: panel.color, marker: mk, value: m.v, unit: m.u, refLow: m.lo, refHigh: m.hi, flag: m.f, date: latest.date });
      }
    }

    alerts.sort((a, b) => (CRITICAL.has(b.marker) ? 1 : 0) - (CRITICAL.has(a.marker) ? 1 : 0));
    const score = totalW ? Math.round((normalW / totalW) * 100) : 0;
    const criticalAlerts = alerts.filter(a => CRITICAL.has(a.marker));

    return {
      id: u.id, name: u.name, gender: u.gender, age: u.age, city: u.city, lab: u.lab,
      score, alerts, criticalAlerts,
      normalCount: totalW > 0 ? normalW : 0,
      totalMarkers: totalW,
      panelCount: Object.keys(u.panels).length,
      totalReports,
      latestDate,
    };
  }

  getUserPanels(id: string) {
    const u = this.getUser(id);
    // Return panels sorted: most abnormal first
    const sorted = Object.entries(u.panels).sort(([, a], [, b]) => {
      const aBad = Object.values(a.reports[a.reports.length - 1].m).filter(m => m.f !== 'N').length;
      const bBad = Object.values(b.reports[b.reports.length - 1].m).filter(m => m.f !== 'N').length;
      return bBad - aBad;
    });
    return Object.fromEntries(sorted);
  }

  getUserTrends(id: string) {
    const u = this.getUser(id);

    // Collect all marker time-series across panels
    const map: Record<string, { unit: string; lo: number; hi: number; points: { date: string; v: number; f: string }[] }> = {};
    for (const panel of Object.values(u.panels)) {
      for (const report of panel.reports) {
        for (const [mk, m] of Object.entries(report.m)) {
          if (!map[mk]) map[mk] = { unit: m.u, lo: m.lo, hi: m.hi, points: [] };
          map[mk].points.push({ date: report.date, v: m.v, f: m.f });
        }
      }
    }

    // Dedupe by date, sort
    for (const s of Object.values(map)) {
      const byDate: Record<string, { date: string; v: number; f: string }> = {};
      for (const p of s.points) byDate[p.date] = p;
      s.points = Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date));
    }

    // Return up to 4: priority order, 2+ points only
    const multi = Object.entries(map).filter(([, s]) => s.points.length >= 2);
    const ordered = TREND_ORDER.map(mk => multi.find(([k]) => k === mk)).filter(Boolean) as [string, typeof map[string]][];
    const rest = multi.filter(([mk]) => !TREND_ORDER.includes(mk));
    const trends = [...ordered, ...rest].slice(0, 4);

    return trends.map(([mk, s]) => ({
      marker: mk,
      unit: s.unit,
      refLow: s.lo,
      refHigh: s.hi,
      points: s.points,
    }));
  }

  getBenchmark(marker: string, gender: string) {
    const sameGender = this.users.filter(u => u.gender === gender);
    const withMarker = sameGender.filter(u => {
      for (const p of Object.values(u.panels)) {
        if (marker in p.reports[p.reports.length - 1].m) return true;
      }
      return false;
    });
    if (withMarker.length < 3) return null;
    const normalCount = withMarker.filter(u => {
      for (const p of Object.values(u.panels)) {
        const l = p.reports[p.reports.length - 1];
        if (marker in l.m) return l.m[marker].f === 'N';
      }
      return false;
    }).length;
    return { normalPct: Math.round((normalCount / withMarker.length) * 100), total: withMarker.length };
  }

  /** Returns normalPct for every marker in one shot — avoids N round-trips from frontend. */
  getBenchmarkTable(gender: string): Record<string, number> {
    const sameGender = this.users.filter(u => u.gender === gender);

    // Collect all markers and their normal/total counts
    const counts: Record<string, { normal: number; total: number }> = {};
    for (const u of sameGender) {
      for (const panel of Object.values(u.panels)) {
        const latest = panel.reports[panel.reports.length - 1];
        for (const [mk, m] of Object.entries(latest.m)) {
          if (!counts[mk]) counts[mk] = { normal: 0, total: 0 };
          counts[mk].total += 1;
          if (m.f === 'N') counts[mk].normal += 1;
        }
      }
    }

    const table: Record<string, number> = {};
    for (const [mk, { normal, total }] of Object.entries(counts)) {
      if (total >= 3) table[mk] = Math.round((normal / total) * 100);
    }
    return table;
  }
}
