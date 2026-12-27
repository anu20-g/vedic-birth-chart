import * as Astro from 'astronomy-engine';
import { ChartData, computeAyanamsa, computeLunarNodeTropical, norm360, SIGNS } from './astro';

export interface PillarOutlook {
  key: 'health' | 'wealth' | 'career' | 'relationships' | 'growth';
  label: string;
  score: number; // 15-98 real computed score
  rating: 'Strong' | 'Balanced' | 'Needs Care';
  tone: 'teal' | 'brass' | 'vermilion';
  drivers: string[];
  cause: string;
  meaning: string;
  practicalStep: string;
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

function activeDashaForTime(chart: ChartData, tMs: number): { md: string; ad: string } | null {
  for (const md of chart.dasha.periods) {
    if (tMs >= md.start.getTime() && tMs < md.end.getTime()) {
      const ad = md.antardashas.find((a) => tMs >= a.start.getTime() && tMs < a.end.getTime());
      return { md: md.lord, ad: ad?.lord ?? md.lord };
    }
  }
  return null;
}

function scoreYearPoint(chart: ChartData, d: Date): YearlyTrendPoint {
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
  const active = new Set<string>(da ? [da.md, da.ad] : []);
  const w = (lords: string[]) => (da ? (lords.includes(da.md) ? 10 : 0) + (lords.includes(da.ad) ? 7 : 0) : 0);

  // Health & Vitality
  let health = 60 + planetStrengthBonus(chart, l1) * 0.6 + planetStrengthBonus(chart, 'Sun') * 0.25;
  if ([12, 1, 2].includes(satM)) health -= 10; // Sade Sati strain
  if (satM === 8 || satL === 8 || satL === 6 || satL === 12) health -= 9; // Ashtama/Dusthana Saturn
  if ([1, 5, 7, 9, 11].includes(jupL) || [2, 5, 7, 9, 11].includes(jupM)) health += 10; // Jupiter protective
  if ([1, 6, 8].includes(raL)) health -= 5;
  health += w([l1, 'Sun', 'Moon']) - w([l6, l8, l12]) * 0.6;

  // Wealth & Finances
  let wealth = 58 + planetStrengthBonus(chart, l2) * 0.4 + planetStrengthBonus(chart, l11) * 0.4 + planetStrengthBonus(chart, 'Jupiter') * 0.25;
  if ([2, 5, 9, 11].includes(jupL)) wealth += 12;
  if ([2, 5, 7, 9, 11].includes(jupM)) wealth += 8;
  if ([2, 11].includes(satL)) wealth += 5; // Slow compounding wealth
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
  if ([7, 1, 4].includes(satL)) relationships += 3; // Serious commitment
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

export function computeLifeOutlook(chart: ChartData): LifeOutlookReport {
  const now = new Date();
  const baseYear = now.getUTCFullYear();
  const moonSignIdx = chart.planets.find((p) => p.id === 'Moon')!.signIdx;
  const lagnaSignIdx = chart.ascendant.signIdx;
  const satNatalSign = chart.planets.find((p) => p.id === 'Saturn')!.signIdx;

  // Compute 21 yearly points (current year -> +20)
  const yearlyTrend: YearlyTrendPoint[] = [];
  for (let y = 0; y <= 20; y++) {
    const d = new Date(Date.UTC(baseYear + y, now.getUTCMonth(), 15, 0, 0, 0));
    yearlyTrend.push(scoreYearPoint(chart, d));
  }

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

    // Collect distinct Dashas overlapping window
    const dashaSet = new Set<string>();
    const milestones: string[] = [];
    for (const pt of slice) dashaSet.add(pt.dashaLabel);

    // Check key Saturn/Jupiter events in horizon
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

    // Saturn Return check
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

    const l1 = houseLord(chart, 1);
    const l2 = houseLord(chart, 2);
    const l7 = houseLord(chart, 7);
    const l9 = houseLord(chart, 9);
    const l10 = houseLord(chart, 10);
    const l11 = houseLord(chart, 11);
    const dashasArr = Array.from(dashaSet).slice(0, 8);

    const makePillar = (
      key: PillarOutlook['key'],
      label: string,
      score: number,
      drivers: string[],
      cause: string,
      meaning: string,
      practicalStep: string
    ): PillarOutlook => {
      const rt = ratingFor(score);
      return { key, label, score, rating: rt.rating, tone: rt.tone, drivers, cause, meaning, practicalStep };
    };

    const pillars: PillarOutlook[] = [
      makePillar(
        'health',
        'Health & Vitality',
        hScore,
        [`Lagna Lord: ${l1}`, `Moon: ${SIGNS[moonSignIdx].name}`, sadeYears.length ? `Sade Sati (${sadeYears.length} yr)` : 'No Sade Sati peak'],
        `Driven by Lagna lord ${l1}, Sun/Moon natal strength, and Saturn’s house transit relative to ${SIGNS[moonSignIdx].name} Moon across ${baseYear}–${baseYear + yrs}.`,
        hScore >= 68
          ? 'Strong energy reserves and smooth recovery rhythm overall across this window.'
          : hScore >= 48
            ? 'Mixed energy phases — normal stamina when sleep, diet, and exercise stay consistent.'
            : 'Higher physical/stress load in parts of this window — avoid burning out during Sade Sati/8th-house Saturn.',
        'Lock in consistent sleep, yearly bloodwork, daily walking/strength training, and stress decompression before demanding quarters.'
      ),
      makePillar(
        'wealth',
        'Wealth & Finances',
        wScore,
        [`2nd Lord: ${l2}`, `11th Lord: ${l11}`, `Guru+ yrs: ${guruBest.length}`],
        `Tracks 2nd (savings) lord ${l2}, 11th (income) lord ${l11}, Jupiter/Venus periods, and Saturn’s effect on cashflow from ${baseYear} to ${baseYear + yrs}.`,
        wScore >= 68
          ? 'Strong compounding and income-expansion potential; favorable for building durable assets.'
          : wScore >= 48
            ? 'Steady earning progress with periodic expenses — disciplined budgeting multiplies gains.'
            : 'Tighter cashflow or slower payoff seasons — avoid high-leverage bets or rushed lending.',
        'Automate savings first, keep a 6–12 month emergency fund, diversify steadily, and time major purchases during Guru-favorable years.'
      ),
      makePillar(
        'career',
        'Career & Status',
        cScore,
        [`10th Lord: ${l10}`, `Lagna: ${SIGNS[lagnaSignIdx].name}`, `Active Dashas: ${dashasArr.slice(0, 2).join(', ')}`],
        `Combines 10th-house lord ${l10}, Saturn/Sun/Rahu career angles, and running Bhuktis overlapping the next ${yrs} years.`,
        cScore >= 68
          ? 'High momentum for promotions, visibility, leadership responsibility, or strong skill recognition.'
          : cScore >= 48
            ? 'Solid skill-building window — steady effort yields recognition gradually rather than overnight.'
            : 'Period of role testing or transition; patience and upskilling pay better than abrupt quits.',
        'Invest in rare compounding skills, document measurable results, and align big role jumps with favorable Jupiter/10th-lord sub-periods.'
      ),
      makePillar(
        'relationships',
        'Relationships & Family',
        rScore,
        [`7th Lord: ${l7}`, 'Venus / Moon', `Jupiter support: ${guruBest.length} yrs`],
        `Based on 7th-house lord ${l7}, natal Venus strength, and Jupiter/Saturn cycles touching partnership and emotional houses.`,
        rScore >= 68
          ? 'Warm emotional climate supporting deeper commitment, family harmony, and mutual trust.'
          : rScore >= 48
            ? 'Workable harmony — honest check-ins keep minor timing friction from building up.'
            : 'Emotional patience required during heavier Saturn/Ketu phases; avoid rushed ultimatums.',
        'Communicate expectations early, protect regular one-on-one time, and make family commitments calmly without external pressure.'
      ),
      makePillar(
        'growth',
        'Learning, Travel & Mind',
        gScore,
        [`9th Lord: ${l9}`, 'Jupiter / Mercury', `Rahu/Ketu cycles`],
        `Derived from 9th-house (dharma/travel/higher study) lord ${l9}, Jupiter’s transits, and mental/spiritual Dasha activations.`,
        gScore >= 68
          ? 'Rich phase for higher education, relocation/long travel, mentorship, and intellectual breakthroughs.'
          : gScore >= 48
            ? 'Steady inner clarity and gradual exploration — choose focused depth over scattered pursuits.'
            : 'Introspective cycle favoring quiet study, simplifying distractions, and consolidating past lessons.',
        'Dedicate weekly time to deep reading/mentors, travel purposefully, and journal major lessons across each Dasha shift.'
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
      summary: `Strongest pillar: ${best.label} (${best.score}/100). Main area to nurture proactively: ${watch.label} (${watch.score}/100).`,
    };
  });

  return {
    generatedAtIso: new Date().toISOString(),
    horizons,
    yearlyTrend,
  };
}
