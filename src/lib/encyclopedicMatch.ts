import * as Astro from 'astronomy-engine';
import {
  angularDiff,
  ChartData,
  computeAyanamsa,
  computeHouseSignSplits,
  degToDMS,
  norm360,
  SIGNS,
} from './astro';
import { buildVargaChart, VARGA_LIST } from './vargas';
import { computeJaiminiProfile } from './jaimini';
import { detectBPHSYogas } from './bphs';
import { computeDaanRecommendations, NAKSHATRA_PROFILES } from './nakshatraProfile';
import { MatchReport } from './compatibility';

export interface CrossMatrixEntry {
  aPlanet: string;
  bPlanet: string;
  aLon: string;
  bLon: string;
  separation: number;
  aspectName: string;
  orb: number;
  axisFromA: string;
  nature: 'Harmonious' | 'Magnetic' | 'Challenging' | 'Neutral';
  commentary: string;
}

export interface VargaComparisonRow {
  key: string;
  name: string;
  domain: string;
  aLagna: string;
  bLagna: string;
  aVenus: string;
  bVenus: string;
  aJupiter: string;
  bJupiter: string;
  aMoon: string;
  bMoon: string;
  lagnaAxis: string;
  verdict: string;
  explanation: string;
}

export interface HouseComparisonRow {
  house: number;
  domain: string;
  aSign: string;
  bSign: string;
  aLord: string;
  bLord: string;
  aLordPos: string;
  bLordPos: string;
  aWidth: string;
  bWidth: string;
  aNextPct: string;
  bNextPct: string;
  aOccupants: string;
  bOccupants: string;
  synthesis: string;
}

export interface QuarterForecast {
  label: string;
  dateIso: string;
  saturnSign: string;
  jupiterSign: string;
  rahuSign: string;
  ketuSign: string;
  aDashas: string;
  bDashas: string;
  aSatHouseMo: number;
  bSatHouseMo: number;
  aJupHouseMo: number;
  bJupHouseMo: number;
  doubleTransitSigns: string[];
  focus: string;
}

export interface DeepEssay {
  title: string;
  basis: string;
  body: string;
}

export interface EncyclopedicDossierData {
  generatedAtIso: string;
  crossMatrix81: CrossMatrixEntry[];
  vargaComparisons: VargaComparisonRow[];
  houseComparisons: HouseComparisonRow[];
  decadeForecast: QuarterForecast[];
  bInAEssays: DeepEssay[];
  aInBEssays: DeepEssay[];
  kootaEssays: DeepEssay[];
  yogasA: ReturnType<typeof detectBPHSYogas>;
  yogasB: ReturnType<typeof detectBPHSYogas>;
  daanA: ReturnType<typeof computeDaanRecommendations>;
  daanB: ReturnType<typeof computeDaanRecommendations>;
  jaiminiA: ReturnType<typeof computeJaiminiProfile>;
  jaiminiB: ReturnType<typeof computeJaiminiProfile>;
  nakA: (typeof NAKSHATRA_PROFILES)[string] | null;
  nakB: (typeof NAKSHATRA_PROFILES)[string] | null;
  communicationScripts: Array<{ scenario: string; maleScript: string; femaleScript: string; chartReason: string }>;
}

const HOUSE_MARRIAGE_MEANING: Record<number, { domain: string; note: string }> = {
  1: { domain: 'Self, Health & Mutual Presence', note: 'Governs personal vitality, first impressions, and how each partner carries themselves as an individual inside marriage.' },
  2: { domain: 'Family, Speech & Joint Savings', note: 'Shapes tone of speech at home, food habits, in-law family culture, and combined wealth accumulation.' },
  3: { domain: 'Courage, Communication & Short Travel', note: 'Determines everyday texting/dialogue rhythm, siblings, shared hobbies, and problem-solving agility.' },
  4: { domain: 'Home, Property & Emotional Safety', note: 'Reflects domestic peace, house/vehicle ownership, relationship with mothers, and inner sense of belonging.' },
  5: { domain: 'Romance, Joy & Children', note: 'Classic house of falling in love (Purva Punya), playful affection, creative synergy, and progeny.' },
  6: { domain: 'Daily Friction, Habits & Debts', note: 'Shows how daily chores, work stress, health routines, loans, and disagreements are managed.' },
  7: { domain: 'Marriage, Commitment & Contracts', note: 'Primary Kalatra Bhava: governs spousal archetype, legal commitment, public partnership, and long-term balance.' },
  8: { domain: 'Intimacy, Joint Assets & Transformation', note: 'Governs deep emotional vulnerability, shared finances/taxes, in-laws’ legacy, longevity of bond, and crisis resilience.' },
  9: { domain: 'Dharma, Belief & Long Travel', note: 'Aligns ethics, spirituality, education, mentors, and long-distance journeys taken together.' },
  10: { domain: 'Career, Status & Public Life', note: 'Shows how marriage supports or balances both partners’ ambitions, reputation, and leadership duties.' },
  11: { domain: 'Income, Friendships & Fulfillment', note: 'Indicates social circle overlap, mutual income growth, shared dreams, and long-term reward.' },
  12: { domain: 'Privacy, Bed Comforts & Foreign Links', note: 'Classical Sayana Sukha house: rest, intimacy, relocation abroad, charitable giving, and spiritual release.' },
};

const PLANET_NATURE_INTERACTION: Record<string, string> = {
  Sun: 'identity, pride, vitality, father-archetype, and leadership',
  Moon: 'emotional memory, nurture, mood cadence, and sense of safety',
  Mars: 'assertion, physical drive, anger threshold, and initiative',
  Mercury: 'logic, verbal style, humor, negotiation, and curiosity',
  Jupiter: 'wisdom, generosity, ethics, faith, and long-term vision',
  Venus: 'romance, aesthetics, affection, diplomacy, and pleasure',
  Saturn: 'discipline, patience, karmic obligation, fear, and endurance',
  Rahu: 'craving, amplification, novelty, ambition, and unconventional pull',
  Ketu: 'detachment, intuition, solitude, spiritual depth, and release',
};

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

function axisVerdict(dist: number): { label: string; nature: CrossMatrixEntry['nature'] } {
  if (dist === 1) return { label: '1/1 Conjunction (Same Sign)', nature: 'Magnetic' };
  if (dist === 7) return { label: '1/7 Opposition (Mirror Axis)', nature: 'Magnetic' };
  if (dist === 5 || dist === 9) return { label: `${dist}/${14 - dist} Trine (Dharmic Flow)`, nature: 'Harmonious' };
  if (dist === 3 || dist === 11) return { label: `${dist}/${14 - dist} Upachaya (Growth)`, nature: 'Harmonious' };
  if (dist === 4 || dist === 10) return { label: `${dist}/${14 - dist} Kendra (Tension/Action)`, nature: 'Challenging' };
  if (dist === 6 || dist === 8) return { label: `${dist}/${14 - dist} Shad-Ashtaka (Adjustment)`, nature: 'Challenging' };
  return { label: `${dist}/${14 - dist} Dwirdwadasha (Different Pace)`, nature: 'Neutral' };
}

function nearestAspect(diff: number): { name: string; orb: number; nature: CrossMatrixEntry['nature'] } {
  const candidates: Array<{ name: string; angle: number; maxOrb: number; nature: CrossMatrixEntry['nature'] }> = [
    { name: 'Conjunction', angle: 0, maxOrb: 8, nature: 'Magnetic' },
    { name: 'Sextile', angle: 60, maxOrb: 6, nature: 'Harmonious' },
    { name: 'Square', angle: 90, maxOrb: 7, nature: 'Challenging' },
    { name: 'Trine', angle: 120, maxOrb: 8, nature: 'Harmonious' },
    { name: 'Opposition', angle: 180, maxOrb: 8, nature: 'Magnetic' },
  ];
  for (const c of candidates) {
    const orb = Math.abs(diff - c.angle);
    if (orb <= c.maxOrb) return { name: c.name, orb: Math.round(orb * 100) / 100, nature: c.nature };
  }
  return { name: 'No Tight Orb', orb: Math.round(diff * 100) / 100, nature: 'Neutral' };
}

function findActiveDashaLabel(chart: ChartData, tMs: number): string {
  for (const md of chart.dasha.periods) {
    if (tMs >= md.start.getTime() && tMs < md.end.getTime()) {
      const ad = md.antardashas.find((x) => tMs >= x.start.getTime() && tMs < x.end.getTime());
      return ad ? `${md.lord}–${ad.lord}` : md.lord;
    }
  }
  return 'Outside 120-yr';
}

export function generateEncyclopedicDossier(
  chartA: ChartData,
  chartB: ChartData,
  report: MatchReport
): EncyclopedicDossierData {
  const navA = chartA.planets.filter((p) => p.group === 'Navagraha');
  const navB = chartB.planets.filter((p) => p.group === 'Navagraha');

  // 1. Complete 9 x 9 = 81 Cross-Planet Synastry Matrix
  const crossMatrix81: CrossMatrixEntry[] = [];
  for (const pA of navA) {
    for (const pB of navB) {
      const sep = angularDiff(pA.siderealLon, pB.siderealLon);
      const asp = nearestAspect(sep);
      const dist = ((pB.signIdx - pA.signIdx + 12) % 12) + 1;
      const ax = axisVerdict(dist);
      const finalNature = asp.name !== 'No Tight Orb' ? asp.nature : ax.nature;
      const commentary =
        asp.name !== 'No Tight Orb'
          ? `Exact ${asp.name} (${asp.orb.toFixed(2)}° orb) links A’s ${pA.id} (${PLANET_NATURE_INTERACTION[pA.id]}) directly with B’s ${pB.id} (${PLANET_NATURE_INTERACTION[pB.id]}). Sign axis is ${ax.label}.`
          : `No tight degree aspect (angular separation ${sep.toFixed(2)}°). Whole-sign relationship follows ${ax.label}: A’s ${pA.id} (${pA.signName}) engages B’s ${pB.id} (${pB.signName}) through ${finalNature.toLowerCase()} whole-sign geometry.`;

      crossMatrix81.push({
        aPlanet: `${pA.symbol} ${pA.id} (${pA.signAbbr} H${pA.house})`,
        bPlanet: `${pB.symbol} ${pB.id} (${pB.signAbbr} H${pB.house})`,
        aLon: pA.fullDms,
        bLon: pB.fullDms,
        separation: Math.round(sep * 100) / 100,
        aspectName: asp.name,
        orb: asp.orb,
        axisFromA: ax.label,
        nature: finalNature,
        commentary,
      });
    }
  }

  // 2. Complete 22 Divisional Charts (D1–D60) Comparison
  const vargaComparisons: VargaComparisonRow[] = VARGA_LIST.map((def) => {
    const vA = buildVargaChart(chartA, def);
    const vB = buildVargaChart(chartB, def);
    const dist = ((vB.ascSign - vA.ascSign + 12) % 12) + 1;
    const ax = axisVerdict(dist);
    const pick = (v: typeof vA, id: string) => {
      const p = v.planets.find((x) => x.id === id)!;
      return `${p.vSignAbbr} (H${p.vHouse})`;
    };
    const explanation = `In ${def.key} (${def.name} — ${def.desc.toLowerCase()}), A’s Lagna (${vA.ascSignName}) and B’s Lagna (${vB.ascSignName}) form a ${ax.label}. Comparing Venus (${pick(vA, 'Venus')} vs ${pick(vB, 'Venus')}) and Jupiter (${pick(vA, 'Jupiter')} vs ${pick(vB, 'Jupiter')}) indicates ${ax.nature === 'Harmonious' ? 'smooth mutual alignment in this life domain.' : ax.nature === 'Magnetic' ? 'strong mirroring and intense reciprocal focus in this domain.' : ax.nature === 'Challenging' ? 'conscious negotiation needed in this life area.' : 'distinct individual pacing that benefits from flexibility.'}`;
    return {
      key: def.key,
      name: def.name,
      domain: def.desc,
      aLagna: `${vA.ascSignName} (${vA.ascDms})`,
      bLagna: `${vB.ascSignName} (${vB.ascDms})`,
      aVenus: pick(vA, 'Venus'),
      bVenus: pick(vB, 'Venus'),
      aJupiter: pick(vA, 'Jupiter'),
      bJupiter: pick(vB, 'Jupiter'),
      aMoon: pick(vA, 'Moon'),
      bMoon: pick(vB, 'Moon'),
      lagnaAxis: dist === 1 ? '1/1' : `${dist}/${14 - dist}`,
      verdict: ax.nature,
      explanation,
    };
  });

  // 3. Complete 12-House Side-by-Side Comparison (with Sripati / Porphyry widths & next-sign %)
  const splitsA = computeHouseSignSplits(chartA.houseCusps);
  const splitsB = computeHouseSignSplits(chartB.houseCusps);
  const houseComparisons: HouseComparisonRow[] = Array.from({ length: 12 }, (_, idx) => {
    const h = idx + 1;
    const sA = SIGNS[(chartA.ascendant.signIdx + idx) % 12];
    const sB = SIGNS[(chartB.ascendant.signIdx + idx) % 12];
    const lpA = chartA.planets.find((p) => p.id === sA.lord)!;
    const lpB = chartB.planets.find((p) => p.id === sB.lord)!;
    const occA = chartA.planets.filter((p) => p.house === h).map((p) => p.abbr).join(', ') || 'Empty';
    const occB = chartB.planets.filter((p) => p.house === h).map((p) => p.abbr).join(', ') || 'Empty';
    const info = HOUSE_MARRIAGE_MEANING[h];
    const lordDist = ((lpB.signIdx - lpA.signIdx + 12) % 12) + 1;
    const lordAx = axisVerdict(lordDist);

    return {
      house: h,
      domain: info.domain,
      aSign: `${sA.name} (${sA.sanskrit})`,
      bSign: `${sB.name} (${sB.sanskrit})`,
      aLord: sA.lord,
      bLord: sB.lord,
      aLordPos: `${lpA.signAbbr} H${lpA.house} (${lpA.dignity})`,
      bLordPos: `${lpB.signAbbr} H${lpB.house} (${lpB.dignity})`,
      aWidth: `${splitsA[idx].totalSpan.toFixed(1)}°`,
      bWidth: `${splitsB[idx].totalSpan.toFixed(1)}°`,
      aNextPct: `+${SIGNS[splitsA[idx].nextSignIdx].abbr} ${splitsA[idx].nextPct.toFixed(1)}%`,
      bNextPct: `+${SIGNS[splitsB[idx].nextSignIdx].abbr} ${splitsB[idx].nextPct.toFixed(1)}%`,
      aOccupants: occA,
      bOccupants: occB,
      synthesis: `${info.note} House ${h} lords (${sA.lord} for A, ${sB.lord} for B) sit in a ${lordAx.label} relationship (${lordAx.nature}).`,
    };
  });

  // 4. Dual House-Overlay Essays (All 12 planets + Asc = 26 essays)
  const buildOverlays = (src: ChartData, tgt: ChartData, whoSrc: string, whoTgt: string): DeepEssay[] => {
    const tAsc = tgt.ascendant.signIdx;
    return src.planets.map((p) => {
      const h = ((p.signIdx - tAsc + 12) % 12) + 1;
      const info = HOUSE_MARRIAGE_MEANING[h];
      return {
        title: `${whoSrc}’s ${p.symbol} ${p.id} in ${whoTgt}’s House ${h} (${SIGNS[(tAsc + h - 1) % 12].name})`,
        basis: `${whoSrc} ${p.id}: ${p.signName} ${p.dms}${p.isRetrograde ? ' (R)' : ''}${p.isCombust ? ' (Combust)' : ''} · ${p.nakshatra} Pada ${p.pada} · ${p.dignity}`,
        body: `In ${whoTgt}’s chart, ${whoSrc}’s ${p.id} (${PLANET_NATURE_INTERACTION[p.id] || 'generational transformation'}) activates the ${ordinal(h)} house theme of ${info.domain.toLowerCase()}. ${info.note} Because ${p.id} carries ${p.dignity.toLowerCase()} dignity at birth${p.isRetrograde ? ' and retrograde introspection' : ''}, ${whoTgt} strongly experiences ${whoSrc}’s influence inside this exact sector of daily married life.`,
      };
    });
  };

  // 5. Detailed Koota Classical Essays
  const kootaEssays: DeepEssay[] = report.kootas.map((k) => {
    const pct = Math.round((k.score / k.max) * 100);
    return {
      title: `${k.name} Koota — ${k.score} / ${k.max} (${pct}%)`,
      basis: `${k.sanskrit} · Candidate A: ${k.aVal} | Candidate B: ${k.bVal}`,
      body: `${k.note} Scoring ${k.score} out of ${k.max} classical points (${pct}%), this factor weighs ${((k.max / 36) * 100).toFixed(1)}% of the total 36-point Ashtakoota Guna Milan. ${
        pct >= 75 ? 'It acts as a natural pillar of ease requiring minimal corrective effort.'
          : pct >= 40 ? 'It provides workable balance when supported by mutual maturity and communication.'
            : 'It represents a key sensitivity point — naming expectations openly early on prevents recurring friction.'
      }`,
    };
  });

  // 6. Full 10-Year Quarter-by-Quarter Transit + Dasha Forecast (40 real ephemeris rows!)
  const jaiminiA = computeJaiminiProfile(chartA);
  const jaiminiB = computeJaiminiProfile(chartB);
  const moonA = chartA.planets.find((p) => p.id === 'Moon')!.signIdx;
  const moonB = chartB.planets.find((p) => p.id === 'Moon')!.signIdx;
  const now = new Date();
  const baseYear = now.getUTCFullYear();
  const baseQuarter = Math.floor(now.getUTCMonth() / 3);
  const decadeForecast: QuarterForecast[] = [];

  for (let q = 0; q < 40; q++) {
    const totalQ = baseYear * 4 + baseQuarter + q;
    const yr = Math.floor(totalQ / 4);
    const qIdx = totalQ % 4;
    const month = qIdx * 3 + 1;
    const d = new Date(Date.UTC(yr, month, 1, 0, 0, 0));
    const ayan = computeAyanamsa(d, chartA.ayanamsaSystem);
    const sIdx = (id: Astro.Body) => Math.floor(norm360(Astro.Ecliptic(Astro.GeoVector(id, d, true)).elon - ayan) / 30);
    const satS = sIdx(Astro.Body.Saturn);
    const jupS = sIdx(Astro.Body.Jupiter);
    const jd = d.getTime() / 86400000 + 2440587.5;
    const T = (jd - 2451545.0) / 36525.0;
    const raTrop = norm360(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T);
    const raS = Math.floor(norm360(raTrop - ayan) / 30);
    const keS = (raS + 6) % 12;

    const satHits = new Set([satS, (satS + 2) % 12, (satS + 6) % 12, (satS + 9) % 12]);
    const jupHits = new Set([jupS, (jupS + 4) % 12, (jupS + 6) % 12, (jupS + 8) % 12]);
    const dtSigns: string[] = [];
    for (let s = 0; s < 12; s++) if (satHits.has(s) && jupHits.has(s)) dtSigns.push(SIGNS[s].abbr);

    const aSatMo = ((satS - moonA + 12) % 12) + 1;
    const bSatMo = ((satS - moonB + 12) % 12) + 1;
    const aJupMo = ((jupS - moonA + 12) % 12) + 1;
    const bJupMo = ((jupS - moonB + 12) % 12) + 1;

    const notes: string[] = [];
    if ([12, 1, 2].includes(aSatMo)) notes.push('A Sade Sati');
    if ([12, 1, 2].includes(bSatMo)) notes.push('B Sade Sati');
    if ([2, 5, 7, 9, 11].includes(aJupMo)) notes.push('A Guru+');
    if ([2, 5, 7, 9, 11].includes(bJupMo)) notes.push('B Guru+');
    if (dtSigns.includes(SIGNS[(chartA.ascendant.signIdx + 6) % 12].abbr) || dtSigns.includes(SIGNS[(chartB.ascendant.signIdx + 6) % 12].abbr)) {
      notes.push('7th Double Transit!');
    }

    decadeForecast.push({
      label: `${yr} Q${qIdx + 1}`,
      dateIso: d.toISOString().slice(0, 10),
      saturnSign: SIGNS[satS].abbr,
      jupiterSign: SIGNS[jupS].abbr,
      rahuSign: SIGNS[raS].abbr,
      ketuSign: SIGNS[keS].abbr,
      aDashas: findActiveDashaLabel(chartA, d.getTime()),
      bDashas: findActiveDashaLabel(chartB, d.getTime()),
      aSatHouseMo: aSatMo,
      bSatHouseMo: bSatMo,
      aJupHouseMo: aJupMo,
      bJupHouseMo: bJupMo,
      doubleTransitSigns: dtSigns,
      focus: notes.join(' · ') || 'Steady pacing',
    });
  }

  // 7. Scenario-Based Communication Scripts
  const communicationScripts = [
    {
      scenario: 'First Honest Conversation / Clarifying Interest',
      maleScript: `“I genuinely enjoy talking with you and respect your pace. No pressure to label anything today — I just wanted to be clear that I appreciate you.”`,
      femaleScript: `“I value honesty and calm energy. I’m getting to know you step by step, and I like knowing we can both speak openly without rushing.”`,
      chartReason: `Grounded in Venus elements (${report.loveLangA.basis} vs ${report.loveLangB.basis}) to prevent misread signals.`,
    },
    {
      scenario: 'During a Heated Disagreement',
      maleScript: report.malePlaybook.duringConflict,
      femaleScript: report.femalePlaybook.duringConflict,
      chartReason: `Derived from each chart’s Mars sign & retrograde status (A Mars: ${chartA.planets.find((p) => p.id === 'Mars')!.signName}, B Mars: ${chartB.planets.find((p) => p.id === 'Mars')!.signName}).`,
    },
    {
      scenario: 'Finances, Family & In-Law Expectations',
      maleScript: `Put monthly savings, living arrangement, and family boundary expectations in clear writing early without assuming unspoken traditions match.`,
      femaleScript: `Share non-negotiables kindly and listen for the partner’s 2nd/4th-house comfort priorities before concluding intent.`,
      chartReason: `Mapped from H2/H4/H8 axis & Bhakoot (${report.kootas[6].aVal}) harmony.`,
    },
    {
      scenario: 'When Either Partner Hits Sade Sati / Tough Dasha',
      maleScript: `Drop criticism, simplify daily logistics, encourage rest/routine, and remind her that slow Saturn periods test endurance, not love.`,
      femaleScript: `Avoid taking his temporary quietness or fatigue personally; reinforce steady teamwork and small reliable anchors.`,
      chartReason: `Based on K.N. Rao Double Transit & Saturn orbital cycles (29.46 yrs) tracked in Chapter X.`,
    },
    {
      scenario: 'When One Partner Needs Space or Declines',
      maleScript: `“I respect your decision completely and wish you well. Thank you for being honest with me.”`,
      femaleScript: `“Thank you for respecting my boundary without pressure. I appreciate your maturity.”`,
      chartReason: `Free will and consent supersede every planetary indication; respectful closure protects dignity for both charts.`,
    },
  ];

  const mA = chartA.planets.find((p) => p.id === 'Moon')!;
  const mB = chartB.planets.find((p) => p.id === 'Moon')!;

  return {
    generatedAtIso: new Date().toISOString(),
    crossMatrix81,
    vargaComparisons,
    houseComparisons,
    decadeForecast,
    bInAEssays: buildOverlays(chartB, chartA, 'Candidate B', 'Candidate A'),
    aInBEssays: buildOverlays(chartA, chartB, 'Candidate A', 'Candidate B'),
    kootaEssays,
    yogasA: detectBPHSYogas(chartA),
    yogasB: detectBPHSYogas(chartB),
    daanA: computeDaanRecommendations(chartA),
    daanB: computeDaanRecommendations(chartB),
    jaiminiA,
    jaiminiB,
    nakA: NAKSHATRA_PROFILES[mA.nakshatra] ?? null,
    nakB: NAKSHATRA_PROFILES[mB.nakshatra] ?? null,
    communicationScripts,
  };
}
