export interface PlaceResult {
  name: string;
  lat: number;
  lon: number;
  tz: string;
  countryCode?: string;
  precisionLabel?: string;
}

export const PRESET_CITIES: PlaceResult[] = [
  { name: 'New Delhi, India', lat: 28.613939, lon: 77.209021, tz: 'Asia/Kolkata', countryCode: 'in' },
  { name: 'Mumbai, Maharashtra, India', lat: 19.076090, lon: 72.877426, tz: 'Asia/Kolkata', countryCode: 'in' },
  { name: 'Kolkata, West Bengal, India', lat: 22.572645, lon: 88.363892, tz: 'Asia/Kolkata', countryCode: 'in' },
  { name: 'Varanasi, Uttar Pradesh, India', lat: 25.317644, lon: 82.973915, tz: 'Asia/Kolkata', countryCode: 'in' },
  { name: 'Bengaluru, Karnataka, India', lat: 12.971599, lon: 77.594566, tz: 'Asia/Kolkata', countryCode: 'in' },
  { name: 'Chennai, Tamil Nadu, India', lat: 13.082680, lon: 80.270721, tz: 'Asia/Kolkata', countryCode: 'in' },
  { name: 'Hyderabad, Telangana, India', lat: 17.385044, lon: 78.486671, tz: 'Asia/Kolkata', countryCode: 'in' },
  { name: 'Jaipur, Rajasthan, India', lat: 26.912434, lon: 75.787270, tz: 'Asia/Kolkata', countryCode: 'in' },
  { name: 'Lucknow, Uttar Pradesh, India', lat: 26.846695, lon: 80.946167, tz: 'Asia/Kolkata', countryCode: 'in' },
  { name: 'Patna, Bihar, India', lat: 25.594095, lon: 85.137566, tz: 'Asia/Kolkata', countryCode: 'in' },
  { name: 'London, United Kingdom', lat: 51.507351, lon: -0.127758, tz: 'Europe/London', countryCode: 'gb' },
  { name: 'New York, United States', lat: 40.712776, lon: -74.005974, tz: 'America/New_York', countryCode: 'us' },
  { name: 'Dubai, United Arab Emirates', lat: 25.204849, lon: 55.270782, tz: 'Asia/Dubai', countryCode: 'ae' },
  { name: 'Singapore', lat: 1.352083, lon: 103.819839, tz: 'Asia/Singapore', countryCode: 'sg' },
  { name: 'Tokyo, Japan', lat: 35.676192, lon: 139.650311, tz: 'Asia/Tokyo', countryCode: 'jp' },
  { name: 'Sydney, Australia', lat: -33.868820, lon: 151.209290, tz: 'Australia/Sydney', countryCode: 'au' },
];

/**
 * Resolves exact IANA timezone for arbitrary lat/lon coordinates.
 * Uses country-code fast path for India (single timezone) and TimeAPI.io for global coordinates.
 */
export async function resolveTimezoneForCoords(lat: number, lon: number, countryCode?: string): Promise<string> {
  if (countryCode?.toLowerCase() === 'in') return 'Asia/Kolkata';

  try {
    const res = await fetch(`https://timeapi.io/api/TimeZone/coordinate?latitude=${lat.toFixed(6)}&longitude=${lon.toFixed(6)}`);
    if (res.ok) {
      const data = await res.json();
      if (data?.timeZone) return String(data.timeZone);
    }
  } catch {
    // fall through
  }

  // Fallback: longitude-based rough offset timezone unavailable -> browser TZ or UTC
  return 'UTC';
}

/**
 * High-accuracy geocoding using OpenStreetMap Nominatim (street, hospital, village, town, ward, city)
 * with Open-Meteo fallback so even exact localities resolve to 6 decimal places.
 */
export async function searchPlaces(query: string): Promise<PlaceResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  // Primary: OpenStreetMap Nominatim (sub-meter address/village/hospital/town precision)
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=10&accept-language=en&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return data.map((r: Record<string, unknown>) => {
          const addr = (r.address || {}) as Record<string, string>;
          const cc = addr.country_code?.toLowerCase();
          const typeLabel = String(r.type || r.category || '').replace(/_/g, ' ');
          return {
            name: String(r.display_name || ''),
            lat: Number(Number(r.lat).toFixed(6)),
            lon: Number(Number(r.lon).toFixed(6)),
            tz: cc === 'in' ? 'Asia/Kolkata' : '',
            countryCode: cc,
            precisionLabel: typeLabel ? typeLabel : undefined,
          };
        });
      }
    }
  } catch {
    // fallback to Open-Meteo below
  }

  // Secondary: Open-Meteo Geocoding
  try {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=en&format=json`
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.results)) {
        return data.results.map((r: Record<string, unknown>) => ({
          name: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
          lat: Number(Number(r.latitude).toFixed(6)),
          lon: Number(Number(r.longitude).toFixed(6)),
          tz: String(r.timezone || 'UTC'),
          countryCode: String(r.country_code || '').toLowerCase(),
        }));
      }
    }
  } catch {
    // offline fallback
  }

  const low = q.toLowerCase();
  return PRESET_CITIES.filter((c) => c.name.toLowerCase().includes(low));
}

/**
 * Reverse-geocodes exact GPS coordinates into a human-readable street/town address.
 */
export async function reverseGeocode(lat: number, lon: number): Promise<PlaceResult> {
  const latFixed = Number(lat.toFixed(6));
  const lonFixed = Number(lon.toFixed(6));
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=en&lat=${latFixed}&lon=${lonFixed}`
    );
    if (res.ok) {
      const data = await res.json();
      const addr = (data.address || {}) as Record<string, string>;
      const cc = addr.country_code?.toLowerCase();
      const tz = await resolveTimezoneForCoords(latFixed, lonFixed, cc);
      return {
        name: String(data.display_name || `${latFixed}, ${lonFixed}`),
        lat: latFixed,
        lon: lonFixed,
        tz,
        countryCode: cc,
        precisionLabel: 'GPS',
      };
    }
  } catch {
    // ignore
  }
  const tz = await resolveTimezoneForCoords(latFixed, lonFixed);
  return { name: `${latFixed}, ${lonFixed}`, lat: latFixed, lon: lonFixed, tz, precisionLabel: 'GPS' };
}

export function getUtcOffsetMinutesForLocal(dateStr: string, timeStr: string, timeZone: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh = 0, mm = 0, ss = 0] = timeStr.split(':').map(Number);
  const approxUtc = Date.UTC(y, m - 1, d, hh, mm, ss);
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    const getOff = (ms: number) => {
      const map: Record<string, number> = {};
      for (const p of fmt.formatToParts(new Date(ms))) {
        if (p.type !== 'literal') map[p.type] = Number(p.value);
      }
      const asUtc = Date.UTC(map.year, map.month - 1, map.day, map.hour === 24 ? 0 : map.hour, map.minute, map.second);
      return (asUtc - ms) / 60000;
    };
    const off1 = getOff(approxUtc);
    return Math.round(getOff(approxUtc - off1 * 60000));
  } catch {
    return 0;
  }
}

export function formatOffsetMinutes(offsetMin: number): string {
  const sign = offsetMin >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMin);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
}

export function parseOffsetString(str: string): number | null {
  const m = String(str).trim().match(/^([+-]?)(\d{1,2})(?::?(\d{2}))?$/);
  if (!m) return null;
  const sign = m[1] === '-' ? -1 : 1;
  const hh = Number(m[2]);
  const mm = Number(m[3] || 0);
  if (hh > 14 || mm > 59) return null;
  return sign * (hh * 60 + mm);
}

export function localToUtcDate(dateStr: string, timeStr: string, offsetMinutes: number): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh = 0, mm = 0, ss = 0] = timeStr.split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm, ss) - offsetMinutes * 60000);
}
