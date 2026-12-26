import { calculateChart, ChartData, PlanetPosition } from './astro';
import { buildVargaChart, VargaChart, VargaPlanet } from './vargas';

export interface GocharTag {
  label: string;
  tone: 'ok' | 'warn' | 'danger' | 'info';
}

export interface GocharComparison extends PlanetPosition {
  natalSignName: string;
  natalDms: string;
  natalHouse: number;
  houseFromMoon: number;
  houseFromLagna: number;
  isReturn: boolean;
  gocharTags: GocharTag[];
}

export interface GocharReading {
  transitChart: ChartData;
  comparisons: GocharComparison[];
  activeDasha: ChartData['dasha']['periods'][number] | null;
  alerts: Array<{
    planet: string;
    color: string;
    houseFromMoon: number;
    signName: string;
    label: string;
    tone: GocharTag['tone'];
  }>;
  views: { moon: VargaChart; lagna: VargaChart; prashna: VargaChart };
}

function analyzeFromMoon(planet: PlanetPosition, natalMoonSignIdx: number) {
  const houseFromMoon = ((planet.signIdx - natalMoonSignIdx + 12) % 12) + 1;
  const tags: GocharTag[] = [];

  if (planet.id === 'Saturn') {
    if (houseFromMoon === 12) tags.push({ label: 'Sade Sati (Rising)', tone: 'warn' });
    else if (houseFromMoon === 1) tags.push({ label: 'Sade Sati (Peak)', tone: 'danger' });
    else if (houseFromMoon === 2) tags.push({ label: 'Sade Sati (Setting)', tone: 'warn' });
    else if (houseFromMoon === 4) tags.push({ label: 'Kantaka Shani (4th)', tone: 'warn' });
    else if (houseFromMoon === 8) tags.push({ label: 'Ashtama Shani (8th)', tone: 'danger' });
    else if ([3, 6, 11].includes(houseFromMoon)) tags.push({ label: 'Favorable Gochar', tone: 'ok' });
  } else if (planet.id === 'Jupiter') {
    if ([2, 5, 7, 9, 11].includes(houseFromMoon)) tags.push({ label: 'Benefic Guru Gochar', tone: 'ok' });
    else if (houseFromMoon === 1) tags.push({ label: 'Janma Guru', tone: 'info' });
  } else if (planet.id === 'Rahu' || planet.id === 'Ketu') {
    if ([3, 6, 11].includes(houseFromMoon)) tags.push({ label: 'Favorable Gochar', tone: 'ok' });
    else if (houseFromMoon === 1) tags.push({ label: 'On Natal Moon', tone: 'warn' });
    else if (houseFromMoon === 7) tags.push({ label: 'Opposite Natal Moon', tone: 'info' });
  } else if (planet.id === 'Sun' && [3, 6, 10, 11].includes(houseFromMoon)) {
    tags.push({ label: 'Favorable Gochar', tone: 'ok' });
  } else if (planet.id === 'Moon') {
    if ([1, 3, 6, 7, 10, 11].includes(houseFromMoon)) tags.push({ label: 'Favorable Gochar', tone: 'ok' });
    else if (houseFromMoon === 8) tags.push({ label: 'Chandrashtama', tone: 'danger' });
  } else if (planet.id === 'Mars' && [3, 6, 11].includes(houseFromMoon)) {
    tags.push({ label: 'Favorable Gochar', tone: 'ok' });
  } else if (planet.id === 'Mercury' && [2, 4, 6, 8, 10, 11].includes(houseFromMoon)) {
    tags.push({ label: 'Favorable Gochar', tone: 'ok' });
  } else if (planet.id === 'Venus' && [1, 2, 3, 4, 5, 8, 9, 11, 12].includes(houseFromMoon)) {
    tags.push({ label: 'Favorable Gochar', tone: 'ok' });
  }

  return { houseFromMoon, tags };
}

export function calculateGocharReading(
  natalChart: ChartData,
  transitParams: Parameters<typeof calculateChart>[0]
): GocharReading {
  const transitChart = calculateChart(transitParams);
  const natalMoon = natalChart.planets.find((p) => p.id === 'Moon')!;
  const natalAscSign = natalChart.ascendant.signIdx;

  const comparisons: GocharComparison[] = transitChart.planets.map((tp) => {
    const np = natalChart.planets.find((p) => p.id === tp.id)!;
    const { houseFromMoon, tags } = analyzeFromMoon(tp, natalMoon.signIdx);
    const houseFromLagna = ((tp.signIdx - natalAscSign + 12) % 12) + 1;
    const isReturn = np.signIdx === tp.signIdx;
    if (isReturn && !['Moon', 'Sun', 'Mercury', 'Venus'].includes(tp.id)) {
      tags.push({ label: `${tp.id} Return`, tone: 'info' });
    }
    return {
      ...tp,
      natalSignName: np.signName,
      natalDms: np.dms,
      natalHouse: np.house,
      houseFromMoon,
      houseFromLagna,
      isReturn,
      gocharTags: tags,
    };
  });

  const tMs = transitChart.utcDate.getTime();
  const activeDasha = natalChart.dasha.periods.find(
    (d) => tMs >= d.start.getTime() && tMs < d.end.getTime()
  ) ?? null;

  const makeRef = (key: string, name: string, desc: string, ascSign: number, ascSignName: string, ascDms: string): VargaChart => {
    const planets: VargaPlanet[] = comparisons.map((p) => ({
      ...p,
      vSignIdx: p.signIdx,
      vSignName: p.signName,
      vSignAbbr: p.signAbbr,
      vSignLord: p.signLord,
      vDegInSign: p.degInSign,
      vDms: p.dms,
      vHouse: ((p.signIdx - ascSign + 12) % 12) + 1,
    }));
    const byHouse: VargaPlanet[][] = Array.from({ length: 12 }, () => []);
    const bySign: VargaPlanet[][] = Array.from({ length: 12 }, () => []);
    for (const p of planets) {
      byHouse[p.vHouse - 1].push(p);
      bySign[p.vSignIdx].push(p);
    }
    return {
      key, div: 1, name, category: 'primary', desc,
      ascSign, ascSignName, ascDegInSign: 0, ascDms,
      planets, byHouse, bySign,
    };
  };

  const alerts: GocharReading['alerts'] = [];
  for (const c of comparisons) {
    if (['Saturn', 'Jupiter', 'Rahu', 'Ketu', 'Moon'].includes(c.id)) {
      for (const t of c.gocharTags) {
        if (t.tone === 'danger' || t.tone === 'warn' || t.tone === 'info' || (t.tone === 'ok' && ['Saturn', 'Jupiter'].includes(c.id))) {
          alerts.push({ planet: c.id, color: c.inkColor, houseFromMoon: c.houseFromMoon, signName: c.signName, label: t.label, tone: t.tone });
        }
      }
    }
  }

  return {
    transitChart,
    comparisons,
    activeDasha,
    alerts,
    views: {
      moon: makeRef('GOCHAR', 'Chandra Gochar (from Natal Moon)', 'Transiting planets counted from your birth Moon sign.', natalMoon.signIdx, natalMoon.signName, natalMoon.dms),
      lagna: makeRef('GOCHAR', 'Lagna Gochar (from Natal Lagna)', 'Transiting planets counted from your birth Ascendant.', natalAscSign, natalChart.ascendant.signName, natalChart.ascendant.dms),
      prashna: buildVargaChart(transitChart, { key: 'PRASHNA', div: 1, name: 'Moment / Prashna Chart', category: 'primary', desc: 'Independent chart cast for the selected moment and place.' }),
    },
  };
}
