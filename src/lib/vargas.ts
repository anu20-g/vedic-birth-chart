import { SIGNS, norm360, degToDMS, ChartData, PlanetPosition } from './astro';

export interface VargaDef {
  key: string;
  div: number;
  name: string;
  category: 'primary' | 'shodash' | 'extra';
  desc: string;
  ref?: 'Moon' | 'Sun';
}

export interface VargaPlanet extends PlanetPosition {
  vSignIdx: number;
  vSignName: string;
  vSignAbbr: string;
  vSignLord: string;
  vDegInSign: number;
  vDms: string;
  vHouse: number;
}

export interface VargaChart extends VargaDef {
  ascSign: number;
  ascSignName: string;
  ascDegInSign: number;
  ascDms: string;
  planets: VargaPlanet[];
  byHouse: VargaPlanet[][];
  bySign: VargaPlanet[][];
}

function vargaSign(lonDeg: number, div: number): number {
  const lon = norm360(lonDeg);
  const sign = Math.floor(lon / 30);
  const deg = lon % 30;
  const part = Math.min(div - 1, Math.floor((deg * div) / 30));
  const odd = sign % 2 === 0;
  const mod = sign % 3;
  const elem = sign % 4;

  switch (div) {
    case 1: return sign;
    case 2: return odd ? (deg < 15 ? 4 : 3) : (deg < 15 ? 3 : 4);
    case 3: return (sign + part * 4) % 12;
    case 4: return (sign + part * 3) % 12;
    case 5: {
      const oddMap = [0, 10, 8, 2, 6];
      const evenMap = [1, 5, 11, 9, 7];
      return odd ? oddMap[part] : evenMap[part];
    }
    case 6: return ((odd ? 0 : 6) + part) % 12;
    case 7: return ((odd ? sign : sign + 6) + part) % 12;
    case 8: return ((mod === 0 ? 0 : mod === 1 ? 8 : 4) + part) % 12;
    case 9: return Math.floor((lon * 9) / 30) % 12;
    case 10: return ((odd ? sign : sign + 8) + part) % 12;
    case 11: return (((12 - sign) % 12) + part) % 12;
    case 12: return (sign + part) % 12;
    case 16: return ((mod === 0 ? 0 : mod === 1 ? 4 : 8) + part) % 12;
    case 20: return ((mod === 0 ? 0 : mod === 1 ? 8 : 4) + part) % 12;
    case 24: return ((odd ? 4 : 3) + part) % 12;
    case 27: return ((elem === 0 ? 0 : elem === 1 ? 3 : elem === 2 ? 6 : 9) + part) % 12;
    case 30:
      if (odd) {
        if (deg < 5) return 0;
        if (deg < 10) return 10;
        if (deg < 18) return 8;
        if (deg < 25) return 2;
        return 6;
      }
      if (deg < 5) return 1;
      if (deg < 12) return 5;
      if (deg < 20) return 11;
      if (deg < 25) return 9;
      return 7;
    case 40: return ((odd ? 0 : 6) + part) % 12;
    case 45: return ((mod === 0 ? 0 : mod === 1 ? 4 : 8) + part) % 12;
    case 60: return (sign + part) % 12;
    default: return Math.floor((lon * div) / 30) % 12;
  }
}

function vargaDeg(lonDeg: number, div: number): number {
  const seg = 30 / div;
  return ((norm360(lonDeg) % 30) % seg / seg) * 30;
}

export const VARGA_LIST: VargaDef[] = [
  { key: 'D1', div: 1, name: 'Rashi (Lagna Chart)', category: 'primary', desc: 'Physical constitution, temperament, and primary life overview.' },
  { key: 'D9', div: 9, name: 'Navamsha', category: 'primary', desc: 'Spouse, dharma, inner strength, and maturation of natal promises.' },
  { key: 'D2', div: 2, name: 'Hora', category: 'shodash', desc: 'Wealth, resources, and Sun/Moon financial polarity.' },
  { key: 'D3', div: 3, name: 'Drekkana', category: 'shodash', desc: 'Siblings, courage, enterprise, and physical vitality.' },
  { key: 'D4', div: 4, name: 'Chaturthamsha', category: 'shodash', desc: 'Home, land, fixed assets, and contentment.' },
  { key: 'D5', div: 5, name: 'Panchamsha', category: 'extra', desc: 'Fame, authority, merit, and following.' },
  { key: 'D6', div: 6, name: 'Shashtamsha', category: 'extra', desc: 'Health, resistance, obstacles, and disputes.' },
  { key: 'D7', div: 7, name: 'Saptamsha', category: 'shodash', desc: 'Progeny, creativity, and lineage.' },
  { key: 'D8', div: 8, name: 'Ashtamsha', category: 'extra', desc: 'Longevity, chronic patterns, and sudden shifts.' },
  { key: 'D10', div: 10, name: 'Dashamsha', category: 'shodash', desc: 'Career, vocation, public standing, and deeds.' },
  { key: 'D11', div: 11, name: 'Rudramsha', category: 'extra', desc: 'Gains, honors, and windfalls.' },
  { key: 'D12', div: 12, name: 'Dwadashamsha', category: 'shodash', desc: 'Parents, ancestry, and inherited traits.' },
  { key: 'D16', div: 16, name: 'Shodashamsha', category: 'shodash', desc: 'Vehicles, comforts, and mental ease.' },
  { key: 'D20', div: 20, name: 'Vimshamsha', category: 'shodash', desc: 'Spiritual practice, devotion, and discipline.' },
  { key: 'D24', div: 24, name: 'Chaturvimshamsha', category: 'shodash', desc: 'Education, scholarship, and wisdom (Siddhamsha).' },
  { key: 'D27', div: 27, name: 'Saptavimshamsha', category: 'shodash', desc: 'Inherent strengths, stamina, and vulnerabilities.' },
  { key: 'D30', div: 30, name: 'Trimshamsha', category: 'shodash', desc: 'Adversity, character trials, and resilience.' },
  { key: 'D40', div: 40, name: 'Khavedamsha', category: 'shodash', desc: 'Maternal lineage and auspicious/inauspicious influences.' },
  { key: 'D45', div: 45, name: 'Akshavedamsha', category: 'shodash', desc: 'Paternal lineage and ethical integrity.' },
  { key: 'D60', div: 60, name: 'Shashtiamsha', category: 'shodash', desc: 'Subtle karmic impressions and twin-chart differentiation.' },
  { key: 'MOON', div: 1, ref: 'Moon', name: 'Chandra Lagna', category: 'primary', desc: 'Mind, perception, and houses counted from natal Moon.' },
  { key: 'SUN', div: 1, ref: 'Sun', name: 'Surya Lagna', category: 'extra', desc: 'Vitality, authority, and houses counted from natal Sun.' },
];

export function buildVargaChart(chart: ChartData, def: VargaDef): VargaChart {
  let ascSign: number;
  let ascDegInSign: number;

  if (def.ref) {
    const refP = chart.planets.find((p) => p.id === def.ref)!;
    ascSign = refP.signIdx;
    ascDegInSign = refP.degInSign;
  } else {
    ascSign = vargaSign(chart.ascendant.siderealLon, def.div);
    ascDegInSign = vargaDeg(chart.ascendant.siderealLon, def.div);
  }

  const planets: VargaPlanet[] = chart.planets.map((p) => {
    const signIdx = def.ref ? p.signIdx : vargaSign(p.siderealLon, def.div);
    const degInSign = def.ref ? p.degInSign : vargaDeg(p.siderealLon, def.div);
    const house = ((signIdx - ascSign + 12) % 12) + 1;
    return {
      ...p,
      vSignIdx: signIdx,
      vSignName: SIGNS[signIdx].name,
      vSignAbbr: SIGNS[signIdx].abbr,
      vSignLord: SIGNS[signIdx].lord,
      vDegInSign: degInSign,
      vDms: degToDMS(degInSign),
      vHouse: house,
    };
  });

  const byHouse: VargaPlanet[][] = Array.from({ length: 12 }, () => []);
  const bySign: VargaPlanet[][] = Array.from({ length: 12 }, () => []);
  for (const p of planets) {
    byHouse[p.vHouse - 1].push(p);
    bySign[p.vSignIdx].push(p);
  }

  return {
    ...def,
    ascSign,
    ascSignName: SIGNS[ascSign].name,
    ascDegInSign,
    ascDms: degToDMS(ascDegInSign),
    planets,
    byHouse,
    bySign,
  };
}
