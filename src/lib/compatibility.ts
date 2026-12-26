import * as Astro from 'astronomy-engine';
import { ChartData, computeAyanamsa, getNakshatraInfo, norm360, SIGNS } from './astro';
import { computeJaiminiProfile } from './jaimini';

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
}

export interface TimingWindow {
  period: string;
  start: Date;
  end: Date;
  trigger: string;
  strength: 'high' | 'medium';
}

export interface MatchReport {
  kootas: KootaResult[];
  totalScore: number;
  maxScore: number;
  verdict: string;
  lovePotential: string;
  loveSummary: string;
  manglikA: { isManglik: boolean; houses: number[]; note: string };
  manglikB: { isManglik: boolean; houses: number[]; note: string };
  manglikSummary: string;
  synastryPoints: string[];
  loveLangA: LoveLanguageProfile;
  loveLangB: LoveLanguageProfile;
  maleBehavior: string[];
  femaleBehavior: string[];
  timingWindows: TimingWindow[];
  notInterestedPlan: {
    likelyReasons: string[];
    practicalSteps: string[];
    remediesForClarity: string[];
    whenToMoveOn: string;
  };
}

// --- Exact 27-Nakshatra Classical Tables (index 0=Ashwini .. 26=Revati) ---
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

// 14 Yoni animals (0..13): Horse, Elephant, Sheep, Serpent, Dog, Cat, Rat, Cow, Buffalo, Tiger, Deer, Monkey, Mongoose, Lion
const NAK_YONI = [0,1,2,3,3,4,5,2,5,6,6,7,8,9,8,9,10,10,4,11,12,11,13,0,13,7,1];
const YONI_NAME = ['Horse','Elephant','Sheep','Serpent','Dog','Cat','Rat','Cow','Buffalo','Tiger','Deer','Monkey','Mongoose','Lion'];
const YONI_ENEMIES: Array<[number, number]> = [[7,9],[1,13],[0,8],[4,10],[12,3],[11,2],[5,6]];

function yoniScore(a: number, b: number): number {
  if (a === b) return 4;
  for (const [x, y] of YONI_ENEMIES) {
    if ((a === x && b === y) || (a === y && b === x)) return 0;
  }
  const friendly: Array<[number, number]> = [[0,10],[1,7],[2,7],[5,10],[6,10],[11,10],[12,10],[8,7]];
  for (const [x, y] of friendly) {
    if ((a === x && b === y) || (a === y && b === x)) return 3;
  }
  return 2;
}

// Varna hierarchy from Moon sign (0=Aries..11=Pisces): 1=Shudra, 2=Vaishya, 3=Kshatriya, 4=Brahmin
const SIGN_VARNA = [3,2,1,4,3,2,1,4,3,2,1,4];
const VARNA_NAME: Record<number, string> = { 4: 'Brahmin', 3: 'Kshatriya', 2: 'Vaishya', 1: 'Shudra' };

// Vashya groups: Chatushpada (quadruped), Manava (human), Jalachara (water), Vanachara (wild), Keeta (insect)
const SIGN_VASHYA = [
  'Chatushpada','Chatushpada','Manava','Jalachara','Vanachara','Manava',
  'Manava','Keeta','Manava','Chatushpada','Manava','Jalachara',
];

// Natural planetary friendships (Naisargika Maitri)
const FRIENDS: Record<string, string[]> = {
  Sun: ['Moon','Mars','Jupiter'],
  Moon: ['Sun','Mercury'],
  Mars: ['Sun','Moon','Jupiter'],
  Mercury: ['Sun','Venus'],
  Jupiter: ['Sun','Moon','Mars'],
  Venus: ['Mercury','Saturn'],
  Saturn: ['Mercury','Venus'],
};
const ENEMIES: Record<string, string[]> = {
  Sun: ['Venus','Saturn'],
  Moon: [],
  Mars: ['Mercury'],
  Mercury: ['Moon'],
  Jupiter: ['Mercury','Venus'],
  Venus: ['Sun','Moon'],
  Saturn: ['Sun','Moon','Mars'],
};

function lordRelation(a: string, b: string): 'friend' | 'enemy' | 'neutral' {
  if (a === b) return 'friend';
  if (FRIENDS[a]?.includes(b)) return 'friend';
  if (ENEMIES[a]?.includes(b)) return 'enemy';
  return 'neutral';
}

function grahaMaitriScore(lordA: string, lordB: string): number {
  if (lordA === lordB) return 5;
  const r1 = lordRelation(lordA, lordB);
  const r2 = lordRelation(lordB, lordA);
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
  const hLagna = mars.house;
  const hMoon = ((mars.signIdx - moon.signIdx + 12) % 12) + 1;
  const dHouses = [1, 2, 4, 7, 8, 12];
  const fromL = dHouses.includes(hLagna);
  const fromM = dHouses.includes(hMoon);
  const isManglik = fromL || fromM;
  const houses = [hLagna, hMoon];
  let note = `Mars in H${hLagna} (Lagna) / H${hMoon} (Moon)`;
  if (['Own Sign', 'Exalted'].includes(mars.dignity)) note += ` — mitigated (${mars.dignity}).`;
  else if (!isManglik) note += ' — Non-Manglik.';
  return { isManglik, houses, note };
}

function deriveLoveLanguage(chart: ChartData): LoveLanguageProfile {
  const venus = chart.planets.find((p) => p.id === 'Venus')!;
  const moon = chart.planets.find((p) => p.id === 'Moon')!;
  const vElem = SIGNS[venus.signIdx].element;
  const mElem = SIGNS[moon.signIdx].element;

  const elemLang: Record<string, { lang: string; needs: string; turnOff: string }> = {
    Fire: {
      lang: 'Physical Touch & Bold Pursuit',
      needs: 'Passionate presence, spontaneous energy, visible admiration, and direct affection.',
      turnOff: 'Emotional coldness, passive games, or overly slow hesitation.',
    },
    Earth: {
      lang: 'Acts of Service & Thoughtful Gifts',
      needs: 'Reliability, practical follow-through, steady comfort, and tangible gestures of loyalty.',
      turnOff: 'Broken promises, unpredictability, and flashy words without action.',
    },
    Air: {
      lang: 'Words of Affirmation & Mental Chemistry',
      needs: 'Deep witty conversation, honest verbal reassurance, intellectual respect, and room to breathe.',
      turnOff: 'Possessiveness, silent treatment, or shutting down dialogue.',
    },
    Water: {
      lang: 'Quality Time & Emotional Attunement',
      needs: 'Undivided vulnerable presence, gentle reassurance, loyalty, and intuitive care.',
      turnOff: 'Harsh criticism, emotional dismissal, or rushing past feelings.',
    },
  };

  return {
    primary: elemLang[vElem].lang,
    secondary: elemLang[mElem].lang,
    basis: `Venus in ${venus.signName} (${vElem}) · Moon in ${moon.signName} (${mElem})`,
    needs: elemLang[vElem].needs,
    turnOff: elemLang[mElem].turnOff,
  };
}

function guidanceForPartner(target: ChartData, selfLabel: string): string[] {
  const moon = target.planets.find((p) => p.id === 'Moon')!;
  const venus = target.planets.find((p) => p.id === 'Venus')!;
  const mars = target.planets.find((p) => p.id === 'Mars')!;
  const mElem = SIGNS[moon.signIdx].element;
  const vElem = SIGNS[venus.signIdx].element;
  const tips: string[] = [];

  if (mElem === 'Water') tips.push(`${selfLabel}: listen without immediately fixing — acknowledge feelings first for ${moon.signName} Moon.`);
  else if (mElem === 'Fire') tips.push(`${selfLabel}: stay direct, warm, and enthusiastic; avoid passive-aggressive silences with ${moon.signName} Moon.`);
  else if (mElem === 'Earth') tips.push(`${selfLabel}: show love through consistency and keeping small promises for ${moon.signName} Moon.`);
  else tips.push(`${selfLabel}: keep communication open, playful, and curious with ${moon.signName} Moon.`);

  if (vElem === 'Fire') tips.push(`Plan active, spontaneous dates and express admiration plainly (matches Venus in ${venus.signName}).`);
  else if (vElem === 'Earth') tips.push(`Respect pacing, comfort, and practical stability; thoughtful tangible gestures matter deeply (Venus in ${venus.signName}).`);
  else if (vElem === 'Air') tips.push(`Prioritize honest conversations, humor, and personal space (Venus in ${venus.signName}).`);
  else tips.push(`Build quiet, private rituals and deep emotional safety (Venus in ${venus.signName}).`);

  if (mars.isRetrograde) tips.push(`Give cooling-off time during conflict — natal Mars (R) internalizes anger before releasing it.`);
  else tips.push(`Channel disagreements directly and respectfully without dragging old topics back (Mars in ${mars.signName}).`);

  return tips;
}

function findLoveTimingWindows(chartA: ChartData, chartB: ChartData): TimingWindow[] {
  const nowMs = Date.now();
  const windows: TimingWindow[] = [];
  const jA = computeJaiminiProfile(chartA);
  const jB = computeJaiminiProfile(chartB);

  const keySignsA = new Set([
    (chartA.ascendant.signIdx + 6) % 12, // 7th house A
    jA.upapadaLagna.signIdx,
    jA.karakas.find((k) => k.code === 'DK')!.planet.signIdx,
  ]);
  const keySignsB = new Set([
    (chartB.ascendant.signIdx + 6) % 12,
    jB.upapadaLagna.signIdx,
    jB.karakas.find((k) => k.code === 'DK')!.planet.signIdx,
  ]);

  const loveLordsA = new Set([
    'Venus',
    SIGNS[(chartA.ascendant.signIdx + 6) % 12].lord,
    SIGNS[(chartA.ascendant.signIdx + 4) % 12].lord,
  ]);
  const loveLordsB = new Set([
    'Venus',
    SIGNS[(chartB.ascendant.signIdx + 6) % 12].lord,
    SIGNS[(chartB.ascendant.signIdx + 4) % 12].lord,
  ]);

  // 1. Overlapping / favorable Bhukti windows (Venus / 5th lord / 7th lord) in next 5 yrs
  const endHorizon = nowMs + 5 * 365.25 * 86400000;
  for (const md of chartA.dasha.periods) {
    for (const ad of md.antardashas) {
      if (ad.end.getTime() < nowMs || ad.start.getTime() > endHorizon) continue;
      if (loveLordsA.has(ad.lord)) {
        windows.push({
          period: `Chart A · ${md.lord}–${ad.lord} Bhukti`,
          start: ad.start,
          end: ad.end,
          trigger: `Activates Venus / 5th / 7th house relationship significator (${ad.lord}).`,
          strength: ad.lord === 'Venus' ? 'high' : 'medium',
        });
      }
    }
  }
  for (const md of chartB.dasha.periods) {
    for (const ad of md.antardashas) {
      if (ad.end.getTime() < nowMs || ad.start.getTime() > endHorizon) continue;
      if (loveLordsB.has(ad.lord)) {
        windows.push({
          period: `Chart B · ${md.lord}–${ad.lord} Bhukti`,
          start: ad.start,
          end: ad.end,
          trigger: `Activates Venus / 5th / 7th house relationship significator (${ad.lord}).`,
          strength: ad.lord === 'Venus' ? 'high' : 'medium',
        });
      }
    }
  }

  // 2. K.N. Rao Double Transit (Jupiter + Saturn hitting 7th, UL, or DK) scanned quarterly over next 5 years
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
        if (last) {
          last.end = new Date(t + stepMs);
        } else {
          windows.push({
            period: `${who} · Double Transit (${SIGNS[s].name})`,
            start: d,
            end: new Date(t + stepMs),
            trigger: `Saturn & Jupiter simultaneously activate 7th / Upapada Lagna / Darakaraka sign (${SIGNS[s].name}).`,
            strength: who === 'BOTH Charts' ? 'high' : 'medium',
          });
        }
      }
    }
  }

  return windows.sort((a, b) => a.start.getTime() - b.start.getTime()).slice(0, 12);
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

  // 1. Varna (1)
  const varA = SIGN_VARNA[mA.signIdx];
  const varB = SIGN_VARNA[mB.signIdx];
  const varScore = varA >= varB ? 1 : 0;

  // 2. Vashya (2)
  const vasA = SIGN_VASHYA[mA.signIdx];
  const vasB = SIGN_VASHYA[mB.signIdx];
  const vasScore = vasA === vasB ? 2 : 1;

  // 3. Tara (3)
  const t1 = ((nB - nA + 27) % 27) % 9;
  const t2 = ((nA - nB + 27) % 27) % 9;
  const badTara = (x: number) => x === 2 || x === 4 || x === 6;
  const taraSc = (!badTara(t1) ? 1.5 : 0) + (!badTara(t2) ? 1.5 : 0);

  // 4. Yoni (4)
  const yoA = NAK_YONI[nA];
  const yoB = NAK_YONI[nB];
  const yoSc = yoniScore(yoA, yoB);

  // 5. Graha Maitri (5)
  const gmSc = grahaMaitriScore(SIGNS[mA.signIdx].lord, SIGNS[mB.signIdx].lord);

  // 6. Gana (6)
  const gA = NAK_GANA[nA];
  const gB = NAK_GANA[nB];
  let ganaSc = 0;
  if (gA === gB) ganaSc = 6;
  else if ((gA === 'Deva' && gB === 'Manushya') || (gA === 'Manushya' && gB === 'Deva')) ganaSc = 5;
  else if (gA === 'Rakshasa' && gB === 'Manushya') ganaSc = 1;
  else ganaSc = 0;

  // 7. Bhakoot (7)
  const dAB = ((mB.signIdx - mA.signIdx + 12) % 12) + 1;
  const dBA = ((mA.signIdx - mB.signIdx + 12) % 12) + 1;
  const badBhakoot = (dAB === 2 && dBA === 12) || (dAB === 12 && dBA === 2) ||
                     (dAB === 5 && dBA === 9) || (dAB === 9 && dBA === 5) ||
                     (dAB === 6 && dBA === 8) || (dAB === 8 && dBA === 6);
  const bhakootCancelled = badBhakoot && SIGNS[mA.signIdx].lord === SIGNS[mB.signIdx].lord;
  const bhakootSc = !badBhakoot ? 7 : bhakootCancelled ? 7 : 0;

  // 8. Nadi (8)
  const ndA = NAK_NADI[nA];
  const ndB = NAK_NADI[nB];
  const sameNadi = ndA === ndB;
  const nadiCancelled = sameNadi && (mA.signIdx !== mB.signIdx || nA !== nB) && (gmSc >= 4);
  const nadiSc = !sameNadi ? 8 : nadiCancelled ? 4 : 0;

  const kootas: KootaResult[] = [
    { name: 'Varna', sanskrit: 'Spiritual / Ego Harmony', score: varScore, max: 1, aVal: VARNA_NAME[varA], bVal: VARNA_NAME[varB], note: varScore ? 'Balanced temperament.' : 'Practice mutual humility.' },
    { name: 'Vashya', sanskrit: 'Mutual Attraction', score: vasScore, max: 2, aVal: vasA, bVal: vasB, note: vasScore === 2 ? 'Strong magnetic draw.' : 'Moderate pull; grow shared habits.' },
    { name: 'Tara', sanskrit: 'Destiny & Longevity', score: taraSc, max: 3, aVal: mA.nakshatra, bVal: mB.nakshatra, note: taraSc === 3 ? 'Favorable rhythmic alignment.' : taraSc > 0 ? 'Mixed; pace major milestones.' : 'Extra patience advised.' },
    { name: 'Yoni', sanskrit: 'Physical & Instinctive Fit', score: yoSc, max: 4, aVal: YONI_NAME[yoA], bVal: YONI_NAME[yoB], note: yoSc >= 3 ? 'Strong natural rapport.' : yoSc === 0 ? 'Sharp instinct clash; respect boundaries.' : 'Balanced instinctual pace.' },
    { name: 'Graha Maitri', sanskrit: 'Mental Friendship', score: gmSc, max: 5, aVal: SIGNS[mA.signIdx].lord, bVal: SIGNS[mB.signIdx].lord, note: gmSc >= 4 ? 'Deep cognitive friendship.' : gmSc >= 3 ? 'Workable understanding.' : 'Invest in clear communication.' },
    { name: 'Gana', sanskrit: 'Core Nature', score: ganaSc, max: 6, aVal: gA, bVal: gB, note: ganaSc >= 5 ? 'Aligned baseline values.' : 'Different reactions to conflict.' },
    { name: 'Bhakoot', sanskrit: 'Emotional & Family Growth', score: bhakootSc, max: 7, aVal: `${dAB}/${dBA}`, bVal: `${mA.signAbbr}–${mB.signAbbr}`, note: !badBhakoot ? 'Supportive axis.' : bhakootCancelled ? 'Cancelled (same Moon lord).' : 'Challenging axis; manage finances/expectations.' },
    { name: 'Nadi', sanskrit: 'Vitality & Health Resonance', score: nadiSc, max: 8, aVal: ndA, bVal: ndB, note: !sameNadi ? 'Clear Nadi compatibility.' : nadiCancelled ? 'Partial classical cancellation (high Maitri).' : 'Same Nadi (traditionally consult Nadi Parihar).' },
  ];

  const totalScore = Math.round(kootas.reduce((acc, k) => acc + k.score, 0) * 10) / 10;
  const verdict =
    totalScore >= 28 ? 'Excellent Match (Uttama)' :
    totalScore >= 24 ? 'Very Good Match (Shubha)' :
    totalScore >= 18 ? 'Compatible with Effort (Madhyama)' :
    'Challenging Match (Requires Care)';

  // Synastry sparks (Venus/Mars, Moon/Asc, Moon/Moon)
  const synastryPoints: string[] = [];
  const vmAB = Math.abs(norm360(vA.siderealLon - maB.siderealLon));
  const vmBA = Math.abs(norm360(vB.siderealLon - maA.siderealLon));
  if (Math.min(vmAB, 360 - vmAB) <= 15 || Math.abs(Math.min(vmAB, 360 - vmAB) - 180) <= 15) {
    synastryPoints.push(`Strong romantic magnetism: Chart A Venus aligns tightly with Chart B Mars.`);
  }
  if (Math.min(vmBA, 360 - vmBA) <= 15 || Math.abs(Math.min(vmBA, 360 - vmBA) - 180) <= 15) {
    synastryPoints.push(`Strong romantic magnetism: Chart B Venus aligns tightly with Chart A Mars.`);
  }
  const mmDist = ((mB.signIdx - mA.signIdx + 12) % 12) + 1;
  if ([1, 5, 7, 9].includes(mmDist)) {
    synastryPoints.push(`Emotional flow: Moons sit in harmonious ${mmDist === 1 ? 'conjunction' : mmDist === 7 ? 'opposition (mirror)' : 'trine'} (${mA.signName} ↔ ${mB.signName}).`);
  }
  if (vA.signIdx === chartB.ascendant.signIdx || vB.signIdx === chartA.ascendant.signIdx) {
    synastryPoints.push(`Instant first-impression pull: one partner’s Venus sits directly on the other’s Ascendant.`);
  }

  const lovePotential =
    totalScore >= 25 || synastryPoints.length >= 2 ? 'High Likelihood of Falling in Love' :
    totalScore >= 18 || synastryPoints.length === 1 ? 'Moderate — Grows Over Shared Time' :
    'Slow / Conditional — Needs Conscious Effort';

  const loveSummary =
    totalScore >= 25
      ? 'Both Ashtakoota harmony and planetary synastry strongly support natural affection and mutual pull.'
      : totalScore >= 18
        ? 'Healthy baseline compatibility. Intentional communication and matching each other’s love language bridge the remaining gaps.'
        : 'Significant elemental or Gana differences create friction unless both partners consciously cultivate patience and respect.';

  const manglikA = checkManglik(chartA);
  const manglikB = checkManglik(chartB);
  const manglikSummary =
    manglikA.isManglik && manglikB.isManglik ? 'Both charts are Manglik — classically cancels Kuja Dosh cleanly.' :
    !manglikA.isManglik && !manglikB.isManglik ? 'Neither chart is Manglik — clear.' :
    'One chart is Manglik and the other is not — classical remedies and honest conflict-pacing are advised.';

  // Map Male / Female behavioral guidance properly based on selected genders
  const maleChart = genderA === 'male' ? chartA : genderB === 'male' ? chartB : chartA;
  const femaleChart = genderA === 'female' ? chartA : genderB === 'female' ? chartB : chartB;

  const maleBehavior = guidanceForPartner(femaleChart, 'For the Male partner');
  const femaleBehavior = guidanceForPartner(maleChart, 'For the Female partner');

  // Dynamic "If Candidates Are Not Interested" plan derived from actual chart friction
  const likelyReasons: string[] = [];
  if (gmSc < 3) likelyReasons.push(`Low Graha Maitri (${gmSc}/5): ${SIGNS[mA.signIdx].lord} and ${SIGNS[mB.signIdx].lord} think and communicate on different wavelengths, causing conversations to feel dry or awkward.`);
  if (ganaSc <= 1) likelyReasons.push(`Gana mismatch (${gA} vs ${gB}): baseline reactions to comfort, intensity, and conflict differ sharply.`);
  if (yoSc === 0) likelyReasons.push(`Yoni polarity clash (${YONI_NAME[yoA]} vs ${YONI_NAME[yoB]}): natural pace and instinctive chemistry may not click quickly.`);
  if (badBhakoot && !bhakootCancelled) likelyReasons.push(`Bhakoot ${dAB}/${dBA} axis: priorities, emotional rhythm, or life-stage goals may feel out of sync right now.`);
  if (SIGNS[vA.signIdx].element !== SIGNS[vB.signIdx].element) {
    likelyReasons.push(`Venus elemental gap (${SIGNS[vA.signIdx].element} vs ${SIGNS[vB.signIdx].element}): each person reads and expresses affection differently.`);
  }
  if (manglikA.isManglik !== manglikB.isManglik) {
    likelyReasons.push(`Asymmetric Manglik placement: one partner’s directness or energy level can overwhelm the other’s comfort zone.`);
  }
  if (likelyReasons.length === 0) {
    likelyReasons.push(`Chart compatibility is strong (${totalScore}/36), so lack of interest usually reflects timing, current stress, or external life focus rather than a structural mismatch.`);
  }

  const practicalSteps: string[] = [
    'Respect consent and give immediate breathing room — chasing or pressuring someone who is uninterested reduces trust and never creates genuine affection.',
    'Keep any interaction calm, low-pressure, and friendly rather than asking for commitment or dramatic answers.',
  ];
  if (gmSc < 3) practicalSteps.push('Bridge the mental gap with curiosity about shared neutral topics (work, books, travel, humor) instead of emotional debates.');
  if (SIGNS[vA.signIdx].element !== SIGNS[vB.signIdx].element) {
    practicalSteps.push(`Speak the other person’s actual love language — do not assume your style (${deriveLoveLanguage(chartA).primary}) automatically lands with them (${deriveLoveLanguage(chartB).primary}).`);
  }
  if (badBhakoot && !bhakootCancelled) practicalSteps.push('If it is a family-introduced match, schedule honest conversations on finances, career pace, and expectations before deciding.');
  practicalSteps.push('Focus on your own health, career, and friendships while giving time for genuine clarity to emerge on both sides.');

  const remediesForClarity: string[] = [
    'Classical Jyotish strictly advises against coercive rituals — traditional remedies focus on inner calm, dignity, and clear discernment.',
    `Venus harmony (Friday): donate clean white rice, sugar, or cotton clothing with a quiet wish for clarity and mutual goodwill.`,
    `Moon steadiness (Monday): offer clean drinking water or milk and prioritize calm sleep before making relationship decisions.`,
    ...(manglikA.isManglik !== manglikB.isManglik ? ['Manglik pacing (Tuesday): avoid confrontational speech; donate red lentils (masoor dal) and practice patient listening.'] : []),
  ];

  const whenToMoveOn =
    totalScore < 18
      ? `With a lower Guna score (${totalScore}/36) and repeated disinterest, gracefully stepping back preserves dignity for both families and frees both charts for a stronger mutual Double Transit window.`
      : 'If disinterest remains clear after giving respectful space (one honest conversation, no pressure), accept the answer cleanly and wait for a period where interest is mutual and effortless.';

  return {
    kootas,
    totalScore,
    maxScore: 36,
    verdict,
    lovePotential,
    loveSummary,
    manglikA,
    manglikB,
    manglikSummary,
    synastryPoints,
    loveLangA: deriveLoveLanguage(chartA),
    loveLangB: deriveLoveLanguage(chartB),
    maleBehavior,
    femaleBehavior,
    timingWindows: findLoveTimingWindows(chartA, chartB),
    notInterestedPlan: { likelyReasons, practicalSteps, remediesForClarity, whenToMoveOn },
  };
}
