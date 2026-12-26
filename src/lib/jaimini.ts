import { ChartData, PlanetPosition, SIGNS } from './astro';

export interface CharaKaraka {
  code: 'AK' | 'AmK' | 'BK' | 'MK' | 'PK' | 'GK' | 'DK';
  role: string;
  significance: string;
  planet: PlanetPosition;
}

export interface SignDashaPeriod {
  signIdx: number;
  signName: string;
  signSanskrit: string;
  years: number;
  start: Date;
  end: Date;
  houseFromLagna: number;
  lord: string;
  planetsInSign: string[];
  antardashas: Array<{
    signIdx: number;
    signName: string;
    start: Date;
    end: Date;
  }>;
}

export interface JaiminiProfile {
  karakas: CharaKaraka[];
  arudhaLagna: { signIdx: number; signName: string; houseFromLagna: number };
  upapadaLagna: { signIdx: number; signName: string; houseFromLagna: number };
  charaDasha: {
    direction: 'Forward (Savya)' | 'Reverse (Apasavya)';
    periods: SignDashaPeriod[];
  };
  mandookaDasha: {
    sequenceNote: string;
    periods: SignDashaPeriod[];
  };
}

const MS_PER_YEAR = 365.2425 * 86400000;
const SAVYA_SIGNS = new Set([0, 1, 2, 6, 7, 8]); // Ar, Ta, Ge, Li, Sc, Sg

const KARAKA_ROLES: Array<{ code: CharaKaraka['code']; role: string; significance: string }> = [
  { code: 'AK', role: 'Atmakaraka', significance: 'Soul purpose, core character, and primary karmic lessons.' },
  { code: 'AmK', role: 'Amatyakaraka', significance: 'Career, profession, counsel, and worldly execution.' },
  { code: 'BK', role: 'Bhratrukaraka', significance: 'Siblings, courage, mentors, and self-effort.' },
  { code: 'MK', role: 'Matrukaraka', significance: 'Mother, home, land, vehicles, and emotional peace.' },
  { code: 'PK', role: 'Putrakaraka', significance: 'Intellect, children, creativity, and discernment.' },
  { code: 'GK', role: 'Gnatikaraka', significance: 'Obstacles, competitors, health trials, and strife.' },
  { code: 'DK', role: 'Darakaraka', significance: 'Spouse, marriage, and primary business partnerships.' },
];

function computeArudha(houseIdx0: number, chart: ChartData): number {
  const startSign = (chart.ascendant.signIdx + houseIdx0) % 12;
  const lordName = SIGNS[startSign].lord;
  const lordPlanet = chart.planets.find((p) => p.id === lordName)!;
  const lordSign = lordPlanet.signIdx;
  const dist = (lordSign - startSign + 12) % 12;
  let arudha = (lordSign + dist) % 12;

  // Jaimini Sutras 1.1.29–30 exception rule: cannot fall in 1st or 7th from house
  if (arudha === startSign) arudha = (startSign + 9) % 12;
  else if (arudha === (startSign + 6) % 12) arudha = (startSign + 3) % 12;
  return arudha;
}

function charaDurationYears(signIdx: number, chart: ChartData): number {
  const lordName = SIGNS[signIdx].lord;
  const lordSign = chart.planets.find((p) => p.id === lordName)!.signIdx;
  const isSavya = SAVYA_SIGNS.has(signIdx);
  const diff = isSavya ? (lordSign - signIdx + 12) % 12 : (signIdx - lordSign + 12) % 12;
  return diff === 0 ? 12 : diff;
}

function mandookaDurationYears(signIdx: number): number {
  // Classical Jaimini fixed durations: Movable=7, Fixed=8, Dual=9 (total 96 yrs)
  const mod = signIdx % 3;
  return mod === 0 ? 7 : mod === 1 ? 8 : 9;
}

function buildSignSubperiods(
  startMs: number,
  years: number,
  dashaSignIdx: number,
  stepDir: 1 | -1
): SignDashaPeriod['antardashas'] {
  const subMs = (years * MS_PER_YEAR) / 12;
  const subs: SignDashaPeriod['antardashas'] = [];
  for (let i = 1; i <= 12; i++) {
    const sIdx = (dashaSignIdx + stepDir * i + 24) % 12;
    subs.push({
      signIdx: sIdx,
      signName: SIGNS[sIdx].name,
      start: new Date(startMs + (i - 1) * subMs),
      end: new Date(startMs + i * subMs),
    });
  }
  return subs;
}

/**
 * Mandooka (Frog-Leap) Dasha sign sequence starting from Lagna:
 * Odd signs leap forward by 3rd sign (+2 mod 12), then switch to remaining 6 signs.
 * Even signs leap backward (-2 mod 12), then switch to remaining 6 signs.
 */
function buildMandookaOrder(ascSign: number): { order: number[]; note: string } {
  const isOddStart = ascSign % 2 === 0; // Aries=0 is odd (1st)
  const step = isOddStart ? 2 : -2;
  const firstHalf: number[] = [];
  const used = new Set<number>();
  let cur = ascSign;
  for (let i = 0; i < 6; i++) {
    firstHalf.push(cur);
    used.add(cur);
    cur = (cur + step + 12) % 12;
  }
  // Frog leaps to the adjacent sign (opposite polarity) and jumps by 3rd sign across the remaining 6
  const last = firstHalf[firstHalf.length - 1];
  let cur2 = (last + (isOddStart ? 1 : -1) + 12) % 12;
  if (used.has(cur2)) cur2 = (cur2 + 1) % 12;
  const secondHalf: number[] = [];
  for (let i = 0; i < 6; i++) {
    secondHalf.push(cur2);
    used.add(cur2);
    cur2 = (cur2 + step + 12) % 12;
  }
  return {
    order: [...firstHalf, ...secondHalf],
    note: isOddStart
      ? 'Odd Lagna: forward frog-leap (+3rd sign) through all odd signs, then remaining even signs (total 96 yrs).'
      : 'Even Lagna: reverse frog-leap (−3rd sign) through all even signs, then remaining odd signs (total 96 yrs).',
  };
}

export function computeJaiminiProfile(chart: ChartData): JaiminiProfile {
  const ascSign = chart.ascendant.signIdx;
  const nav7 = chart.planets.filter((p) =>
    ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].includes(p.id)
  );

  // 7 Chara Karakas (K.N. Rao standard): sorted descending by degree in sign
  const sortedByDeg = [...nav7].sort((a, b) => b.degInSign - a.degInSign);
  const karakas: CharaKaraka[] = KARAKA_ROLES.map((r, i) => ({
    ...r,
    planet: sortedByDeg[i],
  }));

  // Arudha Lagna (H1 -> 0) & Upapada Lagna (H12 -> 11)
  const alSign = computeArudha(0, chart);
  const ulSign = computeArudha(11, chart);

  // K.N. Rao Chara Dasha (direction determined by 9th sign from Lagna)
  const sign9 = (ascSign + 8) % 12;
  const isCharaForward = SAVYA_SIGNS.has(sign9);
  const charaDir: 1 | -1 = isCharaForward ? 1 : -1;
  let cursor = chart.utcDate.getTime();
  const charaPeriods: SignDashaPeriod[] = [];
  for (let i = 0; i < 12; i++) {
    const sIdx = (ascSign + charaDir * i + 24) % 12;
    const years = charaDurationYears(sIdx, chart);
    const endMs = cursor + years * MS_PER_YEAR;
    charaPeriods.push({
      signIdx: sIdx,
      signName: SIGNS[sIdx].name,
      signSanskrit: SIGNS[sIdx].sanskrit,
      years,
      start: new Date(cursor),
      end: new Date(endMs),
      houseFromLagna: ((sIdx - ascSign + 12) % 12) + 1,
      lord: SIGNS[sIdx].lord,
      planetsInSign: chart.planets.filter((p) => p.group === 'Navagraha' && p.signIdx === sIdx).map((p) => p.abbr),
      antardashas: buildSignSubperiods(cursor, years, sIdx, charaDir),
    });
    cursor = endMs;
  }

  // Jaimini Mandooka (Frog-Leap) Dasha
  const { order: mandOrder, note: mandNote } = buildMandookaOrder(ascSign);
  let mCursor = chart.utcDate.getTime();
  const mandPeriods: SignDashaPeriod[] = mandOrder.map((sIdx) => {
    const years = mandookaDurationYears(sIdx);
    const endMs = mCursor + years * MS_PER_YEAR;
    const period: SignDashaPeriod = {
      signIdx: sIdx,
      signName: SIGNS[sIdx].name,
      signSanskrit: SIGNS[sIdx].sanskrit,
      years,
      start: new Date(mCursor),
      end: new Date(endMs),
      houseFromLagna: ((sIdx - ascSign + 12) % 12) + 1,
      lord: SIGNS[sIdx].lord,
      planetsInSign: chart.planets.filter((p) => p.group === 'Navagraha' && p.signIdx === sIdx).map((p) => p.abbr),
      antardashas: buildSignSubperiods(mCursor, years, sIdx, 1),
    };
    mCursor = endMs;
    return period;
  });

  return {
    karakas,
    arudhaLagna: {
      signIdx: alSign,
      signName: SIGNS[alSign].name,
      houseFromLagna: ((alSign - ascSign + 12) % 12) + 1,
    },
    upapadaLagna: {
      signIdx: ulSign,
      signName: SIGNS[ulSign].name,
      houseFromLagna: ((ulSign - ascSign + 12) % 12) + 1,
    },
    charaDasha: {
      direction: isCharaForward ? 'Forward (Savya)' : 'Reverse (Apasavya)',
      periods: charaPeriods,
    },
    mandookaDasha: {
      sequenceNote: mandNote,
      periods: mandPeriods,
    },
  };
}
