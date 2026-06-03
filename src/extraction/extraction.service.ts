import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import { v4 as uuidv4 } from 'uuid';
import * as pdfParse from 'pdf-parse';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { db, Report, MarkerReading } from '../common/store';
import { MASTER_MARKERS, getMarkerMeta } from './master-markers';
import { canonicalise } from './marker-canonical';
import { formatRegistry } from './format-registry';

interface ExtractedMarker {
  canonical_name: string;
  raw_name: string;
  value: number;
  unit: string;
  ref_low: number | null;
  ref_high: number | null;
  flag: 'HIGH' | 'NORMAL' | 'LOW' | null;
  confidence: number;
}

const SYSTEM_PROMPT = `You are a medical lab report data extraction specialist. Your job is to extract test results from Indian lab reports (Dr. Lal PathLabs, Thyrocare, SRL, Apollo, Tata 1mg, Metropolis, and similar).

Extract ALL numeric test results and return them as a JSON array. For each result:
- canonical_name: map to the closest canonical marker name from this list: ${MASTER_MARKERS.map(m => m.key).join(', ')}
- raw_name: exact name as it appears in the report
- value: numeric value only (no units)
- unit: unit of measurement
- ref_low: lower bound of reference range (null if not present)
- ref_high: upper bound of reference range (null if not present)
- flag: "HIGH" if value > ref_high, "LOW" if value < ref_low, "NORMAL" if within range, null if no range given
- confidence: 0.0-1.0 score for how confident you are this extraction is correct

Return ONLY a valid JSON array. No explanation, no markdown, no code blocks. Just the raw JSON array.

Example output format:
[{"canonical_name":"hemoglobin","raw_name":"Hemoglobin","value":14.1,"unit":"g/dL","ref_low":13.0,"ref_high":17.0,"flag":"NORMAL","confidence":0.98}]

If you cannot extract any results, return an empty array: []`;

@Injectable()
export class ExtractionService {
  private readonly log = new Logger(ExtractionService.name);
  private readonly client: Anthropic;
  private readonly useStub: boolean;

  constructor(private config: ConfigService) {
    this.client = new Anthropic({ apiKey: this.config.get('ANTHROPIC_API_KEY') });
    this.useStub = config.get('USE_STUB_EXTRACTION') === 'true';
  }

  async triggerExtraction(reportId: string): Promise<{ status: string; reportId: string }> {
    const report = db.reports.get(reportId);
    if (!report || report.status === 'deleted') throw new NotFoundException('Report not found');
    if (report.status !== 'active') throw new BadRequestException('Report must be confirmed before extraction');

    report.extractionStatus = 'processing';

    // Run async — do not await
    this.runExtraction(report).catch(err => {
      this.log.error(`Extraction failed for report ${reportId}: ${err.message}`);
      report.extractionStatus = 'failed';
      report.extractionError = err.message;
    });

    return { status: 'processing', reportId };
  }

  private async runExtraction(report: Report): Promise<void> {
    const filePath = join(process.cwd(), 'uploads', report.s3Key);
    let textContent = '';
    let imageBase64: string | null = null;
    let mediaType: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp' = 'image/jpeg';

    if (report.mimeType === 'application/pdf') {
      if (existsSync(filePath)) {
        const buffer = readFileSync(filePath);
        try {
          const parsed = await (pdfParse as unknown as (buf: Buffer) => Promise<{ text: string }>)(buffer);
          textContent = parsed.text ?? '';
        } catch (e) {
          this.log.warn(`pdf-parse failed for ${report.reportId}: ${(e as Error).message}`);
        }

        // If text layer is sparse (scanned PDF), render page 1 to an image instead
        if (textContent.trim().length < 50) {
          this.log.log(`[Extraction] Sparse text in PDF ${report.reportId}, rendering page to image`);
          try {
            const rendered = await this.renderPdfPageToImage(buffer);
            if (rendered) {
              imageBase64 = rendered.base64;
              mediaType   = 'image/png';
              textContent = ''; // use vision path
            }
          } catch (e) {
            this.log.warn(`PDF render failed for ${report.reportId}: ${(e as Error).message}`);
          }
        }
      }
    } else if (['image/jpeg', 'image/png'].includes(report.mimeType)) {
      if (existsSync(filePath)) {
        const rawBuffer = readFileSync(filePath);
        const processed = await this.preprocessImage(rawBuffer, report.mimeType);
        imageBase64 = processed.toString('base64');
        mediaType   = 'image/png'; // sharp always outputs PNG after preprocessing
      }
    }

    const markers = this.useStub
      ? this.stubMarkers(report.labName)
      : await this.extractWithLLM(textContent, imageBase64, mediaType, report.labName);

    this.saveMarkers(report, markers);
    report.extractionStatus = 'completed';

    formatRegistry.record({
      labName: report.labName || 'unknown',
      fingerprint: textContent.slice(0, 200),
      markerCount: markers.length,
      lowConfidenceCount: markers.filter(m => m.confidence < 0.85).length,
      userCorrectedCount: 0,
    });
  }

  private async extractWithLLM(
    text: string,
    imageBase64: string | null,
    mediaType: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
    labName: string,
  ): Promise<ExtractedMarker[]> {
    let attempt = 0;
    while (attempt < 2) {
      try {
        const content: Anthropic.MessageParam['content'] = [];

        if (imageBase64) {
          content.push({
            type: 'image',
            source: { type: 'base64', media_type: mediaType, data: imageBase64 },
          });
          content.push({ type: 'text', text: `This is a lab report from ${labName || 'an Indian diagnostic lab'}. Extract all test results.` });
        } else {
          content.push({
            type: 'text',
            text: text
              ? `Lab report text from ${labName || 'an Indian diagnostic lab'}:\n\n${text}`
              : `Extract lab results for ${labName || 'an Indian diagnostic lab'}. No text could be extracted.`,
          });
        }

        const response = await this.client.messages.create({
          model: 'claude-sonnet-4-6',
          max_tokens: 4096,
          system: [
            {
              type: 'text',
              text: SYSTEM_PROMPT,
              cache_control: { type: 'ephemeral' },
            },
          ],
          messages: [{ role: 'user', content }],
        } as Parameters<typeof this.client.messages.create>[0]) as Anthropic.Message;

        const raw = (response.content[0] as Anthropic.TextBlock).text.trim();
        const parsed = JSON.parse(raw) as ExtractedMarker[];
        return Array.isArray(parsed) ? parsed : [];
      } catch (err) {
        attempt++;
        if (attempt >= 2) throw new Error(`LLM extraction failed after 2 attempts: ${(err as Error).message}`);
        await new Promise(r => setTimeout(r, 1000));
      }
    }
    return [];
  }

  private stubMarkers(labName: string): ExtractedMarker[] {
    this.log.log(`[STUB EXTRACTION] Returning mock markers for lab: ${labName}`);
    return [
      { canonical_name: 'hemoglobin',       raw_name: 'Hemoglobin',           value: 14.1,  unit: 'g/dL',    ref_low: 13.0, ref_high: 17.0,  flag: 'NORMAL', confidence: 0.98 },
      { canonical_name: 'hba1c',            raw_name: 'HbA1c',                value: 5.8,   unit: '%',       ref_low: 4.0,  ref_high: 5.6,   flag: 'HIGH',   confidence: 0.97 },
      { canonical_name: 'fasting_glucose',  raw_name: 'Fasting Blood Glucose', value: 105,   unit: 'mg/dL',   ref_low: 70,   ref_high: 99,    flag: 'HIGH',   confidence: 0.95 },
      { canonical_name: 'total_cholesterol',raw_name: 'Cholesterol - Total',   value: 195,   unit: 'mg/dL',   ref_low: 0,    ref_high: 199,   flag: 'NORMAL', confidence: 0.96 },
      { canonical_name: 'ldl',              raw_name: 'LDL Cholesterol',       value: 128,   unit: 'mg/dL',   ref_low: 0,    ref_high: 99,    flag: 'HIGH',   confidence: 0.93 },
      { canonical_name: 'hdl',              raw_name: 'HDL Cholesterol',       value: 42,    unit: 'mg/dL',   ref_low: 40,   ref_high: 999,   flag: 'NORMAL', confidence: 0.94 },
      { canonical_name: 'triglycerides',    raw_name: 'Triglycerides',         value: 145,   unit: 'mg/dL',   ref_low: 0,    ref_high: 149,   flag: 'NORMAL', confidence: 0.96 },
      { canonical_name: 'tsh',              raw_name: 'TSH',                   value: 2.8,   unit: 'µIU/mL',  ref_low: 0.35, ref_high: 4.94,  flag: 'NORMAL', confidence: 0.97 },
      { canonical_name: 'vitamin_d',        raw_name: 'Vitamin D (25-OH)',     value: 18.5,  unit: 'ng/mL',   ref_low: 30,   ref_high: 100,   flag: 'LOW',    confidence: 0.91 },
      { canonical_name: 'vitamin_b12',      raw_name: 'Vitamin B12',           value: 320,   unit: 'pg/mL',   ref_low: 200,  ref_high: 900,   flag: 'NORMAL', confidence: 0.90 },
      { canonical_name: 'creatinine',       raw_name: 'Creatinine',            value: 0.92,  unit: 'mg/dL',   ref_low: 0.7,  ref_high: 1.2,   flag: 'NORMAL', confidence: 0.98 },
      { canonical_name: 'uric_acid',        raw_name: 'Uric Acid',             value: 6.8,   unit: 'mg/dL',   ref_low: 3.5,  ref_high: 7.2,   flag: 'NORMAL', confidence: 0.95 },
      { canonical_name: 'sgpt',             raw_name: 'SGPT (ALT)',            value: 38,    unit: 'U/L',     ref_low: 0,    ref_high: 45,    flag: 'NORMAL', confidence: 0.96 },
      { canonical_name: 'platelet_count',   raw_name: 'Platelet Count',        value: 245,   unit: '10^3/µL', ref_low: 150,  ref_high: 410,   flag: 'NORMAL', confidence: 0.97 },
      { canonical_name: 'total_wbc',        raw_name: 'Total Leucocyte Count', value: 7.8,   unit: '10^3/µL', ref_low: 4,    ref_high: 10,    flag: 'NORMAL', confidence: 0.95 },
      // Low-confidence marker to test the review flow
      { canonical_name: 'ferritin',         raw_name: 'Ferritin',              value: 28.5,  unit: 'ng/mL',   ref_low: 24,   ref_high: 336,   flag: 'NORMAL', confidence: 0.72 },
    ];
  }

  private async renderPdfPageToImage(
    pdfBuffer: Buffer,
  ): Promise<{ base64: string } | null> {
    try {
      // Dynamically import pdfjs-dist to avoid top-level canvas issues
      const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs').catch(
        () => import('pdfjs-dist'),
      );

      const loadingTask = (pdfjsLib as any).getDocument({ data: new Uint8Array(pdfBuffer) });
      const pdfDoc = await loadingTask.promise;
      const page   = await pdfDoc.getPage(1);

      const scale    = 2.0; // 2× scale ≈ 150-200 DPI for typical A4 report
      const viewport = page.getViewport({ scale });

      // Use the canvas npm package for Node.js
      const { createCanvas } = await import('canvas');
      const canvas  = createCanvas(viewport.width, viewport.height);
      const context = canvas.getContext('2d');

      await page.render({
        canvasContext: context as any,
        viewport,
      }).promise;

      const rawPng   = canvas.toBuffer('image/png');
      const sharp    = (await import('sharp')).default;
      const enhanced = await sharp(rawPng)
        .normalise()
        .sharpen({ sigma: 0.8 })
        .png({ quality: 90 })
        .toBuffer();
      return { base64: enhanced.toString('base64') };
    } catch (e) {
      this.log.warn(`renderPdfPageToImage error: ${(e as Error).message}`);
      return null;
    }
  }

  private async preprocessImage(buffer: Buffer, mimeType: string): Promise<Buffer> {
    try {
      const sharp = (await import('sharp')).default;
      return await sharp(buffer)
        .rotate()                      // auto-rotate based on EXIF orientation
        .resize({
          width: 2000,
          height: 2800,
          fit: 'inside',               // max dimensions for A4 at ~200 DPI, don't upscale
          withoutEnlargement: true,
        })
        .normalise()                   // stretch contrast to use full dynamic range
        .sharpen({ sigma: 0.8 })       // mild sharpening for text clarity
        .png({ quality: 90 })
        .toBuffer();
    } catch (e) {
      this.log.warn(`Image preprocessing failed, using original: ${(e as Error).message}`);
      return buffer;                   // graceful fallback — use original if sharp fails
    }
  }

  private saveMarkers(report: Report, markers: ExtractedMarker[]): void {
    // Remove any previously extracted markers for this report
    for (const [id, m] of db.markerReadings.entries()) {
      if (m.reportId === report.reportId) db.markerReadings.delete(id);
    }

    const member = db.familyMembers.get(report.memberId);

    for (const m of markers) {
      const canonical = m.canonical_name || canonicalise(m.raw_name) || null;
      if (!canonical) continue;

      const value = this.normaliseUnit(canonical, m.value, m.unit);
      const refLow  = m.ref_low  !== null ? this.normaliseUnit(canonical, m.ref_low, m.unit)  : null;
      const refHigh = m.ref_high !== null ? this.normaliseUnit(canonical, m.ref_high, m.unit) : null;

      // Fallback ref ranges from master list if not in report
      let finalLow  = refLow;
      let finalHigh = refHigh;
      if (finalLow === null || finalHigh === null) {
        const meta = getMarkerMeta(canonical);
        if (meta) {
          const gender = (member?.gender === 'Female') ? 'Female' : 'Male';
          finalLow  = meta.refRanges[gender].low;
          finalHigh = meta.refRanges[gender].high;
        }
      }

      const flag: 'HIGH' | 'NORMAL' | 'LOW' =
        finalHigh !== null && value > finalHigh ? 'HIGH'
        : finalLow !== null && value < finalLow ? 'LOW'
        : 'NORMAL';

      // Resolve userId from member
      const userId = member ? member.userId : '';

      const reading: MarkerReading = {
        recordId:    uuidv4(),
        reportId:    report.reportId,
        memberId:    report.memberId,
        userId,
        markerKey:   canonical,
        value,
        unit:        m.unit,
        refLow:      finalLow,
        refHigh:     finalHigh,
        flag,
        confidence:  m.confidence,
        needsReview: m.confidence < 0.85,
        testDate:    report.testDate,
        extractedAt: new Date(),
        confirmedAt: m.confidence >= 0.85 ? new Date() : null,
      };
      db.markerReadings.set(reading.recordId, reading);
    }
  }

  private normaliseUnit(markerKey: string, value: number, unit: string): number {
    const u = unit.toLowerCase().trim();
    if ((markerKey === 'fasting_glucose' || markerKey === 'estimated_avg_glucose') && u === 'mmol/l') {
      return Math.round(value * 18.0182 * 10) / 10;
    }
    if (markerKey === 'creatinine' && u === 'µmol/l') {
      return Math.round((value / 88.4) * 100) / 100;
    }
    if (markerKey === 'vitamin_d' && u === 'nmol/l') {
      return Math.round((value / 2.496) * 10) / 10;
    }
    return value;
  }

  getMarkers(reportId: string) {
    const markers = db.findMarkersByReport(reportId);
    const report = db.reports.get(reportId);
    return {
      reportId,
      extractionStatus: report?.extractionStatus ?? 'not_started',
      markerCount: markers.length,
      needsReviewCount: markers.filter(m => m.needsReview && !m.confirmedAt).length,
      markers: markers.map(({ confidence, needsReview, extractedAt, confirmedAt, ...m }) => ({
        ...m, confidence, needsReview, confirmedAt,
      })),
    };
  }

  confirmMarkers(reportId: string, userId: string): { confirmed: number } {
    const markers = db.findMarkersByReport(reportId);
    let confirmed = 0;
    for (const m of markers) {
      if (!m.confirmedAt) { m.confirmedAt = new Date(); confirmed++; }
    }
    return { confirmed };
  }

  updateMarker(
    reportId: string,
    markerKey: string,
    value: number,
    unit?: string,
    refLow?: number,
    refHigh?: number,
  ): MarkerReading {
    const marker = db.findMarkersByReport(reportId).find(m => m.markerKey === markerKey);
    if (!marker) throw new NotFoundException(`Marker ${markerKey} not found for report ${reportId}`);

    marker.value     = value;
    if (unit !== undefined)    marker.unit     = unit;
    if (refLow !== undefined)  marker.refLow   = refLow;
    if (refHigh !== undefined) marker.refHigh  = refHigh;
    marker.flag      = marker.refHigh !== null && value > marker.refHigh ? 'HIGH'
                     : marker.refLow  !== null && value < marker.refLow  ? 'LOW' : 'NORMAL';
    marker.confirmedAt = new Date();
    marker.needsReview = false;
    marker.confidence  = 1.0;
    return marker;
  }

  getQualityReport() {
    return formatRegistry.getReport();
  }
}
