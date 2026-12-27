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
  cause: string;
  effect: string;
  scenario: string;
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
  cause: string;
  effect: string;
  scenario: string;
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
  cause: string;
  effect: string;
  scenario: string;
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
  cause: string;
  effect: string;
  scenario: string;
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
  Uranus: 'sudden breakthroughs, originality, independence, and disruption',
  Neptune: 'idealism, empathy, imagination, dreams, and soft boundaries',
  Pluto: 'deep power shifts, intensity, shadow healing, and transformation',
};

const PLANET_VERB: Record<string, { project: string; feel: string; topic: string }> = {
  Sun: { project: 'expects respect, clarity, and leadership around', feel: 'feels either honored or overshadowed in', topic: 'decisions and pride' },
  Moon: { project: 'shares emotional mood, comfort needs, and vulnerability around', feel: 'feels deeply nurtured or emotionally reactive in', topic: 'feelings and reassurance' },
  Mars: { project: 'brings urgency, drive, and directness into', feel: 'feels energized, pursued, or provoked in', topic: 'conflicts and action plans' },
  Mercury: { project: 'talks through, analyzes, and debates', feel: 'feels mentally stimulated or over-scrutinized in', topic: 'everyday conversations' },
  Jupiter: { project: 'offers mentorship, optimism, and generosity toward', feel: 'feels expanded, forgiven, or occasionally lectured in', topic: 'long-term goals and ethics' },
  Venus: { project: 'brings warmth, affection, harmony, and beauty into', feel: 'feels desired, appreciated, or softened in', topic: 'romance and shared pleasure' },
  Saturn: { project: 'introduces patience, duty, structure, and reality-checks to', feel: 'feels grounded, committed, or heavy/tested in', topic: 'responsibilities and timing' },
  Rahu: { project: 'amplifies fascination, curiosity, and craving around', feel: 'feels pulled intensely or slightly restless in', topic: 'ambition and novelty' },
  Ketu: { project: 'brings quiet detachment, instinct, and spiritual honesty to', feel: 'feels mysteriously understood or occasionally distanced in', topic: 'solitude and closure' },
  Uranus: { project: 'sparks unexpected shifts and independence inside', feel: 'feels surprised or freed from routine in', topic: 'personal freedom and change' },
  Neptune: { project: 'adds idealism, empathy, and dreamy softness to', feel: 'feels poetically connected or unclear about boundaries in', topic: 'trust and expectations' },
  Pluto: { project: 'triggers intense honesty and root-level change in', feel: 'feels deeply transformed or guarded around control in', topic: 'vulnerability and power' },
};

const VARGA_SCENARIOS: Record<string, { harm: string; tense: string; mag: string }> = {
  D1: {
    harm: 'Moving into a shared daily schedule feels surprisingly natural: morning habits, priorities, and body language sync quickly.',
    tense: 'One prefers immediate action on an errand or plan while the other wants more time, requiring clear verbal coordination.',
    mag: 'When both walk into a room together, mutual pull and awareness of each other’s mood are immediately noticeable.',
  },
  D2: {
    harm: 'Planning monthly savings, investing, or splitting household bills clicks smoothly with little ego friction.',
    tense: 'One prioritizes saving security while the other values spending on comfort or experiences — set clear budget buckets.',
    mag: 'Major financial milestones trigger shared focus where one partner’s earning drive directly reshapes the other’s mindset.',
  },
  D3: {
    harm: 'A spontaneous weekend road trip, tackling a tough project, or coordinating with siblings flows effortlessly.',
    tense: 'Under time pressure, messaging tone can sound abrupt; confirm plans in short, calm bullet points.',
    mag: 'One partner’s courage actively motivates the other to take bold steps they would hesitate to try alone.',
  },
  D4: {
    harm: 'Picking a home layout, managing furniture, or handling property paperwork creates genuine domestic calm.',
    tense: 'Disagreements flare over living arrangements, cleanliness, or where to settle long-term — negotiate comfort zones early.',
    mag: 'Both feel a powerful gravitational link around home, roots, and mother/family warmth.',
  },
  D5: {
    harm: 'Supporting each other’s creative passions, mentoring, or public reputation feels uplifting and generous.',
    tense: 'Subtle competition over recognition or creative credit can surface; celebrate each other’s wins explicitly.',
    mag: 'Their combined presence stands out visibly in academic, leadership, or social recognition settings.',
  },
  D6: {
    harm: 'Handling illness, work deadlines, or household chores becomes practical teamwork without blame.',
    tense: 'Small health fatigue or unpaid errands quickly irritate both — separate stress from personal criticism.',
    mag: 'Facing a tough obstacle or rival together locks them into protective alliance.',
  },
  D7: {
    harm: 'Approaches to parenting, raising joy, and nurturing playful creativity align smoothly.',
    tense: 'Views on discipline vs freedom for children or future family timing differ; talk expectations early.',
    mag: 'Shared creative projects and family-building decisions feel deeply karmic and central.',
  },
  D8: {
    harm: 'Talking through awkward secrets, shared taxes/loans, or unexpected crises builds real trust.',
    tense: 'Hidden worries or unspoken financial expectations linger until brought gently into the open.',
    mag: 'A tough life turning point forces radical honesty and transforms how deeply they bond.',
  },
  D9: {
    harm: 'Years into commitment, core dharma, emotional forgiveness, and shared meaning deepen steadily.',
    tense: 'Early chemistry holds, yet after the honeymoon phase differing definitions of duty need patient recalibration.',
    mag: 'Their marriage feels unmistakably fated — each mirrors the exact growth lesson the other’s soul needs.',
  },
  D10: {
    harm: 'One naturally backs the other’s career pivot, late work nights, and long-term professional stature.',
    tense: 'Work hours and ambition timelines tug against shared home time; schedule protected couple evenings.',
    mag: 'Public achievement by one immediately elevates or challenges the other’s life path.',
  },
  D11: {
    harm: 'Blending friend circles, networking, and long-term income goals turns into a real force multiplier.',
    tense: 'Preferred social circles or how much time goes to friends vs couple time need light boundaries.',
    mag: 'Introducing each other to key friends or groups unexpectedly opens doors for both.',
  },
  D12: {
    harm: 'Respecting both sets of parents, family rituals, and inherited traditions happens gracefully.',
    tense: 'Unspoken expectations from parents or extended family pull at couple privacy; draw united gentle boundaries.',
    mag: 'Both carry deeply similar ancestral lessons, making family dynamics instantly familiar.',
  },
  D16: {
    harm: 'Choosing cars, holidays, music, and everyday luxuries matches easily with genuine delight.',
    tense: 'One wants minimal practical comfort while the other seeks aesthetic upgrades — compromise per category.',
    mag: 'Physical comfort and sensory environment strongly shape how safe and loving both feel together.',
  },
  D20: {
    harm: 'Quiet meditation, temple visits, music, or spiritual ethics bring immediate shared peace.',
    tense: 'One leans structured/traditional while the other stays intuitive/skeptical — respect independent inner paths.',
    mag: 'Shared devotion or deep philosophical dialogue creates rare stillness between them.',
  },
  D24: {
    harm: 'Studying together, sharing books, or mentoring each other intellectually sparks easy mutual admiration.',
    tense: 'Different learning speeds or debate styles cause impatience during problem-solving.',
    mag: 'Each challenges the other to upgrade their worldview, degree, or technical mastery.',
  },
  D27: {
    harm: 'Under physical exhaustion or pressure, stamina and emotional resilience reinforce one another.',
    tense: 'One recovers through activity while the other needs quiet sleep — avoid judging recharge styles.',
    mag: 'Each clearly senses when the other’s energy tank is running low.',
  },
  D30: {
    harm: 'Spotting red flags, handling setbacks, or repairing bad moods stays constructive and protective.',
    tense: 'During tough weeks, stubborn habits or defensive reactions escalate unless paused for 20 minutes.',
    mag: 'Friction acts as a sharp mirror exposing hidden triggers so both can grow past them.',
  },
  D40: {
    harm: 'Warm family hospitality, emotional gentleness, and blessings from the maternal side flow easily.',
    tense: 'Inherited emotional anxieties occasionally resurface around holidays or big decisions.',
    mag: 'Subtle nurturing gestures carry unmistakable emotional weight for both.',
  },
  D45: {
    harm: 'Shared moral compass, character integrity, and respect for fairness align instinctively.',
    tense: 'Different upbringing standards on authority or etiquette create occasional friction.',
    mag: 'Mutual ethical accountability strengthens respect across decades.',
  },
  D60: {
    harm: 'Even on first meeting, small habits feel strangely familiar — trust settles faster than expected.',
    tense: 'Subconscious past-pattern triggers can cause overreactions out of proportion to tiny comments.',
    mag: 'Unexplainable recognition pulls them back to core themes of growth, closure, and devotion.',
  },
  MOON: {
    harm: 'Emotional rhythms click effortlessly — laughing at the same cues and feeling safe opening up.',
    tense: 'One processes feelings immediately out loud while the other withdraws to digest quietly.',
    mag: 'Emotional moods bounce cleanly back and forth between them like a tuned mirror.',
  },
  SUN: {
    harm: 'Core ego, pride, and leadership direction pull toward the same horizon with mutual honor.',
    tense: 'Both can dig in on pride simultaneously during big choices — define clear decision ownership.',
    mag: 'Visibility, authority, and personal ambition lock them directly into each other’s identity.',
  },
};

const HOUSE_SCENARIO_PAIR: Record<number, { align: string; differ: string }> = {
  1: { align: 'Stepping into social rooms together feels cohesive — body language and pacing mirror cleanly.', differ: 'One wants to lead the room immediately while the other observes quietly first; appreciate both instincts.' },
  2: { align: 'Family meals, polite tone during disagreements, and saving goals feel naturally unified.', differ: 'One speaks bluntly under stress while the other values soft phrasing, or saving vs spending priorities diverge.' },
  3: { align: 'Daily texting, playful teasing, and handling short errands flow without overthinking.', differ: 'One texts constantly to feel connected while the other replies in batches after work — set light expectations.' },
  4: { align: 'Home atmosphere, rest habits, and comfort preferences feel peacefully matched.', differ: 'One needs lively company at home while the other craves quiet solitude to recharge after long days.' },
  5: { align: 'Date nights, shared humor, and romantic gestures spark genuine mutual delight.', differ: 'One expresses romance grandly while the other prefers subtle private effort — speak the other’s cue.' },
  6: { align: 'Chores, fitness routines, and handling daily bills turn into smooth teamwork.', differ: 'Differences in tidiness or punctual habit standards spark petty nitpicking if not divided cleanly.' },
  7: { align: 'Definitions of commitment, loyalty, and public partnership align cleanly.', differ: 'One expects rapid explicit commitment while the other verifies trust slowly over lived situations.' },
  8: { align: 'Deep vulnerability, shared assets, and handling crises build rare emotional resilience.', differ: 'Private financial details or guarded insecurities trigger tension unless addressed calmly without secrecy.' },
  9: { align: 'Long trips, ethics, mentors, and life beliefs reinforce each other effortlessly.', differ: 'Divergent beliefs on traditions, higher study, or relocation require respectful curiosity rather than debate.' },
  10: { align: 'Supporting each other’s career goals and public reputation feels natural and proud.', differ: 'Demanding work hours or status priorities compete with home time — block non-negotiable couple windows.' },
  11: { align: 'Friend groups overlap warmly and long-term income dreams feel achievable together.', differ: 'Time spent with friends vs one-on-one time or social energy levels require fair balance.' },
  12: { align: 'Privacy, restorative sleep, intimacy, and quiet retreats rejuvenate both deeply.', differ: 'Sleep schedules, spending on travel/charities, or solitude thresholds differ — protect personal quiet corners.' },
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

function buildPairScenario(
  nameA: string,
  pA: string,
  nameB: string,
  pB: string,
  nature: CrossMatrixEntry['nature'],
  aspectName: string
): string {
  const va = PLANET_VERB[pA];
  const vb = PLANET_VERB[pB];
  if (nature === 'Harmonious') {
    return `During a week involving ${va.topic}, ${nameA} naturally supports ${nameB}’s ${vb.topic} without forcing it — making everyday cooperation feel easy.`;
  }
  if (nature === 'Magnetic') {
    return `Whenever ${va.topic} comes up (especially under this ${aspectName.toLowerCase()} mirror), ${nameA} immediately notices ${nameB}’s ${pB} reaction and cannot stay indifferent.`;
  }
  if (nature === 'Challenging') {
    return `Suppose plans shift unexpectedly around ${va.topic}: ${nameA} reacts through ${pA} instincts while ${nameB} defends ${vb.topic} through ${pB}, creating a momentary tug-of-war unless both pause and explain intent.`;
  }
  return `In routine decisions around ${va.topic}, ${nameA}’s ${pA} and ${nameB}’s ${pB} run on independent rhythms — neither pushes hard, so explicit check-ins keep priorities aligned.`;
}

function buildOverlayScenario(
  whoSrc: string,
  planetId: string,
  whoTgt: string,
  house: number
): string {
  const v = PLANET_VERB[planetId] || { project: 'focuses energy on', feel: 'notices shifts in', topic: 'shared priorities' };
  const map: Record<number, string> = {
    1: `When they enter a room or start a new chapter, ${whoSrc}’s ${planetId} style directly colors how confident and seen ${whoTgt} feels.`,
    2: `During family dinners or budgeting conversations, ${whoSrc} brings ${v.topic} directly into ${whoTgt}’s tone of speech and sense of financial safety.`,
    3: `In daily texts, banter, or quick trips, ${whoSrc} sparks ${v.topic} that pushes ${whoTgt} to communicate differently.`,
    4: `At home after a draining day, ${whoSrc}’s ${planetId} energy directly shapes whether ${whoTgt} feels emotionally settled or stirred up.`,
    5: `On dates or while chasing a creative passion, ${whoSrc} lights up ${whoTgt}’s playful romantic side through ${v.topic}.`,
    6: `Handling chores, deadlines, or minor health routines, ${whoTgt} closely experiences ${whoSrc}’s habits around ${v.topic}.`,
    7: `Whenever commitment, expectations, or public plans come up, ${whoSrc} acts as an unmistakable mirror for ${whoTgt}’s marriage ideals via ${v.topic}.`,
    8: `In vulnerable late-night conversations or shared money/crisis moments, ${whoSrc}’s ${planetId} pull draws out ${whoTgt}’s deepest trust issues.`,
    9: `Planning long trips or debating ethics/future studies, ${whoSrc} expands or tests ${whoTgt}’s worldview through ${v.topic}.`,
    10: `When ${whoTgt} faces a big career choice or public milestone, ${whoSrc} visibly shapes their direction via ${v.topic}.`,
    11: `Inside friend groups or while mapping 5-year dreams, ${whoSrc}’s ${planetId} influence pushes ${whoTgt}’s social and financial ambitions.`,
    12: `In quiet solitude, rest, travel far away, or private intimacy, ${whoTgt} quietly absorbs ${whoSrc}’s ${planetId} emotional undercurrent.`,
  };
  return map[house];
}

function buildKootaScenario(
  k: MatchReport['kootas'][number],
  nameA: string,
  nameB: string
): { cause: string; effect: string; scenario: string } {
  const pct = Math.round((k.score / k.max) * 100);
  const strong = pct >= 70;
  const mid = pct >= 40 && pct < 70;
  const cause = `Because ${nameA}’s ${k.name} factor is ${k.aVal} and ${nameB}’s is ${k.bVal}, classical Ashtakoota assigns ${k.score} / ${k.max} points (${pct}%).`;

  const byName: Record<string, { eff: string; sc: string }> = {
    Varna: {
      eff: strong
        ? `${nameA} and ${nameB} respect each other’s ego and leadership instincts without subtle status friction.`
        : `Ego pacing or expectations around who leads/concedes can feel slightly uneven between ${nameA} and ${nameB}.`,
      sc: strong
        ? `When debating a career or family decision, neither feels talked down to — both take advice cleanly.`
        : `If one casually gives advice in front of family, the other may feel underestimated unless phrased respectfully.`,
    },
    Vashya: {
      eff: strong
        ? `${nameA} and ${nameB} exert an effortless natural pull and willingly adapt to keep each other happy.`
        : `Neither automatically bends to the other’s magnetic sway — influence must be earned through mutual respect.`,
      sc: strong
        ? `A simple smile or calm request easily diffuses small resistance over dinner or weekend plans.`
        : `When deciding between two plans, neither gives in blindly; clear fair turn-taking works far better than persuasion.`,
    },
    Tara: {
      eff: strong
        ? `Life timing and personal luck cycles line up constructively, letting ${nameA} and ${nameB} reinforce each other’s milestones.`
        : mid
          ? `Luck rhythms overlap unevenly — some phases boost both, while others ask extra patience from one partner.`
          : `Personal stress cycles can land awkwardly at the same moment, demanding deliberate pacing before big leaps.`,
      sc: strong
        ? `One partner’s supportive encouragement arrives right when the other steps into an exam, promotion, or move.`
        : `During a hectic month, one gets tired right as the other wants progress — slowing decisions by a week avoids blame.`,
    },
    Yoni: {
      eff: strong
        ? `Physical closeness, instinctive warmth, and affection pacing click comfortably between ${nameA} and ${nameB}.`
        : mid
          ? `Instinctive comfort is workable, though physical/affection pace benefits from clear verbal signals.`
          : `Raw instinctive reactions differ sharply (${k.aVal} vs ${k.bVal}) — rushing closeness without trust can feel jarring.`,
      sc: strong
        ? `Simple hugs, eye contact, and shared comfort feel natural without awkward hesitation.`
        : `After a stressful day, one craves immediate closeness while the other needs 30 minutes of quiet space first.`,
    },
    'Graha Maitri': {
      eff: strong
        ? `Mental friendship is high — ${nameA}’s and ${nameB}’s Moon lords naturally understand each other’s logic and humor.`
        : mid
          ? `Thinking styles differ mildly; patient curiosity bridges gaps cleanly.`
          : `Moon lords (${k.aVal} vs ${k.bVal}) process stress and priorities very differently, so intent can get misread unless spoken plainly.`,
      sc: strong
        ? `Talking through a tangled problem over tea lands both on the same page in ten minutes.`
        : `${nameA} thinks they gave a reassuring answer while ${nameB} hears coldness or distraction — summarizing what each actually meant prevents quiet resentment.`,
    },
    Gana: {
      eff: strong
        ? `Core baseline temperament aligns — ${nameA} and ${nameB} react to kindness, disrespect, and conflict in compatible ways.`
        : `Core natures (${k.aVal} vs ${k.bVal}) differ in how sharply they push back or absorb tension during arguments.`,
      sc: strong
        ? `When frustrated, both calm down along a similar emotional curve and move back toward peace.`
        : `Under pressure, one speaks sharply to clear the air while the other retreats hurt by the tone — agree on a calm voice rule early.`,
    },
    Bhakoot: {
      eff: strong
        ? `Moon-sign axis (${k.aVal}) supports shared emotional growth, family culture, and financial momentum.`
        : `Moon-sign axis (${k.aVal}) introduces contrasting emotional seasons or priorities that require conscious coordination.`,
      sc: strong
        ? `Long-term goals around savings, housing, and family happiness build smoothly year over year.`
        : `One feels ready to commit or relocate while the other wants six more months of preparation — write shared timelines openly.`,
    },
    Nadi: {
      eff: strong
        ? `Distinct energy currents (${k.aVal} vs ${k.bVal}) complement each other for vitality, emotional variety, and progeny resonance.`
        : `Same Nadi (${k.aVal}) mirrors identical constitutional strengths and blind spots, requiring conscious balance in stress/health habits.`,
      sc: strong
        ? `When one runs low on energy or patience, the other naturally carries the steadier emotional charge.`
        : `Both can burn out from the exact same type of worry at the same time — keep separate healthy grounding routines.`,
    },
  };

  const entry = byName[k.name] || { eff: k.note, sc: `Observe how ${k.aVal} vs ${k.bVal} surfaces during everyday choices.` };
  return { cause, effect: entry.eff, scenario: entry.sc };
}

export function generateEncyclopedicDossier(
  chartA: ChartData,
  chartB: ChartData,
  report: MatchReport,
  nameA = 'Candidate A',
  nameB = 'Candidate B'
): EncyclopedicDossierData {
  const navA = chartA.planets.filter((p) => p.group === 'Navagraha');
  const navB = chartB.planets.filter((p) => p.group === 'Navagraha');

  // 1. Complete 9 x 9 = 81 Cross-Planet Synastry Matrix (Cause -> Effect -> Scenario)
  const crossMatrix81: CrossMatrixEntry[] = [];
  for (const pA of navA) {
    for (const pB of navB) {
      const sep = angularDiff(pA.siderealLon, pB.siderealLon);
      const asp = nearestAspect(sep);
      const dist = ((pB.signIdx - pA.signIdx + 12) % 12) + 1;
      const ax = axisVerdict(dist);
      const finalNature = asp.name !== 'No Tight Orb' ? asp.nature : ax.nature;
      const vA = PLANET_VERB[pA.id];
      const vB = PLANET_VERB[pB.id];

      const cause =
        asp.name !== 'No Tight Orb'
          ? `Because ${nameA}’s ${pA.id} (${pA.signName} ${pA.dms}${pA.isRetrograde ? ' R' : ''}, H${pA.house}) forms an exact ${asp.name} (${asp.orb.toFixed(2)}° orb, ${sep.toFixed(2)}° apart) with ${nameB}’s ${pB.id} (${pB.signName} ${pB.dms}${pB.isRetrograde ? ' R' : ''}, H${pB.house}) across the ${ax.label}.`
          : `Because ${nameA}’s ${pA.id} (${pA.signName}, H${pA.house}) sits in a ${ax.label} whole-sign angle from ${nameB}’s ${pB.id} (${pB.signName}, H${pB.house}) with ${sep.toFixed(2)}° longitude separation (no tight degree orb).`;

      const effect =
        finalNature === 'Harmonious'
          ? `${nameA} naturally supports ${nameB} around ${vA.topic}, and ${nameB} tends to respond openly and feel ${vB.feel} ${vB.topic}.`
          : finalNature === 'Magnetic'
            ? `${nameA}’s ${pA.id} strongly locks onto ${nameB}’s ${pB.id} — ${nameA} ${vA.project} ${vA.topic} while ${nameB} feels an unmistakable pull in ${vB.topic}.`
            : finalNature === 'Challenging'
              ? `${nameA}’s ${pA.id} (${pA.dignity}) can press against ${nameB}’s ${pB.id} (${pB.dignity}) — ${nameA} pushes toward ${vA.topic}, and ${nameB} may feel friction or guardedness in ${vB.topic}.`
              : `${nameA}’s ${pA.id} and ${nameB}’s ${pB.id} operate independently — ${nameA} focuses on ${vA.topic} at a different cadence from ${nameB}’s ${vB.topic}.`;

      const scenario = buildPairScenario(nameA, pA.id, nameB, pB.id, finalNature, asp.name !== 'No Tight Orb' ? asp.name : ax.label);
      const commentary = `${cause} ${effect}`;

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
        cause,
        effect,
        scenario,
        commentary,
      });
    }
  }

  // 2. Complete 22 Divisional Charts (D1–D60) Comparison (Cause -> Effect -> Scenario)
  const vargaComparisons: VargaComparisonRow[] = VARGA_LIST.map((def) => {
    const vA = buildVargaChart(chartA, def);
    const vB = buildVargaChart(chartB, def);
    const dist = ((vB.ascSign - vA.ascSign + 12) % 12) + 1;
    const ax = axisVerdict(dist);
    const pick = (v: typeof vA, id: string) => {
      const p = v.planets.find((x) => x.id === id)!;
      return `${p.vSignAbbr} (H${p.vHouse})`;
    };
    const veA = vA.planets.find((x) => x.id === 'Venus')!;
    const veB = vB.planets.find((x) => x.id === 'Venus')!;
    const juA = vA.planets.find((x) => x.id === 'Jupiter')!;
    const juB = vB.planets.find((x) => x.id === 'Jupiter')!;
    const sameVe = veA.vSignIdx === veB.vSignIdx;

    const cause = `Because in ${def.key} (${def.name}), ${nameA}’s Lagna (${vA.ascSignName} ${vA.ascDms}) and ${nameB}’s Lagna (${vB.ascSignName} ${vB.ascDms}) form a ${ax.label}, with Venus at ${veA.vSignName} (H${veA.vHouse}) vs ${veB.vSignName} (H${veB.vHouse}) and Jupiter at ${juA.vSignName} (H${juA.vHouse}) vs ${juB.vSignName} (H${juB.vHouse}).`;

    const effect =
      ax.nature === 'Harmonious'
        ? `Across ${def.desc.toLowerCase()}, ${nameA} and ${nameB} instinctively cooperate with low friction${sameVe ? ', reinforced by shared Venus harmony in ' + veA.vSignName : ''}.`
        : ax.nature === 'Magnetic'
          ? `Inside ${def.desc.toLowerCase()}, ${nameA} and ${nameB} mirror each other intensely — one’s shift immediately draws focus and response from the other${sameVe ? ', plus identical D-chart Venus in ' + veA.vSignName : ''}.`
          : ax.nature === 'Challenging'
            ? `In ${def.desc.toLowerCase()}, ${nameA} and ${nameB} hold different baseline expectations — conscious negotiation keeps minor friction from compounding.`
            : `In ${def.desc.toLowerCase()}, ${nameA} and ${nameB} move at distinct individual paces, benefiting from clear check-ins and flexibility.`;

    const scBank = VARGA_SCENARIOS[def.key] || VARGA_SCENARIOS.D1;
    const scenario = ax.nature === 'Harmonious' ? scBank.harm : ax.nature === 'Magnetic' ? scBank.mag : scBank.tense;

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
      cause,
      effect,
      scenario,
      explanation: `${cause} ${effect}`,
    };
  });

  // 3. Complete 12-House Side-by-Side Comparison (Cause -> Effect -> Scenario)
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

    const cause = `Because ${nameA}’s ${ordinal(h)} house holds ${sA.name} (lord ${sA.lord} in H${lpA.house} ${lpA.signName}, ${lpA.dignity}; occupants: ${occA}) while ${nameB}’s holds ${sB.name} (lord ${sB.lord} in H${lpB.house} ${lpB.signName}, ${lpB.dignity}; occupants: ${occB}) — a ${lordAx.label} lord axis.`;
    const effect = `${lordAx.nature === 'Harmonious' || lordAx.nature === 'Magnetic' ? `${nameA} and ${nameB} share strong resonance in ${info.domain.toLowerCase()}; ${nameA} leads with ${sA.element} energy while ${nameB} complements it with ${sB.element} style.` : `${nameA} handles ${info.domain.toLowerCase()} through ${sA.element}/${sA.modality} habits while ${nameB} leans ${sB.element}/${sB.modality}, creating distinct pacing until expectations are voiced.`}`;
    const scPair = HOUSE_SCENARIO_PAIR[h];
    const scenario = lordAx.nature === 'Harmonious' || lordAx.nature === 'Magnetic' ? scPair.align : scPair.differ;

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
      cause,
      effect,
      scenario,
      synthesis: `${info.note} ${effect}`,
    };
  });

  // 4. Dual House-Overlay Essays (All 12 planets × 2 = 24 overlays with Cause -> Effect -> Scenario)
  const buildOverlays = (src: ChartData, tgt: ChartData, whoSrc: string, whoTgt: string): DeepEssay[] => {
    const tAsc = tgt.ascendant.signIdx;
    return src.planets.map((p) => {
      const h = ((p.signIdx - tAsc + 12) % 12) + 1;
      const targetSign = SIGNS[(tAsc + h - 1) % 12].name;
      const info = HOUSE_MARRIAGE_MEANING[h];
      const v = PLANET_VERB[p.id] || { project: 'activates', feel: 'experiences shifts in', topic: 'this house' };
      const cause = `Because ${whoSrc}’s ${p.id} at ${p.signName} ${p.dms} (${p.dignity}${p.isRetrograde ? ', Retrograde' : ''}${p.isCombust ? ', Combust' : ''}, ${p.nakshatra} Pada ${p.pada}) falls directly into ${whoTgt}’s ${ordinal(h)} house (${targetSign}).`;
      const effect = `${whoSrc} ${v.project} ${whoTgt}’s ${info.domain.toLowerCase()} (${v.topic}), so ${whoTgt} ${v.feel} ${info.domain.toLowerCase()} whenever ${whoSrc} is closely involved${p.isRetrograde ? ' — often revisiting this theme internally before speaking' : ''}.`;
      const scenario = buildOverlayScenario(whoSrc, p.id, whoTgt, h);
      return {
        title: `${whoSrc}’s ${p.symbol} ${p.id} in ${whoTgt}’s House ${h} (${targetSign})`,
        basis: `${whoSrc} ${p.id}: ${p.signName} ${p.dms}${p.isRetrograde ? ' (R)' : ''}${p.isCombust ? ' (Combust)' : ''} · ${p.nakshatra} Pada ${p.pada} · ${p.dignity}`,
        cause,
        effect,
        scenario,
        body: info.note,
      };
    });
  };

  // 5. Detailed Koota Classical Essays (Cause -> Effect -> Scenario)
  const kootaEssays: DeepEssay[] = report.kootas.map((k) => {
    const pct = Math.round((k.score / k.max) * 100);
    const ces = buildKootaScenario(k, nameA, nameB);
    return {
      title: `${k.name} Koota — ${k.score} / ${k.max} (${pct}%)`,
      basis: `${k.sanskrit} · ${nameA}: ${k.aVal} | ${nameB}: ${k.bVal}`,
      cause: ces.cause,
      effect: ces.effect,
      scenario: ces.scenario,
      body: `${k.note} Carries ${((k.max / 36) * 100).toFixed(1)}% weight of the 36-point Ashtakoota total.`,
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
    bInAEssays: buildOverlays(chartB, chartA, nameB, nameA),
    aInBEssays: buildOverlays(chartA, chartB, nameA, nameB),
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
