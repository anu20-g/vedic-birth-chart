import * as Astro from 'astronomy-engine';
import { ChartData, computeAyanamsa, norm360, SIGNS } from './astro';

export interface RetrogradeWindow {
  planet: string;
  sanskrit: string;
  symbol: string;
  inkColor: string;
  startDate: Date;
  endDate: Date;
  durationDays: number;
  status: 'past' | 'active' | 'upcoming';
  startSign: string;
  endSign: string;
  houseFromMoon: number;
  houseFromLagna: number;
  impactLevel: 'high' | 'medium' | 'general';
  personalTags: string[];
  obstacleTheme: string;
  scientificCause: string;
  orbitalNote: string;
}

const PLANET_CFG: Array<{
  id: string;
  sanskrit: string;
  symbol: string;
  inkColor: string;
  stepDays: number;
  orbitalNote: string;
  theme: string;
  science: string;
}> = [
  {
    id: 'Mercury', sanskrit: 'Budha', symbol: '☿', inkColor: '#1B5E3F', stepDays: 2,
    orbitalNote: 'Synodic period ~116 days · Orbital speed 47.4 km/s vs Earth 29.8 km/s',
    theme: 'Delays in contracts, miscommunication, software/device glitches, travel re-routing, and revisiting old paperwork.',
    science: 'As an inferior planet orbiting faster inside Earth’s orbit, Mercury appears to reverse direction when it swings between Earth and the Sun (inferior conjunction), causing apparent westward motion (dλ/dt < 0) against background stars.',
  },
  {
    id: 'Venus', sanskrit: 'Shukra', symbol: '♀', inkColor: '#831843', stepDays: 3,
    orbitalNote: 'Synodic period ~584 days · Orbital speed 35.0 km/s vs Earth 29.8 km/s',
    theme: 'Friction in relationships, reassessing values/spending, delayed payments, and revisiting past aesthetic or financial choices.',
    science: 'Venus overtakes Earth on the inner track every ~584 days. During inferior conjunction, its projected line of sight from Earth briefly sweeps backward across the ecliptic.',
  },
  {
    id: 'Mars', sanskrit: 'Mangal', symbol: '♂', inkColor: '#9F1239', stepDays: 4,
    orbitalNote: 'Synodic period ~780 days · Orbital speed 24.1 km/s vs Earth 29.8 km/s',
    theme: 'Stalled momentum, sudden mechanical or conflict flare-ups, impatience, and rework on physical or engineering projects.',
    science: 'Because Earth orbits faster inside Mars’s path, Earth overtakes Mars near opposition. Like passing a slower car on a highway, Mars visually appears to drift backward for ~72 days.',
  },
  {
    id: 'Jupiter', sanskrit: 'Guru', symbol: '♃', inkColor: '#8A6518', stepDays: 6,
    orbitalNote: 'Synodic period ~399 days · Orbital speed 13.1 km/s vs Earth 29.8 km/s',
    theme: 'Slowed expansion, reassessment of education/mentors, legal or policy reviews, and paused growth plans.',
    science: 'Earth laps Jupiter roughly every 13 months. Around opposition, Earth’s faster tangential velocity creates a ~4-month apparent westward retrograde loop.',
  },
  {
    id: 'Saturn', sanskrit: 'Shani', symbol: '♄', inkColor: '#1E293B', stepDays: 6,
    orbitalNote: 'Synodic period ~378 days · Orbital speed 9.7 km/s vs Earth 29.8 km/s',
    theme: 'Structural pressure, heavier responsibilities, delayed approvals, karmic audit of commitments, and fatigue if pacing slips.',
    science: 'Each year as Earth passes between the Sun and Saturn (opposition), our faster inner orbit makes slow-moving Saturn appear to regress across ~6–7° of the zodiac for ~4.5 months.',
  },
];

const HOUSE_DOMAIN: Record<number, string> = {
  1: 'self, health & personal direction',
  2: 'savings, speech & family finances',
  3: 'communication, short travel & siblings',
  4: 'home, property, mother & peace of mind',
  5: 'studies, creativity, speculation & children',
  6: 'work routine, debts, rivals & health habits',
  7: 'partnerships, marriage & business contracts',
  8: 'sudden shifts, taxes, research & hidden strain',
  9: 'higher learning, long travel, mentors & law',
  10: 'career status, authority & public output',
  11: 'income flow, networks & long-term goals',
  12: 'expenses, sleep, isolation & foreign matters',
};

function tropLon(id: string, date: Date): number {
  const body = Astro.Body[id as keyof typeof Astro.Body];
  return norm360(Astro.Ecliptic(Astro.GeoVector(body, date, true)).elon);
}

function velocityDegPerDay(id: string, date: Date): number {
  const dtMs = 6 * 3600000;
  const p = tropLon(id, new Date(date.getTime() - dtMs));
  const n = tropLon(id, new Date(date.getTime() + dtMs));
  let d = n - p;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d * 2; // per 24h
}

function refineStation(id: string, tA: number, tB: number): Date {
  let lo = tA;
  let hi = tB;
  const vLo = velocityDegPerDay(id, new Date(lo));
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    const vMid = velocityDegPerDay(id, new Date(mid));
    if ((vLo < 0 && vMid < 0) || (vLo >= 0 && vMid >= 0)) lo = mid;
    else hi = mid;
  }
  return new Date((lo + hi) / 2);
}

/**
 * Computes real past, active, and upcoming retrograde windows around referenceDate
 * using Astronomy Engine VSOP87 geocentric ephemeris finite differences.
 */
export function scanRetrogradeWindows(
  natalChart: ChartData,
  referenceDate: Date,
  monthsBefore = 15,
  monthsAfter = 18
): RetrogradeWindow[] {
  const natalMoonSign = natalChart.planets.find((p) => p.id === 'Moon')!.signIdx;
  const natalAscSign = natalChart.ascendant.signIdx;
  const refMs = referenceDate.getTime();
  const startMs = refMs - monthsBefore * 30.44 * 86400000;
  const endMs = refMs + monthsAfter * 30.44 * 86400000;

  const results: RetrogradeWindow[] = [];

  for (const cfg of PLANET_CFG) {
    const stepMs = cfg.stepDays * 86400000;
    let prevT = startMs;
    let prevV = velocityDegPerDay(cfg.id, new Date(prevT));
    let activeStart: Date | null = prevV < 0 ? new Date(prevT) : null;

    for (let t = startMs + stepMs; t <= endMs; t += stepMs) {
      const v = velocityDegPerDay(cfg.id, new Date(t));
      if (prevV >= 0 && v < 0) {
        activeStart = refineStation(cfg.id, prevT, t);
      } else if (prevV < 0 && v >= 0 && activeStart) {
        const directDate = refineStation(cfg.id, prevT, t);
        const startAyan = computeAyanamsa(activeStart, natalChart.ayanamsaSystem);
        const endAyan = computeAyanamsa(directDate, natalChart.ayanamsaSystem);
        const sLon = norm360(tropLon(cfg.id, activeStart) - startAyan);
        const eLon = norm360(tropLon(cfg.id, directDate) - endAyan);
        const sSignIdx = Math.floor(sLon / 30);
        const eSignIdx = Math.floor(eLon / 30);
        const midSignIdx = Math.floor(norm360((sLon + eLon) / 2) / 30);
        const houseFromMoon = ((sSignIdx - natalMoonSign + 12) % 12) + 1;
        const houseFromLagna = ((sSignIdx - natalAscSign + 12) % 12) + 1;
        const durationDays = Math.round((directDate.getTime() - activeStart.getTime()) / 86400000);

        const status: RetrogradeWindow['status'] =
          directDate.getTime() < refMs ? 'past'
            : activeStart.getTime() > refMs ? 'upcoming'
              : 'active';

        // Personal natal impact evaluation unique to this birth chart
        const natalSamePlanet = natalChart.planets.find((p) => p.id === cfg.id);
        const natalInSign = natalChart.planets.filter((p) => p.group === 'Navagraha' && p.signIdx === sSignIdx);
        const activeDasha = natalChart.dasha.periods.find(
          (d) => refMs >= d.start.getTime() && refMs < d.end.getTime()
        );
        const personalTags: string[] = [];
        if (activeDasha?.lord === cfg.id) personalTags.push(`Active ${cfg.id} Mahadasha`);
        if (natalSamePlanet?.isRetrograde) personalTags.push(`Natal ${cfg.id} (R) Reactivation`);
        if (natalInSign.length > 0) personalTags.push(`Over Natal ${natalInSign.map((x) => x.abbr).join('/')}`);
        if ([6, 8, 12].includes(houseFromMoon) || [6, 8, 12].includes(houseFromLagna)) personalTags.push('Dusthana House');
        if (houseFromMoon === 1) personalTags.push('On Natal Moon');
        if (houseFromLagna === 1) personalTags.push('On Natal Lagna');

        const impactLevel: RetrogradeWindow['impactLevel'] =
          personalTags.some((t) => t.startsWith('Active') || t.startsWith('On Natal') || t.startsWith('Over Natal')) ? 'high'
            : personalTags.length > 0 ? 'medium'
              : 'general';

        // Filter out edge-truncated very short segments (< 10 days)
        if (durationDays >= 10 && midSignIdx >= 0) {
          results.push({
            planet: cfg.id,
            sanskrit: cfg.sanskrit,
            symbol: cfg.symbol,
            inkColor: cfg.inkColor,
            startDate: activeStart,
            endDate: directDate,
            durationDays,
            status,
            startSign: SIGNS[sSignIdx].name,
            endSign: SIGNS[eSignIdx].name,
            houseFromMoon,
            houseFromLagna,
            impactLevel,
            personalTags,
            obstacleTheme: `${cfg.theme} For this chart (${natalChart.ascendant.signName} Lagna), it strikes House ${houseFromMoon} from Moon (${HOUSE_DOMAIN[houseFromMoon]}) and House ${houseFromLagna} from Lagna (${HOUSE_DOMAIN[houseFromLagna]}).${personalTags.length ? ` Personal triggers: ${personalTags.join(', ')}.` : ''}`,
            scientificCause: cfg.science,
            orbitalNote: cfg.orbitalNote,
          });
        }
        activeStart = null;
      }
      prevT = t;
      prevV = v;
    }

    // If still retrograde at end of scan window
    if (activeStart) {
      const endDate = new Date(endMs);
      const startAyan = computeAyanamsa(activeStart, natalChart.ayanamsaSystem);
      const sLon = norm360(tropLon(cfg.id, activeStart) - startAyan);
      const sSignIdx = Math.floor(sLon / 30);
      const houseFromMoon = ((sSignIdx - natalMoonSign + 12) % 12) + 1;
      const houseFromLagna = ((sSignIdx - natalAscSign + 12) % 12) + 1;
      const durationDays = Math.round((endDate.getTime() - activeStart.getTime()) / 86400000);
      if (durationDays >= 10) {
        const natalSamePlanet = natalChart.planets.find((p) => p.id === cfg.id);
        const natalInSign = natalChart.planets.filter((p) => p.group === 'Navagraha' && p.signIdx === sSignIdx);
        const personalTags: string[] = [];
        if (natalSamePlanet?.isRetrograde) personalTags.push(`Natal ${cfg.id} (R) Reactivation`);
        if (natalInSign.length > 0) personalTags.push(`Over Natal ${natalInSign.map((x) => x.abbr).join('/')}`);
        if ([6, 8, 12].includes(houseFromMoon) || [6, 8, 12].includes(houseFromLagna)) personalTags.push('Dusthana House');
        const impactLevel: RetrogradeWindow['impactLevel'] =
          personalTags.some((t) => t.startsWith('Over Natal')) ? 'high' : personalTags.length > 0 ? 'medium' : 'general';
        results.push({
          planet: cfg.id,
          sanskrit: cfg.sanskrit,
          symbol: cfg.symbol,
          inkColor: cfg.inkColor,
          startDate: activeStart,
          endDate,
          durationDays,
          status: activeStart.getTime() <= refMs ? 'active' : 'upcoming',
          startSign: SIGNS[sSignIdx].name,
          endSign: SIGNS[sSignIdx].name,
          houseFromMoon,
          houseFromLagna,
          impactLevel,
          personalTags,
          obstacleTheme: `${cfg.theme} For this chart (${natalChart.ascendant.signName} Lagna), it strikes House ${houseFromMoon} from Moon (${HOUSE_DOMAIN[houseFromMoon]}) and House ${houseFromLagna} from Lagna (${HOUSE_DOMAIN[houseFromLagna]}).`,
          scientificCause: cfg.science,
          orbitalNote: cfg.orbitalNote,
        });
      }
    }
  }

  return results.sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
}
