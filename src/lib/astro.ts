import * as Astro from 'astronomy-engine';

export interface SignInfo {
  id: number;
  name: string;
  sanskrit: string;
  abbr: string;
  lord: string;
  element: string;
  modality: string;
}

export interface PlanetPosition {
  id: string;
  sanskrit: string;
  abbr: string;
  symbol: string;
  inkColor: string;
  group: 'Navagraha' | 'Outer';
  tropicalLon: number;
  siderealLon: number;
  signIdx: number;
  signName: string;
  signSanskrit: string;
  signAbbr: string;
  signLord: string;
  degInSign: number;
  dms: string;
  fullDms: string;
  house: number;
  speedDegPerDay: number;
  isRetrograde: boolean;
  isCombust: boolean;
  dignity: string;
  nakshatra: string;
  nakLord: string;
  nakDeity: string;
  pada: number;
}

export interface AntardashaPeriod {
  lord: string;
  years: number;
  start: Date;
  end: Date;
}

export interface MahadashaPeriod {
  lord: string;
  years: number;
  fullYears: number;
  start: Date;
  end: Date;
  isBalance: boolean;
  antardashas: AntardashaPeriod[];
}

export interface ChartData {
  utcDate: Date;
  julianDay: number;
  ayanamsa: number;
  ayanamsaSystem: string;
  nodeMode: 'mean' | 'true';
  houseSystem: 'whole_sign' | 'equal';
  lat: number;
  lon: number;
  lstDeg: number;
  obliquityDeg: number;
  houseCusps: number[];
  ascendant: {
    id: string;
    sanskrit: string;
    abbr: string;
    tropicalLon: number;
    siderealLon: number;
    signIdx: number;
    signName: string;
    signSanskrit: string;
    signAbbr: string;
    signLord: string;
    degInSign: number;
    dms: string;
    fullDms: string;
    nakshatra: string;
    nakLord: string;
    pada: number;
  };
  midheaven: {
    tropicalLon: number;
    siderealLon: number;
    signIdx: number;
    signName: string;
    degInSign: number;
    dms: string;
  };
  panchang: { tithi: string; tithiNum: number; yoga: string };
  planets: PlanetPosition[];
  dasha: {
    startingNak: string;
    startingLord: string;
    balanceYears: number;
    periods: MahadashaPeriod[];
  };
}

export const SIGNS: SignInfo[] = [
  { id: 0, name: 'Aries', sanskrit: 'Mesha', abbr: 'Ar', lord: 'Mars', element: 'Fire', modality: 'Movable' },
  { id: 1, name: 'Taurus', sanskrit: 'Vrishabha', abbr: 'Ta', lord: 'Venus', element: 'Earth', modality: 'Fixed' },
  { id: 2, name: 'Gemini', sanskrit: 'Mithuna', abbr: 'Ge', lord: 'Mercury', element: 'Air', modality: 'Dual' },
  { id: 3, name: 'Cancer', sanskrit: 'Karka', abbr: 'Cn', lord: 'Moon', element: 'Water', modality: 'Movable' },
  { id: 4, name: 'Leo', sanskrit: 'Simha', abbr: 'Le', lord: 'Sun', element: 'Fire', modality: 'Fixed' },
  { id: 5, name: 'Virgo', sanskrit: 'Kanya', abbr: 'Vi', lord: 'Mercury', element: 'Earth', modality: 'Dual' },
  { id: 6, name: 'Libra', sanskrit: 'Tula', abbr: 'Li', lord: 'Venus', element: 'Air', modality: 'Movable' },
  { id: 7, name: 'Scorpio', sanskrit: 'Vrishchika', abbr: 'Sc', lord: 'Mars', element: 'Water', modality: 'Fixed' },
  { id: 8, name: 'Sagittarius', sanskrit: 'Dhanu', abbr: 'Sg', lord: 'Jupiter', element: 'Fire', modality: 'Dual' },
  { id: 9, name: 'Capricorn', sanskrit: 'Makara', abbr: 'Cp', lord: 'Saturn', element: 'Earth', modality: 'Movable' },
  { id: 10, name: 'Aquarius', sanskrit: 'Kumbha', abbr: 'Aq', lord: 'Saturn', element: 'Air', modality: 'Fixed' },
  { id: 11, name: 'Pisces', sanskrit: 'Meena', abbr: 'Pi', lord: 'Jupiter', element: 'Water', modality: 'Dual' },
];

export const NAKSHATRAS = [
  { name: 'Ashwini', lord: 'Ketu', deity: 'Ashwini Kumaras' },
  { name: 'Bharani', lord: 'Venus', deity: 'Yama' },
  { name: 'Krittika', lord: 'Sun', deity: 'Agni' },
  { name: 'Rohini', lord: 'Moon', deity: 'Brahma' },
  { name: 'Mrigashira', lord: 'Mars', deity: 'Soma' },
  { name: 'Ardra', lord: 'Rahu', deity: 'Rudra' },
  { name: 'Punarvasu', lord: 'Jupiter', deity: 'Aditi' },
  { name: 'Pushya', lord: 'Saturn', deity: 'Brihaspati' },
  { name: 'Ashlesha', lord: 'Mercury', deity: 'Nagas' },
  { name: 'Magha', lord: 'Ketu', deity: 'Pitris' },
  { name: 'Purva Phalguni', lord: 'Venus', deity: 'Bhaga' },
  { name: 'Uttara Phalguni', lord: 'Sun', deity: 'Aryaman' },
  { name: 'Hasta', lord: 'Moon', deity: 'Savitar' },
  { name: 'Chitra', lord: 'Mars', deity: 'Vishwakarma' },
  { name: 'Swati', lord: 'Rahu', deity: 'Vayu' },
  { name: 'Vishakha', lord: 'Jupiter', deity: 'Indra-Agni' },
  { name: 'Anuradha', lord: 'Saturn', deity: 'Mitra' },
  { name: 'Jyeshtha', lord: 'Mercury', deity: 'Indra' },
  { name: 'Mula', lord: 'Ketu', deity: 'Nirriti' },
  { name: 'Purva Ashadha', lord: 'Venus', deity: 'Apas' },
  { name: 'Uttara Ashadha', lord: 'Sun', deity: 'Vishwadevas' },
  { name: 'Shravana', lord: 'Moon', deity: 'Vishnu' },
  { name: 'Dhanishta', lord: 'Mars', deity: 'Vasus' },
  { name: 'Shatabhisha', lord: 'Rahu', deity: 'Varuna' },
  { name: 'Purva Bhadrapada', lord: 'Jupiter', deity: 'Aja Ekapada' },
  { name: 'Uttara Bhadrapada', lord: 'Saturn', deity: 'Ahir Budhnya' },
  { name: 'Revati', lord: 'Mercury', deity: 'Pushan' },
];

export const VIMSHOTTARI_ORDER = [
  { lord: 'Ketu', years: 7 },
  { lord: 'Venus', years: 20 },
  { lord: 'Sun', years: 6 },
  { lord: 'Moon', years: 10 },
  { lord: 'Mars', years: 7 },
  { lord: 'Rahu', years: 18 },
  { lord: 'Jupiter', years: 16 },
  { lord: 'Saturn', years: 19 },
  { lord: 'Mercury', years: 17 },
];

export const PLANET_META: Array<{
  id: string; sanskrit: string; abbr: string; symbol: string; inkColor: string; group: 'Navagraha' | 'Outer';
}> = [
  { id: 'Sun', sanskrit: 'Surya', abbr: 'Su', symbol: '☉', inkColor: '#B03A1E', group: 'Navagraha' },
  { id: 'Moon', sanskrit: 'Chandra', abbr: 'Mo', symbol: '☽', inkColor: '#374151', group: 'Navagraha' },
  { id: 'Mars', sanskrit: 'Mangal', abbr: 'Ma', symbol: '♂', inkColor: '#9F1239', group: 'Navagraha' },
  { id: 'Mercury', sanskrit: 'Budha', abbr: 'Me', symbol: '☿', inkColor: '#1B5E3F', group: 'Navagraha' },
  { id: 'Jupiter', sanskrit: 'Guru', abbr: 'Ju', symbol: '♃', inkColor: '#8A6518', group: 'Navagraha' },
  { id: 'Venus', sanskrit: 'Shukra', abbr: 'Ve', symbol: '♀', inkColor: '#831843', group: 'Navagraha' },
  { id: 'Saturn', sanskrit: 'Shani', abbr: 'Sa', symbol: '♄', inkColor: '#1E293B', group: 'Navagraha' },
  { id: 'Rahu', sanskrit: 'Rahu', abbr: 'Ra', symbol: '☊', inkColor: '#57534E', group: 'Navagraha' },
  { id: 'Ketu', sanskrit: 'Ketu', abbr: 'Ke', symbol: '☋', inkColor: '#9A3412', group: 'Navagraha' },
  { id: 'Uranus', sanskrit: 'Harshal (Arun)', abbr: 'Ur', symbol: '♅', inkColor: '#1B5450', group: 'Outer' },
  { id: 'Neptune', sanskrit: 'Varun', abbr: 'Ne', symbol: '♆', inkColor: '#164E63', group: 'Outer' },
  { id: 'Pluto', sanskrit: 'Yama', abbr: 'Pl', symbol: '♇', inkColor: '#581C3E', group: 'Outer' },
];

const EXALTATION_SIGN: Record<string, number> = {
  Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6, Rahu: 1, Ketu: 7,
};
const DEBILITATION_SIGN: Record<string, number> = {
  Sun: 6, Moon: 7, Mars: 3, Mercury: 11, Jupiter: 9, Venus: 5, Saturn: 0, Rahu: 7, Ketu: 1,
};
const OWN_SIGNS: Record<string, number[]> = {
  Sun: [4], Moon: [3], Mars: [0, 7], Mercury: [2, 5], Jupiter: [8, 11], Venus: [1, 6], Saturn: [9, 10], Rahu: [10], Ketu: [7],
};
const MOOLATRIKONA: Record<string, { sign: number; start: number; end: number }> = {
  Sun: { sign: 4, start: 0, end: 20 },
  Moon: { sign: 1, start: 3, end: 30 },
  Mars: { sign: 0, start: 0, end: 12 },
  Mercury: { sign: 5, start: 15, end: 20 },
  Jupiter: { sign: 8, start: 0, end: 10 },
  Venus: { sign: 6, start: 0, end: 15 },
  Saturn: { sign: 10, start: 0, end: 20 },
};
const COMBUSTION_ORB: Record<string, number> = {
  Moon: 12, Mars: 17, Mercury: 14, MercuryR: 12, Jupiter: 11, Venus: 10, VenusR: 8, Saturn: 15,
};

export function norm360(deg: number): number {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

export function angularDiff(a: number, b: number): number {
  const d = Math.abs(norm360(a) - norm360(b));
  return d > 180 ? 360 - d : d;
}

export function degToDMS(deg: number): string {
  const dNorm = Math.abs(deg);
  let d = Math.floor(dNorm);
  const mFloat = (dNorm - d) * 60;
  let m = Math.floor(mFloat);
  let s = Math.round((mFloat - m) * 60);
  if (s === 60) { s = 0; m += 1; }
  if (m === 60) { m = 0; d += 1; }
  return `${d}° ${String(m).padStart(2, '0')}' ${String(s).padStart(2, '0')}"`;
}

export function getJulianDay(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

export function computeAyanamsa(date: Date, system = 'lahiri'): number {
  if (system === 'tropical') return 0;
  const jd = getJulianDay(date);
  const T = (jd - 2451545.0) / 36525.0;
  const precDeg = (5029.0966 * T + 1.11113 * T * T - 0.000006 * T * T * T) / 3600.0;
  const tilt = Astro.e_tilt(Astro.MakeTime(date));
  const nutLonDeg = (tilt.dpsi || 0) / 3600.0;

  const refs: Record<string, number> = {
    lahiri: 23.85709233,
    kp: 23.75709233,
    raman: 22.46028,
    fagan: 24.73644,
  };
  return (refs[system] ?? refs.lahiri) + precDeg + (system === 'raman' ? 0 : nutLonDeg);
}

export function computeLunarNodeTropical(date: Date, mode: 'mean' | 'true' = 'mean'): number {
  const jd = getJulianDay(date);
  const T = (jd - 2451545.0) / 36525.0;
  const T2 = T * T;
  const T3 = T2 * T;
  const T4 = T3 * T;
  const meanOmega = norm360(
    125.0445479 - 1934.1362891 * T + 0.0020754 * T2 + T3 / 467441.0 - T4 / 60616000.0
  );
  if (mode === 'mean') return meanOmega;

  const rad = Math.PI / 180;
  const D = norm360(297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868.0 - T4 / 113065000.0) * rad;
  const M = norm360(357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000.0) * rad;
  const Mp = norm360(134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699.0 - T4 / 14712000.0) * rad;
  const F = norm360(93.2720950 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000.0 + T4 / 863310000.0) * rad;

  const correction =
    -1.4979 * Math.sin(2 * (D - F)) -
    0.1500 * Math.sin(M) -
    0.1226 * Math.sin(2 * D) +
    0.1176 * Math.sin(2 * F) -
    0.0801 * Math.sin(2 * (Mp - F)) +
    0.0150 * Math.sin(2 * (D - Mp)) -
    0.0110 * Math.sin(2 * D - M) +
    0.0080 * Math.sin(Mp) -
    0.0050 * Math.sin(2 * (D - F) + M) +
    0.0040 * Math.sin(2 * (D - F) - M);

  return norm360(meanOmega + correction);
}

function computeBodyTropicalLon(id: string, date: Date, nodeMode: 'mean' | 'true'): number {
  if (id === 'Sun') return norm360(Astro.SunPosition(date).elon);
  if (id === 'Moon') return norm360(Astro.EclipticGeoMoon(date).lon);
  if (id === 'Rahu') return computeLunarNodeTropical(date, nodeMode);
  if (id === 'Ketu') return norm360(computeLunarNodeTropical(date, nodeMode) + 180);
  const body = Astro.Body[id as keyof typeof Astro.Body];
  return norm360(Astro.Ecliptic(Astro.GeoVector(body, date, true)).elon);
}

export function computeAnglesTropical(date: Date, latDeg: number, lonDeg: number) {
  const rad = Math.PI / 180;
  const deg = 180 / Math.PI;
  const gastHours = Astro.SiderealTime(date);
  const lstDeg = norm360(gastHours * 15.0 + lonDeg);
  const ramc = lstDeg * rad;
  const tilt = Astro.e_tilt(Astro.MakeTime(date));
  const eps = tilt.tobl * rad;
  const phi = latDeg * rad;
  const mcTrop = norm360(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps)) * deg);
  const y = Math.cos(ramc);
  const x = -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps));
  const ascTrop = norm360(Math.atan2(y, x) * deg);
  return { ascTrop, mcTrop, lstDeg, obliquityDeg: tilt.tobl };
}

export function getNakshatraInfo(siderealLon: number) {
  const lon = norm360(siderealLon);
  const span = 360 / 27;
  const idx = Math.floor(lon / span) % 27;
  const offset = lon - idx * span;
  const pada = Math.floor(offset / (span / 4)) + 1;
  return { index: idx, ...NAKSHATRAS[idx], pada, fractionInNak: offset / span };
}

export function getDignity(planetId: string, signIdx: number, degInSign: number): string {
  if (EXALTATION_SIGN[planetId] === signIdx) return 'Exalted';
  if (DEBILITATION_SIGN[planetId] === signIdx) return 'Debilitated';
  const mt = MOOLATRIKONA[planetId];
  if (mt && mt.sign === signIdx && degInSign >= mt.start && degInSign < mt.end) return 'Moolatrikona';
  if (OWN_SIGNS[planetId]?.includes(signIdx)) return 'Own Sign';
  if (planetId === 'Uranus' || planetId === 'Neptune' || planetId === 'Pluto') return 'Outer';
  return 'Neutral';
}

export function computeVimshottariDasha(moonSiderealLon: number, birthDate: Date) {
  const nak = getNakshatraInfo(moonSiderealLon);
  const startIdx = VIMSHOTTARI_ORDER.findIndex((item) => item.lord === nak.lord);
  const remainingFrac = 1 - nak.fractionInNak;
  const MS_PER_YEAR = 365.2425 * 86400000;

  const periods: MahadashaPeriod[] = [];
  let cursor = birthDate.getTime();

  for (let i = 0; i < 9; i++) {
    const entry = VIMSHOTTARI_ORDER[(startIdx + i) % 9];
    const durationYears = i === 0 ? entry.years * remainingFrac : entry.years;
    const endMs = cursor + durationYears * MS_PER_YEAR;
    const antardashas: AntardashaPeriod[] = [];
    const mahaStartIdx = (startIdx + i) % 9;
    let subCursor = cursor;

    for (let j = 0; j < 9; j++) {
      const subEntry = VIMSHOTTARI_ORDER[(mahaStartIdx + j) % 9];
      const fullSubYears = (entry.years * subEntry.years) / 120;
      if (i === 0) {
        const elapsedYears = entry.years * (1 - remainingFrac);
        const cumulativeBefore = VIMSHOTTARI_ORDER.slice(0, j).reduce((acc, _, idx) => {
          const e = VIMSHOTTARI_ORDER[(mahaStartIdx + idx) % 9];
          return acc + (entry.years * e.years) / 120;
        }, 0);
        const cumulativeAfter = cumulativeBefore + fullSubYears;
        if (cumulativeAfter <= elapsedYears) continue;
        const remainSubYears = cumulativeBefore < elapsedYears ? cumulativeAfter - elapsedYears : fullSubYears;
        const subEndMs = Math.min(endMs, subCursor + remainSubYears * MS_PER_YEAR);
        antardashas.push({ lord: subEntry.lord, years: remainSubYears, start: new Date(subCursor), end: new Date(subEndMs) });
        subCursor = subEndMs;
      } else {
        const subEndMs = subCursor + fullSubYears * MS_PER_YEAR;
        antardashas.push({ lord: subEntry.lord, years: fullSubYears, start: new Date(subCursor), end: new Date(subEndMs) });
        subCursor = subEndMs;
      }
    }

    periods.push({
      lord: entry.lord,
      years: durationYears,
      fullYears: entry.years,
      start: new Date(cursor),
      end: new Date(endMs),
      isBalance: i === 0,
      antardashas,
    });
    cursor = endMs;
  }

  return {
    startingNak: nak.name,
    startingLord: nak.lord,
    balanceYears: periods[0].years,
    periods,
  };
}

export function computePorphyryCusps(ascSid: number, mcSid: number): number[] {
  const asc = norm360(ascSid);
  const mc = norm360(mcSid);
  const dsc = norm360(asc + 180);
  const ic = norm360(mc + 180);

  // Trisect each quadrant (in zodiacal order):
  // H10 (MC) -> H1 (ASC): 10, 11, 12, 1
  const q10_1 = norm360(asc - mc) / 3;
  // H1 (ASC) -> H4 (IC): 1, 2, 3, 4
  const q1_4 = norm360(ic - asc) / 3;
  // H4 (IC) -> H7 (DSC): 4, 5, 6, 7
  const q4_7 = norm360(dsc - ic) / 3;
  // H7 (DSC) -> H10 (MC): 7, 8, 9, 10
  const q7_10 = norm360(mc - dsc) / 3;

  return [
    asc,                       // H1
    norm360(asc + q1_4),       // H2
    norm360(asc + 2 * q1_4),   // H3
    ic,                        // H4
    norm360(ic + q4_7),        // H5
    norm360(ic + 2 * q4_7),    // H6
    dsc,                       // H7
    norm360(dsc + q7_10),      // H8
    norm360(dsc + 2 * q7_10),  // H9
    mc,                        // H10
    norm360(mc + q10_1),       // H11
    norm360(mc + 2 * q10_1),   // H12
  ];
}

export interface HouseSignSplit {
  house: number;
  startLon: number;
  endLon: number;
  totalSpan: number;
  primarySignIdx: number;
  primaryStartDeg: number;
  primaryEndDeg: number;
  primaryDeg: number;
  primaryPct: number;
  nextSignIdx: number;
  nextEndDeg: number;
  nextDeg: number;
  nextPct: number;
}

/**
 * Computes the exact primary zodiac sign & next zodiac sign occupation
 * inside each unequal quadrant house (startLon -> endLon).
 */
export function computeHouseSignSplits(houseCusps: number[]): HouseSignSplit[] {
  return Array.from({ length: 12 }, (_, idx) => {
    const startLon = norm360(houseCusps[idx]);
    const endLon = norm360(houseCusps[(idx + 1) % 12]);
    const totalSpan = norm360(endLon - startLon);
    const primarySignIdx = Math.floor(startLon / 30);
    const primaryStartDeg = startLon % 30;
    const degToSignEnd = 30 - primaryStartDeg;

    const primaryDeg = Math.min(totalSpan, degToSignEnd);
    const nextDeg = Math.max(0, totalSpan - primaryDeg);
    const primaryPct = totalSpan > 0 ? (primaryDeg / totalSpan) * 100 : 100;
    const nextPct = totalSpan > 0 ? (nextDeg / totalSpan) * 100 : 0;

    return {
      house: idx + 1,
      startLon,
      endLon,
      totalSpan,
      primarySignIdx,
      primaryStartDeg,
      primaryEndDeg: primaryStartDeg + primaryDeg,
      primaryDeg,
      primaryPct,
      nextSignIdx: (primarySignIdx + 1) % 12,
      nextEndDeg: nextDeg,
      nextDeg,
      nextPct,
    };
  });
}

export function calculateChart(params: {
  utcDate: Date;
  lat: number;
  lon: number;
  ayanamsaSystem?: string;
  nodeMode?: 'mean' | 'true';
  houseSystem?: 'whole_sign' | 'equal';
}): ChartData {
  const {
    utcDate,
    lat,
    lon,
    ayanamsaSystem = 'lahiri',
    nodeMode = 'mean',
    houseSystem = 'whole_sign',
  } = params;

  const ayanamsa = computeAyanamsa(utcDate, ayanamsaSystem);
  const { ascTrop, mcTrop, lstDeg, obliquityDeg } = computeAnglesTropical(utcDate, lat, lon);

  const ascSidereal = norm360(ascTrop - ayanamsa);
  const mcSidereal = norm360(mcTrop - ayanamsa);
  const houseCusps = computePorphyryCusps(ascSidereal, mcSidereal);
  const ascSign = Math.floor(ascSidereal / 30);
  const ascDegInSign = ascSidereal % 30;
  const ascNak = getNakshatraInfo(ascSidereal);

  const dtHours = 1;
  const dPrev = new Date(utcDate.getTime() - dtHours * 3600000);
  const dNext = new Date(utcDate.getTime() + dtHours * 3600000);
  const sunSidereal = norm360(computeBodyTropicalLon('Sun', utcDate, nodeMode) - ayanamsa);

  const planets: PlanetPosition[] = PLANET_META.map((meta) => {
    const tropLon = computeBodyTropicalLon(meta.id, utcDate, nodeMode);
    const sidLon = norm360(tropLon - ayanamsa);
    const lonPrev = computeBodyTropicalLon(meta.id, dPrev, nodeMode);
    const lonNext = computeBodyTropicalLon(meta.id, dNext, nodeMode);
    let delta = lonNext - lonPrev;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    const speedDegPerDay = (delta / (2 * dtHours)) * 24;

    const isRetrograde = meta.id === 'Rahu' || meta.id === 'Ketu'
      ? nodeMode === 'mean' ? true : speedDegPerDay < 0
      : speedDegPerDay < 0;

    const signIdx = Math.floor(sidLon / 30);
    const degInSign = sidLon % 30;
    const nak = getNakshatraInfo(sidLon);

    const house = houseSystem === 'equal'
      ? Math.floor(norm360(sidLon - ascSidereal) / 30) + 1
      : ((signIdx - ascSign + 12) % 12) + 1;

    let isCombust = false;
    if (!['Sun', 'Rahu', 'Ketu', 'Uranus', 'Neptune', 'Pluto'].includes(meta.id)) {
      const orbKey = isRetrograde && COMBUSTION_ORB[meta.id + 'R'] ? meta.id + 'R' : meta.id;
      const orb = COMBUSTION_ORB[orbKey];
      if (orb && angularDiff(sidLon, sunSidereal) <= orb) isCombust = true;
    }

    return {
      ...meta,
      tropicalLon: tropLon,
      siderealLon: sidLon,
      signIdx,
      signName: SIGNS[signIdx].name,
      signSanskrit: SIGNS[signIdx].sanskrit,
      signAbbr: SIGNS[signIdx].abbr,
      signLord: SIGNS[signIdx].lord,
      degInSign,
      dms: degToDMS(degInSign),
      fullDms: degToDMS(sidLon),
      house,
      speedDegPerDay,
      isRetrograde,
      isCombust,
      dignity: getDignity(meta.id, signIdx, degInSign),
      nakshatra: nak.name,
      nakLord: nak.lord,
      nakDeity: nak.deity,
      pada: nak.pada,
    };
  });

  const moon = planets.find((p) => p.id === 'Moon')!;
  const sun = planets.find((p) => p.id === 'Sun')!;
  const dasha = computeVimshottariDasha(moon.siderealLon, utcDate);

  const tithiDeg = norm360(moon.siderealLon - sun.siderealLon);
  const tithiNum = Math.floor(tithiDeg / 12) + 1;
  const paksha = tithiNum <= 15 ? 'Shukla' : 'Krishna';
  const tithiInPaksha = tithiNum <= 15 ? tithiNum : tithiNum - 15;
  const tithiNames = [
    'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
    'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
    'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi',
    paksha === 'Shukla' ? 'Purnima' : 'Amavasya',
  ];
  const yogaIdx = Math.floor(norm360(sun.siderealLon + moon.siderealLon) / (360 / 27));
  const yogaNames = [
    'Vishkumbha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma',
    'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra',
    'Siddhi', 'Vyatipata', 'Variyan', 'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha',
    'Shukla', 'Brahma', 'Indra', 'Vaidhriti',
  ];

  return {
    utcDate,
    julianDay: getJulianDay(utcDate),
    ayanamsa,
    ayanamsaSystem,
    nodeMode,
    houseSystem,
    lat,
    lon,
    lstDeg,
    obliquityDeg,
    houseCusps,
    ascendant: {
      id: 'Asc',
      sanskrit: 'Lagna',
      abbr: 'As',
      tropicalLon: ascTrop,
      siderealLon: ascSidereal,
      signIdx: ascSign,
      signName: SIGNS[ascSign].name,
      signSanskrit: SIGNS[ascSign].sanskrit,
      signAbbr: SIGNS[ascSign].abbr,
      signLord: SIGNS[ascSign].lord,
      degInSign: ascDegInSign,
      dms: degToDMS(ascDegInSign),
      fullDms: degToDMS(ascSidereal),
      nakshatra: ascNak.name,
      nakLord: ascNak.lord,
      pada: ascNak.pada,
    },
    midheaven: {
      tropicalLon: mcTrop,
      siderealLon: mcSidereal,
      signIdx: Math.floor(mcSidereal / 30),
      signName: SIGNS[Math.floor(mcSidereal / 30)].name,
      degInSign: mcSidereal % 30,
      dms: degToDMS(mcSidereal % 30),
    },
    panchang: {
      tithi: `${paksha} ${tithiNames[tithiInPaksha - 1]}`,
      tithiNum,
      yoga: yogaNames[yogaIdx],
    },
    planets,
    dasha,
  };
}
