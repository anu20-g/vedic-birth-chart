import * as Astro from 'astronomy-engine';
import { ChartData, computeAyanamsa, norm360, SIGNS } from './astro';
import { scanRetrogradeWindows } from './retrogrades';

export interface PersonalEvent {
  id: string;
  kind: 'dasha' | 'saturn' | 'jupiter' | 'retrograde';
  title: string;
  subtitle: string;
  startDate: Date;
  endDate: Date;
  status: 'past' | 'active' | 'upcoming';
  tone: 'vermilion' | 'brass' | 'teal';
  summary: string;
  science: string;
}

const HOUSE_TOPIC: Record<number, string> = {
  1: 'self, health & identity',
  2: 'savings, speech & family finances',
  3: 'communication, effort & siblings',
  4: 'home, property & emotional foundation',
  5: 'studies, creativity & progeny',
  6: 'work pressure, debts, rivals & habits',
  7: 'relationships, marriage & contracts',
  8: 'sudden transformation, taxes & hidden strain',
  9: 'higher learning, long travel & mentors',
  10: 'career status, authority & public work',
  11: 'income flow, alliances & goals',
  12: 'expenses, sleep, relocation & release',
};

const LORD_THEME: Record<string, string> = {
  Sun: 'authority, visibility, vitality & leadership shifts',
  Moon: 'emotional priorities, home, travel & public perception',
  Mars: 'decisive action, competition, property & energy spikes',
  Mercury: 'learning, contracts, business trade & communication',
  Jupiter: 'expansion, wisdom, mentors, law & financial growth',
  Venus: 'relationships, comforts, creative output & partnerships',
  Saturn: 'discipline, delayed rewards, heavy responsibility & restructuring',
  Rahu: 'unconventional ambition, foreign links, rapid change & obsession',
  Ketu: 'detachment, completion, research & shedding outdated ties',
};

function siderealSignOf(bodyId: 'Saturn' | 'Jupiter', date: Date, ayanSystem: string): number {
  const body = Astro.Body[bodyId];
  const trop = norm360(Astro.Ecliptic(Astro.GeoVector(body, date, true)).elon);
  const ayan = computeAyanamsa(date, ayanSystem);
  return Math.floor(norm360(trop - ayan) / 30);
}

/**
 * Scans sign-ingress windows for Saturn or Jupiter relative to a reference date.
 */
function scanSignSpans(
  bodyId: 'Saturn' | 'Jupiter',
  ayanSystem: string,
  refMs: number,
  yearsBefore: number,
  yearsAfter: number,
  stepDays: number
): Array<{ signIdx: number; start: Date; end: Date }> {
  const startMs = refMs - yearsBefore * 365.25 * 86400000;
  const endMs = refMs + yearsAfter * 365.25 * 86400000;
  const stepMs = stepDays * 86400000;

  const spans: Array<{ signIdx: number; start: Date; end: Date }> = [];
  let curSign = siderealSignOf(bodyId, new Date(startMs), ayanSystem);
  let curStart = startMs;

  for (let t = startMs + stepMs; t <= endMs; t += stepMs) {
    const s = siderealSignOf(bodyId, new Date(t), ayanSystem);
    if (s !== curSign) {
      spans.push({ signIdx: curSign, start: new Date(curStart), end: new Date(t) });
      curSign = s;
      curStart = t;
    }
  }
  spans.push({ signIdx: curSign, start: new Date(curStart), end: new Date(endMs) });
  return spans;
}

/**
 * Builds a genuinely chart-specific Past / Active / Upcoming timeline combining:
 * 1. Exact Vimshottari Antardasha (Bhukti) shifts (unique to birth Moon degree!)
 * 2. Personal Saturn phases (Sade Sati, Kantaka/Ashtama Shani, Saturn Return)
 * 3. Personal Jupiter (Guru) transits relative to natal Moon & Lagna
 * 4. Retrograde windows filtered strictly to those that hit personal natal points
 */
export function buildPersonalTimeline(
  natalChart: ChartData,
  referenceDate: Date
): PersonalEvent[] {
  const refMs = referenceDate.getTime();
  const moonSign = natalChart.planets.find((p) => p.id === 'Moon')!.signIdx;
  const saturnNatalSign = natalChart.planets.find((p) => p.id === 'Saturn')!.signIdx;
  const events: PersonalEvent[] = [];

  const getStatus = (s: Date, e: Date): PersonalEvent['status'] =>
    e.getTime() < refMs ? 'past' : s.getTime() > refMs ? 'upcoming' : 'active';

  // 1. Personal Vimshottari Antardasha (Bhukti) shifts within [-3 yrs, +5 yrs]
  const winStart = refMs - 3 * 365.25 * 86400000;
  const winEnd = refMs + 5 * 365.25 * 86400000;
  for (const md of natalChart.dasha.periods) {
    for (const ad of md.antardashas) {
      if (ad.end.getTime() < winStart || ad.start.getTime() > winEnd) continue;
      const adPlanet = natalChart.planets.find((p) => p.id === ad.lord);
      events.push({
        id: `dasha-${md.lord}-${ad.lord}-${ad.start.toISOString()}`,
        kind: 'dasha',
        title: `${md.lord} – ${ad.lord} Bhukti`,
        subtitle: `Personal Dasha Period${adPlanet ? ` · Natal ${ad.lord} in ${adPlanet.signName} (H${adPlanet.house})` : ''}`,
        startDate: ad.start,
        endDate: ad.end,
        status: getStatus(ad.start, ad.end),
        tone: 'brass',
        summary: `Unique to your birth Moon (${natalChart.dasha.startingNak}): activates ${LORD_THEME[ad.lord] || ad.lord}${adPlanet ? `, tied directly to your natal House ${adPlanet.house} (${HOUSE_TOPIC[adPlanet.house]})` : ''}.`,
        science: 'Derived strictly from your Moon’s exact fractional longitude inside its 13°20′ birth Nakshatra — shifting birth time by even a few minutes shifts every Bhukti date.',
      });
    }
  }

  // 2. Personal Saturn Cycles (Sade Sati, Kantaka/Ashtama Shani, Saturn Return)
  const satSpans = scanSignSpans('Saturn', natalChart.ayanamsaSystem, refMs, 4, 6, 15);
  for (const sp of satSpans) {
    const hMo = ((sp.signIdx - moonSign + 12) % 12) + 1;
    const isReturn = sp.signIdx === saturnNatalSign;
    let label = '';
    let tone: PersonalEvent['tone'] = 'vermilion';

    if (hMo === 12) label = 'Sade Sati (Rising Phase · H12 from Moon)';
    else if (hMo === 1) label = 'Sade Sati (Peak Phase · Over Natal Moon)';
    else if (hMo === 2) label = 'Sade Sati (Setting Phase · H2 from Moon)';
    else if (hMo === 4) label = 'Kantaka Shani (Dhaiya · H4 from Moon)';
    else if (hMo === 8) label = 'Ashtama Shani (Dhaiya · H8 from Moon)';
    else if (isReturn) { label = 'Natal Saturn Return'; tone = 'brass'; }

    if (!label) continue;
    events.push({
      id: `sat-${sp.signIdx}-${sp.start.toISOString()}`,
      kind: 'saturn',
      title: `${label}`,
      subtitle: `Saturn in ${SIGNS[sp.signIdx].name}${isReturn && hMo !== 1 ? ' · Saturn Return' : ''}`,
      startDate: sp.start,
      endDate: sp.end,
      status: getStatus(sp.start, sp.end),
      tone,
      summary: `Personal Saturn cycle for your ${SIGNS[moonSign].name} Moon: heavy restructuring and endurance tests around ${HOUSE_TOPIC[hMo]}.`,
      science: 'Saturn completes one sidereal orbit every 29.46 years (~2.45 years per 30° sign). The window dates change completely based on your natal Moon sign and natal Saturn sign.',
    });
  }

  // 3. Personal Jupiter (Guru) major passages (Benefic 2,5,7,9,11 or Janma/Dusthana 1,6,8,12)
  const jupSpans = scanSignSpans('Jupiter', natalChart.ayanamsaSystem, refMs, 2, 4, 10);
  for (const sp of jupSpans) {
    const hMo = ((sp.signIdx - moonSign + 12) % 12) + 1;
    if (![1, 2, 5, 7, 8, 9, 11, 12].includes(hMo)) continue;
    const benefic = [2, 5, 7, 9, 11].includes(hMo);
    events.push({
      id: `jup-${sp.signIdx}-${sp.start.toISOString()}`,
      kind: 'jupiter',
      title: benefic
        ? `Benefic Guru Gochar (H${hMo} from Moon)`
        : hMo === 1 ? `Janma Guru (Over Natal Moon)` : `Challenging Guru Transit (H${hMo} from Moon)`,
      subtitle: `Jupiter in ${SIGNS[sp.signIdx].name}`,
      startDate: sp.start,
      endDate: sp.end,
      status: getStatus(sp.start, sp.end),
      tone: benefic ? 'teal' : 'brass',
      summary: benefic
        ? `Growth and support window for your ${SIGNS[moonSign].name} Moon in ${HOUSE_TOPIC[hMo]}.`
        : `Calls for careful judgment and avoiding over-expansion in ${HOUSE_TOPIC[hMo]}.`,
      science: 'Jupiter orbits the Sun in 11.86 years (~1 year per 30° sign). Its house classification depends directly on your individual natal Moon longitude.',
    });
  }

  // 4. Only retrograde windows with REAL personal impact on THIS chart
  const retros = scanRetrogradeWindows(natalChart, referenceDate, 12, 15);
  for (const r of retros) {
    if (r.impactLevel !== 'high') continue;
    events.push({
      id: `retro-${r.planet}-${r.startDate.toISOString()}`,
      kind: 'retrograde',
      title: `${r.planet} Retrograde Hit (Personal Trigger)`,
      subtitle: `${r.startSign} · ${r.personalTags.join(' · ')}`,
      startDate: r.startDate,
      endDate: r.endDate,
      status: r.status,
      tone: 'vermilion',
      summary: r.obstacleTheme,
      science: r.scientificCause,
    });
  }

  return events.sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
}
