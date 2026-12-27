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

export interface LoveInterestProfile {
  who: string;
  archetype: string;
  partnerTraits: string[];
  immediateTriggers: string[];
  dealbreakers: string[];
  howTheyFall: string;
  howTheyShowLove: string;
  likelyMeetingContext: string;
  chartBasis: string;
  d9Layer: string;
  exampleScenario: string;
}

export interface TimingWindow {
  period: string;
  start: Date;
  end: Date;
  trigger: string;
  simpleMeaning: string;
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
  loveInterestA: LoveInterestProfile;
  loveInterestB: LoveInterestProfile;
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

const PLANET_OVERLAY_ROLE: Record<string, { label: string; action: string }> = {
  Sun: { label: 'confidence & ego', action: 'shines a spotlight on, brings pride into, and pushes growth around' },
  Moon: { label: 'feelings & emotional needs', action: 'softens, nurtures, and sensitizes' },
  Mars: { label: 'energy, passion & drive', action: 'energizes, speeds up, and sometimes sparks impatience in' },
  Mercury: { label: 'thoughts, humor & talking', action: 'keeps conversation lively and curious around' },
  Jupiter: { label: 'wisdom, trust & goodwill', action: 'protects, encourages, and expands optimism in' },
  Venus: { label: 'love, warmth & attraction', action: 'adds affection, sweetness, and charm to' },
  Saturn: { label: 'duty, patience & seriousness', action: 'makes things steady and serious — occasionally heavy or slow — inside' },
};

const HOUSE_OVERLAY_AREA: Record<number, { area: string; plainTip: string }> = {
  1: { area: 'personality & first impression (1st House)', plainTip: 'You feel their presence right away in how you carry yourself.' },
  2: { area: 'money, speech & family comfort (2nd House)', plainTip: 'Affects budgeting, how you talk at home, and family habits.' },
  3: { area: 'daily texting, banter & short trips (3rd House)', plainTip: 'Shapes everyday chats, curiosity, and quick plans together.' },
  4: { area: 'home peace & emotional safety (4th House)', plainTip: 'Changes how safe, rested, and settled you feel at home.' },
  5: { area: 'romance, fun & falling in love (5th House)', plainTip: 'Brings flirting, creativity, joy, and playful affection.' },
  6: { area: 'daily chores, routines & small friction (6th House)', plainTip: 'Shows up in habits, teamwork, health care, and tiny irritations.' },
  7: { area: 'commitment & marriage partnership (7th House)', plainTip: 'Classic couple zone — makes them feel like a real partner.' },
  8: { area: 'deep trust, intimacy & shared secrets (8th House)', plainTip: 'Brings intense closeness, vulnerability, and emotional depth.' },
  9: { area: 'travel, beliefs & life direction (9th House)', plainTip: 'Expands worldview, ethics, learning, and long journeys.' },
  10: { area: 'career, reputation & public image (10th House)', plainTip: 'Shows how they support or influence your work goals and respect.' },
  11: { area: 'friendships, dreams & income (11th House)', plainTip: 'Helps blend friend circles and chase shared long-term goals.' },
  12: { area: 'privacy, quiet rest & unspoken feelings (12th House)', plainTip: 'Works quietly behind the scenes — private bonding, sleep, intuition, or hidden expectations.' },
};

function computeHouseOverlays(source: ChartData, target: ChartData, sourceName: string, targetName: string): HouseOverlay[] {
  const tAsc = target.ascendant.signIdx;
  return source.planets
    .filter((p) => ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'].includes(p.id))
    .map((p) => {
      const h = ((p.signIdx - tAsc + 12) % 12) + 1;
      const role = PLANET_OVERLAY_ROLE[p.id];
      const area = HOUSE_OVERLAY_AREA[h];
      const meaning = `${sourceName}’s ${role.label} ${role.action} ${targetName}’s ${area.area}. ${area.plainTip}`;
      return { planet: p.id, symbol: p.symbol, inkColor: p.inkColor, signName: p.signName, inHouse: h, meaning };
    });
}

function computeSynastryAspects(chartA: ChartData, chartB: ChartData, nameA: string, nameB: string): SynastryAspect[] {
  const pairs: Array<[string, string, string, 'teal' | 'brass' | 'vermilion']> = [
    ['Sun', 'Moon', `${nameA}’s core identity meets ${nameB}’s emotional side — a classic couple bond where ${nameA} encourages and ${nameB} nurtures.`, 'teal'],
    ['Moon', 'Sun', `${nameA}’s feelings naturally tune into ${nameB}’s confidence — ${nameA} feels emotionally connected while ${nameB} feels genuinely supported.`, 'teal'],
    ['Venus', 'Mars', `Direct romantic and physical spark between ${nameA}’s affectionate side and ${nameB}’s passionate drive.`, 'brass'],
    ['Mars', 'Venus', `Strong mutual attraction where ${nameA}’s energy wakes up ${nameB}’s warm romantic side.`, 'brass'],
    ['Moon', 'Moon', `Shared emotional wavelength — affects how quickly ${nameA} and ${nameB} feel calm, understood, and safe together.`, 'teal'],
    ['Venus', 'Venus', `Shows how well ${nameA} and ${nameB} match on love style, taste, affection, and comfort.`, 'teal'],
    ['Mercury', 'Mercury', `Shows how easily ${nameA} and ${nameB} talk, joke, and solve disagreements without misunderstandings.`, 'teal'],
    ['Jupiter', 'Venus', `Warm generosity and optimism — ${nameA} helps ${nameB} feel valued, hopeful, and emotionally safe.`, 'teal'],
    ['Venus', 'Jupiter', `Natural warmth and ease — ${nameA} softens ${nameB} while ${nameB} supports growth in love.`, 'teal'],
    ['Saturn', 'Moon', `${nameA} brings structure and realism to ${nameB}’s feelings — strong for long-term duty, though gentleness prevents feeling criticized.`, 'vermilion'],
    ['Saturn', 'Venus', `Tests loyalty, patience, and real commitment between ${nameA} and ${nameB} over time rather than rushing.`, 'vermilion'],
    ['Rahu', 'Moon', `${nameA}’s curiosity and intensity strongly pulls on ${nameB}’s feelings — attraction feels exciting and hard to ignore, though emotions can swing suddenly unless trust stays clear.`, 'vermilion'],
    ['Rahu', 'Venus', `Very magnetic, almost obsessive romantic pull from ${nameA} toward ${nameB} — exciting early on, best kept grounded in real actions.`, 'vermilion'],
  ];

  const aspectPlain: Record<SynastryAspect['aspect'], string> = {
    Conjunction: '0° blend — both energies mix directly together',
    Opposition: '180° opposite-side mirror — strong push–pull attraction',
    Trine: '120° easy angle — flows smoothly without effort',
    Square: '90° spark-plus-friction angle — hard to ignore, creates intense feelings and occasional clashes',
    Sextile: '60° friendly angle — easy teamwork and curiosity',
  };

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
          pair: `${nameA} ${idA} ${def.name} ${nameB} ${idB}`,
          aspect: def.name,
          angle: Math.round(diff * 10) / 10,
          orb: Math.round(orb * 10) / 10,
          tone,
          meaning: `${baseMeaning} In simple terms, a ${def.name} means ${aspectPlain[def.name]} (${orb.toFixed(1)}° from exact — tighter = stronger).`,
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

const SIGN_LOVE_ARCHETYPE: Record<number, {
  archetype: string;
  traits: string[];
  triggers: string[];
  dealbreakers: string[];
  meeting: string;
  settingCue: string;
}> = {
  0: {
    archetype: 'The Bold Initiator & Straight-Talker',
    traits: ['Confident, decisive, and self-directed', 'Energizing and adventurous rather than overly cautious', 'Direct about feelings without mind games'],
    triggers: ['Fearless humor and assertive eye contact', 'Someone who takes initiative on plans', 'Healthy vitality and competitive spirit'],
    dealbreakers: ['Passive-aggressive sulking or indecisiveness', 'Slow emotional evasiveness', 'Trying to dim their independence'],
    meeting: 'Sports/fitness environments, travel, spontaneous events, or bold first-move introductions.',
    settingCue: 'spontaneously challenges them to a friendly bet or confidently suggests turning a quick coffee into an evening adventure',
  },
  1: {
    archetype: 'The Grounded, Loyal Sensualist',
    traits: ['Calm, patient, and financially/emotionally steady', 'Values aesthetics, good food, and quiet luxury', 'Consistent across moods rather than chaotic'],
    triggers: ['Soothing voice, warm composure, and reliability', 'Following through on small promises', 'Thoughtful tactile gestures and good taste'],
    dealbreakers: ['Unpredictable mood swings or flaky punctuality', 'Reckless spending or rushed intimacy', 'Loud theatrical drama'],
    meeting: 'Dining spots, family circles, design/art spaces, banking/practical work, or long-time friend networks.',
    settingCue: 'remembers their exact favorite snack or tea order without being asked and shows up ten minutes early during a stressful week',
  },
  2: {
    archetype: 'The Witty Conversationalist & Mental Mirror',
    traits: ['Quick-minded, curious, and articulate', 'Playful, socially adaptable, and well-read', 'Treats partnership as an evolving dialogue'],
    triggers: ['Clever banter and sharp wordplay', 'Exchanging books, links, or late-night theories', 'Lightness that doesn’t feel clingy'],
    dealbreakers: ['Rigid stubbornness or refusing to hear nuance', 'Monotonous routines with zero curiosity', 'Heavy silent treatment'],
    meeting: 'Classes, writing/media/tech teams, workshops, cafes, short trips, or mutual chat groups.',
    settingCue: 'turns a boring commute or group chat into an effortless two-hour debate jumping from music to philosophy with sharp humor',
  },
  3: {
    archetype: 'The Protective, Emotionally Safe Caretaker',
    traits: ['Gentle, family-rooted, and deeply attentive', 'Reads unspoken feelings intuitively', 'Protective without being harsh or dismissive'],
    triggers: ['Soft warmth and remembering emotional milestones', 'Kindness toward family, pets, or strangers', 'Creating a cozy, unhurried atmosphere'],
    dealbreakers: ['Sarcasm that mocks vulnerability', 'Forgetting important personal feelings', 'Cold emotional detachment after conflict'],
    meeting: 'Family gatherings, home-cooked dinners, hospitality/healthcare/education circles, or close neighborhood ties.',
    settingCue: 'quietly checks whether they ate and got home safely during a rainy evening, then listens patiently without interrupting',
  },
  4: {
    archetype: 'The Radiant, Proud & Devoted Heart',
    traits: ['Warm-hearted, dignified, and proud of their partner', 'Generous with admiration and loyalty', 'Has personal presence, standards, and integrity'],
    triggers: ['Sincere public respect and visible affection', 'Creative confidence and warm generosity', 'Making them feel genuinely chosen and admired'],
    dealbreakers: ['Disrespect in front of others or stingy praise', 'Petty jealousy masked as indifference', 'Shifting loyalty or secret comparisons'],
    meeting: 'Leadership roles, creative/stage/cultural events, weddings, celebrations, or prestigious academic settings.',
    settingCue: 'praises their character genuinely in front of friends and backs their ambitious goal instead of downplaying it',
  },
  5: {
    archetype: 'The Competent, Thoughtful Problem-Solver',
    traits: ['Intelligent, neat, modest, and observant', 'Shows love through practical care and clarity', 'Dependable under daily life pressure'],
    triggers: ['Clean habits, punctuality, and articulate modesty', 'Noticing fine details others miss', 'Fixing a practical problem calmly instead of boasting'],
    dealbreakers: ['Sloppy dishonesty or broken commitments', 'Over-the-top ego without substance', 'Careless chaos in finances or routines'],
    meeting: 'Workplace, research/analytics/medical environments, libraries, service projects, or structured hobby clubs.',
    settingCue: 'organizes the logistics of a hectic exam or travel day quietly and notices a small detail they mentioned weeks earlier',
  },
  6: {
    archetype: 'The Graceful Diplomat & Equal Partner',
    traits: ['Fair-minded, refined, and socially poised', 'Seeks genuine balance and shared aesthetics', 'Prefers calm negotiation over shouting'],
    triggers: ['Polite charm, good grooming, and effortless grace', 'Listening to both sides fairly during conflict', 'Shared appreciation for music, art, or calm beauty'],
    dealbreakers: ['Crass hostility or one-sided selfishness', 'Ignoring partnership etiquette or public rudeness', 'Constant unresolved ugliness in arguments'],
    meeting: 'Art/design circles, law/consulting/diplomacy, weddings, balanced social mixers, or mutual-friend setups.',
    settingCue: 'de-escalates a tense moment calmly, remembers to ask what they prefer, and treats decisions as an equal two-person team',
  },
  7: {
    archetype: 'The Magnetic, Private & Ride-or-Die Soul',
    traits: ['Intense, deeply loyal, and unafraid of shadow truths', 'Keeps private matters sacred and guards trust', 'Emotionally resilient and perceptive'],
    triggers: ['Unflinching honesty and deep eye contact', 'Zero superficial small talk — real vulnerability', 'Fierce loyalty that stays through tough seasons'],
    dealbreakers: ['Half-truths, gossiping about private life, or betrayal', 'Fake charm or shallow flattery', 'Testing loyalty with jealousy games'],
    meeting: 'Research, finance/psychology/tech depth spaces, private circles, or transformative turning points in life.',
    settingCue: 'keeps a vulnerable secret completely confidential and responds to a difficult past story with steady respect instead of judgment',
  },
  8: {
    archetype: 'The Wise Explorer & Moral Optimist',
    traits: ['Honest, philosophical, and big-picture minded', 'Encourages growth, travel, and independent learning', 'Warm humor grounded in personal principles'],
    triggers: ['Open-hearted honesty and curiosity about the world', 'Deep conversations about purpose, dharma, or travel', 'A partner who laughs easily and refuses cynicism'],
    dealbreakers: ['Narrow-minded control or petty micromanagement', 'Hypocrisy or breaking ethical principles', 'Refusing to grow past old complaints'],
    meeting: 'Universities, travel, mentorship/spiritual spaces, conferences, or cross-cultural networks.',
    settingCue: 'spontaneously shares a candid insight about life purpose over a long walk and genuinely celebrates their freedom to grow',
  },
  9: {
    archetype: 'The Disciplined, Mature & Enduring Builder',
    traits: ['Serious about goals, patient, and responsible', 'Earns trust through years of consistency, not hype', 'Respects duty, craft, and traditional integrity'],
    triggers: ['Quiet competence and emotional composure', 'Long-term thinking and respect for elders/commitments', 'Standing firm during difficult work or family seasons'],
    dealbreakers: ['Immaturity, laziness, or mocking hard work', 'Short-term thrill-seeking with zero accountability', 'Breaking commitments under pressure'],
    meeting: 'Career/industry settings, structured projects, long-term family introductions, or mentorship hierarchies.',
    settingCue: 'follows through steadily on a difficult promise for months without asking for applause, proving partnership means real reliability',
  },
  10: {
    archetype: 'The Unconventional Friend & Independent Thinker',
    traits: ['Original, intellectually free, and future-oriented', 'Builds romance on genuine friendship first', 'Accepts quirks without forcing conformity'],
    triggers: ['Authentic weirdness paired with sharp intellect', 'Unconditional respect for personal space and friends', 'Shared ideals around community, science, or progress'],
    dealbreakers: ['Possessive hovering or rigid outdated expectations', 'Demanding constant reassurance every hour', 'Anti-intellectual dismissal of new ideas'],
    meeting: 'Tech/science communities, large friend groups, online forums, activism/innovation spaces, or clubs.',
    settingCue: 'laughs at an eccentric idea no one else got, backs their independence without sulking, and treats them like a true best friend first',
  },
  11: {
    archetype: 'The Intuitive, Gentle & Soulful Dreamer',
    traits: ['Compassionate, imaginative, and spiritually tuned', 'Forgiving, soft-spoken, and deeply devoted', 'Sees beauty, music, and emotional poetry in ordinary life'],
    triggers: ['Tender sincerity, music, silence, and emotional depth', 'Patience with sensitive moods without rushing logic', 'Quiet selfless kindness nobody else sees'],
    dealbreakers: ['Cruel bluntness, mocking sensitivity, or cold materialism', 'Harsh criticism of creative or spiritual leanings', 'Leaving emotional wounds brushed aside'],
    meeting: 'Creative/musical spaces, retreats, healing/volunteering circles, quiet cafés, near water, or serendipitous timing.',
    settingCue: 'sits peacefully beside them listening to music after a draining day, offering calm presence rather than rushed advice',
  },
};

const HOUSE_MEETING_HINT: Record<number, string> = {
  1: 'self-initiated introductions or mutual personal chemistry',
  2: 'family gatherings, financial/work circles, or shared dining',
  3: 'classes, writing/messaging communities, siblings, or short trips',
  4: 'home-town roots, college, maternal family, or property/domestic circles',
  5: 'hobbies, romance/dating spaces, creative events, or campus life',
  6: 'workplace, daily routines, health/fitness, or problem-solving teams',
  7: 'direct partnership introductions, public venues, or business networks',
  8: 'private circles, research/finance/psychology fields, or sudden life shifts',
  9: 'higher education, long-distance travel, mentors, or spiritual spaces',
  10: 'career, leadership duties, industry conferences, or public status',
  11: 'friend groups, alumni/online networks, clubs, or large social events',
  12: 'foreign locations, distant cities, retreats, hospitals, or quiet private settings',
};

function deriveLoveInterest(chart: ChartData, label: string): LoveInterestProfile {
  const j = computeJaiminiProfile(chart);
  const dk = j.karakas.find((k) => k.code === 'DK')!.planet;
  const h7SignIdx = (chart.ascendant.signIdx + 6) % 12;
  const h7Sign = SIGNS[h7SignIdx];
  const h7Lord = chart.planets.find((p) => p.id === h7Sign.lord)!;
  const h7Occupants = chart.planets.filter((p) => p.group === 'Navagraha' && p.house === 7);
  const h5SignIdx = (chart.ascendant.signIdx + 4) % 12;
  const h5Sign = SIGNS[h5SignIdx];
  const h5Lord = chart.planets.find((p) => p.id === h5Sign.lord)!;
  const venus = chart.planets.find((p) => p.id === 'Venus')!;
  const mars = chart.planets.find((p) => p.id === 'Mars')!;
  const moon = chart.planets.find((p) => p.id === 'Moon')!;
  const d9Def = VARGA_LIST.find((v) => v.key === 'D9')!;
  const d9 = buildVargaChart(chart, d9Def);
  const d9Ve = d9.planets.find((p) => p.id === 'Venus')!;
  const d9H7Sign = SIGNS[(d9.ascSign + 6) % 12];

  const arch = SIGN_LOVE_ARCHETYPE[h7SignIdx];
  const veArch = SIGN_LOVE_ARCHETYPE[venus.signIdx];
  const dkArch = SIGN_LOVE_ARCHETYPE[dk.signIdx];
  const veElem = SIGNS[venus.signIdx].element;
  const moElem = SIGNS[moon.signIdx].element;
  const maElem = SIGNS[mars.signIdx].element;
  const h5Elem = SIGNS[h5SignIdx].element;

  const extraOccTrait = h7Occupants.length > 0
    ? `${h7Occupants.map((o) => `${o.id} in H7 adds ${o.id === 'Saturn' ? 'maturity/age-gap/serious pacing' : o.id === 'Jupiter' ? 'wisdom, ethics & teacher-like warmth' : o.id === 'Rahu' ? 'unconventional or cross-cultural fascination' : o.id === 'Ketu' ? 'spiritual selectivity & need for quiet space' : o.id === 'Mars' ? 'passionate energy & fiery debates' : o.id === 'Venus' ? 'grace, beauty & affectionate charm' : o.id === 'Mercury' ? 'youthful wit & intellectual play' : o.id === 'Sun' ? 'strong pride, authority & visibility' : 'deep emotional responsiveness'}`).join('; ')}`
    : null;

  const howTheyFall =
    h5Elem === 'Fire' || maElem === 'Fire'
      ? `Sparks ignite quickly when energy feels electric (5th ${h5Sign.name}, Mars ${mars.signName}${mars.isRetrograde ? ' R' : ''}). Yet ${venus.signName} Venus decides whether infatuation turns into trust.`
      : h5Elem === 'Water' || moElem === 'Water'
        ? `Falls privately and deeply — often noticing small emotional signals long before confessing (${moon.signName} Moon, 5th ${h5Sign.name}). Once attached, loyalty runs deep.`
        : h5Elem === 'Air' || veElem === 'Air'
          ? `Falls through mind-first chemistry: lively debate, humor, and feeling intellectually understood (5th ${h5Sign.name}, Venus ${venus.signName}) precede physical/emotional surrender.`
          : `Falls steadily and observably — testing reliability, consistency, and shared values over time (5th ${h5Sign.name}, Venus ${venus.signName}) before letting the guard fully drop.`;

  const howTheyShowLove =
    veElem === 'Water' ? `Through undivided emotional presence, protective loyalty, subtle intuition, and quiet reassurance (Venus in ${venus.signName}, ${venus.dignity}).`
      : veElem === 'Earth' ? `Through reliable follow-through, practical help, thoughtful tangible gifts, and calm steadiness (Venus in ${venus.signName}, ${venus.dignity}).`
        : veElem === 'Fire' ? `Through visible warmth, enthusiastic effort, playful boldness, and proud open affection (Venus in ${venus.signName}, ${venus.dignity}).`
          : `Through attentive conversation, curiosity, creative ideas, witty flirting, and respecting autonomy (Venus in ${venus.signName}, ${venus.dignity}).`;

  const dealbreakers = [
    ...arch.dealbreakers.slice(0, 2),
    moElem === 'Water'
      ? `Emotional dismissal or harsh mockery of sensitive moods (${moon.signName} Moon).`
      : moElem === 'Earth'
        ? `Repeatedly broken promises or erratic instability (${moon.signName} Moon).`
        : moElem === 'Air'
          ? `Controlling jealousy or shutting down open conversation (${moon.signName} Moon).`
          : `Passive indifference or disrespecting self-respect (${moon.signName} Moon).`,
  ];

  const immediateTriggers = [
    arch.triggers[0],
    veArch.triggers[1],
    dk.id !== h7Sign.lord ? `Subtle ${dk.id}-like quality (${dk.signName} Darakaraka): ${dkArch.triggers[0].toLowerCase()}.` : dkArch.triggers[2],
  ];

  const partnerTraits = [
    ...arch.traits,
    `Romance flavor from Venus in ${venus.signName}: drawn toward ${veArch.traits[0].toLowerCase()}.`,
    ...(extraOccTrait ? [extraOccTrait] : []),
  ];

  const likelyMeetingContext =
    `Primary 7th-house channel: ${arch.meeting} ` +
    `7th lord ${h7Lord.id} sits in H${h7Lord.house} (${h7Lord.signName}), adding ${HOUSE_MEETING_HINT[h7Lord.house]}. ` +
    `Upapada Lagna (UL) in ${j.upapadaLagna.signName} (H${j.upapadaLagna.houseFromLagna}) reinforces ${HOUSE_MEETING_HINT[j.upapadaLagna.houseFromLagna]}.`;

  const d9Layer =
    `In Navamsha (D9 — long-term marriage reality), Lagna shifts to ${d9.ascSignName}, 7th becomes ${d9H7Sign.name}, and Venus lands in ${d9Ve.vSignName}. ` +
    `After initial attraction fades, ${label} increasingly values ${SIGN_LOVE_ARCHETYPE[(d9.ascSign + 6) % 12].traits[0].toLowerCase()} and ${SIGN_LOVE_ARCHETYPE[d9Ve.vSignIdx].triggers[0].toLowerCase()}.`;

  const exampleScenario =
    `Because ${label} has ${h7Sign.name} on the 7th cusp, Venus in ${venus.signName} (H${venus.house}), and Moon in ${moon.signName} (${moon.nakshatra}), they feel an instant click when someone ${arch.settingCue}. ` +
    `What turns that spark into lasting devotion is when their partner also reflects 5th-lord ${h5Lord.id} (${h5Lord.signName}) ease and avoids triggering ${dealbreakers[2].toLowerCase()}`;

  return {
    who: label,
    archetype: arch.archetype,
    partnerTraits,
    immediateTriggers,
    dealbreakers,
    howTheyFall,
    howTheyShowLove,
    likelyMeetingContext,
    chartBasis: `D1 7th: ${h7Sign.name} (Lord ${h7Lord.id} in H${h7Lord.house}) · 5th: ${h5Sign.name} (Lord ${h5Lord.id} in H${h5Lord.house}) · Venus: ${venus.signName} ${venus.dms} (H${venus.house}${venus.isRetrograde ? ' R' : ''}) · Mars: ${mars.signName}${mars.isRetrograde ? ' R' : ''} · Moon: ${moon.signName} · DK: ${dk.id} (${dk.signName}) · UL: ${j.upapadaLagna.signName} (H${j.upapadaLagna.houseFromLagna})`,
    d9Layer,
    exampleScenario,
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

function findLoveTimingWindows(chartA: ChartData, chartB: ChartData, nameA: string, nameB: string): TimingWindow[] {
  const nowMs = Date.now();
  const windows: TimingWindow[] = [];
  const jA = computeJaiminiProfile(chartA);
  const jB = computeJaiminiProfile(chartB);

  const dkObjA = jA.karakas.find((k) => k.code === 'DK')!.planet;
  const dkObjB = jB.karakas.find((k) => k.code === 'DK')!.planet;
  const h7SignA = (chartA.ascendant.signIdx + 6) % 12;
  const h7SignB = (chartB.ascendant.signIdx + 6) % 12;
  const h7LordA = SIGNS[h7SignA].lord;
  const h7LordB = SIGNS[h7SignB].lord;
  const h5LordA = SIGNS[(chartA.ascendant.signIdx + 4) % 12].lord;
  const h5LordB = SIGNS[(chartB.ascendant.signIdx + 4) % 12].lord;

  const describeSigns = (signIdx: number, h7: number, ul: number, dkS: number) => {
    const tags: string[] = [];
    if (signIdx === h7) tags.push('7th Marriage House');
    if (signIdx === ul) tags.push('Upapada Lagna (Marriage Point)');
    if (signIdx === dkS) tags.push('Spouse Planet (DK) sign');
    return tags;
  };

  const keySignsA = new Set([h7SignA, jA.upapadaLagna.signIdx, dkObjA.signIdx]);
  const keySignsB = new Set([h7SignB, jB.upapadaLagna.signIdx, dkObjB.signIdx]);

  const loveLordsA = new Set(['Venus', dkObjA.id, h7LordA, h5LordA]);
  const loveLordsB = new Set(['Venus', dkObjB.id, h7LordB, h5LordB]);

  const endHorizon = nowMs + 5 * 365.25 * 86400000;
  for (const [label, ch, lords, dk, h7L, h5L] of [
    [nameA, chartA, loveLordsA, dkObjA.id, h7LordA, h5LordA],
    [nameB, chartB, loveLordsB, dkObjB.id, h7LordB, h5LordB],
  ] as const) {
    for (const md of ch.dasha.periods) {
      for (const ad of md.antardashas) {
        if (ad.end.getTime() < nowMs || ad.start.getTime() > endHorizon) continue;
        if (lords.has(ad.lord)) {
          const roles: string[] = [];
          if (ad.lord === dk) roles.push('Spouse Planet (DK)');
          if (ad.lord === 'Venus') roles.push('love planet (Venus)');
          if (ad.lord === h7L) roles.push('7th marriage-house ruler');
          if (ad.lord === h5L) roles.push('5th romance-house ruler');
          const strong = ad.lord === 'Venus' || ad.lord === dk;
          windows.push({
            period: `${label} · ${md.lord}–${ad.lord} Period`,
            start: ad.start,
            end: ad.end,
            trigger: `Turns on ${label}’s ${roles.join(' + ')}.`,
            simpleMeaning: strong
              ? `A personal chapter where ${label} naturally thinks more about love, connection, or real commitment.`
              : `Opens doors for dating, getting closer, or clarifying relationship plans for ${label}.`,
            strength: strong ? 'high' : 'medium',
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
        const hitA = keySignsA.has(s);
        const hitB = keySignsB.has(s);
        const who = hitA && hitB ? `BOTH (${nameA} & ${nameB})` : hitA ? nameA : nameB;
        const last = windows.find((w) => w.period.includes(`Double Transit in ${SIGNS[s].name}`) && w.period.startsWith(who) && Math.abs(w.end.getTime() - t) < 60 * 86400000);
        if (last) last.end = new Date(t + stepMs);
        else {
          const whatHit: string[] = [];
          if (hitA) whatHit.push(`${nameA}’s ${describeSigns(s, h7SignA, jA.upapadaLagna.signIdx, dkObjA.signIdx).join(' & ')}`);
          if (hitB) whatHit.push(`${nameB}’s ${describeSigns(s, h7SignB, jB.upapadaLagna.signIdx, dkObjB.signIdx).join(' & ')}`);
          windows.push({
            period: `${who} · Double Transit in ${SIGNS[s].name}`,
            start: d,
            end: new Date(t + stepMs),
            trigger: `Both Saturn (commitment) and Jupiter (growth) point directly at ${whatHit.join(' AND ')}.`,
            simpleMeaning: hitA && hitB
              ? `Strong shared timing — both charts light up in the same window, good for serious talks, introductions, or taking a big step together.`
              : `A classic trigger window when real-life steps around commitment, marriage talks, or meeting someone serious become more likely.`,
            strength: hitA && hitB ? 'high' : 'medium',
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
  genderB: 'male' | 'female' | 'other',
  nameA = 'Candidate A',
  nameB = 'Candidate B'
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
  const ulAMatches = [
    ...(jA.upapadaLagna.signIdx === chartB.ascendant.signIdx ? [`${nameB}’s Rising sign (Lagna)`] : []),
    ...(jA.upapadaLagna.signIdx === mB.signIdx ? [`${nameB}’s Moon sign`] : []),
  ];
  if (ulAMatches.length > 0) {
    crossLinks.push(`${nameA}’s Upapada Lagna (${jA.upapadaLagna.signName}) lands right on ${ulAMatches.join(' and ')} — in simple terms, ${nameB} matches the kind of marriage setting and bond ${nameA}’s chart points toward.`);
  }
  const ulBMatches = [
    ...(jB.upapadaLagna.signIdx === chartA.ascendant.signIdx ? [`${nameA}’s Rising sign (Lagna)`] : []),
    ...(jB.upapadaLagna.signIdx === mA.signIdx ? [`${nameA}’s Moon sign`] : []),
  ];
  if (ulBMatches.length > 0) {
    crossLinks.push(`${nameB}’s Upapada Lagna (${jB.upapadaLagna.signName}) lands right on ${ulBMatches.join(' and ')} — in simple terms, ${nameA} matches the kind of marriage setting and bond ${nameB}’s chart points toward.`);
  }
  const dkAMatches = [
    ...(dkA.signIdx === mB.signIdx ? [`${nameB}’s Moon (${mB.signName})`] : []),
    ...(dkA.signIdx === chartB.ascendant.signIdx ? [`${nameB}’s Rising sign (${chartB.ascendant.signName})`] : []),
    ...(dkA.signIdx === vB.signIdx ? [`${nameB}’s Venus (${vB.signName})`] : []),
  ];
  if (dkAMatches.length > 0) {
    crossLinks.push(`${nameA}’s Spouse Planet / Darakaraka (${dkA.id} in ${dkA.signName}) lines up directly with ${dkAMatches.join(' and ')}. Simply put: ${nameB} naturally feels like what ${nameA} pictures in a real partner.`);
  }
  const dkBMatches = [
    ...(dkB.signIdx === mA.signIdx ? [`${nameA}’s Moon (${mA.signName})`] : []),
    ...(dkB.signIdx === chartA.ascendant.signIdx ? [`${nameA}’s Rising sign (${chartA.ascendant.signName})`] : []),
    ...(dkB.signIdx === vA.signIdx ? [`${nameA}’s Venus (${vA.signName})`] : []),
  ];
  if (dkBMatches.length > 0) {
    crossLinks.push(`${nameB}’s Spouse Planet / Darakaraka (${dkB.id} in ${dkB.signName}) lines up directly with ${dkBMatches.join(' and ')}. Simply put: ${nameA} naturally feels like what ${nameB} pictures in a real partner.`);
  }
  if (akA.signIdx === dkB.signIdx) {
    crossLinks.push(`Deep soul-to-spouse match: ${nameA}’s main life-lesson planet (${akA.id} in ${akA.signName}) sits in the same sign as ${nameB}’s Spouse Planet (${dkB.id}) — a rare classical sign that both teach each other major life growth.`);
  }
  if (akB.signIdx === dkA.signIdx) {
    crossLinks.push(`Deep soul-to-spouse match: ${nameB}’s main life-lesson planet (${akB.id} in ${akB.signName}) sits in the same sign as ${nameA}’s Spouse Planet (${dkA.id}) — a rare classical sign that both teach each other major life growth.`);
  }
  if (crossLinks.length === 0) crossLinks.push(`No direct same-sign Jaimini overlaps between ${nameA} and ${nameB}; check the D9 Navamsha marriage chart and 5th/7th house comparisons instead.`);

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
  const synastryAspects = computeSynastryAspects(chartA, chartB, nameA, nameB);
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
    bInAHouses: computeHouseOverlays(chartB, chartA, nameB, nameA),
    aInBHouses: computeHouseOverlays(chartA, chartB, nameA, nameB),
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
    loveInterestA: deriveLoveInterest(chartA, nameA),
    loveInterestB: deriveLoveInterest(chartB, nameB),
    malePlaybook: buildPlaybook(femaleChart, 'Male partner'),
    femalePlaybook: buildPlaybook(maleChart, 'Female partner'),
    timingWindows: findLoveTimingWindows(chartA, chartB, nameA, nameB),
    notInterestedPlan: {
      likelyReasons,
      practicalSteps,
      remediesForClarity,
      whenToMoveOn: totalScore < 18 ? `With ${totalScore}/36 and repeated disinterest, stepping back preserves dignity for both sides and opens room for a stronger mutual window.` : 'If disinterest persists after one honest low-pressure conversation and space, accept it cleanly and focus forward.',
    },
  };
}
