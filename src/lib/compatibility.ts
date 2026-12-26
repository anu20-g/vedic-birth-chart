import * as Astro from 'astronomy-engine';
import { angularDiff, ChartData, computeAyanamsa, getNakshatraInfo, norm360, SIGNS } from './astro';
import { computeJaiminiProfile } from './jaimini';
import { buildVargaChart, VARGA_LIST, VargaChart } from './vargas';

export interface KootaResult {
  name: string;
  sanskrit: string;
  score: number;
  max: number;
  aVal: string;
  bVal: string;
  note: string;
}

export interface LoveLanguageProfile {
  primary: string;
  secondary: string;
  basis: string;
  needs: string;
  turnOff: string;
  bestDateStyle: string;
}

export interface TimingWindow {
  period: string;
  start: Date;
  end: Date;
  trigger: string;
  strength: 'high' | 'medium';
}

export interface SynastryAspect {
  pair: string;
  aspect: 'Conjunction' | 'Opposition' | 'Trine' | 'Square' | 'Sextile';
  angle: number;
  orb: number;
  tone: 'teal' | 'brass' | 'vermilion';
  meaning: string;
}

export interface HouseOverlay {
  planet: string;
  symbol: string;
  inkColor: string;
  signName: string;
  inHouse: number;
  meaning: string;
}

export interface DomainScore {
  domain: string;
  score: number;
  basis: string;
  summary: string;
}

export interface BehaviorPlaybook {
  courtship: string;
  dailyRhythm: string;
  duringConflict: string;
  longTerm: string;
  mercuryStyle: string;
}

export interface JaiminiMatchCheck {
  akA: string; akB: string;
  dkA: string; dkB: string;
  ulA: string; ulB: string;
  alA: string; alB: string;
  crossLinks: string[];
}

export interface D9Summary {
  d9A: VargaChart;
  d9B: VargaChart;
  vargottamaA: string[];
  vargottamaB: string[];
  d9Notes: string[];
}

export interface ElementModality {
  elements: Record<'Fire' | 'Earth' | 'Air' | 'Water', number>;
  modalities: Record<'Movable' | 'Fixed' | 'Dual', number>;
}

export interface MatchReport {
  kootas: KootaResult[];
  totalScore: number;
  maxScore: number;
  verdict: string;
  lovePotential: string;
  loveSummary: string;
  domainScores: DomainScore[];
  manglikA: { isManglik: boolean; houses: number[]; note: string };
  manglikB: { isManglik: boolean; houses: number[]; note: string };
  manglikSummary: string;
  doshaAudits: Array<{ name: string; status: string; tone: 'teal' | 'brass' | 'vermilion'; detail: string }>;
  synastryPoints: string[];
  synastryAspects: SynastryAspect[];
  bInAHouses: HouseOverlay[];
  aInBHouses: HouseOverlay[];
  elementA: ElementModality;
  elementB: ElementModality;
  jaiminiMatch: JaiminiMatchCheck;
  d9Summary: D9Summary;
  loveLangA: LoveLanguageProfile;
  loveLangB: LoveLanguageProfile;
  malePlaybook: BehaviorPlaybook;
  femalePlaybook: BehaviorPlaybook;
  timingWindows: TimingWindow[];
  notInterestedPlan: {
    likelyReasons: string[];
    practicalSteps: string[];
    remediesForClarity: string[];
    whenToMoveOn: string;
  };
}

const NAK_GANA = [
  'Deva','Manushya','Rakshasa','Manushya','Deva','Manushya','Deva','Deva','Rakshasa',
  'Rakshasa','Manushya','Manushya','Deva','Rakshasa','Deva','Rakshasa','Deva','Rakshasa',
  'Rakshasa','Manushya','Manushya','Deva','Rakshasa','Rakshasa','Manushya','Manushya','Deva',
] as const;

const NAK_NADI = [
  'Adi','Madhya','Antya','Antya','Madhya','Adi','Adi','Madhya','Antya',
  'Antya','Madhya','Adi','Adi','Madhya','Antya','Antya','Madhya','Adi',
  'Adi','Madhya','Antya','Antya','Madhya','Adi','Adi','Madhya','Antya',
] as const;

const NAK_YONI = [0,1,2,3,3,4,5,2,5,6,6,7,8,9,8,9,10,10,4,11,12,11,13,0,13,7,1];
const YONI_NAME = ['Horse','Elephant','Sheep','Serpent','Dog','Cat','Rat','Cow','Buffalo','Tiger','Deer','Monkey','Mongoose','Lion'];
const YONI_ENEMIES: Array<[number, number]> = [[7,9],[1,13],[0,8],[4,10],[12,3],[11,2],[5,6]];

function yoniScore(a: number, b: number): number {
  if (a === b) return 4;
  for (const [x, y] of YONI_ENEMIES) if ((a === x && b === y) || (a === y && b === x)) return 0;
  const friendly: Array<[number, number]> = [[0,10],[1,7],[2,7],[5,10],[6,10],[11,10],[12,10],[8,7]];
  for (const [x, y] of friendly) if ((a === x && b === y) || (a === y && b === x)) return 3;
  return 2;
}

const SIGN_VARNA = [3,2,1,4,3,2,1,4,3,2,1,4];
const VARNA_NAME: Record<number, string> = { 4: 'Brahmin', 3: 'Kshatriya', 2: 'Vaishya', 1: 'Shudra' };
const SIGN_VASHYA = [
  'Chatushpada','Chatushpada','Manava','Jalachara','Vanachara','Manava',
  'Manava','Keeta','Manava','Chatushpada','Manava','Jalachara',
];

const FRIENDS: Record<string, string[]> = {
  Sun: ['Moon','Mars','Jupiter'], Moon: ['Sun','Mercury'], Mars: ['Sun','Moon','Jupiter'],
  Mercury: ['Sun','Venus'], Jupiter: ['Sun','Moon','Mars'], Venus: ['Mercury','Saturn'], Saturn: ['Mercury','Venus'],
};
const ENEMIES: Record<string, string[]> = {
  Sun: ['Venus','Saturn'], Moon: [], Mars: ['Mercury'], Mercury: ['Moon'],
  Jupiter: ['Mercury','Venus'], Venus: ['Sun','Moon'], Saturn: ['Sun','Moon','Mars'],
};

function lordRelation(a: string, b: string): 'friend' | 'enemy' | 'neutral' {
  if (a === b || FRIENDS[a]?.includes(b)) return 'friend';
  if (ENEMIES[a]?.includes(b)) return 'enemy';
  return 'neutral';
}

function grahaMaitriScore(a: string, b: string): number {
  if (a === b) return 5;
  const r1 = lordRelation(a, b);
  const r2 = lordRelation(b, a);
  if (r1 === 'friend' && r2 === 'friend') return 5;
  if ((r1 === 'friend' && r2 === 'neutral') || (r1 === 'neutral' && r2 === 'friend')) return 4;
  if (r1 === 'neutral' && r2 === 'neutral') return 3;
  if ((r1 === 'friend' && r2 === 'enemy') || (r1 === 'enemy' && r2 === 'friend')) return 1;
  if ((r1 === 'neutral' && r2 === 'enemy') || (r1 === 'enemy' && r2 === 'neutral')) return 0.5;
  return 0;
}

function checkManglik(chart: ChartData) {
  const mars = chart.planets.find((p) => p.id === 'Mars')!;
  const moon = chart.planets.find((p) => p.id === 'Moon')!;
  const venus = chart.planets.find((p) => p.id === 'Venus')!;
  const hLagna = mars.house;
  const hMoon = ((mars.signIdx - moon.signIdx + 12) % 12) + 1;
  const hVenus = ((mars.signIdx - venus.signIdx + 12) % 12) + 1;
  const dHouses = [1, 2, 4, 7, 8, 12];
  const isManglik = dHouses.includes(hLagna) || dHouses.includes(hMoon);
  let note = `Mars in H${hLagna} (Lagna) / H${hMoon} (Moon) / H${hVenus} (Venus)`;
  if (['Own Sign', 'Exalted'].includes(mars.dignity)) note += ` — mitigated (${mars.dignity}).`;
  else if (!isManglik) note += ' — Non-Manglik.';
  return { isManglik, houses: [hLagna, hMoon, hVenus], note };
}

function computeElementModality(chart: ChartData): ElementModality {
  const elements: ElementModality['elements'] = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
  const modalities: ElementModality['modalities'] = { Movable: 0, Fixed: 0, Dual: 0 };
  for (const p of chart.planets.filter((x) => x.group === 'Navagraha')) {
    const s = SIGNS[p.signIdx];
    elements[s.element as keyof ElementModality['elements']] += 1;
    modalities[s.modality as keyof ElementModality['modalities']] += 1;
  }
  return { elements, modalities };
}

const HOUSE_OVERLAY_MEANING: Record<number, string> = {
  1: 'Direct impact on personality, visibility & first impression.',
  2: 'Shared values, finances, speech & family comfort.',
  3: 'Communication rhythm, banter, curiosity & short trips.',
  4: 'Emotional roots, home comfort & feeling safe together.',
  5: 'Romance, playful attraction, creativity & joy.',
  6: 'Daily routines, practical help, habits & minor friction.',
  7: 'Strong partnership mirror — classic marriage/union house.',
  8: 'Deep magnetic intensity, vulnerability & transformation.',
  9: 'Shared worldview, travel, growth & philosophical spark.',
  10: 'Public image, career ambition & mutual respect.',
  11: 'Friendship foundation, shared goals & social ease.',
  12: 'Subtle psychic pull, privacy, healing or hidden expectations.',
};

function computeHouseOverlays(source: ChartData, target: ChartData): HouseOverlay[] {
  const tAsc = target.ascendant.signIdx;
  return source.planets
    .filter((p) => ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'].includes(p.id))
    .map((p) => {
      const h = ((p.signIdx - tAsc + 12) % 12) + 1;
      return { planet: p.id, symbol: p.symbol, inkColor: p.inkColor, signName: p.signName, inHouse: h, meaning: HOUSE_OVERLAY_MEANING[h] };
    });
}

function computeSynastryAspects(chartA: ChartData, chartB: ChartData): SynastryAspect[] {
  const pairs: Array<[string, string, string, 'teal' | 'brass' | 'vermilion']> = [
    ['Sun', 'Moon', 'Core identity meets emotional instinct — classic partnership bond.', 'teal'],
    ['Moon', 'Sun', 'Emotional instinct nurtures core identity — natural warmth.', 'teal'],
    ['Venus', 'Mars', 'Direct romantic & physical polarity.', 'brass'],
    ['Mars', 'Venus', 'Strong magnetic chemistry & pursuit energy.', 'brass'],
    ['Moon', 'Moon', 'Emotional wavelength, memory & comfort rhythm.', 'teal'],
    ['Venus', 'Venus', 'Shared aesthetics, affection style & values.', 'teal'],
    ['Mercury', 'Mercury', 'Conversational clarity, wit & conflict negotiation.', 'teal'],
    ['Jupiter', 'Venus', 'Optimism, generosity & mutual growth.', 'teal'],
    ['Venus', 'Jupiter', 'Ease, warmth & expansion through love.', 'teal'],
    ['Saturn', 'Moon', 'Karmic duty, endurance & emotional sobriety.', 'vermilion'],
    ['Saturn', 'Venus', 'Long-term testing of loyalty, patience & commitment.', 'vermilion'],
    ['Rahu', 'Moon', 'Intense fascination & unconventional emotional pull.', 'vermilion'],
    ['Rahu', 'Venus', 'Obsessive romantic attraction; keep expectations grounded.', 'vermilion'],
  ];

  const defs: Array<{ name: SynastryAspect['aspect']; angle: number; orb: number }> = [
    { name: 'Conjunction', angle: 0, orb: 8 },
    { name: 'Opposition', angle: 180, orb: 8 },
    { name: 'Trine', angle: 120, orb: 7 },
    { name: 'Square', angle: 90, orb: 6 },
    { name: 'Sextile', angle: 60, orb: 5 },
  ];

  const out: SynastryAspect[] = [];
  for (const [idA, idB, baseMeaning, baseTone] of pairs) {
    const pA = chartA.planets.find((p) => p.id === idA)!;
    const pB = chartB.planets.find((p) => p.id === idB)!;
    const diff = angularDiff(pA.siderealLon, pB.siderealLon);
    for (const def of defs) {
      const orb = Math.abs(diff - def.angle);
      if (orb <= def.orb) {
        const tone: SynastryAspect['tone'] =
          def.name === 'Square' ? 'vermilion'
            : def.name === 'Trine' || def.name === 'Sextile' ? 'teal'
              : baseTone;
        out.push({
          pair: `A ${idA} ${def.name} B ${idB}`,
          aspect: def.name,
          angle: Math.round(diff * 10) / 10,
          orb: Math.round(orb * 10) / 10,
          tone,
          meaning: `${baseMeaning} (${def.name} with ${orb.toFixed(1)}° orb.)`,
        });
        break;
      }
    }
  }
  return out.sort((a, b) => a.orb - b.orb);
}

function deriveLoveLanguage(chart: ChartData): LoveLanguageProfile {
  const venus = chart.planets.find((p) => p.id === 'Venus')!;
  const moon = chart.planets.find((p) => p.id === 'Moon')!;
  const vElem = SIGNS[venus.signIdx].element;
  const mElem = SIGNS[moon.signIdx].element;

  const elemMap: Record<string, { lang: string; needs: string; turnOff: string; date: string }> = {
    Fire: {
      lang: 'Physical Touch & Bold Pursuit',
      needs: 'Passionate presence, spontaneous energy, visible admiration, and direct affection.',
      turnOff: 'Emotional coldness, passive games, or overly slow hesitation.',
      date: 'Active outdoor adventures, live events, competitive games, or bold spontaneous plans.',
    },
    Earth: {
      lang: 'Acts of Service & Thoughtful Gifts',
      needs: 'Reliability, practical follow-through, steady comfort, and tangible gestures of loyalty.',
      turnOff: 'Broken promises, unpredictability, and flashy words without action.',
      date: 'Quiet well-cooked dinners, scenic walks, craftsmanship workshops, or unhurried comfort.',
    },
    Air: {
      lang: 'Words of Affirmation & Mental Chemistry',
      needs: 'Deep witty conversation, honest verbal reassurance, intellectual respect, and room to breathe.',
      turnOff: 'Possessiveness, silent treatment, or shutting down dialogue.',
      date: 'Bookstore cafes, museums, long evening drives with debate/music, or new neighborhoods.',
    },
    Water: {
      lang: 'Quality Time & Emotional Attunement',
      needs: 'Undivided vulnerable presence, gentle reassurance, loyalty, and intuitive care.',
      turnOff: 'Harsh criticism, emotional dismissal, or rushing past feelings.',
      date: 'Private dinners near water, music at home, stargazing, or uninterrupted one-on-one time.',
    },
  };

  return {
    primary: elemMap[vElem].lang,
    secondary: elemMap[mElem].lang,
    basis: `Venus in ${venus.signName} (${vElem}) · Moon in ${moon.signName} (${mElem})`,
    needs: elemMap[vElem].needs,
    turnOff: elemMap[mElem].turnOff,
    bestDateStyle: elemMap[vElem].date,
  };
}

function buildPlaybook(partner: ChartData, selfLabel: string): BehaviorPlaybook {
  const moon = partner.planets.find((p) => p.id === 'Moon')!;
  const venus = partner.planets.find((p) => p.id === 'Venus')!;
  const mars = partner.planets.find((p) => p.id === 'Mars')!;
  const merc = partner.planets.find((p) => p.id === 'Mercury')!;
  const mElem = SIGNS[moon.signIdx].element;
  const vElem = SIGNS[venus.signIdx].element;
  const meElem = SIGNS[merc.signIdx].element;

  return {
    courtship:
      vElem === 'Fire' ? `${selfLabel}: lead with energy, clear interest, and confident warmth (partner’s Venus in ${venus.signName}).`
      : vElem === 'Earth' ? `${selfLabel}: earn trust gradually through punctuality, consistency, and tasteful thoughtful effort (Venus in ${venus.signName}).`
      : vElem === 'Air' ? `${selfLabel}: open with humor, curiosity, and stimulating conversation without crowding them (Venus in ${venus.signName}).`
      : `${selfLabel}: build quiet safety, sincere eye contact, and emotional patience before pushing labels (Venus in ${venus.signName}).`,
    dailyRhythm:
      mElem === 'Water' ? `Check in emotionally — validate feelings before proposing fixes (${moon.signName} Moon).`
      : mElem === 'Fire' ? `Keep appreciation vocal and share exciting plans together (${moon.signName} Moon).`
      : mElem === 'Earth' ? `Show affection via small practical acts, steady routines, and calm reliability (${moon.signName} Moon).`
      : `Give mental breathing room and share ideas daily (${moon.signName} Moon).`,
    duringConflict: mars.isRetrograde
      ? `Allow a cooling-off pause before resolving arguments; partner’s natal Mars (R) in ${mars.signName} processes frustration internally.`
      : `Address issues directly, calmly, and cleanly in the present — avoid sarcastic digs or resurrecting settled fights (Mars in ${mars.signName}).`,
    mercuryStyle:
      meElem === 'Air' ? `Debate logically and state points clearly (${merc.signName} Mercury).`
      : meElem === 'Earth' ? `Keep promises concrete and stick to facts (${merc.signName} Mercury).`
      : meElem === 'Fire' ? `Be concise, direct, and honest rather than roundabout (${merc.signName} Mercury).`
      : `Watch tone as much as words — emotional subtext matters deeply (${merc.signName} Mercury).`,
    longTerm: `Protect trust around ${SIGNS[(partner.ascendant.signIdx + 6) % 12].name} themes (partner’s 7th house) and honor shared independence vs closeness.`,
  };
}

function findLoveTimingWindows(chartA: ChartData, chartB: ChartData): TimingWindow[] {
  const nowMs = Date.now();
  const windows: TimingWindow[] = [];
  const jA = computeJaiminiProfile(chartA);
  const jB = computeJaiminiProfile(chartB);

  const keySignsA = new Set([(chartA.ascendant.signIdx + 6) % 12, jA.upapadaLagna.signIdx, jA.karakas.find((k) => k.code === 'DK')!.planet.signIdx]);
  const keySignsB = new Set([(chartB.ascendant.signIdx + 6) % 12, jB.upapadaLagna.signIdx, jB.karakas.find((k) => k.code === 'DK')!.planet.signIdx]);
  const dkA = jA.karakas.find((k) => k.code === 'DK')!.planet.id;
  const dkB = jB.karakas.find((k) => k.code === 'DK')!.planet.id;

  const loveLordsA = new Set(['Venus', dkA, SIGNS[(chartA.ascendant.signIdx + 6) % 12].lord, SIGNS[(chartA.ascendant.signIdx + 4) % 12].lord]);
  const loveLordsB = new Set(['Venus', dkB, SIGNS[(chartB.ascendant.signIdx + 6) % 12].lord, SIGNS[(chartB.ascendant.signIdx + 4) % 12].lord]);

  const endHorizon = nowMs + 5 * 365.25 * 86400000;
  for (const [label, ch, lords, dk] of [['Chart A', chartA, loveLordsA, dkA], ['Chart B', chartB, loveLordsB, dkB]] as const) {
    for (const md of ch.dasha.periods) {
      for (const ad of md.antardashas) {
        if (ad.end.getTime() < nowMs || ad.start.getTime() > endHorizon) continue;
        if (lords.has(ad.lord)) {
          windows.push({
            period: `${label} · ${md.lord}–${ad.lord} Bhukti`,
            start: ad.start,
            end: ad.end,
            trigger: `Activates ${ad.lord === dk ? 'Jaimini Darakaraka (DK) & ' : ''}Venus / 5th / 7th house significator.`,
            strength: ad.lord === 'Venus' || ad.lord === dk ? 'high' : 'medium',
          });
        }
      }
    }
  }

  // K.N. Rao Double Transit (Saturn + Jupiter hitting 7th, UL, or DK)
  const stepMs = 45 * 86400000;
  for (let t = nowMs; t <= endHorizon; t += stepMs) {
    const d = new Date(t);
    const ayan = computeAyanamsa(d, chartA.ayanamsaSystem);
    const satS = Math.floor(norm360(Astro.Ecliptic(Astro.GeoVector(Astro.Body.Saturn, d, true)).elon - ayan) / 30);
    const jupS = Math.floor(norm360(Astro.Ecliptic(Astro.GeoVector(Astro.Body.Jupiter, d, true)).elon - ayan) / 30);
    const satHits = new Set([satS, (satS + 2) % 12, (satS + 6) % 12, (satS + 9) % 12]);
    const jupHits = new Set([jupS, (jupS + 4) % 12, (jupS + 6) % 12, (jupS + 8) % 12]);

    for (let s = 0; s < 12; s++) {
      if (satHits.has(s) && jupHits.has(s) && (keySignsA.has(s) || keySignsB.has(s))) {
        const who = keySignsA.has(s) && keySignsB.has(s) ? 'BOTH Charts' : keySignsA.has(s) ? 'Chart A' : 'Chart B';
        const last = windows.find((w) => w.period.includes(`Double Transit (${SIGNS[s].name})`) && Math.abs(w.end.getTime() - t) < 60 * 86400000);
        if (last) last.end = new Date(t + stepMs);
        else {
          windows.push({
            period: `${who} · Double Transit (${SIGNS[s].name})`,
            start: d,
            end: new Date(t + stepMs),
            trigger: `Saturn & Jupiter simultaneously illuminate 7th / Upapada Lagna / Darakaraka (${SIGNS[s].name}).`,
            strength: who === 'BOTH Charts' ? 'high' : 'medium',
          });
        }
      }
    }
  }

  return windows.sort((a, b) => a.start.getTime() - b.start.getTime()).slice(0, 16);
}

export function computeCompatibility(
  chartA: ChartData,
  chartB: ChartData,
  genderA: 'male' | 'female' | 'other',
  genderB: 'male' | 'female' | 'other'
): MatchReport {
  const mA = chartA.planets.find((p) => p.id === 'Moon')!;
  const mB = chartB.planets.find((p) => p.id === 'Moon')!;
  const vA = chartA.planets.find((p) => p.id === 'Venus')!;
  const vB = chartB.planets.find((p) => p.id === 'Venus')!;
  const maA = chartA.planets.find((p) => p.id === 'Mars')!;
  const maB = chartB.planets.find((p) => p.id === 'Mars')!;
  const nA = getNakshatraInfo(mA.siderealLon).index;
  const nB = getNakshatraInfo(mB.siderealLon).index;

  const varA = SIGN_VARNA[mA.signIdx], varB = SIGN_VARNA[mB.signIdx];
  const varScore = varA >= varB ? 1 : 0;
  const vasA = SIGN_VASHYA[mA.signIdx], vasB = SIGN_VASHYA[mB.signIdx];
  const vasScore = vasA === vasB ? 2 : 1;
  const t1 = ((nB - nA + 27) % 27) % 9, t2 = ((nA - nB + 27) % 27) % 9;
  const badTara = (x: number) => x === 2 || x === 4 || x === 6;
  const taraSc = (!badTara(t1) ? 1.5 : 0) + (!badTara(t2) ? 1.5 : 0);
  const yoA = NAK_YONI[nA], yoB = NAK_YONI[nB];
  const yoSc = yoniScore(yoA, yoB);
  const gmSc = grahaMaitriScore(SIGNS[mA.signIdx].lord, SIGNS[mB.signIdx].lord);
  const gA = NAK_GANA[nA], gB = NAK_GANA[nB];
  const ganaSc = gA === gB ? 6 : (gA === 'Deva' && gB === 'Manushya') || (gA === 'Manushya' && gB === 'Deva') ? 5 : gA === 'Rakshasa' && gB === 'Manushya' ? 1 : 0;

  const dAB = ((mB.signIdx - mA.signIdx + 12) % 12) + 1;
  const dBA = ((mA.signIdx - mB.signIdx + 12) % 12) + 1;
  const badBhakoot = (dAB === 2 && dBA === 12) || (dAB === 12 && dBA === 2) || (dAB === 5 && dBA === 9) || (dAB === 9 && dBA === 5) || (dAB === 6 && dBA === 8) || (dAB === 8 && dBA === 6);
  const bhakootCancelled = badBhakoot && SIGNS[mA.signIdx].lord === SIGNS[mB.signIdx].lord;
  const bhakootSc = !badBhakoot || bhakootCancelled ? 7 : 0;

  const ndA = NAK_NADI[nA], ndB = NAK_NADI[nB];
  const sameNadi = ndA === ndB;
  const nadiCancelled = sameNadi && (mA.signIdx !== mB.signIdx || nA !== nB) && gmSc >= 4;
  const nadiSc = !sameNadi ? 8 : nadiCancelled ? 4 : 0;

  const kootas: KootaResult[] = [
    { name: 'Varna', sanskrit: 'Spiritual / Ego Harmony', score: varScore, max: 1, aVal: VARNA_NAME[varA], bVal: VARNA_NAME[varB], note: varScore ? 'Balanced temperament.' : 'Practice mutual humility.' },
    { name: 'Vashya', sanskrit: 'Mutual Attraction', score: vasScore, max: 2, aVal: vasA, bVal: vasB, note: vasScore === 2 ? 'Strong magnetic draw.' : 'Moderate pull; grow shared habits.' },
    { name: 'Tara', sanskrit: 'Destiny & Longevity', score: taraSc, max: 3, aVal: mA.nakshatra, bVal: mB.nakshatra, note: taraSc === 3 ? 'Favorable rhythmic alignment.' : taraSc > 0 ? 'Mixed; pace major milestones.' : 'Extra patience advised.' },
    { name: 'Yoni', sanskrit: 'Physical & Instinctive Fit', score: yoSc, max: 4, aVal: YONI_NAME[yoA], bVal: YONI_NAME[yoB], note: yoSc >= 3 ? 'Strong natural rapport.' : yoSc === 0 ? 'Sharp instinct clash; respect boundaries.' : 'Balanced instinctual pace.' },
    { name: 'Graha Maitri', sanskrit: 'Mental Friendship', score: gmSc, max: 5, aVal: SIGNS[mA.signIdx].lord, bVal: SIGNS[mB.signIdx].lord, note: gmSc >= 4 ? 'Deep cognitive friendship.' : gmSc >= 3 ? 'Workable understanding.' : 'Invest in clear communication.' },
    { name: 'Gana', sanskrit: 'Core Nature', score: ganaSc, max: 6, aVal: gA, bVal: gB, note: ganaSc >= 5 ? 'Aligned baseline values.' : 'Different reactions to conflict.' },
    { name: 'Bhakoot', sanskrit: 'Emotional & Family Growth', score: bhakootSc, max: 7, aVal: `${dAB}/${dBA}`, bVal: `${mA.signAbbr}–${mB.signAbbr}`, note: !badBhakoot ? 'Supportive axis.' : bhakootCancelled ? 'Cancelled (same Moon lord).' : 'Challenging axis; align finances/goals.' },
    { name: 'Nadi', sanskrit: 'Vitality & Health Resonance', score: nadiSc, max: 8, aVal: ndA, bVal: ndB, note: !sameNadi ? 'Clear Nadi compatibility.' : nadiCancelled ? 'Partial cancellation (high Maitri).' : 'Same Nadi (check Nadi Parihar).' },
  ];

  const totalScore = Math.round(kootas.reduce((acc, k) => acc + k.score, 0) * 10) / 10;
  const verdict = totalScore >= 28 ? 'Excellent Match (Uttama)' : totalScore >= 24 ? 'Very Good Match (Shubha)' : totalScore >= 18 ? 'Compatible with Effort (Madhyama)' : 'Challenging Match (Requires Care)';

  const manglikA = checkManglik(chartA);
  const manglikB = checkManglik(chartB);
  const manglikSummary = manglikA.isManglik && manglikB.isManglik ? 'Both Manglik — Kuja Dosh cancels classically.' : !manglikA.isManglik && !manglikB.isManglik ? 'Neither Manglik — clear.' : 'Asymmetric Manglik — conscious conflict-pacing recommended.';

  // Dosha Audit Matrix
  const doshaAudits: MatchReport['doshaAudits'] = [
    { name: 'Nadi Dosh', status: !sameNadi ? 'Clear' : nadiCancelled ? 'Partially Cancelled' : 'Active', tone: !sameNadi ? 'teal' : nadiCancelled ? 'brass' : 'vermilion', detail: `${ndA} (A) vs ${ndB} (B). ${kootas[7].note}` },
    { name: 'Bhakoot Dosh', status: !badBhakoot ? 'Clear' : bhakootCancelled ? 'Cancelled' : `Active (${dAB}/${dBA})`, tone: !badBhakoot ? 'teal' : bhakootCancelled ? 'brass' : 'vermilion', detail: `Moon axis ${mA.signName} ↔ ${mB.signName}. ${kootas[6].note}` },
    { name: 'Gana Dosh', status: ganaSc >= 5 ? 'Clear' : ganaSc === 1 ? 'Mild Friction' : 'Sharp Contrast', tone: ganaSc >= 5 ? 'teal' : ganaSc === 1 ? 'brass' : 'vermilion', detail: `${gA} (A) vs ${gB} (B).` },
    { name: 'Kuja / Manglik Dosh', status: manglikA.isManglik === manglikB.isManglik ? 'Balanced / Clear' : 'Asymmetric', tone: manglikA.isManglik === manglikB.isManglik ? 'teal' : 'vermilion', detail: manglikSummary },
  ];

  // Jaimini Cross-Chart Checks (AK, DK, UL, AL)
  const jA = computeJaiminiProfile(chartA);
  const jB = computeJaiminiProfile(chartB);
  const akA = jA.karakas.find((k) => k.code === 'AK')!.planet;
  const akB = jB.karakas.find((k) => k.code === 'AK')!.planet;
  const dkA = jA.karakas.find((k) => k.code === 'DK')!.planet;
  const dkB = jB.karakas.find((k) => k.code === 'DK')!.planet;
  const crossLinks: string[] = [];
  if (jA.upapadaLagna.signIdx === chartB.ascendant.signIdx || jA.upapadaLagna.signIdx === mB.signIdx) {
    crossLinks.push(`Candidate A’s Upapada Lagna (${jA.upapadaLagna.signName}) locks onto Candidate B’s Lagna or Moon — classical Jaimini marriage indicator.`);
  }
  if (jB.upapadaLagna.signIdx === chartA.ascendant.signIdx || jB.upapadaLagna.signIdx === mA.signIdx) {
    crossLinks.push(`Candidate B’s Upapada Lagna (${jB.upapadaLagna.signName}) locks onto Candidate A’s Lagna or Moon — classical Jaimini marriage indicator.`);
  }
  if (dkA.signIdx === mB.signIdx || dkA.signIdx === chartB.ascendant.signIdx || dkA.signIdx === vB.signIdx) {
    crossLinks.push(`Candidate A’s Darakaraka (${dkA.id} in ${dkA.signName}) aligns with B’s Moon/Lagna/Venus.`);
  }
  if (dkB.signIdx === mA.signIdx || dkB.signIdx === chartA.ascendant.signIdx || dkB.signIdx === vA.signIdx) {
    crossLinks.push(`Candidate B’s Darakaraka (${dkB.id} in ${dkB.signName}) aligns with A’s Moon/Lagna/Venus.`);
  }
  if (akA.signIdx === dkB.signIdx || akB.signIdx === dkA.signIdx) {
    crossLinks.push(`AK–DK soul link detected between charts (rare classical karmic tie).`);
  }
  if (crossLinks.length === 0) crossLinks.push('No direct same-sign AL/UL/DK overlap; check trine/7th house aspects and D9 Navamsha alignment below.');

  // D9 Navamsha Comparison & Vargottama Check
  const d9Def = VARGA_LIST.find((v) => v.key === 'D9')!;
  const d9A = buildVargaChart(chartA, d9Def);
  const d9B = buildVargaChart(chartB, d9Def);
  const vargottamaA = d9A.planets.filter((p) => p.group === 'Navagraha' && p.vSignIdx === p.signIdx).map((p) => p.id);
  const vargottamaB = d9B.planets.filter((p) => p.group === 'Navagraha' && p.vSignIdx === p.signIdx).map((p) => p.id);
  const d9Notes: string[] = [];
  if (d9A.ascSign === d9B.ascSign) d9Notes.push(`Identical D9 Navamsha Lagna (${d9A.ascSignName}) — deep soul-level resonance.`);
  else if ([5, 7, 9].includes(((d9B.ascSign - d9A.ascSign + 12) % 12) + 1)) d9Notes.push(`D9 Lagnas form a harmonious trine/opposition (${d9A.ascSignName} ↔ ${d9B.ascSignName}).`);
  else d9Notes.push(`D9 Lagnas are ${d9A.ascSignName} (A) and ${d9B.ascSignName} (B); evaluate D9 7th-house lords for long-term pacing.`);
  const d9VeA = d9A.planets.find((p) => p.id === 'Venus')!, d9VeB = d9B.planets.find((p) => p.id === 'Venus')!;
  if (d9VeA.vSignIdx === d9VeB.vSignIdx) d9Notes.push(`Both share Venus in ${d9VeA.vSignName} in D9 — unified vision of married partnership.`);
  else d9Notes.push(`D9 Venus: ${d9VeA.vSignName} (A) vs ${d9VeB.vSignName} (B).`);

  // Synastry aspects & sparks
  const synastryAspects = computeSynastryAspects(chartA, chartB);
  const synastryPoints: string[] = [];
  const vmAB = angularDiff(vA.siderealLon, maB.siderealLon);
  const vmBA = angularDiff(vB.siderealLon, maA.siderealLon);
  if (vmAB <= 15 || Math.abs(vmAB - 180) <= 15) synastryPoints.push('Strong romantic magnetism: A Venus tightly aligns with B Mars.');
  if (vmBA <= 15 || Math.abs(vmBA - 180) <= 15) synastryPoints.push('Strong romantic magnetism: B Venus tightly aligns with A Mars.');
  if ([1, 5, 7, 9].includes(dAB)) synastryPoints.push(`Harmonious Moon flow (${mA.signName} ↔ ${mB.signName}).`);
  if (vA.signIdx === chartB.ascendant.signIdx || vB.signIdx === chartA.ascendant.signIdx) synastryPoints.push('First-impression pull: one Venus sits on the other’s Ascendant.');

  // 5-Domain Computed Scorecards (strictly from real Koota + aspect metrics)
  const clamp = (n: number) => Math.max(15, Math.min(98, Math.round(n)));
  const harmAspects = synastryAspects.filter((a) => a.tone === 'teal').length;
  const magAspects = synastryAspects.filter((a) => a.tone === 'brass').length;
  const chalAspects = synastryAspects.filter((a) => a.tone === 'vermilion').length;
  const domainScores: DomainScore[] = [
    { domain: 'Emotional Bond', score: clamp((bhakootSc / 7) * 55 + (ganaSc / 6) * 25 + ([1, 5, 7, 9].includes(dAB) ? 20 : 0)), basis: 'Bhakoot · Gana · Moon Axis', summary: bhakootSc === 7 ? 'Steady emotional rhythm.' : 'Requires patient emotional check-ins.' },
    { domain: 'Romantic Chemistry', score: clamp((yoSc / 4) * 45 + (vasScore / 2) * 20 + magAspects * 18 + (synastryPoints.length * 8)), basis: 'Yoni · Vashya · Venus–Mars', summary: yoSc >= 3 ? 'Natural physical warmth and pull.' : 'Chemistry builds through trust and pacing.' },
    { domain: 'Mental & Speech Fit', score: clamp((gmSc / 5) * 70 + harmAspects * 10), basis: 'Graha Maitri · Mercury Synastry', summary: gmSc >= 4 ? 'Easy conversation and mutual respect.' : 'Schedule calm, explicit communication.' },
    { domain: 'Long-Term Commitment', score: clamp((nadiSc / 8) * 40 + (manglikA.isManglik === manglikB.isManglik ? 25 : 5) + (crossLinks.length * 10) + (d9A.ascSign === d9B.ascSign ? 20 : 10) - chalAspects * 4), basis: 'Nadi · Manglik · D9 · Jaimini UL/DK', summary: manglikA.isManglik === manglikB.isManglik ? 'Balanced endurance baseline.' : 'Manage conflict heat explicitly.' },
    { domain: 'Growth & Family Values', score: clamp((taraSc / 3) * 45 + (varScore) * 15 + (totalScore / 36) * 40), basis: 'Tara · Varna · Total Guna', summary: taraSc >= 2 ? 'Constructive long-term trajectory.' : 'Align practical milestones early.' },
  ];

  const lovePotential = totalScore >= 25 || synastryPoints.length >= 2 ? 'High Likelihood of Falling in Love' : totalScore >= 18 || synastryPoints.length === 1 ? 'Moderate — Grows Over Shared Time' : 'Slow / Conditional — Needs Conscious Effort';
  const loveSummary = totalScore >= 25 ? 'Ashtakoota harmony, D9 alignment, and planetary synastry strongly support mutual affection.' : totalScore >= 18 ? 'Healthy compatibility baseline. Speaking each other’s love language bridges remaining gaps.' : 'Elemental and Gana differences need conscious patience, clear respect, and unhurried timing.';

  const maleChart = genderA === 'male' ? chartA : genderB === 'male' ? chartB : chartA;
  const femaleChart = genderA === 'female' ? chartA : genderB === 'female' ? chartB : chartB;

  const likelyReasons: string[] = [];
  if (gmSc < 3) likelyReasons.push(`Low Graha Maitri (${gmSc}/5): ${SIGNS[mA.signIdx].lord} and ${SIGNS[mB.signIdx].lord} think differently, causing dry or awkward conversations.`);
  if (ganaSc <= 1) likelyReasons.push(`Gana mismatch (${gA} vs ${gB}): baseline comfort and conflict reactions diverge sharply.`);
  if (yoSc === 0) likelyReasons.push(`Yoni polarity clash (${YONI_NAME[yoA]} vs ${YONI_NAME[yoB]}): instinctive pace may not click immediately.`);
  if (badBhakoot && !bhakootCancelled) likelyReasons.push(`Bhakoot ${dAB}/${dBA} axis: priorities or emotional timing feel out of sync.`);
  if (SIGNS[vA.signIdx].element !== SIGNS[vB.signIdx].element) likelyReasons.push(`Venus elemental gap (${SIGNS[vA.signIdx].element} vs ${SIGNS[vB.signIdx].element}): each expresses affection differently.`);
  if (manglikA.isManglik !== manglikB.isManglik) likelyReasons.push('Asymmetric Manglik placement: differing assertiveness levels.');
  if (likelyReasons.length === 0) likelyReasons.push(`Compatibility is solid (${totalScore}/36); disinterest usually reflects timing, stress, or external priorities.`);

  const practicalSteps = [
    'Respect consent and give immediate breathing room — chasing or pressuring someone uninterested lowers trust.',
    'Keep interactions calm, low-pressure, and friendly rather than demanding quick commitment.',
    ...(gmSc < 3 ? ['Bridge the mental gap with curiosity around shared neutral interests (books, work, travel, humor).'] : []),
    ...(SIGNS[vA.signIdx].element !== SIGNS[vB.signIdx].element ? [`Learn the other person’s love language (${deriveLoveLanguage(chartB).primary}) rather than assuming yours lands automatically.`] : []),
    'Invest in your own health, career, and peace of mind while letting clarity unfold naturally.',
  ];

  const remediesForClarity = [
    'Classical Jyotish avoids coercive rituals; sattvic remedies support calm clarity and dignity.',
    'Friday (Venus harmony): donate clean white rice, sugar, or cotton clothing with goodwill.',
    'Monday (Moon steadiness): offer clean drinking water or milk and protect sleep before major decisions.',
    ...(manglikA.isManglik !== manglikB.isManglik ? ['Tuesday (Mars pacing): avoid harsh speech; donate red lentils (masoor dal).'] : []),
  ];

  return {
    kootas,
    totalScore,
    maxScore: 36,
    verdict,
    lovePotential,
    loveSummary,
    domainScores,
    manglikA,
    manglikB,
    manglikSummary,
    doshaAudits,
    synastryPoints,
    synastryAspects,
    bInAHouses: computeHouseOverlays(chartB, chartA),
    aInBHouses: computeHouseOverlays(chartA, chartB),
    elementA: computeElementModality(chartA),
    elementB: computeElementModality(chartB),
    jaiminiMatch: {
      akA: `${akA.id} (${akA.signName} ${akA.dms})`,
      akB: `${akB.id} (${akB.signName} ${akB.dms})`,
      dkA: `${dkA.id} (${dkA.signName} ${dkA.dms})`,
      dkB: `${dkB.id} (${dkB.signName} ${dkB.dms})`,
      ulA: `${jA.upapadaLagna.signName} (H${jA.upapadaLagna.houseFromLagna})`,
      ulB: `${jB.upapadaLagna.signName} (H${jB.upapadaLagna.houseFromLagna})`,
      alA: `${jA.arudhaLagna.signName} (H${jA.arudhaLagna.houseFromLagna})`,
      alB: `${jB.arudhaLagna.signName} (H${jB.arudhaLagna.houseFromLagna})`,
      crossLinks,
    },
    d9Summary: { d9A, d9B, vargottamaA, vargottamaB, d9Notes },
    loveLangA: deriveLoveLanguage(chartA),
    loveLangB: deriveLoveLanguage(chartB),
    malePlaybook: buildPlaybook(femaleChart, 'Male partner'),
    femalePlaybook: buildPlaybook(maleChart, 'Female partner'),
    timingWindows: findLoveTimingWindows(chartA, chartB),
    notInterestedPlan: {
      likelyReasons,
      practicalSteps,
      remediesForClarity,
      whenToMoveOn: totalScore < 18 ? `With ${totalScore}/36 and repeated disinterest, stepping back preserves dignity for both sides and opens room for a stronger mutual window.` : 'If disinterest persists after one honest low-pressure conversation and space, accept it cleanly and focus forward.',
    },
  };
}
