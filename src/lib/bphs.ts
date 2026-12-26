import { ChartData, SIGNS } from './astro';

export interface YogaFinding {
  name: string;
  category: 'Raja' | 'Mahapurusha' | 'Dhana' | 'Exchange' | 'Challenge' | 'Conjunction';
  basis: string;
  effect: string;
  tone: 'teal' | 'brass' | 'vermilion';
}

export interface DoubleTransitHit {
  signIdx: number;
  signName: string;
  houseFromLagna: number;
  houseFromMoon: number;
  theme: string;
  saturnVia: string;
  jupiterVia: string;
}

const HOUSE_ACTIVATION: Record<number, string> = {
  1: 'major personal turning point, vitality, identity & new beginnings',
  2: 'wealth shift, family events, income restructuring & speech',
  3: 'bold initiative, relocation/short travel, communication & contracts',
  4: 'home, property/real estate, vehicle, mother & inner stability',
  5: 'education, creativity, romance, children & speculative moves',
  6: 'job change, competitive breakthrough, debts or health routine',
  7: 'marriage, partnership, legal agreement or public dealings',
  8: 'sudden transformation, inheritance, research or deep restructuring',
  9: 'higher study, long-distance travel, mentors, legal/dharma milestone',
  10: 'career promotion, leadership shift, reputation & public output',
  11: 'major gain, network breakthrough, income surge & ambition fulfilled',
  12: 'foreign travel/relocation, expenditure, retreat or chapter closure',
};

/**
 * Detects classical Brihat Parashara Hora Shastra (BPHS) Yogas directly from D1 chart.
 */
export function detectBPHSYogas(chart: ChartData): YogaFinding[] {
  const findings: YogaFinding[] = [];
  const pById = (id: string) => chart.planets.find((p) => p.id === id)!;
  const ascSign = chart.ascendant.signIdx;
  const houseLord = (h: number) => SIGNS[(ascSign + h - 1) % 12].lord;

  const moon = pById('Moon');
  const sun = pById('Sun');
  const mars = pById('Mars');
  const merc = pById('Mercury');
  const jup = pById('Jupiter');
  const ven = pById('Venus');
  const sat = pById('Saturn');
  const rahu = pById('Rahu');
  const ketu = pById('Ketu');

  // 1. Pancha Mahapurusha Yogas (Kendra + Own/Exalted)
  const pmRules = [
    { p: mars, name: 'Ruchaka Yoga', desc: 'Courage, commanding presence, physical resilience & engineering/strategic drive.' },
    { p: merc, name: 'Bhadra Yoga', desc: 'Sharp intellect, articulation, commerce, systems analysis & eloquence.' },
    { p: jup, name: 'Hamsa Yoga', desc: 'Ethical wisdom, scholarship, mentorship, good counsel & dignity.' },
    { p: ven, name: 'Malavya Yoga', desc: 'Refined taste, artistic magnetism, comforts, diplomacy & relational grace.' },
    { p: sat, name: 'Sasa Yoga', desc: 'Endurance, administrative authority, discipline & leadership earned over time.' },
  ];
  for (const r of pmRules) {
    if ([1, 4, 7, 10].includes(r.p.house) && ['Own Sign', 'Exalted', 'Moolatrikona'].includes(r.p.dignity)) {
      findings.push({
        name: r.name,
        category: 'Mahapurusha',
        basis: `${r.p.id} in ${r.p.signName} (H${r.p.house}, ${r.p.dignity})`,
        effect: r.desc,
        tone: 'teal',
      });
    }
  }

  // 2. Gajakesari Yoga (Jupiter in Kendra 1,4,7,10 from Moon)
  const jupFromMoon = ((jup.signIdx - moon.signIdx + 12) % 12) + 1;
  if ([1, 4, 7, 10].includes(jupFromMoon)) {
    findings.push({
      name: 'Gajakesari Yoga',
      category: 'Raja',
      basis: `Jupiter in ${jup.signName} is in H${jupFromMoon} (Kendra) from Moon (${moon.signName})`,
      effect: 'Resilient reputation, broad judgment, protective support during crises & lasting wisdom.',
      tone: 'teal',
    });
  }

  // 3. Budhaditya Yoga (Sun + Mercury same sign)
  if (sun.signIdx === merc.signIdx) {
    findings.push({
      name: 'Budhaditya Yoga',
      category: 'Raja',
      basis: `Sun & Mercury conjunct in ${sun.signName} (H${sun.house})`,
      effect: `Analytical clarity, sharp technical/administrative mind${merc.isCombust ? ' (note: Mercury close to Sun/combust, temperament runs intense).' : '.'}`,
      tone: 'brass',
    });
  }

  // 4. Chandra-Mangala Yoga (Moon + Mars conjunct or mutual 7th)
  const maFromMo = ((mars.signIdx - moon.signIdx + 12) % 12) + 1;
  if (maFromMo === 1 || maFromMo === 7) {
    findings.push({
      name: 'Chandra-Mangala Yoga',
      category: 'Dhana',
      basis: `Mars (${mars.signName}) in H${maFromMo} from Moon (${moon.signName})`,
      effect: 'Self-driven financial resourcefulness, boldness & strong competitive drive.',
      tone: 'brass',
    });
  }

  // 5. Dhana Yoga (2nd or 11th lord conjunct 1st, 5th, or 9th lord)
  const l1 = houseLord(1), l2 = houseLord(2), l5 = houseLord(5), l9 = houseLord(9), l11 = houseLord(11);
  const wealthPairs: Array<[string, string, string]> = [
    [l2, l11, '2nd & 11th Lords'],
    [l1, l2, '1st & 2nd Lords'],
    [l5, l9, '5th & 9th Lords (Trikona Raja)'],
    [l9, l11, '9th & 11th Lords'],
  ];
  const seen = new Set<string>();
  for (const [a, b, label] of wealthPairs) {
    if (a === b) continue;
    const key = [a, b].sort().join('-');
    if (seen.has(key)) continue;
    const pa = pById(a), pb = pById(b);
    if (pa.signIdx === pb.signIdx) {
      seen.add(key);
      findings.push({
        name: `Dhana / Raja Link (${a} + ${b})`,
        category: 'Dhana',
        basis: `${label} conjunct in ${pa.signName} (H${pa.house})`,
        effect: 'Classic BPHS wealth and opportunity combination activated during either lord’s Dasha or Bhukti.',
        tone: 'teal',
      });
    }
  }

  // 6. Parivartana Yoga (Mutual Sign Exchange)
  const p7 = [sun, moon, mars, merc, jup, ven, sat];
  for (let i = 0; i < p7.length; i++) {
    for (let j = i + 1; j < p7.length; j++) {
      const a = p7[i], b = p7[j];
      if (SIGNS[a.signIdx].lord === b.id && SIGNS[b.signIdx].lord === a.id) {
        findings.push({
          name: `Parivartana Yoga (${a.id} ↔ ${b.id})`,
          category: 'Exchange',
          basis: `${a.id} in ${b.id}’s sign (${a.signName}) & ${b.id} in ${a.id}’s sign (${b.signName})`,
          effect: `Deep mutual exchange binding Houses ${a.house} and ${b.house}; both planets behave strongly as co-drivers.`,
          tone: 'teal',
        });
      }
    }
  }

  // 7. Vipreet Raja Yoga (6/8/12 lord inside 6/8/12)
  for (const h of [6, 8, 12]) {
    const ld = houseLord(h);
    const lp = pById(ld);
    if ([6, 8, 12].includes(lp.house) && lp.house !== h) {
      findings.push({
        name: `Vipreet Raja Yoga (${h}th Lord in H${lp.house})`,
        category: 'Raja',
        basis: `House ${h} lord ${ld} placed in Dusthana House ${lp.house} (${lp.signName})`,
        effect: 'Ability to convert setbacks, rivals, or crisis periods into sudden strategic gains.',
        tone: 'brass',
      });
    }
  }

  // 8. Kemadruma Yoga (no classical planet excluding Su/Ra/Ke in 2nd or 12th from Moon)
  const s2 = (moon.signIdx + 1) % 12;
  const s12 = (moon.signIdx + 11) % 12;
  const adj = [mars, merc, jup, ven, sat].some((p) => p.signIdx === s2 || p.signIdx === s12);
  if (!adj) {
    findings.push({
      name: 'Kemadruma Yoga',
      category: 'Challenge',
      basis: `No planet (Ma/Me/Ju/Ve/Sa) flanking Moon in H2 or H12 from ${moon.signName}`,
      effect: 'Periodic emotional self-reliance or feeling unsupported; often cancelled by strong Kendra planets from Lagna.',
      tone: 'vermilion',
    });
  }

  // 9. Key Conjunction Challenges
  const pairs: Array<[typeof sun, typeof sun, string, string]> = [
    [jup, rahu, 'Guru-Chandal Yoga', 'Unconventional worldview & questioning orthodox mentors; strong for disruptive research.'],
    [mars, rahu, 'Angarak Yoga', 'High-voltage ambition & risk of impulsive friction; excels in intense technical or crisis fields.'],
    [sat, rahu, 'Shrapit Yoga', 'Heavy karmic persistence and delayed breakthroughs requiring disciplined ethics.'],
    [moon, sat, 'Vish Yoga', 'Emotional seriousness, caution & heavy duties; builds steady maturity over time.'],
    [moon, rahu, 'Grahan Yoga (Mo+Ra)', 'Vivid imagination & restless intuition; heightened sensitivity during lunar transits.'],
    [moon, ketu, 'Grahan Yoga (Mo+Ke)', 'Strong inner detachment & analytical intuition; periodic need for quiet solitude.'],
    [sun, rahu, 'Surya-Grahan Yoga', 'Strong desire for visibility/authority; important to keep reputation and mentors aligned.'],
  ];
  for (const [a, b, nm, ef] of pairs) {
    if (a.signIdx === b.signIdx) {
      findings.push({
        name: nm,
        category: 'Conjunction',
        basis: `${a.id} & ${b.id} conjunct in ${a.signName} (H${a.house})`,
        effect: ef,
        tone: 'vermilion',
      });
    }
  }

  return findings;
}

/**
 * K.N. Rao Double Transit (Astrology, Destiny and the Wheel of Time):
 * A natal house/sign becomes strongly event-ready when BOTH transit Saturn
 * (1, 3, 7, 10) AND transit Jupiter (1, 5, 7, 9) touch it simultaneously.
 */
export function computeDoubleTransit(natalChart: ChartData, transitChart: ChartData): DoubleTransitHit[] {
  const satT = transitChart.planets.find((p) => p.id === 'Saturn')!.signIdx;
  const jupT = transitChart.planets.find((p) => p.id === 'Jupiter')!.signIdx;
  const ascSign = natalChart.ascendant.signIdx;
  const moonSign = natalChart.planets.find((p) => p.id === 'Moon')!.signIdx;

  const satHits = new Map<number, string>([
    [satT, 'Placement (1st)'],
    [(satT + 2) % 12, '3rd aspect'],
    [(satT + 6) % 12, '7th aspect'],
    [(satT + 9) % 12, '10th aspect'],
  ]);
  const jupHits = new Map<number, string>([
    [jupT, 'Placement (1st)'],
    [(jupT + 4) % 12, '5th aspect'],
    [(jupT + 6) % 12, '7th aspect'],
    [(jupT + 8) % 12, '9th aspect'],
  ]);

  const out: DoubleTransitHit[] = [];
  for (let s = 0; s < 12; s++) {
    if (satHits.has(s) && jupHits.has(s)) {
      const hL = ((s - ascSign + 12) % 12) + 1;
      const hM = ((s - moonSign + 12) % 12) + 1;
      out.push({
        signIdx: s,
        signName: SIGNS[s].name,
        houseFromLagna: hL,
        houseFromMoon: hM,
        theme: HOUSE_ACTIVATION[hL],
        saturnVia: satHits.get(s)!,
        jupiterVia: jupHits.get(s)!,
      });
    }
  }
  return out.sort((a, b) => a.houseFromLagna - b.houseFromLagna);
}
