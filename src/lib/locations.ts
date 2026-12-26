export interface PlaceResult {
  name: string;
  lat: number;
  lon: number;
  tz: string;
}

export const PRESET_CITIES: PlaceResult[] = [
  { name: 'New Delhi, India', lat: 28.6139, lon: 77.2090, tz: 'Asia/Kolkata' },
  { name: 'Mumbai, India', lat: 19.0760, lon: 72.8777, tz: 'Asia/Kolkata' },
  { name: 'Kolkata, India', lat: 22.5726, lon: 88.3639, tz: 'Asia/Kolkata' },
  { name: 'Varanasi, India', lat: 25.3176, lon: 82.9739, tz: 'Asia/Kolkata' },
  { name: 'Bengaluru, India', lat: 12.9716, lon: 77.5946, tz: 'Asia/Kolkata' },
  { name: 'Chennai, India', lat: 13.0827, lon: 80.2707, tz: 'Asia/Kolkata' },
  { name: 'Hyderabad, India', lat: 17.3850, lon: 78.4867, tz: 'Asia/Kolkata' },
  { name: 'Jaipur, India', lat: 26.9124, lon: 75.7873, tz: 'Asia/Kolkata' },
  { name: 'Lucknow, India', lat: 26.8467, lon: 80.9462, tz: 'Asia/Kolkata' },
  { name: 'Patna, India', lat: 25.5941, lon: 85.1376, tz: 'Asia/Kolkata' },
  { name: 'London, United Kingdom', lat: 51.5072, lon: -0.1276, tz: 'Europe/London' },
  { name: 'New York, United States', lat: 40.7128, lon: -74.0060, tz: 'America/New_York' },
  { name: 'Dubai, UAE', lat: 25.2048, lon: 55.2708, tz: 'Asia/Dubai' },
  { name: 'Singapore', lat: 1.3521, lon: 103.8198, tz: 'Asia/Singapore' },
  { name: 'Tokyo, Japan', lat: 35.6762, lon: 139.6503, tz: 'Asia/Tokyo' },
  { name: 'Sydney, Australia', lat: -33.8688, lon: 151.2093, tz: 'Australia/Sydney' },
];

export async function searchPlaces(query: string): Promise<PlaceResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  try {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=en&format=json`
    );
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!Array.isArray(data.results)) return [];
    return data.results.map((r: Record<string, unknown>) => ({
      name: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
      lat: Number(r.latitude),
      lon: Number(r.longitude),
      tz: String(r.timezone || 'UTC'),
    }));
  } catch {
    const low = q.toLowerCase();
    return PRESET_CITIES.filter((c) => c.name.toLowerCase().includes(low));
  }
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
