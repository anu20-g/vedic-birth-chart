import * as Astro from 'astronomy-engine';
import {
  ChartData,
  computeAnglesTropical,
  computeAyanamsa,
  degToDMS,
  getJulianDay,
  getNakshatraInfo,
  norm360,
  SIGNS,
} from './astro';

export type BodyCategory = 'Navagraha' | 'Outer' | 'Minor & Lunar' | 'Upagraha' | 'Special Lagna';

export interface CelestialBody24 {
  id: string;
  sanskrit: string;
  symbol: string;
  inkColor: string;
  category: BodyCategory;
  tropicalLon: number;
  siderealLon: number;
  signIdx: number;
  signName: string;
  signAbbr: string;
  signLord: string;
  degInSign: number;
  dms: string;
  fullDms: string;
  house: number;
  nakshatra: string;
  nakLord: string;
  pada: number;
  speedDegPerDay: number | null;
  status: string;
  formula: string;
  effect: string;
}

const DAY_SATURN_PART = [6, 5, 4, 3, 2, 1, 0]; // Sun=6 .. Sat=0 (0-based out of 8)
const NIGHT_SATURN_PART = [2, 1, 0, 6, 5, 4, 3]; // Sun=2 .. Sat=3

const PLANET_EFFECT: Record<string, string> = {
  Sun: 'Soul, vitality, authority, father, leadership, and core ego expression.',
  Moon: 'Mind, emotions, mother, comfort, memory, and public responsiveness.',
  Mars: 'Drive, courage, initiative, physical energy, engineering, and conflict style.',
  Mercury: 'Intellect, speech, math, commerce, humor, writing, and analytical agility.',
  Jupiter: 'Wisdom, wealth growth, ethics, mentors, children, and expansion.',
  Venus: 'Love, marriage, luxury, aesthetics, harmony, art, and comfort.',
  Saturn: 'Discipline, endurance, karma, delays, structure, duty, and mastery.',
  Rahu: 'Ambition, obsession, foreign/frontier ties, tech, and unconventional leaps.',
  Ketu: 'Detachment, intuition, research depth, spiritual insight, and past mastery.',
  Uranus: 'Originality, sudden shifts, invention, rebellion, and breakthroughs.',
  Neptune: 'Imagination, spirituality, empathy, music, mysticism, and illusions.',
  Pluto: 'Root transformation, intensity, power dynamics, crisis renewal, and depth.',
};

/**
 * Computes 2060 Chiron geocentric ecliptic tropical longitude using JPL Horizons
 * osculating elements (epoch JD 2461200.5 = 2026-06-09 TDB) + Kepler solver.
 */
function computeChironTropicalLon(date: Date): number {
  const jd = getJulianDay(date);
  const dtDays = jd - 2461200.5;
  const a = 13.684; // AU
  const e = 0.3798;
  const inc = (6.931 * Math.PI) / 180;
  const bigOmega = (209.296 * Math.PI) / 180;
  const smallOmega = (339.288 * Math.PI) / 180;
  const M0 = 216.720; // deg at epoch
  const nDegPerDay = 0.9856076686 / Math.pow(a, 1.5);
  const M = ((norm360(M0 + nDegPerDay * dtDays)) * Math.PI) / 180;

  // Solve Kepler's equation E - e*sin(E) = M via Newton-Raphson
  let E = M;
  for (let i = 0; i < 8; i++) {
    E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  }
  const xOrb = a * (Math.cos(E) - e);
  const yOrb = a * Math.sqrt(1 - e * e) * Math.sin(E);

  // Rotate orbital plane -> J2000 ecliptic heliocentric coordinates
  const cosO = Math.cos(bigOmega), sinO = Math.sin(bigOmega);
  const cosW = Math.cos(smallOmega), sinW = Math.sin(smallOmega);
  const cosI = Math.cos(inc), sinI = Math.sin(inc);

  const px = cosO * cosW - sinO * sinW * cosI;
  const py = sinO * cosW + cosO * sinW * cosI;
  const qx = -cosO * sinW - sinO * cosW * cosI;
  const qy = -sinO * sinW + cosO * cosW * cosI;

  const hx = px * xOrb + qx * yOrb;
  const hy = py * xOrb + qy * yOrb;

  // Convert Earth equatorial heliocentric vector -> ecliptic J2000 (obliquity 23.4392911°)
  const earthEq = Astro.HelioVector(Astro.Body.Earth, date);
  const eps0 = (23.4392911 * Math.PI) / 180;
  const ex = earthEq.x;
  const ey = earthEq.y * Math.cos(eps0) + earthEq.z * Math.sin(eps0);

  const dx = hx - ex;
  const dy = hy - ey;
  const lonJ2000 = norm360((Math.atan2(dy, dx) * 180) / Math.PI);

  // Precess J2000 -> true-of-date tropical longitude
  const T = (jd - 2451545.0) / 36525.0;
  const precDeg = (5029.0966 * T + 1.11113 * T * T) / 3600.0;
  return norm360(lonJ2000 + precDeg);
}

/**
 * Mean Black Moon Lilith (Mean Lunar Apogee) — Meeus Astronomical Algorithms Ch. 47.
 */
function computeLilithTropicalLon(date: Date): number {
  const jd = getJulianDay(date);
  const T = (jd - 2451545.0) / 36525.0;
  const perigee =
    83.3532465 +
    4069.0137287 * T -
    0.01032 * T * T -
    (T * T * T) / 80053 +
    (T * T * T * T) / 18999000;
  return norm360(perigee + 180);
}

function makeDerivedBody(params: {
  id: string;
  sanskrit: string;
  symbol: string;
  inkColor: string;
  category: BodyCategory;
  siderealLon: number;
  ayanamsa: number;
  ascSignIdx: number;
  status: string;
  formula: string;
  effect: string;
}): CelestialBody24 {
  const sid = norm360(params.siderealLon);
  const trop = norm360(sid + params.ayanamsa);
  const sIdx = Math.floor(sid / 30);
  const sign = SIGNS[sIdx];
  const degIn = sid % 30;
  const nak = getNakshatraInfo(sid);
  const house = ((sIdx - params.ascSignIdx + 12) % 12) + 1;
  return {
    id: params.id,
    sanskrit: params.sanskrit,
    symbol: params.symbol,
    inkColor: params.inkColor,
    category: params.category,
    tropicalLon: trop,
    siderealLon: sid,
    signIdx: sIdx,
    signName: sign.name,
    signAbbr: sign.abbr,
    signLord: sign.lord,
    degInSign: degIn,
    dms: degToDMS(degIn),
    fullDms: degToDMS(sid),
    house,
    nakshatra: nak.name,
    nakLord: nak.lord,
    pada: nak.pada,
    speedDegPerDay: null,
    status: params.status,
    formula: params.formula,
    effect: params.effect,
  };
}

/**
 * Finds sunrise before birth (and next sunset/sunrise) for exact BPHS Gulika, Hora Lagna & Ghati Lagna.
 */
function findLocalSunriseBracket(utcDate: Date, lat: number, lon: number) {
  const obs = new Astro.Observer(lat, lon, 0);
  const prevRise = Astro.SearchRiseSet(Astro.Body.Sun, obs, +1, new Date(utcDate.getTime() - 26 * 3600000), 2);
  const prevSet = Astro.SearchRiseSet(Astro.Body.Sun, obs, -1, new Date(utcDate.getTime() - 26 * 3600000), 2);
  const nextRise = Astro.SearchRiseSet(Astro.Body.Sun, obs, +1, utcDate, 2);
  const nextSet = Astro.SearchRiseSet(Astro.Body.Sun, obs, -1, utcDate, 2);

  if (!prevRise || !nextRise || !prevSet || !nextSet) return null;

  // Determine whether birth is daytime (prevRise <= utcDate < nextSet)
  const isDay = prevRise.date.getTime() <= utcDate.getTime() &&
    (prevSet.date.getTime() < prevRise.date.getTime() || utcDate.getTime() < prevSet.date.getTime());

  const riseUtc = prevRise.date;
  const setUtc = prevSet.date.getTime() > prevRise.date.getTime() ? prevSet.date : nextSet.date;
  return { riseUtc, setUtc, nextRiseUtc: nextRise.date, isDay };
}

export function computeAll24Bodies(chart: ChartData): CelestialBody24[] {
  const ayan = chart.ayanamsa;
  const ascSign = chart.ascendant.signIdx;
  const sun = chart.planets.find((p) => p.id === 'Sun')!;
  const moon = chart.planets.find((p) => p.id === 'Moon')!;

  // 1–12: Existing real VSOP87 / ELP2000 planets
  const base12: CelestialBody24[] = chart.planets.map((p) => ({
    id: p.id,
    sanskrit: p.sanskrit,
    symbol: p.symbol,
    inkColor: p.inkColor,
    category: p.group === 'Navagraha' ? 'Navagraha' : 'Outer',
    tropicalLon: p.tropicalLon,
    siderealLon: p.siderealLon,
    signIdx: p.signIdx,
    signName: p.signName,
    signAbbr: p.signAbbr,
    signLord: p.signLord,
    degInSign: p.degInSign,
    dms: p.dms,
    fullDms: p.fullDms,
    house: p.house,
    nakshatra: p.nakshatra,
    nakLord: p.nakLord,
    pada: p.pada,
    speedDegPerDay: p.speedDegPerDay,
    status: `${p.dignity}${p.isRetrograde ? ' · R' : ''}${p.isCombust ? ' · C' : ''}`,
    formula: p.id === 'Rahu' || p.id === 'Ketu' ? `Lunar node (${chart.nodeMode})` : 'VSOP87 / ELP2000 geocentric',
    effect: PLANET_EFFECT[p.id] || 'Major planetary influence.',
  }));

  // 13–15: Minor Planet & Lunar/Solar Sensitive Points
  const chironTrop = computeChironTropicalLon(chart.utcDate);
  const lilithTrop = computeLilithTropicalLon(chart.utcDate);
  const isDayBirth = sun.house >= 7; // Houses 7–12 sit above horizon
  const fortuneSid = isDayBirth
    ? norm360(chart.ascendant.siderealLon + moon.siderealLon - sun.siderealLon)
    : norm360(chart.ascendant.siderealLon + sun.siderealLon - moon.siderealLon);

  const minor3: CelestialBody24[] = [
    makeDerivedBody({
      id: 'Chiron', sanskrit: 'Chiron (Centaur)', symbol: '⚷', inkColor: '#1B5450', category: 'Minor & Lunar',
      siderealLon: chironTrop - ayan, ayanamsa: ayan, ascSignIdx: ascSign, status: 'Minor Planet',
      formula: 'JPL 2060 Chiron Keplerian orbit (epoch JD 2461200.5)',
      effect: 'Core inner wound, mentoring strength, healing craft, and teaching what you overcame.',
    }),
    makeDerivedBody({
      id: 'Lilith', sanskrit: 'Mean Apogee (BML)', symbol: '⚸', inkColor: '#581C3E', category: 'Minor & Lunar',
      siderealLon: lilithTrop - ayan, ayanamsa: ayan, ascSignIdx: ascSign, status: 'Lunar Apogee',
      formula: 'Meeus Ch. 47 mean lunar perigee + 180°',
      effect: 'Untamed independence, fierce boundaries, raw magnetic desire, and shadow instincts.',
    }),
    makeDerivedBody({
      id: 'Part of Fortune', sanskrit: 'Bhagya Sahama', symbol: '⊗', inkColor: '#8A6518', category: 'Minor & Lunar',
      siderealLon: fortuneSid, ayanamsa: ayan, ascSignIdx: ascSign, status: isDayBirth ? 'Day Chart' : 'Night Chart',
      formula: isDayBirth ? 'Asc + Moon − Sun (Day)' : 'Asc + Sun − Moon (Night)',
      effect: 'Material ease, fortunate timing, worldly flow, and where effort compounds naturally.',
    }),
  ];

  // 16–20: 5 Classical BPHS Aprakashita Upagrahas (Shadow Planets from Sun)
  const dhuma = norm360(sun.siderealLon + 133 + 20 / 60);
  const vyatipata = norm360(360 - dhuma);
  const parivesha = norm360(vyatipata + 180);
  const indrachapa = norm360(360 - parivesha);
  const upaketu = norm360(indrachapa + 16 + 40 / 60);

  const upagrahas5: CelestialBody24[] = [
    makeDerivedBody({
      id: 'Dhuma', sanskrit: 'Dhuma (Smoke)', symbol: '◌', inkColor: '#57534E', category: 'Upagraha',
      siderealLon: dhuma, ayanamsa: ayan, ascSignIdx: ascSign, status: 'BPHS Upagraha',
      formula: 'Sun + 133° 20′ (BPHS Ch. 3)',
      effect: 'Heat, hidden friction, sudden anger/smoke-like confusion; calls for calm patience.',
    }),
    makeDerivedBody({
      id: 'Vyatipata', sanskrit: 'Vyatipata', symbol: '⊘', inkColor: '#9A3412', category: 'Upagraha',
      siderealLon: vyatipata, ayanamsa: ayan, ascSignIdx: ascSign, status: 'BPHS Upagraha',
      formula: '360° − Dhuma (BPHS Ch. 3)',
      effect: 'Sudden reversals, abrupt turning points, and tests requiring adaptability.',
    }),
    makeDerivedBody({
      id: 'Parivesha', sanskrit: 'Parivesha (Halo)', symbol: '◎', inkColor: '#8A6518', category: 'Upagraha',
      siderealLon: parivesha, ayanamsa: ayan, ascSignIdx: ascSign, status: 'BPHS Upagraha',
      formula: 'Vyatipata + 180° (BPHS Ch. 3)',
      effect: 'Protective enclosure, family boundary themes, and learning calm self-sufficiency.',
    }),
    makeDerivedBody({
      id: 'Indrachapa', sanskrit: 'Kodanda (Rainbow)', symbol: '⌒', inkColor: '#1B5E3F', category: 'Upagraha',
      siderealLon: indrachapa, ayanamsa: ayan, ascSignIdx: ascSign, status: 'BPHS Upagraha',
      formula: '360° − Parivesha (BPHS Ch. 3)',
      effect: 'Resilience, colorful adaptability, sudden helpful allies, and recovery after setbacks.',
    }),
    makeDerivedBody({
      id: 'Upaketu', sanskrit: 'Upaketu (Shikhi)', symbol: '☄', inkColor: '#736A61', category: 'Upagraha',
      siderealLon: upaketu, ayanamsa: ayan, ascSignIdx: ascSign, status: 'BPHS Upagraha',
      formula: 'Indrachapa + 16° 40′ (= Sun − 30°)',
      effect: 'Detachment, karmic cleansing, sudden realizations, and releasing outdated attachments.',
    }),
  ];

  // 21–24: Gulika + 3 Classical Special Lagnas (HL, GL, SL)
  const bracket = findLocalSunriseBracket(chart.utcDate, chart.lat, chart.lon);
  let gulikaSid = norm360(chart.ascendant.siderealLon + 120); // rare polar fallback only
  let hlSid = norm360(sun.siderealLon);
  let glSid = norm360(sun.siderealLon);
  let sunriseNote = 'Sunrise fallback';

  if (bracket) {
    const minsSinceRise = Math.max(0, (chart.utcDate.getTime() - bracket.riseUtc.getTime()) / 60000);
    const ayanRise = computeAyanamsa(bracket.riseUtc, chart.ayanamsaSystem);
    const sunAtRiseSid = norm360(Astro.SunPosition(bracket.riseUtc).elon - ayanRise);
    hlSid = norm360(sunAtRiseSid + minsSinceRise * 0.5); // 30° per hour
    glSid = norm360(sunAtRiseSid + minsSinceRise * 1.25); // 30° per 24-min Ghati

    const localWeekday = new Date(bracket.riseUtc.getTime() + (chart.lon / 15) * 3600000).getUTCDay();
    if (bracket.isDay) {
      const segDur = (bracket.setUtc.getTime() - bracket.riseUtc.getTime()) / 8;
      const gTime = new Date(bracket.riseUtc.getTime() + DAY_SATURN_PART[localWeekday] * segDur);
      gulikaSid = norm360(computeAnglesTropical(gTime, chart.lat, chart.lon).ascTrop - computeAyanamsa(gTime, chart.ayanamsaSystem));
      sunriseNote = `Day birth · Saturn segment #${DAY_SATURN_PART[localWeekday] + 1}/8`;
    } else {
      const segDur = (bracket.nextRiseUtc.getTime() - bracket.setUtc.getTime()) / 8;
      const gTime = new Date(bracket.setUtc.getTime() + NIGHT_SATURN_PART[localWeekday] * segDur);
      gulikaSid = norm360(computeAnglesTropical(gTime, chart.lat, chart.lon).ascTrop - computeAyanamsa(gTime, chart.ayanamsaSystem));
      sunriseNote = `Night birth · Saturn segment #${NIGHT_SATURN_PART[localWeekday] + 1}/8`;
    }
  }

  const moonNakFrac = getNakshatraInfo(moon.siderealLon).fractionInNak;
  const sriLagnaSid = norm360(chart.ascendant.siderealLon + moonNakFrac * 360);

  const specials4: CelestialBody24[] = [
    makeDerivedBody({
      id: 'Gulika', sanskrit: 'Gulika / Mandi', symbol: '⊕', inkColor: '#1E293B', category: 'Special Lagna',
      siderealLon: gulikaSid, ayanamsa: ayan, ascSignIdx: ascSign, status: sunriseNote,
      formula: 'Ascendant at Saturn 1/8th weekday slot (BPHS Ch. 3)',
      effect: 'Heavy karmic residue, delays, deep focus, and obstacles that demand disciplined remediation.',
    }),
    makeDerivedBody({
      id: 'Hora Lagna', sanskrit: 'Hora Lagna (HL)', symbol: 'HL', inkColor: '#8A6518', category: 'Special Lagna',
      siderealLon: hlSid, ayanamsa: ayan, ascSignIdx: ascSign, status: 'Wealth Lagna',
      formula: 'Sun(sunrise) + 30°/hr elapsed (BPHS Ch. 5)',
      effect: 'Primary wealth-generation angle; planets aspecting or sitting here strongly shape finances.',
    }),
    makeDerivedBody({
      id: 'Ghati Lagna', sanskrit: 'Ghati Lagna (GL)', symbol: 'GL', inkColor: '#B03A1E', category: 'Special Lagna',
      siderealLon: glSid, ayanamsa: ayan, ascSignIdx: ascSign, status: 'Power Lagna',
      formula: 'Sun(sunrise) + 30°/24 min (BPHS Ch. 5)',
      effect: 'Fame, political/social authority, status jumps, and visibility in society.',
    }),
    makeDerivedBody({
      id: 'Sri Lagna', sanskrit: 'Sri Lagna (SL)', symbol: 'SL', inkColor: '#1B5450', category: 'Special Lagna',
      siderealLon: sriLagnaSid, ayanamsa: ayan, ascSignIdx: ascSign, status: 'Prosperity Point',
      formula: 'Asc + (Moon Nakshatra fraction × 360°)',
      effect: 'Lakshmi / steady prosperity blessing; strong during Dashas linked to this sign or its lord.',
    }),
  ];

  return [...base12, ...minor3, ...upagrahas5, ...specials4];
}
