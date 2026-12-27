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

export interface ReverseCandidate {
  utcDate: Date;
  dob: string; // local date under matched offset
  tob: string; // local time HH:MM:SS under matched offset
  utcOffset: string;
  offsetMinutes: number;
  lat: number | null;
  lon: number | null;
  locationLabel: string;
  confidence: number; // 0..100
  avgErrorDeg: number;
  maxErrorDeg: number;
  matchedCount: number;
  totalConstraints: number;
  perPlanetErrors: Array<{ id: string; expected: string; actual: string; errDeg: number }>;
  locationNote: string;
}

const PLANET_ALIASES: Array<{ id: TargetPlanetConstraint['id']; re: RegExp }> = [
  { id: 'Asc', re: /\b(asc(?:endant)?|lagna|lag|as)\b/i },
  { id: 'Sun', re: /\b(sun|surya|su)\b/i },
  { id: 'Moon', re: /\b(moon|chandra|mo)\b/i },
  { id: 'Mars', re: /\b(mars|mangal|ma)\b/i },
  { id: 'Mercury', re: /\b(mercury|budha?|me)\b/i },
  { id: 'Jupiter', re: /\b(jupiter|guru|ju|jup)\b/i },
  { id: 'Venus', re: /\b(venus|shukra|ve|ven)\b/i },
  { id: 'Saturn', re: /\b(saturn|shani|sa|sat)\b/i },
  { id: 'Rahu', re: /\b(rahu|ra)\b/i },
  { id: 'Ketu', re: /\b(ketu|ke)\b/i },
];

const SIGN_NAME_MAP: Array<{ idx: number; re: RegExp }> = [
  { idx: 0, re: /\b(aries|mesha?|ar)\b/i },
  { idx: 1, re: /\b(taurus|vrishabha?|ta)\b/i },
  { idx: 2, re: /\b(gemini|mithuna?|ge)\b/i },
  { idx: 3, re: /\b(cancer|karka?|cn|can)\b/i },
  { idx: 4, re: /\b(leo|simha?|le)\b/i },
  { idx: 5, re: /\b(virgo|kanya?|vi|vir)\b/i },
  { idx: 6, re: /\b(libra|tula?|li|lib)\b/i },
  { idx: 7, re: /\b(scorpio|vrishchika?|sc|sco)\b/i },
  { idx: 8, re: /\b(sagittarius|dhanu?|sg|sag)\b/i },
  { idx: 9, re: /\b(capricorn|makara?|cp|cap)\b/i },
  { idx: 10, re: /\b(aquarius|kumbha?|aq|aqu)\b/i },
  { idx: 11, re: /\b(pisces|meena?|pi|pis)\b/i },
];

/**
 * Parses raw OCR text extracted from a birth chart table, screenshot, or North/South Indian PDF export.
 * Users can visually verify and tweak every extracted value before running the inverse ephemeris solver.
 */
export function parseChartOcrText(rawText: string): TargetPlanetConstraint[] {
  const defaults: TargetPlanetConstraint[] = [
    'Asc', 'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu',
  ].map((id) => ({ id: id as TargetPlanetConstraint['id'], signIdx: null, degInSign: null }));

  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    for (const p of PLANET_ALIASES) {
      if (!p.re.test(line)) continue;
      const target = defaults.find((d) => d.id === p.id)!;
      if (target.signIdx === null) {
        for (const s of SIGN_NAME_MAP) {
          if (s.re.test(line)) {
            target.signIdx = s.idx;
            break;
          }
        }
      }
      if (target.degInSign === null) {
        // Match formats like 14°23' or 14:23 or 14.38
        const dmsMatch = line.match(/\b(\d{1,2})\s*[°º]\s*(\d{1,2})?(?:['’]\s*(\d{1,2}))?/);
        if (dmsMatch) {
          const deg = Number(dmsMatch[1]);
          const min = Number(dmsMatch[2] || 0);
          const sec = Number(dmsMatch[3] || 0);
          if (deg >= 0 && deg < 30 && min < 60 && sec < 60) {
            target.degInSign = Math.round((deg + min / 60 + sec / 3600) * 100) / 100;
          }
        } else {
          const decMatch = line.match(/\b(\d{1,2}\.\d{1,4})\b/);
          if (decMatch) {
            const val = Number(decMatch[1]);
            if (val >= 0 && val < 30) target.degInSign = Math.round(val * 100) / 100;
          }
        }
      }
      break;
    }
  }
  return defaults;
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
  // Minimum angular distance to target sign boundary [sign*30, sign*30+30]
  const start = c.signIdx * 30;
  const end = start + 30;
  return Math.min(angularDiff(actualLon, start), angularDiff(actualLon, end));
}

// Built-in compact global & Indian reference city anchors (real WGS84 coordinates)
const REFERENCE_CITIES: Array<{ name: string; lat: number; lon: number; tzOffsetMin: number }> = [
  { name: 'New Delhi, India', lat: 28.6139, lon: 77.209, tzOffsetMin: 330 },
  { name: 'Mumbai, India', lat: 19.0761, lon: 72.8774, tzOffsetMin: 330 },
  { name: 'Kolkata, India', lat: 22.5726, lon: 88.3639, tzOffsetMin: 330 },
  { name: 'Chennai, India', lat: 13.0827, lon: 80.2707, tzOffsetMin: 330 },
  { name: 'Bengaluru, India', lat: 12.9716, lon: 77.5946, tzOffsetMin: 330 },
  { name: 'Hyderabad, India', lat: 17.385, lon: 78.4867, tzOffsetMin: 330 },
  { name: 'Ahmedabad, India', lat: 23.0225, lon: 72.5714, tzOffsetMin: 330 },
  { name: 'Pune, India', lat: 18.5204, lon: 73.8567, tzOffsetMin: 330 },
  { name: 'Jaipur, India', lat: 26.9124, lon: 75.7873, tzOffsetMin: 330 },
  { name: 'Lucknow, India', lat: 26.8467, lon: 80.9462, tzOffsetMin: 330 },
  { name: 'Patna, India', lat: 25.5941, lon: 85.1376, tzOffsetMin: 330 },
  { name: 'Ranchi, India', lat: 23.3441, lon: 85.3096, tzOffsetMin: 330 },
  { name: 'Shimla, India', lat: 31.1048, lon: 77.1734, tzOffsetMin: 330 },
  { name: 'Chandigarh, India', lat: 30.7333, lon: 76.7794, tzOffsetMin: 330 },
  { name: 'Bhopal, India', lat: 23.2599, lon: 77.4126, tzOffsetMin: 330 },
  { name: 'Guwahati, India', lat: 26.1445, lon: 91.7362, tzOffsetMin: 330 },
  { name: 'Kochi, India', lat: 9.9312, lon: 76.2673, tzOffsetMin: 330 },
  { name: 'Varanasi, India', lat: 25.3176, lon: 82.9739, tzOffsetMin: 330 },
  { name: 'Srinagar, India', lat: 34.0837, lon: 74.7973, tzOffsetMin: 330 },
  { name: 'Kathmandu, Nepal', lat: 27.7172, lon: 85.324, tzOffsetMin: 345 },
  { name: 'Dhaka, Bangladesh', lat: 23.8103, lon: 90.4125, tzOffsetMin: 360 },
  { name: 'Colombo, Sri Lanka', lat: 6.9271, lon: 79.8612, tzOffsetMin: 330 },
  { name: 'Dubai, UAE', lat: 25.2048, lon: 55.2708, tzOffsetMin: 240 },
  { name: 'Singapore', lat: 1.3521, lon: 103.8198, tzOffsetMin: 480 },
  { name: 'London, UK', lat: 51.5072, lon: -0.1276, tzOffsetMin: 0 },
  { name: 'Paris, France', lat: 48.8566, lon: 2.3522, tzOffsetMin: 60 },
  { name: 'New York, USA', lat: 40.7128, lon: -74.006, tzOffsetMin: -300 },
  { name: 'Chicago, USA', lat: 41.8781, lon: -87.6298, tzOffsetMin: -360 },
  { name: 'Los Angeles, USA', lat: 34.0522, lon: -118.2437, tzOffsetMin: -480 },
  { name: 'Toronto, Canada', lat: 43.6532, lon: -79.3832, tzOffsetMin: -300 },
  { name: 'Sydney, Australia', lat: -33.8688, lon: 151.2093, tzOffsetMin: 600 },
  { name: 'Tokyo, Japan', lat: 35.6762, lon: 139.6503, tzOffsetMin: 540 },
];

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
 * Given UTC timestamp & target Ascendant sidereal longitude, solves the best matching
 * geographic point (lat, lon) either within a timezone band or globally.
 */
function solveBestLocationForUtc(
  utc: Date,
  ascConstraint: TargetPlanetConstraint | undefined,
  ayanamsaSystem: string,
  offsetFilterMin: number | null
): { lat: number | null; lon: number | null; label: string; errDeg: number; note: string } {
  if (!ascConstraint || ascConstraint.signIdx === null) {
    const offMin = offsetFilterMin ?? 330;
    const city = REFERENCE_CITIES.find((c) => c.tzOffsetMin === offMin) || REFERENCE_CITIES[0];
    return {
      lat: city.lat,
      lon: city.lon,
      label: `Unconstrained (no Ascendant given — default ref ${city.name})`,
      errDeg: 0,
      note: 'Add the Ascendant (Lagna) sign & degree to solve exact latitude/longitude and local time.',
    };
  }

  const ayan = computeAyanamsa(utc, ayanamsaSystem);
  const targetAscSid = ascConstraint.signIdx * 30 + (ascConstraint.degInSign ?? 15);
  const hasDeg = ascConstraint.degInSign !== null;

  // Score reference cities first (with fine local-time offset allowance when offsetFilterMin === null)
  const candidates = offsetFilterMin !== null
    ? REFERENCE_CITIES.filter((c) => Math.abs(c.tzOffsetMin - offsetFilterMin) <= 30)
    : REFERENCE_CITIES;
  const pool = candidates.length > 0 ? candidates : REFERENCE_CITIES;

  let bestCity = pool[0];
  let bestErr = 999;
  for (const c of pool) {
    const ascTrop = computeAnglesTropical(utc, c.lat, c.lon).ascTrop;
    const ascSid = norm360(ascTrop - ayan);
    const err = hasDeg ? angularDiff(ascSid, targetAscSid) : (Math.floor(ascSid / 30) === ascConstraint.signIdx ? 0 : angularDiff(ascSid, targetAscSid));
    if (err < bestErr) {
      bestErr = err;
      bestCity = c;
    }
  }

  // Now refine along the analytical horizon curve for lat in [6°..40°] (or global [-45°..60°]) near best timezone longitude
  const lonMin = offsetFilterMin !== null ? (offsetFilterMin / 60) * 15 - 16 : -180;
  const lonMax = offsetFilterMin !== null ? (offsetFilterMin / 60) * 15 + 16 : 180;
  let bestLat = bestCity.lat;
  let bestLon = bestCity.lon;
  let fineErr = bestErr;
  const targetTrop = norm360(targetAscSid + ayan);
  const gastHours = Astro.SiderealTime(utc);
  const tilt = Astro.e_tilt(Astro.MakeTime(utc));
  const rad = Math.PI / 180;
  const deg = 180 / Math.PI;
  const eps = tilt.tobl * rad;

  if (hasDeg) {
    const tRad = targetTrop * rad;
    const sinT = Math.sin(tRad);
    const cosT = Math.cos(tRad);
    if (Math.abs(sinT) > 1e-4) {
      for (let lon = lonMin; lon <= lonMax; lon += 1.0) {
        const lstDeg = norm360(gastHours * 15 + lon);
        const ramc = lstDeg * rad;
        const num = -(Math.cos(ramc) * (cosT / sinT) + Math.sin(ramc) * Math.cos(eps));
        const tanPhi = num / Math.sin(eps);
        const lat = Math.atan(tanPhi) * deg;
        if (!Number.isFinite(lat) || lat < -50 || lat > 60) continue;
        // Verify eastern horizon quadrant (avoid descendant 180° flip)
        const checkAsc = norm360(computeAnglesTropical(utc, lat, lon).ascTrop - ayan);
        const err = angularDiff(checkAsc, targetAscSid);
        if (err < fineErr) {
          fineErr = err;
          bestLat = Math.round(lat * 1000) / 1000;
          bestLon = Math.round(lon * 1000) / 1000;
        }
      }
    }
  }

  const label = fineErr < 2.5
    ? `${bestLat.toFixed(2)}°${bestLat >= 0 ? 'N' : 'S'}, ${Math.abs(bestLon).toFixed(2)}°${bestLon >= 0 ? 'E' : 'W'} (nearest ref: ${bestCity.name})`
    : `Approx ${bestCity.name}`;

  const note = hasDeg
    ? 'A single chart’s Ascendant defines a geographic curve (lat/lon locus) at a given UTC time. Refining by timezone narrows it to this coordinate band; use Reverse Geocode for the exact city name.'
    : 'Because only the Lagna sign (no degree) was provided, multiple locations match inside this ~2-hour window.';

  return {
    lat: bestLat,
    lon: bestLon,
    label,
    errDeg: Math.round(fineErr * 100) / 100,
    note,
  };
}

/**
 * Pure real-ephemeris inverse solver: recovers exact birth date, UTC/local time window,
 * and best-fitting geographic coordinates from a list of planet signs (and optional degrees).
 */
export function solveBirthFromChart(params: {
  constraints: TargetPlanetConstraint[];
  startYear: number;
  endYear: number;
  ayanamsaSystem: string;
  offsetMinutes: number | null; // null = global search
  onProgress?: (pct: number) => void;
}): ReverseCandidate[] {
  const { constraints, startYear, endYear, ayanamsaSystem, offsetMinutes } = params;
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

  // Stage 1: Coarse scan every 5 days checking slow planets + Sun margin
  const coarseHits: number[] = [];
  const step5d = 5 * dayMs;
  for (let t = startMs; t <= endMs; t += step5d) {
    const d = new Date(t);
    const ayan = computeAyanamsa(d, ayanamsaSystem);
    let ok = true;
    for (const c of slowPlanets) {
      const lon = getPlanetSiderealLon(c.id, d, ayan);
      const err = errAgainstConstraint(lon, c);
      if (err > (c.degInSign !== null ? 4.5 : 3.5)) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    // Check Sun loose bound (moves ~5° in 5 days)
    const sunC = mediumPlanets.find((x) => x.id === 'Sun');
    if (sunC) {
      const err = errAgainstConstraint(getPlanetSiderealLon('Sun', d, ayan), sunC);
      if (err > 7.5) continue;
    }
    coarseHits.push(t);
  }

  // Stage 2: Refine around coarse hits at 1-day steps checking all non-Moon planets
  const dayHits: Array<{ t: number; score: number }> = [];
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
      let maxErr = 0;
      for (const c of planetConstraints) {
        if (c.id === 'Moon') continue; // refined in Stage 3
        const err = errAgainstConstraint(getPlanetSiderealLon(c.id, d, ayan), c);
        totalErr += err;
        if (err > maxErr) maxErr = err;
        if (err > (c.degInSign !== null ? 8 : 6)) {
          maxErr = 999;
          break;
        }
      }
      if (maxErr < 900) {
        dayHits.push({ t, score: totalErr });
      }
    }
  }

  // Keep best 35 day buckets for hourly + 5-min refinement
  dayHits.sort((a, b) => a.score - b.score);
  const topDays = dayHits.slice(0, 35);

  // Stage 3: Hourly scan (and 10-min fine scan if Moon degree or Asc degree is supplied)
  const candidates: Array<{ t: number; errSum: number; maxErr: number; errs: ReverseCandidate['perPlanetErrors'] }> = [];
  const hourMs = 3600000;
  const fineStepMs = (moonConstraint?.degInSign !== null || ascConstraint?.degInSign !== null) ? 600000 : 1800000;

  for (const dh of topDays) {
    let bestT = dh.t;
    let bestSum = Infinity;
    let bestMax = Infinity;

    for (let dt = -12 * hourMs; dt <= 12 * hourMs; dt += hourMs) {
      const t = dh.t + dt;
      const d = new Date(t);
      const ayan = computeAyanamsa(d, ayanamsaSystem);
      let sum = 0;
      let mx = 0;
      for (const c of planetConstraints) {
        const err = errAgainstConstraint(getPlanetSiderealLon(c.id, d, ayan), c);
        sum += err;
        if (err > mx) mx = err;
      }
      if (ascConstraint && ascConstraint.signIdx !== null) {
        const refLon = offsetMinutes !== null ? (offsetMinutes / 60) * 15 : 77.2;
        const ascLon = norm360(computeAnglesTropical(d, 22, refLon).ascTrop - ayan);
        const ae = errAgainstConstraint(ascLon, ascConstraint);
        // Weight Asc softly during UTC time search (location adjusts it further)
        sum += ae * 0.35;
      }
      if (sum < bestSum) {
        bestSum = sum;
        bestMax = mx;
        bestT = t;
      }
    }

    // Fine 10-min refinement around best hour
    for (let dt = -hourMs; dt <= hourMs; dt += fineStepMs) {
      const t = bestT + dt;
      const d = new Date(t);
      const ayan = computeAyanamsa(d, ayanamsaSystem);
      let sum = 0;
      let mx = 0;
      for (const c of planetConstraints) {
        const err = errAgainstConstraint(getPlanetSiderealLon(c.id, d, ayan), c);
        sum += err;
        if (err > mx) mx = err;
      }
      if (sum < bestSum) {
        bestSum = sum;
        bestMax = mx;
        bestT = t;
      }
    }

    const bestDate = new Date(bestT);
    const ayan = computeAyanamsa(bestDate, ayanamsaSystem);
    const errs: ReverseCandidate['perPlanetErrors'] = planetConstraints.map((c) => {
      const actualLon = getPlanetSiderealLon(c.id, bestDate, ayan);
      const sIdx = Math.floor(actualLon / 30);
      const degIn = actualLon % 30;
      const e = errAgainstConstraint(actualLon, c);
      return {
        id: c.id,
        expected: c.degInSign !== null ? `${SIGNS[c.signIdx!].abbr} ${degToDMS(c.degInSign)}` : SIGNS[c.signIdx!].name,
        actual: `${SIGNS[sIdx].abbr} ${degToDMS(degIn)}`,
        errDeg: Math.round(e * 100) / 100,
      };
    });

    candidates.push({ t: bestT, errSum: bestSum, maxErr: bestMax, errs });
  }

  // Deduplicate solutions within 24 hours of each other & sort by accuracy
  candidates.sort((a, b) => a.errSum - b.errSum);
  const deduped: typeof candidates = [];
  for (const c of candidates) {
    if (!deduped.some((x) => Math.abs(x.t - c.t) < dayMs)) deduped.push(c);
    if (deduped.length >= 6) break;
  }

  const usedOffset = offsetMinutes ?? 330;
  return deduped.map((cand) => {
    const utcDate = new Date(cand.t);
    const loc = solveBestLocationForUtc(utcDate, ascConstraint, ayanamsaSystem, offsetMinutes);
    const matchedCount = cand.errs.filter((e) => e.errDeg <= 2.0).length + (ascConstraint && loc.errDeg <= 3.0 ? 1 : 0);
    const total = cand.errs.length + (ascConstraint ? 1 : 0);
    const avgErr = cand.errs.reduce((acc, e) => acc + e.errDeg, 0) / Math.max(1, cand.errs.length);
    const confidence = Math.max(5, Math.min(99, Math.round((1 - Math.min(avgErr, 20) / 22) * 100)));
    const { dob, tob } = fmtLocal(utcDate, usedOffset);

    if (ascConstraint) {
      const ayan = computeAyanamsa(utcDate, ayanamsaSystem);
      const actualAscLon = loc.lat !== null && loc.lon !== null
        ? norm360(computeAnglesTropical(utcDate, loc.lat, loc.lon).ascTrop - ayan)
        : 0;
      cand.errs.unshift({
        id: 'Asc',
        expected: ascConstraint.degInSign !== null ? `${SIGNS[ascConstraint.signIdx!].abbr} ${degToDMS(ascConstraint.degInSign)}` : SIGNS[ascConstraint.signIdx!].name,
        actual: `${SIGNS[Math.floor(actualAscLon / 30)].abbr} ${degToDMS(actualAscLon % 30)}`,
        errDeg: loc.errDeg,
      });
    }

    return {
      utcDate,
      dob,
      tob,
      utcOffset: formatOffset(usedOffset),
      offsetMinutes: usedOffset,
      lat: loc.lat,
      lon: loc.lon,
      locationLabel: loc.label,
      confidence,
      avgErrorDeg: Math.round(avgErr * 100) / 100,
      maxErrorDeg: Math.round(cand.maxErr * 100) / 100,
      matchedCount,
      totalConstraints: total,
      perPlanetErrors: cand.errs,
      locationNote: loc.note,
    };
  });
}
