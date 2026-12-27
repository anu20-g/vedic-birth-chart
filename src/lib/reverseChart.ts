import * as Astro from 'astronomy-engine';
import {
  angularDiff,
  computeAnglesTropical,
  computeAyanamsa,
  computeLunarNodeTropical,
  degToDMS,
  norm360,
  SIGNS,
} from './astro';

export interface TargetPlanetConstraint {
  id: 'Asc' | 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu';
  signIdx: number | null; // 0..11 or null if unknown
  degInSign: number | null; // 0..29.99 or null if only sign known
}

export interface FixedLocation {
  name: string;
  lat: number;
  lon: number;
  tz: string;
  offsetMinutes: number;
}

export interface OcrWordBox {
  text: string;
  confidence: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}

export interface ReverseCandidate {
  utcDate: Date;
  dob: string; // local date under fixed location offset
  tob: string; // local time HH:MM:SS under fixed location offset
  validWindow: string | null; // local HH:MM → HH:MM window when exact degree is missing
  utcOffset: string;
  offsetMinutes: number;
  lat: number;
  lon: number;
  tz: string;
  locationLabel: string;
  confidence: number; // 0..100
  avgErrorDeg: number;
  maxErrorDeg: number;
  matchedCount: number;
  totalConstraints: number;
  perPlanetErrors: Array<{ id: string; expected: string; actual: string; errDeg: number }>;
  locationNote: string;
}

export interface PreprocessedImages {
  enhancedDataUrl: string;
  binaryDataUrl: string;
  wasInverted: boolean;
  width: number;
  height: number;
}

const PLANET_IDS: TargetPlanetConstraint['id'][] = [
  'Asc', 'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu',
];

const PLANET_ALIASES: Array<{ id: TargetPlanetConstraint['id']; re: RegExp }> = [
  { id: 'Asc', re: /\b(asc(?:endant|end)?|lagna|lag|lg|rising|as)\b/i },
  { id: 'Sun', re: /\b(surya|sun|sur|su|5u)\b/i },
  { id: 'Moon', re: /\b(chandra|chand|moon|mon|mo|m0|ch)\b/i },
  { id: 'Mars', re: /\b(mangal|mang|mars|mar|ma)\b/i },
  { id: 'Mercury', re: /\b(mercury|merc|budha?|bud|mer|me|bu)\b/i },
  { id: 'Jupiter', re: /\b(jupiter|brihaspati|brih|guru|jup|ju|gu)\b/i },
  { id: 'Venus', re: /\b(shukra|shuk|venus|ven|ve|sk)\b/i },
  { id: 'Saturn', re: /\b(shani|shan|saturn|sat|sa|5a|sh)\b/i },
  { id: 'Rahu', re: /\b(rahu|rah|ra)\b/i },
  { id: 'Ketu', re: /\b(ketu|ket|ke)\b/i },
];

const SIGN_NAME_MAP: Array<{ idx: number; re: RegExp }> = [
  { idx: 0, re: /\b(aries|mesha?|ari|ar)\b/i },
  { idx: 1, re: /\b(taurus|vrishabha?|vrish|tau|ta)\b/i },
  { idx: 2, re: /\b(gemini|mithuna?|gem|ge)\b/i },
  { idx: 3, re: /\b(cancer|karka?|kark|can|cn)\b/i },
  { idx: 4, re: /\b(leo|simha?|le)\b/i },
  { idx: 5, re: /\b(virgo|kanya?|vir|vi)\b/i },
  { idx: 6, re: /\b(libra|tula?|lib|li)\b/i },
  { idx: 7, re: /\b(scorpio|vrishchika?|sco|sc)\b/i },
  { idx: 8, re: /\b(sagittarius|sagitt|dhanu?|sag|sg)\b/i },
  { idx: 9, re: /\b(capricorn|makara?|cap|cp)\b/i },
  { idx: 10, re: /\b(aquarius|kumbha?|aqu|aq)\b/i },
  { idx: 11, re: /\b(pisces|meena?|pis|pi)\b/i },
];

function emptyConstraints(): TargetPlanetConstraint[] {
  return PLANET_IDS.map((id) => ({ id, signIdx: null, degInSign: null }));
}

function fillRahuKetuMirror(list: TargetPlanetConstraint[]): TargetPlanetConstraint[] {
  const out = list.map((c) => ({ ...c }));
  const rahu = out.find((c) => c.id === 'Rahu')!;
  const ketu = out.find((c) => c.id === 'Ketu')!;
  if (rahu.signIdx !== null && ketu.signIdx === null) {
    ketu.signIdx = (rahu.signIdx + 6) % 12;
    ketu.degInSign = rahu.degInSign;
  } else if (ketu.signIdx !== null && rahu.signIdx === null) {
    rahu.signIdx = (ketu.signIdx + 6) % 12;
    rahu.degInSign = ketu.degInSign;
  }
  return out;
}

/**
 * Upscales, auto-inverts dark-mode charts, contrast-stretches grayscale (Pass 1),
 * and produces an Otsu-thresholded black/white canvas (Pass 2) for high-accuracy OCR.
 */
export async function preprocessChartImage(imgUrl: string): Promise<PreprocessedImages> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Failed to load image for OCR preprocessing.'));
    el.src = imgUrl;
  });

  const maxDim = Math.max(1, img.naturalWidth, img.naturalHeight);
  const rawScale = maxDim < 900 ? 2.2 : maxDim < 1400 ? 1.6 : 1.0;
  const scale = Math.min(rawScale, 2400 / maxDim);
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const cGray = document.createElement('canvas');
  cGray.width = w;
  cGray.height = h;
  const ctxG = cGray.getContext('2d')!;
  ctxG.imageSmoothingEnabled = true;
  ctxG.imageSmoothingQuality = 'high';
  ctxG.drawImage(img, 0, 0, w, h);

  const imgData = ctxG.getImageData(0, 0, w, h);
  const d = imgData.data;
  const n = w * h;
  const lum = new Uint8Array(n);
  let sum = 0;

  for (let i = 0; i < n; i++) {
    const v = Math.round(0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]);
    lum[i] = v;
    sum += v;
  }

  const wasInverted = sum / Math.max(1, n) < 128;
  const hist = new Int32Array(256);
  for (let i = 0; i < n; i++) {
    const v = wasInverted ? 255 - lum[i] : lum[i];
    lum[i] = v;
    hist[v]++;
  }

  // Percentile contrast stretch (2% .. 98%)
  const loCut = Math.floor(n * 0.02);
  const hiCut = Math.floor(n * 0.98);
  let acc = 0;
  let pLo = 0;
  let pHi = 255;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= loCut) { pLo = v; break; }
  }
  acc = 0;
  for (let v = 255; v >= 0; v--) {
    acc += hist[v];
    if (acc >= n - hiCut) { pHi = v; break; }
  }
  const span = Math.max(1, pHi - pLo);

  const enhHist = new Int32Array(256);
  const grayData = ctxG.createImageData(w, h);
  for (let i = 0; i < n; i++) {
    const s = Math.max(0, Math.min(255, Math.round(((lum[i] - pLo) * 255) / span)));
    lum[i] = s;
    enhHist[s]++;
    grayData.data[i * 4] = s;
    grayData.data[i * 4 + 1] = s;
    grayData.data[i * 4 + 2] = s;
    grayData.data[i * 4 + 3] = 255;
  }
  ctxG.putImageData(grayData, 0, 0);
  const enhancedDataUrl = cGray.toDataURL('image/png');

  // Otsu global threshold for crisp binary pass (handles colored Kundli backgrounds cleanly)
  let totalWeight = 0;
  for (let v = 0; v < 256; v++) totalWeight += v * enhHist[v];
  let sumB = 0;
  let wB = 0;
  let maxVar = -1;
  let threshold = 150;
  for (let t = 0; t < 256; t++) {
    wB += enhHist[t];
    if (wB === 0) continue;
    const wF = n - wB;
    if (wF === 0) break;
    sumB += t * enhHist[t];
    const mB = sumB / wB;
    const mF = (totalWeight - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > maxVar) {
      maxVar = between;
      threshold = t;
    }
  }

  const cBin = document.createElement('canvas');
  cBin.width = w;
  cBin.height = h;
  const ctxB = cBin.getContext('2d')!;
  const binData = ctxB.createImageData(w, h);
  for (let i = 0; i < n; i++) {
    const bv = lum[i] < threshold ? 0 : 255;
    binData.data[i * 4] = bv;
    binData.data[i * 4 + 1] = bv;
    binData.data[i * 4 + 2] = bv;
    binData.data[i * 4 + 3] = 255;
  }
  ctxB.putImageData(binData, 0, 0);
  const binaryDataUrl = cBin.toDataURL('image/png');

  return { enhancedDataUrl, binaryDataUrl, wasInverted, width: w, height: h };
}

function cleanLineForTokens(raw: string): string {
  return raw
    .replace(/[*^~•|[\]()]/g, ' ')
    .replace(/(\d)\s*[oOº°]/g, '$1°')
    .replace(/[’′`]/g, "'")
    .replace(/[“”″]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractDegreeFromSegment(seg: string): number | null {
  const dms = seg.match(/\b(\d{1,2})\s*°\s*(\d{1,2})?(?:\s*'\s*(\d{1,2}))?/);
  if (dms) {
    const deg = Number(dms[1]);
    const min = Number(dms[2] || 0);
    const sec = Number(dms[3] || 0);
    if (deg >= 0 && deg < 30 && min < 60 && sec < 60) {
      return Math.round((deg + min / 60 + sec / 3600) * 100) / 100;
    }
  }
  const colon = seg.match(/\b(\d{1,2})[:\-](\d{2})(?:[:\-](\d{2}))?\b/);
  if (colon) {
    const deg = Number(colon[1]);
    const min = Number(colon[2]);
    const sec = Number(colon[3] || 0);
    if (deg >= 0 && deg < 30 && min < 60 && sec < 60) {
      return Math.round((deg + min / 60 + sec / 3600) * 100) / 100;
    }
  }
  const dec = seg.match(/\b(\d{1,2}\.\d{1,4})\b/);
  if (dec) {
    const val = Number(dec[1]);
    if (val >= 0 && val < 30) return Math.round(val * 100) / 100;
  }
  return null;
}

/**
 * Multi-planet sliding-window text parser for planetary tables, PDF exports, and screenshot OCR.
 */
export function parseChartOcrText(rawText: string): TargetPlanetConstraint[] {
  const out = emptyConstraints();
  const lines = rawText.split(/\r?\n/).map(cleanLineForTokens).filter(Boolean);

  for (const line of lines) {
    // Collect all planet matches & positions on this line (supports inline multi-planet rows!)
    const hits: Array<{ id: TargetPlanetConstraint['id']; start: number; end: number }> = [];
    for (const p of PLANET_ALIASES) {
      const globalRe = new RegExp(p.re.source, 'gi');
      let m: RegExpExecArray | null;
      while ((m = globalRe.exec(line)) !== null) {
        if (!hits.some((h) => Math.abs(h.start - m!.index) < 2)) {
          hits.push({ id: p.id, start: m.index, end: m.index + m[0].length });
        }
      }
    }
    hits.sort((a, b) => a.start - b.start);

    for (let i = 0; i < hits.length; i++) {
      const h = hits[i];
      const nextStart = i + 1 < hits.length ? hits[i + 1].start : line.length;
      const windowSeg = line.slice(h.end, Math.min(line.length, Math.max(nextStart, h.end + 42)));
      const target = out.find((c) => c.id === h.id)!;

      if (target.signIdx === null) {
        for (const s of SIGN_NAME_MAP) {
          if (s.re.test(windowSeg)) {
            target.signIdx = s.idx;
            break;
          }
        }
      }
      if (target.degInSign === null) {
        const deg = extractDegreeFromSegment(windowSeg);
        if (deg !== null) target.degInSign = deg;
      }
    }
  }
  return fillRahuKetuMirror(out);
}

function northIndianHouse(u: number, v: number): number {
  const a = u + v;
  const b = u - v;
  if (a > 0.5 && a < 1.5 && b > -0.5 && b < 0.5) {
    if (u >= v && a <= 1) return 1;
    if (u < v && a < 1) return 4;
    if (u < v && a >= 1) return 7;
    return 10;
  }
  if (a <= 0.5) return u < v ? 3 : 2;
  if (b <= -0.5) return a < 1 ? 5 : 6;
  if (a >= 1.5) return u < v ? 8 : 9;
  return a > 1 ? 11 : 12;
}

/**
 * Spatial bounding-box parser for North Indian diamond / South Indian grid chart images.
 * Uses exact 12-house polygon geometry + majority-voted Ascendant for North Indian diamonds
 * (prevents off-center planets inside wide diamonds from attaching to neighboring houses!).
 */
export function parseSpatialWords(words: OcrWordBox[]): TargetPlanetConstraint[] {
  const out = emptyConstraints();
  const signNodes: Array<{ signIdx: number; cx: number; cy: number }> = [];
  const planetNodes: Array<{ id: TargetPlanetConstraint['id']; cx: number; cy: number }> = [];
  const degNodes: Array<{ deg: number; cx: number; cy: number }> = [];

  for (const w of words) {
    if (w.confidence < 25) continue;
    const cleaned = w.text.replace(/[*^~•|[\]()]/g, '').trim();
    if (!cleaned) continue;
    const cx = (w.bbox.x0 + w.bbox.x1) / 2;
    const cy = (w.bbox.y0 + w.bbox.y1) / 2;

    if (/^(?:1[0-2]|[1-9])$/.test(cleaned)) {
      signNodes.push({ signIdx: Number(cleaned) - 1, cx, cy });
      continue;
    }
    const degVal = extractDegreeFromSegment(cleaned.replace(/[oOº]/g, '°'));
    if (degVal !== null && /°|:|\./.test(cleaned)) {
      degNodes.push({ deg: degVal, cx, cy });
      continue;
    }
    for (const p of PLANET_ALIASES) {
      if (new RegExp(`^(?:${p.re.source.replace(/\\b/g, '')})$`, 'i').test(cleaned)) {
        planetNodes.push({ id: p.id, cx, cy });
        break;
      }
    }
  }

  if (signNodes.length < 4 || planetNodes.length < 2) return out;

  // Estimate chart square bounding box from sign + planet centroids
  const allXs = [...signNodes.map((s) => s.cx), ...planetNodes.map((p) => p.cx)];
  const allYs = [...signNodes.map((s) => s.cy), ...planetNodes.map((p) => p.cy)];
  const minX = Math.min(...allXs);
  const maxX = Math.max(...allXs);
  const minY = Math.min(...allYs);
  const maxY = Math.max(...allYs);
  const boxW = Math.max(100, (maxX - minX) * 1.18);
  const boxH = Math.max(100, (maxY - minY) * 1.18);
  const ox = (minX + maxX - boxW) / 2;
  const oy = (minY + maxY - boxH) / 2;
  const maxSpan = Math.max(boxW, boxH);

  // Vote for Ascendant sign under North Indian diamond geometry
  const ascVotes = new Map<number, number>();
  for (const sn of signNodes) {
    const u = (sn.cx - ox) / boxW;
    const v = (sn.cy - oy) / boxH;
    if (u < -0.05 || u > 1.05 || v < -0.05 || v > 1.05) continue;
    const h = northIndianHouse(Math.max(0, Math.min(1, u)), Math.max(0, Math.min(1, v)));
    const inferredAsc = (sn.signIdx - (h - 1) + 12) % 12;
    ascVotes.set(inferredAsc, (ascVotes.get(inferredAsc) ?? 0) + 1);
  }
  let bestAsc = 0;
  let bestVotes = 0;
  for (const [k, cnt] of ascVotes.entries()) {
    if (cnt > bestVotes) { bestVotes = cnt; bestAsc = k; }
  }
  const useNorthPolygon = bestVotes >= Math.max(4, Math.ceil(signNodes.length * 0.55));

  if (useNorthPolygon) {
    const ascTarget = out.find((c) => c.id === 'Asc')!;
    ascTarget.signIdx = bestAsc;
  }

  for (const pn of planetNodes) {
    let chosenSign: number | null = null;
    if (useNorthPolygon) {
      const u = Math.max(0, Math.min(1, (pn.cx - ox) / boxW));
      const v = Math.max(0, Math.min(1, (pn.cy - oy) / boxH));
      const h = northIndianHouse(u, v);
      chosenSign = (bestAsc + h - 1) % 12;
    } else {
      let bestDist = maxSpan * 0.34;
      for (const sn of signNodes) {
        const dist = Math.hypot(pn.cx - sn.cx, pn.cy - sn.cy);
        if (dist < bestDist) {
          bestDist = dist;
          chosenSign = sn.signIdx;
        }
      }
    }
    if (chosenSign === null) continue;
    const target = out.find((c) => c.id === pn.id)!;
    if (target.signIdx === null) target.signIdx = chosenSign;
    if (target.degInSign === null) {
      let bestDegDist = maxSpan * 0.14;
      let chosenDeg: number | null = null;
      for (const dn of degNodes) {
        const d = Math.hypot(dn.cx - pn.cx, dn.cy - pn.cy);
        if (d < bestDegDist && dn.cx >= pn.cx - 10) {
          bestDegDist = d;
          chosenDeg = dn.deg;
        }
      }
      if (chosenDeg !== null) target.degInSign = chosenDeg;
    }
  }
  return fillRahuKetuMirror(out);
}

export function mergeConstraints(
  ...sets: TargetPlanetConstraint[][]
): TargetPlanetConstraint[] {
  const merged = emptyConstraints();
  for (const list of sets) {
    for (const c of list) {
      const dst = merged.find((m) => m.id === c.id)!;
      if (dst.signIdx === null && c.signIdx !== null) dst.signIdx = c.signIdx;
      if (dst.degInSign === null && c.degInSign !== null && (dst.signIdx === null || dst.signIdx === c.signIdx)) {
        dst.degInSign = c.degInSign;
      }
    }
  }
  return fillRahuKetuMirror(merged);
}

function getPlanetSiderealLon(id: TargetPlanetConstraint['id'], date: Date, ayan: number): number {
  if (id === 'Sun') return norm360(Astro.SunPosition(date).elon - ayan);
  if (id === 'Moon') return norm360(Astro.EclipticGeoMoon(date).lon - ayan);
  if (id === 'Rahu') return norm360(computeLunarNodeTropical(date, 'mean') - ayan);
  if (id === 'Ketu') return norm360(computeLunarNodeTropical(date, 'mean') + 180 - ayan);
  const body = Astro.Body[id as keyof typeof Astro.Body];
  return norm360(Astro.Ecliptic(Astro.GeoVector(body, date, true)).elon - ayan);
}

function errAgainstConstraint(actualLon: number, c: TargetPlanetConstraint): number {
  if (c.signIdx === null) return 0;
  if (c.degInSign !== null) {
    const targetLon = c.signIdx * 30 + c.degInSign;
    return angularDiff(actualLon, targetLon);
  }
  const actualSign = Math.floor(actualLon / 30);
  if (actualSign === c.signIdx) return 0;
  const start = c.signIdx * 30;
  const end = start + 30;
  return Math.min(angularDiff(actualLon, start), angularDiff(actualLon, end));
}

function formatOffset(min: number): string {
  const sign = min >= 0 ? '+' : '-';
  const abs = Math.abs(min);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function fmtLocal(utc: Date, offsetMin: number): { dob: string; tob: string } {
  const shifted = new Date(utc.getTime() + offsetMin * 60000);
  const iso = shifted.toISOString();
  return { dob: iso.slice(0, 10), tob: iso.slice(11, 19) };
}

/**
 * Pure real-ephemeris inverse solver pinned strictly to the user's FIXED birth location (lat, lon, tz, offset).
 * Pinning (lat, lon) removes the 1D horizon ambiguity so Ascendant + Moon degrees resolve local birth time to minutes.
 */
export function solveBirthFromChart(params: {
  constraints: TargetPlanetConstraint[];
  startYear: number;
  endYear: number;
  ayanamsaSystem: string;
  fixedLocation: FixedLocation;
}): ReverseCandidate[] {
  const { constraints, startYear, endYear, ayanamsaSystem, fixedLocation } = params;
  const active = constraints.filter((c) => c.signIdx !== null);
  const planetConstraints = active.filter((c) => c.id !== 'Asc');
  const ascConstraint = active.find((c) => c.id === 'Asc');

  if (planetConstraints.length === 0) return [];

  const slowPlanets = planetConstraints.filter((c) => ['Saturn', 'Jupiter', 'Rahu', 'Ketu'].includes(c.id));
  const mediumPlanets = planetConstraints.filter((c) => ['Sun', 'Mars', 'Venus', 'Mercury'].includes(c.id));
  const moonConstraint = planetConstraints.find((c) => c.id === 'Moon');

  const startMs = Date.UTC(startYear, 0, 1, 0, 0, 0);
  const endMs = Date.UTC(endYear, 11, 31, 23, 0, 0);
  const dayMs = 86400000;

  // Stage 1: Coarse scan every 5 days — fault-tolerant (keeps exact hits first, falls back to best partial matches if 1–2 OCR rows are wrong)
  const step5d = 5 * dayMs;
  const coarseScored: Array<{ t: number; misses: number; errSum: number }> = [];
  for (let t = startMs; t <= endMs; t += step5d) {
    const d = new Date(t);
    const ayan = computeAyanamsa(d, ayanamsaSystem);
    let misses = 0;
    let errSum = 0;
    for (const c of slowPlanets) {
      const err = errAgainstConstraint(getPlanetSiderealLon(c.id, d, ayan), c);
      errSum += Math.min(err, 30);
      if (err > (c.degInSign !== null ? 5.5 : 4.5)) misses += 1;
    }
    const sunC = mediumPlanets.find((x) => x.id === 'Sun');
    if (sunC) {
      const sErr = errAgainstConstraint(getPlanetSiderealLon('Sun', d, ayan), sunC);
      errSum += Math.min(sErr, 30);
      if (sErr > 8.5) misses += 1;
    }
    coarseScored.push({ t, misses, errSum });
  }

  // Prefer zero-miss windows; if none exist (e.g. 1 OCR misread or different Ayanamsa), take closest partial windows!
  coarseScored.sort((a, b) => a.misses - b.misses || a.errSum - b.errSum);
  const zeroMissCoarse = coarseScored.filter((x) => x.misses === 0);
  const coarseHits = (zeroMissCoarse.length > 0 ? zeroMissCoarse.slice(0, 180) : coarseScored.slice(0, 90)).map((x) => x.t);

  // Stage 2: Refine around coarse hits at 1-day steps using capped outlier penalty (never throws away the whole search!)
  const dayHits: Array<{ t: number; matched: number; score: number }> = [];
  const seenDay = new Set<number>();
  for (const center of coarseHits) {
    for (let dt = -5 * dayMs; dt <= 5 * dayMs; dt += dayMs) {
      const t = center + dt;
      if (t < startMs || t > endMs) continue;
      const dayBucket = Math.floor(t / dayMs);
      if (seenDay.has(dayBucket)) continue;
      seenDay.add(dayBucket);

      const d = new Date(t);
      const ayan = computeAyanamsa(d, ayanamsaSystem);
      let totalErr = 0;
      let matched = 0;
      for (const c of planetConstraints) {
        if (c.id === 'Moon') continue;
        const err = errAgainstConstraint(getPlanetSiderealLon(c.id, d, ayan), c);
        totalErr += Math.min(err, 30); // Capped so 1 OCR typo cannot hide the true date!
        if (err <= (c.degInSign !== null ? 6 : 3)) matched += 1;
      }
      dayHits.push({ t, matched, score: totalErr });
    }
  }

  dayHits.sort((a, b) => b.matched - a.matched || a.score - b.score);
  const topDays = dayHits.slice(0, 45);

  // Stage 3: 30-min scan + ultra-fine 2-min scan directly at fixedLocation (lat, lon)
  const candidates: Array<{ t: number; matched: number; errSum: number; maxErr: number; errs: ReverseCandidate['perPlanetErrors']; ascErr: number }> = [];
  const hasFineDeg = Boolean(ascConstraint?.degInSign !== null || moonConstraint?.degInSign !== null);
  const coarseHourMs = 30 * 60000;
  const fineStepMs = hasFineDeg ? 2 * 60000 : 10 * 60000;

  const evalAt = (t: number) => {
    const d = new Date(t);
    const ayan = computeAyanamsa(d, ayanamsaSystem);
    let sum = 0;
    let mx = 0;
    let matched = 0;
    for (const c of planetConstraints) {
      const err = errAgainstConstraint(getPlanetSiderealLon(c.id, d, ayan), c);
      sum += Math.min(err, 30);
      if (err <= 2.0) matched += 1;
      if (err > mx) mx = err;
    }
    let ascErr = 0;
    if (ascConstraint && ascConstraint.signIdx !== null) {
      const ascSid = norm360(computeAnglesTropical(d, fixedLocation.lat, fixedLocation.lon).ascTrop - ayan);
      ascErr = errAgainstConstraint(ascSid, ascConstraint);
      sum += Math.min(ascErr, 30); // Full weight because exact (lat, lon) is locked!
      if (ascErr <= 2.0) matched += 1;
      if (ascErr > mx) mx = ascErr;
    }
    return { sum, mx, matched, ascErr };
  };

  for (const dh of topDays) {
    let bestT = dh.t;
    let bestSum = Infinity;
    let bestMax = Infinity;
    let bestMatched = -1;
    let bestAscErr = 0;

    for (let dt = -12 * 3600000; dt <= 12 * 3600000; dt += coarseHourMs) {
      const r = evalAt(dh.t + dt);
      if (r.matched > bestMatched || (r.matched === bestMatched && r.sum < bestSum)) {
        bestMatched = r.matched;
        bestSum = r.sum;
        bestMax = r.mx;
        bestAscErr = r.ascErr;
        bestT = dh.t + dt;
      }
    }

    for (let dt = -45 * 60000; dt <= 45 * 60000; dt += fineStepMs) {
      const r = evalAt(bestT + dt);
      if (r.matched > bestMatched || (r.matched === bestMatched && r.sum < bestSum)) {
        bestMatched = r.matched;
        bestSum = r.sum;
        bestMax = r.mx;
        bestAscErr = r.ascErr;
        bestT = bestT + dt;
      }
    }

    const bestDate = new Date(bestT);
    const ayan = computeAyanamsa(bestDate, ayanamsaSystem);
    const errs: ReverseCandidate['perPlanetErrors'] = planetConstraints.map((c) => {
      const actualLon = getPlanetSiderealLon(c.id, bestDate, ayan);
      const sIdx = Math.floor(actualLon / 30);
      const e = errAgainstConstraint(actualLon, c);
      return {
        id: c.id,
        expected: c.degInSign !== null ? `${SIGNS[c.signIdx!].abbr} ${degToDMS(c.degInSign)}` : SIGNS[c.signIdx!].name,
        actual: `${SIGNS[sIdx].abbr} ${degToDMS(actualLon % 30)}`,
        errDeg: Math.round(e * 100) / 100,
      };
    });

    if (ascConstraint && ascConstraint.signIdx !== null) {
      const actualAscLon = norm360(computeAnglesTropical(bestDate, fixedLocation.lat, fixedLocation.lon).ascTrop - ayan);
      errs.unshift({
        id: 'Asc',
        expected: ascConstraint.degInSign !== null ? `${SIGNS[ascConstraint.signIdx].abbr} ${degToDMS(ascConstraint.degInSign)}` : SIGNS[ascConstraint.signIdx].name,
        actual: `${SIGNS[Math.floor(actualAscLon / 30)].abbr} ${degToDMS(actualAscLon % 30)}`,
        errDeg: Math.round(bestAscErr * 100) / 100,
      });
    }

    candidates.push({ t: bestT, matched: bestMatched, errSum: bestSum, maxErr: bestMax, errs, ascErr: bestAscErr });
  }

  candidates.sort((a, b) => b.matched - a.matched || a.errSum - b.errSum);
  const deduped: typeof candidates = [];
  for (const c of candidates) {
    if (!deduped.some((x) => Math.abs(x.t - c.t) < dayMs)) deduped.push(c);
    if (deduped.length >= 6) break;
  }

  return deduped.map((cand) => {
    // If exact zero-error plateau exists (signs-only input), center timestamp inside the true valid time window!
    let finalT = cand.t;
    let validWindow: string | null = null;
    if (!hasFineDeg && cand.errSum < 0.01) {
      let winStart = cand.t;
      let winEnd = cand.t;
      const step5m = 5 * 60000;
      for (let dt = step5m; dt <= 4 * 3600000; dt += step5m) {
        if (evalAt(cand.t - dt).sum < 0.01) winStart = cand.t - dt;
        else break;
      }
      for (let dt = step5m; dt <= 4 * 3600000; dt += step5m) {
        if (evalAt(cand.t + dt).sum < 0.01) winEnd = cand.t + dt;
        else break;
      }
      finalT = Math.round((winStart + winEnd) / 2);
      const sLoc = fmtLocal(new Date(winStart), fixedLocation.offsetMinutes);
      const eLoc = fmtLocal(new Date(winEnd), fixedLocation.offsetMinutes);
      validWindow = `${sLoc.tob.slice(0, 5)} → ${eLoc.tob.slice(0, 5)}`;
    }

    const utcDate = new Date(finalT);
    const matchedCount = cand.errs.filter((e) => e.errDeg <= 1.5).length;
    const total = cand.errs.length;
    const avgErr = cand.errs.reduce((acc, e) => acc + e.errDeg, 0) / Math.max(1, total);
    const matchRatio = matchedCount / Math.max(1, total);
    const errScore = Math.max(0, 1 - Math.min(avgErr, 25) / 28);
    const confidence = Math.max(5, Math.min(99, Math.round((matchRatio * 0.65 + errScore * 0.35) * 100)));
    const { dob, tob } = fmtLocal(utcDate, fixedLocation.offsetMinutes);
    const partialNote = matchedCount < total
      ? ` Best partial match (${matchedCount}/${total} within 1.5° — red rows below likely indicate an OCR misread, wrong year range, or different Ayanamsa).`
      : '';

    return {
      utcDate,
      dob,
      tob,
      validWindow,
      utcOffset: formatOffset(fixedLocation.offsetMinutes),
      offsetMinutes: fixedLocation.offsetMinutes,
      lat: fixedLocation.lat,
      lon: fixedLocation.lon,
      tz: fixedLocation.tz,
      locationLabel: fixedLocation.name,
      confidence,
      avgErrorDeg: Math.round(avgErr * 100) / 100,
      maxErrorDeg: Math.round(cand.maxErr * 100) / 100,
      matchedCount,
      totalConstraints: total,
      perPlanetErrors: cand.errs,
      locationNote: `Solved strictly at your fixed birthplace (${fixedLocation.name}: ${fixedLocation.lat.toFixed(5)}°, ${fixedLocation.lon.toFixed(5)}°, ${fixedLocation.tz} / UTC${formatOffset(fixedLocation.offsetMinutes)})${validWindow ? ` — showing midpoint of valid local window (${validWindow}). Add exact Moon/Asc degrees to narrow to ±2 min.` : hasFineDeg ? ' using 2-minute precision.' : ''}${partialNote}`,
    };
  });
}
