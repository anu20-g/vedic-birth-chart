import * as Astro from 'astronomy-engine';
import { ChartData, computeAyanamsa, computeLunarNodeTropical, norm360, SIGNS } from './astro';
import { detectBPHSYogas } from './bphs';
import { computeJaiminiProfile } from './jaimini';
import { buildVargaChart, VARGA_LIST } from './vargas';

export interface PillarDeepDetail {
  headlineBadge: string;
  subMetrics: Array<{ label: string; value: string }>;
  peakYears: string;
  watchYears: string;
  houseAudit: Array<{ house: string; sign: string; lord: string; state: string; meaning: string }>;
  deepPoints: Array<{ title: string; detail: string }>;
  disclaimer?: string;
}

export interface PillarOutlook {
  key: 'health' | 'wealth' | 'career' | 'relationships' | 'growth';
  label: string;
  score: number; // 18-96 real computed score
  rating: 'Strong' | 'Balanced' | 'Needs Care';
  tone: 'teal' | 'brass' | 'vermilion';
  drivers: string[];
  cause: string;
  meaning: string;
  practicalStep: string;
  deep: PillarDeepDetail;
}

export interface HorizonForecast {
  years: 2 | 5 | 10 | 15 | 20;
  label: string;
  startIso: string;
  endIso: string;
  activeDashas: string[];
  keyMilestones: string[];
  pillars: PillarOutlook[];
  summary: string;
}

export interface YearlyTrendPoint {
  year: number;
  health: number;
  wealth: number;
  career: number;
  relationships: number;
  growth: number;
  satHouseMo: number;
  jupHouseMo: number;
  dashaLabel: string;
}

export interface LifeOutlookReport {
  generatedAtIso: string;
  horizons: HorizonForecast[];
  yearlyTrend: YearlyTrendPoint[];
}

const INDU_KALA: Record<string, number> = {
  Sun: 30,
  Moon: 16,
  Mars: 6,
  Mercury: 8,
  Jupiter: 10,
  Venus: 12,
  Saturn: 1,
};

const SIGN_ANATOMY: Record<number, string> = {
  0: 'head, sinuses, temples, migraines, and stress heat',
  1: 'throat, thyroid, neck, jaw, and voice',
  2: 'lungs, shoulders, respiratory stamina, and nervous tension',
  3: 'chest, stomach lining, digestion, and fluid balance',
  4: 'heart, upper spine, blood pressure, and vitality',
  5: 'intestines, gut microbiome, skin, and nutrient absorption',
  6: 'kidneys, lower back, hydration, and hormonal balance',
  7: 'reproductive health, immunity, deep tissue, and stress recovery',
  8: 'hips, thighs, liver/glucose regulation, and metabolic health',
  9: 'knees, bones, joints, dental health, and stiffness',
  10: 'calves, ankles, circulation, and nervous-system fatigue',
  11: 'feet, lymphatic drainage, immune rest, and sleep depth',
};

const PLANET_CAREER_DOMAIN: Record<string, string> = {
  Sun: 'leadership, government, executive strategy, medicine, or authority roles',
  Moon: 'hospitality, psychology, healthcare, design, food, or public-facing care',
  Mars: 'engineering, surgery, defense, hardware, real estate, sports, or operations',
  Mercury: 'software, finance, analytics, media, writing, trading, or consulting',
  Jupiter: 'education, law, advisory, banking, research, mentorship, or institutional leadership',
  Venus: 'design, luxury, media/entertainment, architecture, branding, or client partnerships',
  Saturn: 'infrastructure, manufacturing, compliance, deep engineering, law, or long-cycle operations',
  Rahu: 'AI/frontier tech, global/remote business, scaling startups, or unconventional media',
  Ketu: 'deep research, physics/math, spiritual work, auditing, diagnostics, or niche mastery',
};

const PLANET_ASSET_CLASS: Record<string, string> = {
  Sun: 'equity leadership, public grants, or executive equity',
  Moon: 'liquid cash reserves, consumer cashflow, or hospitality/home assets',
  Mars: 'land, real estate, industrial assets, or high-conviction ventures',
  Mercury: 'businesses, intellectual property, trading, SaaS, or skills income',
  Jupiter: 'index funds, compounding portfolios, education/advisory equity, or gold',
  Venus: 'branded businesses, luxury/design assets, or partnership equity',
  Saturn: 'long-term compounding assets, real property, pensions, or infrastructure',
  Rahu: 'high-growth tech equity, international revenue, or scalable digital assets',
  Ketu: 'specialized IP, low-overhead consulting, or quiet accumulated reserves',
};

function clamp(n: number, lo = 18, hi = 96): number {
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

function ratingFor(score: number): { rating: PillarOutlook['rating']; tone: PillarOutlook['tone'] } {
  if (score >= 68) return { rating: 'Strong', tone: 'teal' };
  if (score >= 48) return { rating: 'Balanced', tone: 'brass' };
  return { rating: 'Needs Care', tone: 'vermilion' };
}

function houseLord(chart: ChartData, h: number): string {
  return SIGNS[(chart.ascendant.signIdx + h - 1) % 12].lord;
}

function computeInduLagna(chart: ChartData) {
  const moonS = chart.planets.find((p) => p.id === 'Moon')!.signIdx;
  const lagna9Lord = SIGNS[(chart.ascendant.signIdx + 8) % 12].lord;
  const moon9Lord = SIGNS[(moonS + 8) % 12].lord;
  const sum = (INDU_KALA[lagna9Lord] ?? 0) + (INDU_KALA[moon9Lord] ?? 0);
  const rem = sum % 12;
  const step = rem === 0 ? 12 : rem; // classical 1..12 count from Moon
  const signIdx = (moonS + step - 1) % 12;
  const houseFromLagna = ((signIdx - chart.ascendant.signIdx + 12) % 12) + 1;
  const occupants = chart.planets.filter((p) => p.group === 'Navagraha' && p.signIdx === signIdx);
  return {
    signIdx,
    signName: SIGNS[signIdx].name,
    houseFromLagna,
    lagna9Lord,
    moon9Lord,
    kalaSum: sum,
    remainder: step,
    occupants,
  };
}

function planetStrengthBonus(chart: ChartData, planetId: string): number {
  const p = chart.planets.find((x) => x.id === planetId);
  if (!p) return 0;
  let b = 0;
  if (p.dignity === 'Exalted') b += 14;
  else if (p.dignity === 'Moolatrikona' || p.dignity === 'Own Sign') b += 10;
  else if (p.dignity === 'Debilitated') b -= 10;
  if ([1, 4, 5, 7, 9, 10, 11].includes(p.house)) b += 5;
  if ([6, 8, 12].includes(p.house)) b -= 4;
  if (p.isCombust) b -= 3;
  return b;
}

function describeHouseAudit(chart: ChartData, h: number, label: string, domain: string) {
  const sIdx = (chart.ascendant.signIdx + h - 1) % 12;
  const sign = SIGNS[sIdx];
  const lp = chart.planets.find((p) => p.id === sign.lord)!;
  const occ = chart.planets.filter((p) => p.group === 'Navagraha' && p.house === h).map((p) => `${p.abbr}${p.isRetrograde ? '(R)' : ''}`).join(', ') || 'Empty';
  return {
    house: `H${h} · ${label}`,
    sign: sign.name,
    lord: `${sign.lord} (in H${lp.house})`,
    state: `${lp.dignity}${lp.isRetrograde ? ' · R' : ''}${lp.isCombust ? ' · C' : ''} · Occ: ${occ}`,
    meaning: domain,
  };
}

function activeDashaForTime(chart: ChartData, tMs: number): { md: string; ad: string } | null {
  for (const md of chart.dasha.periods) {
    if (tMs >= md.start.getTime() && tMs < md.end.getTime()) {
      const ad = md.antardashas.find((a) => tMs >= a.start.getTime() && tMs < a.end.getTime());
      return { md: md.lord, ad: ad?.lord ?? md.lord };
    }
  }
  return null;
}

function scoreYearPoint(
  chart: ChartData,
  d: Date,
  induOccCount = 0,
  twoElevenLinked = false,
  dhanaBonus = 0
): YearlyTrendPoint {
  const ayan = computeAyanamsa(d, chart.ayanamsaSystem);
  const satS = Math.floor(norm360(Astro.Ecliptic(Astro.GeoVector(Astro.Body.Saturn, d, true)).elon - ayan) / 30);
  const jupS = Math.floor(norm360(Astro.Ecliptic(Astro.GeoVector(Astro.Body.Jupiter, d, true)).elon - ayan) / 30);
  const raS = Math.floor(norm360(computeLunarNodeTropical(d, chart.nodeMode) - ayan) / 30);
  const lagnaS = chart.ascendant.signIdx;
  const moonS = chart.planets.find((p) => p.id === 'Moon')!.signIdx;

  const hFrom = (s: number, ref: number) => ((s - ref + 12) % 12) + 1;
  const satL = hFrom(satS, lagnaS);
  const satM = hFrom(satS, moonS);
  const jupL = hFrom(jupS, lagnaS);
  const jupM = hFrom(jupS, moonS);
  const raL = hFrom(raS, lagnaS);

  const l1 = houseLord(chart, 1);
  const l2 = houseLord(chart, 2);
  const l5 = houseLord(chart, 5);
  const l6 = houseLord(chart, 6);
  const l7 = houseLord(chart, 7);
  const l8 = houseLord(chart, 8);
  const l9 = houseLord(chart, 9);
  const l10 = houseLord(chart, 10);
  const l11 = houseLord(chart, 11);
  const l12 = houseLord(chart, 12);

  const da = activeDashaForTime(chart, d.getTime());
  const w = (lords: string[]) => (da ? (lords.includes(da.md) ? 10 : 0) + (lords.includes(da.ad) ? 7 : 0) : 0);

  // Health & Vitality
  let health = 60 + planetStrengthBonus(chart, l1) * 0.6 + planetStrengthBonus(chart, 'Sun') * 0.25;
  if ([12, 1, 2].includes(satM)) health -= 10;
  if (satM === 8 || satL === 8 || satL === 6 || satL === 12) health -= 9;
  if ([1, 5, 7, 9, 11].includes(jupL) || [2, 5, 7, 9, 11].includes(jupM)) health += 10;
  if ([1, 6, 8].includes(raL)) health -= 5;
  health += w([l1, 'Sun', 'Moon']) - w([l6, l8, l12]) * 0.6;

  // Wealth & Finances (centered realistically so average charts score ~48–60, rare stelliums reach 80+)
  const induPts = induOccCount >= 3 ? Math.min(16, induOccCount * 4) : induOccCount * 2.5;
  let wealth =
    42 +
    planetStrengthBonus(chart, l2) * 0.4 +
    planetStrengthBonus(chart, l11) * 0.4 +
    planetStrengthBonus(chart, 'Jupiter') * 0.25 +
    induPts +
    (twoElevenLinked ? 8 : 0) +
    dhanaBonus;
  if ([2, 5, 9, 11].includes(jupL)) wealth += 12;
  if ([2, 5, 7, 9, 11].includes(jupM)) wealth += 8;
  if ([2, 11].includes(satL)) wealth += 5;
  if ([8, 12].includes(satL)) wealth -= 8;
  if (satM === 8 || satM === 4) wealth -= 5;
  wealth += w([l2, l11, l5, l9, 'Jupiter', 'Venus']) - w([l12, l8]) * 0.5;

  // Career & Status
  let career = 59 + planetStrengthBonus(chart, l10) * 0.5 + planetStrengthBonus(chart, 'Saturn') * 0.25;
  if ([1, 7, 10, 11].includes(satL)) career += 9;
  if ([1, 5, 6, 9, 10, 11].includes(jupL)) career += 9;
  if ([10, 11].includes(raL)) career += 7;
  if ([8, 12].includes(satL)) career -= 6;
  career += w([l10, l6, l11, 'Sun', 'Saturn', 'Mercury']);

  // Relationships & Family
  let relationships = 58 + planetStrengthBonus(chart, l7) * 0.45 + planetStrengthBonus(chart, 'Venus') * 0.35;
  if ([1, 4, 5, 7, 9].includes(jupL)) relationships += 10;
  if ([2, 5, 7, 9, 11].includes(jupM)) relationships += 6;
  if ([7, 1, 4].includes(satL)) relationships += 3;
  if (satM === 1 || satM === 8 || satL === 12) relationships -= 6;
  relationships += w([l7, l5, 'Venus', 'Jupiter', 'Moon']);

  // Growth, Learning & Travel
  let growth = 60 + planetStrengthBonus(chart, l9) * 0.45 + planetStrengthBonus(chart, 'Mercury') * 0.25;
  if ([3, 5, 9, 11, 12].includes(jupL)) growth += 11;
  if ([9, 12].includes(raL)) growth += 6;
  if ([3, 9].includes(satL)) growth += 4;
  growth += w([l9, l5, l12, 'Jupiter', 'Mercury', 'Rahu', 'Ketu']);

  return {
    year: d.getUTCFullYear(),
    health: clamp(health),
    wealth: clamp(wealth),
    career: clamp(career),
    relationships: clamp(relationships),
    growth: clamp(growth),
    satHouseMo: satM,
    jupHouseMo: jupM,
    dashaLabel: da ? `${da.md}–${da.ad}` : '—',
  };
}

function topBottomYears(slice: YearlyTrendPoint[], key: keyof Pick<YearlyTrendPoint, 'health' | 'wealth' | 'career' | 'relationships' | 'growth'>) {
  const sorted = [...slice].sort((a, b) => b[key] - a[key]);
  const top = sorted.slice(0, Math.min(3, sorted.length)).map((p) => `${p.year} (${p[key]})`).join(', ');
  const bot = sorted.slice(-Math.min(3, sorted.length)).reverse().map((p) => `${p.year} (${p[key]})`).join(', ');
  return { top, bot };
}

function wealthCapacityBand(capacityIndex: number) {
  if (capacityIndex >= 80) {
    return {
      tier: 'Tier V · Exceptional / Symbolic Peak',
      digitsInr: '12–13 Digits (₹)',
      inrRange: '₹10,000 Cr – ₹1,00,000 Cr (symbolic ceiling)',
      usdRange: '$1.2B – $12B indicative ceiling',
      note: 'Symbolic upper-tier ceiling reflecting extreme Dhana/Indu Lagna clusters — not a statistical prediction. Reaching this scale requires massive global enterprise ownership, capital compounding, and rare market timing.',
    };
  }
  if (capacityIndex >= 72) {
    return {
      tier: 'Tier IV · High Net-Worth (Crorepati+)',
      digitsInr: '8–9 Digits (₹)',
      inrRange: '₹3 Cr – ₹15 Cr band',
      usdRange: '$360K – $1.8M indicative',
      note: 'Strong multi-source compounding capacity across 10–20 years via career leadership, investments, or owned business equity.',
    };
  }
  if (capacityIndex >= 60) {
    return {
      tier: 'Tier III · Strong Upper-Middle / Accumulator',
      digitsInr: '7–8 Digits (₹)',
      inrRange: '₹75 Lakh – ₹3 Cr band',
      usdRange: '$90K – $360K indicative',
      note: 'Consistent savings discipline and asset allocation push net worth cleanly across seven to eight figures INR over a full compounding decade.',
    };
  }
  if (capacityIndex >= 48) {
    return {
      tier: 'Tier II · Steady Builder',
      digitsInr: '7 Digits (₹)',
      inrRange: '₹15 Lakh – ₹75 Lakh band',
      usdRange: '$18K – $90K indicative',
      note: 'Reliable earning baseline; leaps higher primarily through rare skill specialization, low debt, and automated equity/index saving.',
    };
  }
  return {
    tier: 'Tier I · Foundation & Stabilization',
    digitsInr: '6–7 Digits (₹)',
    inrRange: '₹2 Lakh – ₹15 Lakh band',
    usdRange: '$2.4K – $18K indicative',
    note: 'Cashflow asks for disciplined budgeting and zero speculative leverage during this cycle before scaling into larger reserves.',
  };
}

export function computeLifeOutlook(chart: ChartData): LifeOutlookReport {
  const now = new Date();
  const baseYear = now.getUTCFullYear();
  const moon = chart.planets.find((p) => p.id === 'Moon')!;
  const sun = chart.planets.find((p) => p.id === 'Sun')!;
  const mars = chart.planets.find((p) => p.id === 'Mars')!;
  const merc = chart.planets.find((p) => p.id === 'Mercury')!;
  const jup = chart.planets.find((p) => p.id === 'Jupiter')!;
  const ven = chart.planets.find((p) => p.id === 'Venus')!;
  const sat = chart.planets.find((p) => p.id === 'Saturn')!;

  const moonSignIdx = moon.signIdx;
  const lagnaSignIdx = chart.ascendant.signIdx;
  const satNatalSign = sat.signIdx;

  // Classical supplementary profiles computed ONCE from the real birth chart
  const indu = computeInduLagna(chart);
  const yogas = detectBPHSYogas(chart);
  const jaimini = computeJaiminiProfile(chart);
  const ak = jaimini.karakas.find((k) => k.code === 'AK')!.planet;
  const amk = jaimini.karakas.find((k) => k.code === 'AmK')?.planet ?? jaimini.karakas[1].planet;
  const dk = jaimini.karakas.find((k) => k.code === 'DK')!.planet;

  const vDef = (k: string) => VARGA_LIST.find((v) => v.key === k)!;
  const d2 = buildVargaChart(chart, vDef('D2'));
  const d9 = buildVargaChart(chart, vDef('D9'));
  const d10 = buildVargaChart(chart, vDef('D10'));
  const d20 = buildVargaChart(chart, vDef('D20'));
  const d24 = buildVargaChart(chart, vDef('D24'));
  const d27 = buildVargaChart(chart, vDef('D27'));

  // D2 Hora Sun (Leo = 4) vs Moon (Cancer = 3)
  const navInD2 = d2.planets.filter((p) => p.group === 'Navagraha');
  const sunHoraCount = navInD2.filter((p) => p.vSignIdx === 4).length;
  const moonHoraCount = navInD2.filter((p) => p.vSignIdx === 3).length;

  const dhanaYogas = yogas.filter((y) => /dhana|raja|lakshmi|gajakesari|budhaditya|parivartana|mahapurusha|chandra-mangala/i.test(y.name + ' ' + y.category));

  // Element-derived Ayurvedic constitutional lean (Lagna + Moon + Sun)
  const elemScores: Record<string, number> = { Vata: 0, Pitta: 0, Kapha: 0 };
  const mapElem = (sIdx: number, w: number) => {
    const el = SIGNS[sIdx].element;
    if (el === 'Air') elemScores.Vata += w;
    else if (el === 'Fire') elemScores.Pitta += w;
    else if (el === 'Water') elemScores.Kapha += w;
    else { elemScores.Kapha += w * 0.6; elemScores.Vata += w * 0.4; }
  };
  mapElem(lagnaSignIdx, 2);
  mapElem(moonSignIdx, 2);
  mapElem(sun.signIdx, 1);
  const doshaOrder = Object.entries(elemScores).sort((a, b) => b[1] - a[1]);
  const constitution = `${doshaOrder[0][0]}-${doshaOrder[1][0]} leaning`;

  const l1 = houseLord(chart, 1);
  const l2 = houseLord(chart, 2);
  const l3 = houseLord(chart, 3);
  const l4 = houseLord(chart, 4);
  const l5 = houseLord(chart, 5);
  const l6 = houseLord(chart, 6);
  const l7 = houseLord(chart, 7);
  const l8 = houseLord(chart, 8);
  const l9 = houseLord(chart, 9);
  const l10 = houseLord(chart, 10);
  const l11 = houseLord(chart, 11);
  const l12 = houseLord(chart, 12);

  // Classical 2nd–11th lord linkage & yoga bonus (applied uniformly to all charts)
  const p2Obj = chart.planets.find((p) => p.id === l2)!;
  const p11Obj = chart.planets.find((p) => p.id === l11)!;
  const twoElevenLinked = p2Obj.signIdx === p11Obj.signIdx || Math.abs(p2Obj.house - p11Obj.house) === 6;
  const dhanaBonus = Math.min(6, dhanaYogas.length * 1.5);

  // Mental Resilience & Core Endurance Index (separate from acute stress/Sade Sati friction)
  const resilienceIdx = clamp(
    60 +
      planetStrengthBonus(chart, 'Sun') * 0.55 +
      planetStrengthBonus(chart, 'Mars') * 0.4 +
      planetStrengthBonus(chart, 'Jupiter') * 0.45 +
      planetStrengthBonus(chart, l1) * 0.4 +
      planetStrengthBonus(chart, 'Saturn') * 0.25
  );

  // Compute 21 yearly points (current year -> +20)
  const yearlyTrend: YearlyTrendPoint[] = [];
  for (let y = 0; y <= 20; y++) {
    const d = new Date(Date.UTC(baseYear + y, now.getUTCMonth(), 15, 0, 0, 0));
    yearlyTrend.push(scoreYearPoint(chart, d, indu.occupants.length, twoElevenLinked, dhanaBonus));
  }

  // Career job vs business ratio (computed from real 6th vs 7th/10th/11th lord dignities)
  const serviceIdx = clamp(55 + planetStrengthBonus(chart, l6) * 0.9 + planetStrengthBonus(chart, 'Saturn') * 0.4 + planetStrengthBonus(chart, 'Sun') * 0.3);
  const bizIdx = clamp(55 + planetStrengthBonus(chart, l7) * 0.6 + planetStrengthBonus(chart, l11) * 0.6 + planetStrengthBonus(chart, 'Mercury') * 0.4 + planetStrengthBonus(chart, 'Rahu') * 0.3);
  const workStyle = bizIdx > serviceIdx + 6 ? 'Entrepreneurial / Equity-Led' : serviceIdx > bizIdx + 6 ? 'Structured Role / Specialist Leadership' : 'Hybrid (Career + Side Equity / Consulting)';

  // Foreign / relocation indicator (12th, 9th, 3rd, Rahu/Moon)
  const rahu = chart.planets.find((p) => p.id === 'Rahu')!;
  const foreignScore =
    ([3, 9, 12].includes(rahu.house) ? 2 : 0) +
    ([9, 12].includes(moon.house) ? 2 : 0) +
    ([9, 12].includes(chart.planets.find((p) => p.id === l1)!.house) ? 2 : 0) +
    ([9, 12].includes(chart.planets.find((p) => p.id === l10)!.house) ? 2 : 0) +
    (['Movable'].includes(SIGNS[lagnaSignIdx].modality) ? 1 : 0);
  const foreignLabel = foreignScore >= 5 ? 'High Relocation / Global Pull' : foreignScore >= 2 ? 'Moderate Travel & Distant Ties' : 'Strong Home-Base Roots';

  const horizonsList: Array<2 | 5 | 10 | 15 | 20> = [2, 5, 10, 15, 20];
  const horizons: HorizonForecast[] = horizonsList.map((yrs) => {
    const slice = yearlyTrend.slice(0, yrs + 1);
    const startD = new Date(Date.UTC(baseYear, now.getUTCMonth(), now.getUTCDate()));
    const endD = new Date(Date.UTC(baseYear + yrs, now.getUTCMonth(), now.getUTCDate()));

    const avg = (fn: (p: YearlyTrendPoint) => number) =>
      Math.round(slice.reduce((acc, p) => acc + fn(p), 0) / slice.length);

    const hScore = avg((p) => p.health);
    const wScore = avg((p) => p.wealth);
    const cScore = avg((p) => p.career);
    const rScore = avg((p) => p.relationships);
    const gScore = avg((p) => p.growth);

    const dashaSet = new Set<string>();
    for (const pt of slice) dashaSet.add(pt.dashaLabel);
    const dashasArr = Array.from(dashaSet).slice(0, 8);

    const milestones: string[] = [];
    const sadeYears = slice.filter((p) => [12, 1, 2].includes(p.satHouseMo)).map((p) => p.year);
    if (sadeYears.length > 0) {
      milestones.push(`Sade Sati active across ${sadeYears[0]}–${sadeYears[sadeYears.length - 1]} (${sadeYears.length} yr sampling) — focus on steady health, sleep, and patience.`);
    }
    const ashtamaYears = slice.filter((p) => p.satHouseMo === 8).map((p) => p.year);
    if (ashtamaYears.length > 0) {
      milestones.push(`Ashtama Shani (8th from Moon) in ${ashtamaYears.join(', ')} — keep health checkups, driving safety, and finances conservative.`);
    }
    const guruBest = slice.filter((p) => [2, 5, 7, 9, 11].includes(p.jupHouseMo)).map((p) => p.year);
    if (guruBest.length > 0) {
      milestones.push(`Favorable Jupiter (Guru Gochar) windows in ${guruBest.slice(0, 6).join(', ')}${guruBest.length > 6 ? '…' : ''}.`);
    }
    for (let y = 0; y <= yrs; y++) {
      const d = new Date(Date.UTC(baseYear + y, 6, 1));
      const ayan = computeAyanamsa(d, chart.ayanamsaSystem);
      const satS = Math.floor(norm360(Astro.Ecliptic(Astro.GeoVector(Astro.Body.Saturn, d, true)).elon - ayan) / 30);
      if (satS === satNatalSign && y > 0) {
        milestones.push(`Saturn Return zone (~${baseYear + y}): major life responsibility & maturity reset (${SIGNS[satNatalSign].name}).`);
        break;
      }
    }
    if (milestones.length === 0) {
      milestones.push(`No Sade Sati or Ashtama Shani peaks detected — steady compounding across ${baseYear}–${baseYear + yrs}.`);
    }

    // Horizon-scaled compounding adjustment (no constant inflation offset)
    const horizonBoost = yrs >= 20 ? 7 : yrs >= 15 ? 5 : yrs >= 10 ? 3 : yrs >= 5 ? 1 : -3;
    const wealthCapacityIdx = clamp(wScore * 0.85 + (Math.max(serviceIdx, bizIdx) - 50) * 0.3 + horizonBoost);
    const wBand = wealthCapacityBand(wealthCapacityIdx);

    // Separate Classical Text Rating (Indu Lagna occupants, 2-11 link, and caveats)
    const classicalTier =
      indu.occupants.length >= 3 && twoElevenLinked ? 'Rare Stellium + 2–11 Lock (Very High)'
      : indu.occupants.length >= 2 || (indu.occupants.length >= 1 && twoElevenLinked) ? 'Strong Dhana Cluster'
      : twoElevenLinked || dhanaYogas.length >= 3 ? 'Solid Classical Yogas'
      : 'Moderate / Steady';
    const wealthCaveats: string[] = [];
    for (const o of indu.occupants) {
      if (o.isCombust) wealthCaveats.push(`${o.id} combust`);
      if (o.degInSign >= 29 || o.degInSign < 1) wealthCaveats.push(`${o.id} sandhi (${o.degInSign.toFixed(1)}°)`);
    }
    if (moon.dignity === 'Debilitated') wealthCaveats.push(`Moon debilitated (H${moon.house})`);

    const hTB = topBottomYears(slice, 'health');
    const wTB = topBottomYears(slice, 'wealth');
    const cTB = topBottomYears(slice, 'career');
    const rTB = topBottomYears(slice, 'relationships');
    const gTB = topBottomYears(slice, 'growth');

    const h6SignIdx = (lagnaSignIdx + 5) % 12;
    const h8SignIdx = (lagnaSignIdx + 7) % 12;

    const makePillar = (
      key: PillarOutlook['key'],
      label: string,
      score: number,
      drivers: string[],
      cause: string,
      meaning: string,
      practicalStep: string,
      deep: PillarDeepDetail
    ): PillarOutlook => {
      const rt = ratingFor(score);
      return { key, label, score, rating: rt.rating, tone: rt.tone, drivers, cause, meaning, practicalStep, deep };
    };

    const d9H7Sign = SIGNS[(d9.ascSign + 6) % 12];
    const d10H10Sign = SIGNS[(d10.ascSign + 9) % 12];

    const pillars: PillarOutlook[] = [
      makePillar(
        'health',
        'Health & Vitality',
        hScore,
        [`Lagna Lord: ${l1}`, `Mental Grit: ${resilienceIdx}/100`, sadeYears.length ? `Sade Sati (${sadeYears.length} yr)` : 'No Sade Sati peak'],
        `Separates real stress/health load (Moon in ${SIGNS[moonSignIdx].name} H${moon.house}${sadeYears.length ? ', Sade Sati' : ''}, H6/H8/H12) from core stamina & mental resilience (Sun, Mars, Jupiter & Lagna lord ${l1}).`,
        resilienceIdx >= 70
          ? (hScore >= 68
              ? `Real pressure phases still occur, yet strong core vitality and mental grit (${resilienceIdx}/100) let you recover steadily and push through setbacks.`
              : `Expect genuine physical or stress hurdles during tough cycles — yet high mental resilience (${resilienceIdx}/100) gives you the strength to endure, adapt, and pass through them cleanly.`)
          : hScore >= 68
            ? 'Steady energy reserves and smooth recovery rhythm overall across this window.'
            : 'Higher physical/stress load in parts of this window — pace workload carefully, prioritize medical follow-up, and avoid running purely on willpower.',
        'Treat sleep, medical checkups, blood pressure/stress tracking, and regular movement as non-negotiable engineering maintenance — grit works best when the body is supported.',
        {
          headlineBadge: `Mental Grit: ${resilienceIdx}/100 · ${constitution} · D27: ${d27.ascSignName}`,
          subMetrics: [
            { label: 'Mental Grit / Endurance', value: `${resilienceIdx} / 100` },
            { label: 'Lagna Lord', value: `${l1} (${chart.planets.find((p) => p.id === l1)!.dignity})` },
            { label: '6th (Acute) Lord', value: `${l6} in H${chart.planets.find((p) => p.id === l6)!.house}` },
            { label: '8th (Chronic) Lord', value: `${l8} in H${chart.planets.find((p) => p.id === l8)!.house}` },
            { label: 'Sun / Mars Vitality', value: `${sun.signAbbr} (${sun.dignity}) · ${mars.signAbbr}` },
            { label: 'Sade Sati Load', value: sadeYears.length ? `${sadeYears.length} yrs (${sadeYears[0]}–${sadeYears[sadeYears.length - 1]})` : 'Clear' },
          ],
          peakYears: hTB.top,
          watchYears: hTB.bot,
          houseAudit: [
            describeHouseAudit(chart, 1, 'Vitality', 'Baseline stamina, immunity & constitution'),
            describeHouseAudit(chart, 6, 'Illness/Habits', 'Acute fatigue, inflammation & daily routine'),
            describeHouseAudit(chart, 8, 'Longevity', 'Chronic strain, surgery risk & recovery'),
            describeHouseAudit(chart, 12, 'Sleep/Rest', 'Sleep quality, anxiety & hospitalization'),
          ],
          deepPoints: [
            {
              title: 'Stress Load vs Mental Resilience',
              detail: `Friction/stress load comes from ${moon.dignity === 'Debilitated' ? `debilitated Moon in H${moon.house} (${moon.signName}) absorbing heavy emotional pressure` : `Moon in ${moon.signName} (H${moon.house})`}${sadeYears.length ? ` plus Sade Sati across ${sadeYears[0]}–${sadeYears[sadeYears.length - 1]}` : ''}. Meanwhile, Sun (${sun.signName}, ${sun.dignity}), Mars (${mars.signName}), Jupiter (${jup.signName}), and Lagna lord ${l1} generate a ${resilienceIdx}/100 endurance score — meaning difficult chapters test you sharply, yet you possess real psychological toughness to survive pressure and rebuild.`,
            },
            {
              title: 'Primary Anatomical Areas to Monitor',
              detail: `Lagna (${SIGNS[lagnaSignIdx].name}) points to ${SIGN_ANATOMY[lagnaSignIdx]}. 6th house (${SIGNS[h6SignIdx].name}) flags ${SIGN_ANATOMY[h6SignIdx]}. 8th house (${SIGNS[h8SignIdx].name}) suggests extra preventive attention to ${SIGN_ANATOMY[h8SignIdx]}.`,
            },
            {
              title: 'Mental Load, Sleep & Nervous System',
              detail: `Moon in ${moon.signName} (H${moon.house}, ${moon.dignity}${moon.dignity === 'Debilitated' ? ' — emotionally absorbs stress deeply' : ''}) plus ${l12} ruling sleep/rest means nervous-system recovery directly drives physical immunity${sadeYears.length ? '. During Sade Sati, protect 7–8 hrs sleep fiercely.' : '.'}`,
            },
            {
              title: 'Protective Factor (Jupiter & Sun)',
              detail: `Jupiter sits in H${jup.house} (${jup.signName}, ${jup.dignity}) and lights up favorable recovery years (${guruBest.slice(0, 4).join(', ') || 'steady background'}). Sun in ${sun.signName} (${sun.dignity}) anchors baseline cardiovascular and skeletal vitality.`,
            },
            {
              title: `Action Protocol (${yrs}-Year Window)`,
              detail: 'Schedule annual CBC/lipid/vitamin-D/HbA1c/thyroid/BP checks; combine strength + Zone-2 cardio 4x/week; never ignore recurring anxiety or fatigue — mental toughness means fixing the physical system early, not hiding strain.',
            },
          ],
          disclaimer: 'Astrological health patterns highlight constitutional tendencies and stress windows only — always rely on qualified medical diagnostics and professionals.',
        }
      ),
      makePillar(
        'wealth',
        'Wealth & Finances',
        wScore,
        [`2nd Lord: ${l2}`, `11th Lord: ${l11}`, `Indu: ${indu.signName}`],
        `Tracks 2nd (savings) lord ${l2}, 11th (income) lord ${l11}, Indu Lagna (${indu.signName}), D2 Hora (${sunHoraCount} Sun / ${moonHoraCount} Moon), and ${dhanaYogas.length} detected Dhana/Raja yogas across ${baseYear}–${baseYear + yrs}.`,
        wScore >= 68
          ? `Strong compounding and income-expansion potential. Indicative ${yrs}-year wealth capacity points toward ${wBand.digitsInr} (${wBand.inrRange}).`
          : wScore >= 48
            ? `Steady earning progress with periodic expenses. Indicative capacity sits around ${wBand.digitsInr} (${wBand.inrRange}) with disciplined saving.`
            : `Tighter cashflow or slower payoff seasons — focus on protection first around ${wBand.digitsInr} (${wBand.inrRange}) indicative band.`,
        'Automate savings first, keep a 6–12 month emergency fund, diversify steadily, and time major purchases during Guru-favorable years.',
        {
          headlineBadge: `${wBand.tier} · ${wBand.digitsInr}`,
          subMetrics: [
            { label: 'Indicative Digits (INR)', value: wBand.digitsInr },
            { label: 'Indicative INR Band', value: wBand.inrRange },
            { label: 'Global Equivalent', value: wBand.usdRange },
            { label: 'Classical Text Rating', value: classicalTier },
            { label: 'Indu Lagna Occupants', value: `${indu.signName} (H${indu.houseFromLagna}) · ${indu.occupants.length}` },
            { label: 'D2 Hora Split', value: `${sunHoraCount} Sun / ${moonHoraCount} Moon` },
          ],
          peakYears: wTB.top,
          watchYears: wTB.bot,
          houseAudit: [
            describeHouseAudit(chart, 2, 'Savings', 'Accumulated wealth, cash reserves & family assets'),
            describeHouseAudit(chart, 5, 'Equity/Speculation', 'Investments, business bets & creative upside'),
            describeHouseAudit(chart, 9, 'Fortune', 'Compounding luck, mentors & capital inflow'),
            describeHouseAudit(chart, 11, 'Income/Gains', 'Recurring earnings, networks & windfalls'),
            describeHouseAudit(chart, 12, 'Outflow/Expenses', 'Spending leaks, taxes, travel or foreign income'),
          ],
          deepPoints: [
            {
              title: 'Possible Net-Worth Tier & Why',
              detail: `${wBand.tier} (${wBand.digitsInr} — ${wBand.inrRange}, ~${wBand.usdRange}). ${wBand.note} Indu Lagna formula: 9th lord from Lagna (${indu.lagna9Lord}) + 9th lord from Moon (${indu.moon9Lord}) = ${indu.kalaSum} Kalas → mod 12 = ${indu.remainder} → ${indu.signName} (H${indu.houseFromLagna})${indu.occupants.length ? `, occupied by ${indu.occupants.map((o) => `${o.id} (${o.dignity})`).join(', ')}` : ' (unoccupied — read via its lord ' + SIGNS[indu.signIdx].lord + ')'}.`,
            },
            {
              title: 'Classical Text Rating vs Realistic Digit Scale',
              detail: `${classicalTier} — Indu Lagna (${indu.signName} H${indu.houseFromLagna}) holds ${indu.occupants.length} planet(s)${indu.occupants.length ? ` (${indu.occupants.map((o) => `${o.id} ${o.degInSign.toFixed(1)}°`).join(', ')})` : ''}; 2nd lord ${l2} (H${p2Obj.house}) & 11th lord ${l11} (H${p11Obj.house}) are ${twoElevenLinked ? 'directly linked (conjunction/opposition)' : 'not in direct same-sign/opposition lock'}. ${wealthCaveats.length > 0 ? `Classical caveats: ${wealthCaveats.join(', ')}. ` : ''}Traditional slokas praise multi-planet Indu clusters poetically ("kingly wealth"), which does not map to a literal base-10 digit formula.`,
            },
            {
              title: 'D2 Hora Earning Style (Self-Built vs Liquid)',
              detail: `In D2 Hora (wealth division), ${sunHoraCount} Navagraha sit in Sun Hora (Leo — self-earned through grit, skill & authority) and ${moonHoraCount} in Moon Hora (Cancer — business cashflow, liquidity, family support & investments). ${sunHoraCount >= moonHoraCount ? 'Your chart favors active skill/authority building first, then converting income to compounding assets.' : 'Your chart favors cashflow businesses, fluid capital, partnerships, and wealth multiplying through networks/assets.'}`,
            },
            {
              title: `Likely Asset Classes & Income Engines`,
              detail: `2nd lord (${l2}): ${PLANET_ASSET_CLASS[l2]}. 11th lord (${l11}): ${PLANET_ASSET_CLASS[l11]}. Jupiter (${jup.signName}): ${PLANET_ASSET_CLASS.Jupiter}. Saturn (${sat.signName}): ${PLANET_ASSET_CLASS.Saturn}.`,
            },
            {
              title: `Active Dhana / Raja Yogas (${dhanaYogas.length})`,
              detail: dhanaYogas.length > 0
                ? dhanaYogas.slice(0, 6).map((y) => `${y.name} (${y.basis})`).join('; ') + '.'
                : 'No major textbook Dhana/Raja yogas flagged — wealth builds reliably through disciplined saving, high-income skill compounding, and time-in-market.',
            },
            {
              title: 'Financial Leak & Debt Warnings',
              detail: `Watch 12th lord (${l12} in H${chart.planets.find((p) => p.id === l12)!.house}) and 6th lord (${l6} in H${chart.planets.find((p) => p.id === l6)!.house}) for avoidable outflows, impulsive lending, or over-leveraged debt — especially during your watch years (${wTB.bot}).`,
            },
          ],
          disclaimer: 'Digit counts and currency bands are an indicative relative wealth-capacity model derived from Indu Lagna, D2 Hora, Dhana yogas, and house-lord dignity — NOT a guaranteed bank balance. Real net worth is governed primarily by career market, geography, savings rate, investment compounding, and decisions.',
        }
      ),
      makePillar(
        'career',
        'Career & Status',
        cScore,
        [`10th Lord: ${l10}`, `AmK: ${amk.id}`, `D10: ${d10.ascSignName}`],
        `Combines 10th-house lord ${l10}, Amatyakaraka (${amk.id} in ${amk.signName}), D10 Dasamsha (${d10.ascSignName}), and running Bhuktis overlapping the next ${yrs} years.`,
        cScore >= 68
          ? 'High momentum for promotions, visibility, leadership responsibility, or strong skill recognition.'
          : cScore >= 48
            ? 'Solid skill-building window — steady effort yields recognition gradually rather than overnight.'
            : 'Period of role testing or transition; patience and upskilling pay better than abrupt quits.',
        'Invest in rare compounding skills, document measurable results, and align big role jumps with favorable Jupiter/10th-lord sub-periods.',
        {
          headlineBadge: `${workStyle} · D10 Lagna: ${d10.ascSignName}`,
          subMetrics: [
            { label: 'Work Mode', value: workStyle },
            { label: 'Amatyakaraka (AmK)', value: `${amk.id} (${amk.signAbbr} H${amk.house})` },
            { label: 'D10 10th Sign', value: d10H10Sign.name },
            { label: 'Service Index (6th)', value: `${serviceIdx} / 100` },
            { label: 'Enterprise Index (7/11)', value: `${bizIdx} / 100` },
            { label: '10th Lord', value: `${l10} (${chart.planets.find((p) => p.id === l10)!.dignity})` },
          ],
          peakYears: cTB.top,
          watchYears: cTB.bot,
          houseAudit: [
            describeHouseAudit(chart, 10, 'Career/Status', 'Title, reputation, authority & visible output'),
            describeHouseAudit(chart, 6, 'Service/Competition', 'Structured employment, execution & grit'),
            describeHouseAudit(chart, 7, 'Trade/Clients', 'Business partnerships, clients & contracts'),
            describeHouseAudit(chart, 11, 'Scale/Rewards', 'Promotions, bonuses, networks & revenue scale'),
          ],
          deepPoints: [
            {
              title: 'Strongest Career & Industry Alignments',
              detail: `10th lord ${l10}: ${PLANET_CAREER_DOMAIN[l10]}. Jaimini AmK (${amk.id}): ${PLANET_CAREER_DOMAIN[amk.id]}. D10 Lagna lord (${SIGNS[d10.ascSign].lord}): ${PLANET_CAREER_DOMAIN[SIGNS[d10.ascSign].lord]}.`,
            },
            {
              title: 'Job vs Business / Independent Balance',
              detail: `Structured-role index scores ${serviceIdx}/100 vs entrepreneurial/equity index ${bizIdx}/100 (${workStyle}). ${Math.abs(serviceIdx - bizIdx) <= 6 ? 'You thrive best combining high-autonomy salaried leverage with equity, advisory, or independent ventures.' : bizIdx > serviceIdx ? 'Ownership, equity upside, and client-facing enterprise fit your chart stronger than rigid hierarchies.' : 'Deep technical or leadership mastery inside reputable institutions builds faster compounding first.'}`,
            },
            {
              title: 'Status & Recognition Levers',
              detail: `Saturn (${sat.signName}, H${sat.house}) rewards long-horizon reliability and craft mastery; Sun (${sun.signName}, H${sun.house}) shows where visible leadership pays off. Key promotion/launch peaks fall in ${cTB.top}.`,
            },
            {
              title: 'Pivot & Testing Caution',
              detail: `During lower-scoring years (${cTB.bot}), prioritize skill depth, savings buffer, and political calm before resigning impulsively.`,
            },
          ],
        }
      ),
      makePillar(
        'relationships',
        'Relationships & Family',
        rScore,
        [`7th Lord: ${l7}`, `DK: ${dk.id} (${dk.signAbbr})`, `UL: ${jaimini.upapadaLagna.signName}`],
        `Based on 7th-house lord ${l7}, Jaimini Darakaraka (${dk.id}), Upapada Lagna (${jaimini.upapadaLagna.signName}), D9 Navamsha (${d9.ascSignName}), and Jupiter/Saturn cycles.`,
        rScore >= 68
          ? 'Warm emotional climate supporting deeper commitment, family harmony, and mutual trust.'
          : rScore >= 48
            ? 'Workable harmony — honest check-ins keep minor timing friction from building up.'
            : 'Emotional patience required during heavier Saturn/Ketu phases; avoid rushed ultimatums.',
        'Communicate expectations early, protect regular one-on-one time, and make family commitments calmly without external pressure.',
        {
          headlineBadge: `D9 Lagna: ${d9.ascSignName} · D9 7th: ${d9H7Sign.name}`,
          subMetrics: [
            { label: '7th Lord', value: `${l7} (in H${chart.planets.find((p) => p.id === l7)!.house})` },
            { label: 'Darakaraka (DK)', value: `${dk.id} (${dk.signName})` },
            { label: 'Upapada Lagna (UL)', value: `${jaimini.upapadaLagna.signName} (H${jaimini.upapadaLagna.houseFromLagna})` },
            { label: 'Venus State', value: `${ven.signAbbr} H${ven.house} (${ven.dignity}${ven.isRetrograde ? ' R' : ''})` },
            { label: 'Mars (Conflict Pace)', value: `${mars.signAbbr} H${mars.house}${mars.isRetrograde ? ' R' : ''}` },
            { label: 'D9 Marriage Lagna', value: d9.ascSignName },
          ],
          peakYears: rTB.top,
          watchYears: rTB.bot,
          houseAudit: [
            describeHouseAudit(chart, 4, 'Home/Mother', 'Domestic peace, living environment & family roots'),
            describeHouseAudit(chart, 5, 'Romance', 'Dating spark, falling in love & children'),
            describeHouseAudit(chart, 7, 'Marriage', 'Committed partner archetype & contract stability'),
            describeHouseAudit(chart, 12, 'Privacy/Intimacy', 'Emotional rest, forgiveness & foreign ties'),
          ],
          deepPoints: [
            {
              title: 'Partner Archetype & Core Needs',
              detail: `7th sign (${SIGNS[(lagnaSignIdx + 6) % 12].name}) + Darakaraka (${dk.id} in ${dk.signName}) + D9 7th (${d9H7Sign.name}) point toward a partner who reflects ${SIGNS[dk.signIdx].element} emotional style and steady maturity around ${SIGNS[ven.signIdx].name} Venus needs.`,
            },
            {
              title: 'Best Windows for Commitment & Family Milestones',
              detail: `Strongest harmony/marriage-activation years in this horizon: ${rTB.top}. Watch years requiring extra patience & clear words: ${rTB.bot}.`,
            },
            {
              title: 'Home Peace & Extended Family (4th & 2nd)',
              detail: `4th lord (${l4} in H${chart.planets.find((p) => p.id === l4)!.house}) shapes living comfort; 2nd lord (${l2} in H${chart.planets.find((p) => p.id === l2)!.house}) colors speech and in-law dynamics during family gatherings.`,
            },
            {
              title: 'Deep Compatibility Cross-Check',
              detail: 'Use the password-protected Match (Private) page to run full 36-point Ashtakoota, 81-pair synastry, Love Interest profiles, and 12-chapter PDF dossier against any specific partner.',
            },
          ],
        }
      ),
      makePillar(
        'growth',
        'Learning, Travel & Mind',
        gScore,
        [`9th Lord: ${l9}`, `AK: ${ak.id}`, foreignLabel],
        `Derived from 9th-house lord ${l9}, Atmakaraka (${ak.id}), D24 Education (${d24.ascSignName}), D20 Spiritual (${d20.ascSignName}), and Rahu/Jupiter transits.`,
        gScore >= 68
          ? 'Rich phase for higher education, relocation/long travel, mentorship, and intellectual breakthroughs.'
          : gScore >= 48
            ? 'Steady inner clarity and gradual exploration — choose focused depth over scattered pursuits.'
            : 'Introspective cycle favoring quiet study, simplifying distractions, and consolidating past lessons.',
        'Dedicate weekly time to deep reading/mentors, travel purposefully, and journal major lessons across each Dasha shift.',
        {
          headlineBadge: `${foreignLabel} · D24: ${d24.ascSignName}`,
          subMetrics: [
            { label: 'Atmakaraka (AK)', value: `${ak.id} (${ak.signName})` },
            { label: 'D24 (Education)', value: d24.ascSignName },
            { label: 'D20 (Spiritual)', value: d20.ascSignName },
            { label: 'Mercury (Logic)', value: `${merc.signAbbr} H${merc.house} (${merc.dignity})` },
            { label: '9th Lord (Dharma)', value: `${l9} in H${chart.planets.find((p) => p.id === l9)!.house}` },
            { label: 'Relocation Pull', value: foreignLabel },
          ],
          peakYears: gTB.top,
          watchYears: gTB.bot,
          houseAudit: [
            describeHouseAudit(chart, 3, 'Skills/Short Travel', 'Courage, writing, self-study & short trips'),
            describeHouseAudit(chart, 9, 'Higher Learning', 'Degrees, mentors, philosophy & long travel'),
            describeHouseAudit(chart, 12, 'Foreign/Retreat', 'Settlement abroad, solitude & inner growth'),
          ],
          deepPoints: [
            {
              title: 'Intellectual & Academic Edge',
              detail: `Mercury in ${merc.signName} (${merc.dignity}${merc.isRetrograde ? ', Retrograde deep revisitor' : ''}) plus Jupiter in ${jup.signName} and D24 Lagna (${d24.ascSignName}) strongly favor mastery through structured systems, analytical depth, and teaching/writing.`,
            },
            {
              title: 'Foreign Travel & Relocation Assessment',
              detail: `${foreignLabel} (score ${foreignScore}/9 from 3rd/9th/12th/Rahu/Moon/Lagna-lord axis). Strongest windows for moves, degrees, or international collaborations: ${gTB.top}.`,
            },
            {
              title: 'Soul Growth Theme (Atmakaraka + D20)',
              detail: `Atmakaraka ${ak.id} (${ak.signName}, H${ak.house}) defines the primary lesson life keeps returning you to until mastered. D20 Lagna (${d20.ascSignName}) describes your quiet inner compass for peace and spiritual grounding.`,
            },
            {
              title: `Skill Compounding Focus (Next ${yrs} Years)`,
              detail: 'Prioritize one deep technical/analytical craft, one communication skill (writing/speaking), and one restorative practice that scales cleanly across your Dasha transitions.',
            },
          ],
        }
      ),
    ];

    const best = [...pillars].sort((a, b) => b.score - a.score)[0];
    const watch = [...pillars].sort((a, b) => a.score - b.score)[0];

    return {
      years: yrs,
      label: `Next ${yrs} Years`,
      startIso: startD.toISOString().slice(0, 10),
      endIso: endD.toISOString().slice(0, 10),
      activeDashas: dashasArr,
      keyMilestones: milestones,
      pillars,
      summary: `Strongest pillar: ${best.label} (${best.score}/100). Main area to nurture proactively: ${watch.label} (${watch.score}/100). Indicative ${yrs}-yr wealth capacity: ${wBand.digitsInr} (${wBand.inrRange}).`,
    };
  });

  return {
    generatedAtIso: new Date().toISOString(),
    horizons,
    yearlyTrend,
  };
}
