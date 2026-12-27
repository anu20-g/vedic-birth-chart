'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useChart } from './ChartContext';
import { PlaceResult, reverseGeocode, resolveTimezoneForCoords, searchPlaces } from '@/lib/locations';

export function BirthForm({ onSubmitted }: { onSubmitted?: () => void }) {
  const { input, setInput, showDegrees, setShowDegrees, showOuter, setShowOuter, showNextSignPct, setShowNextSignPct, saveCurrentChart } = useChart();
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [query, setQuery] = useState(input.place);
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setQuery(input.place);
  }, [input.place]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handlePlaceChange = (val: string) => {
    setQuery(val);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (val.trim().length < 2) {
      setResults([]);
      setOpen(false);
      setSearching(false);
      return;
    }
    setSearching(true);
    timerRef.current = window.setTimeout(async () => {
      const list = await searchPlaces(val);
      setResults(list);
      setOpen(list.length > 0);
      setSearching(false);
    }, 320);
  };

  const handleSelectPlace = async (r: PlaceResult) => {
    setQuery(r.name);
    setOpen(false);
    const tz = r.tz || (await resolveTimezoneForCoords(r.lat, r.lon, r.countryCode));
    setInput({ place: r.name, lat: r.lat, lon: r.lon, tz });
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('GPS unavailable in this browser.');
      return;
    }
    setGpsStatus('Acquiring high-accuracy GPS…');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        const resolved = await reverseGeocode(latitude, longitude);
        setQuery(resolved.name);
        setInput({ place: resolved.name, lat: resolved.lat, lon: resolved.lon, tz: resolved.tz });
        setGpsStatus(`Locked (±${Math.round(accuracy)} m)`);
      },
      (err) => {
        setGpsStatus(err.message || 'Location permission denied.');
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        saveCurrentChart();
        setSavedNotice('Saved to Library');
        window.setTimeout(() => setSavedNotice(null), 2200);
        onSubmitted?.();
      }}
      className="bg-paper border border-rule p-4 sm:p-5"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-stone mb-1">
            Native Name (Optional)
          </label>
          <input
            type="text"
            className="almanac-input"
            value={input.name}
            placeholder="e.g. Anurag"
            onChange={(e) => setInput({ name: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-stone mb-1">
            Gender
          </label>
          <select
            className="almanac-input"
            value={input.gender}
            onChange={(e) => setInput({ gender: e.target.value as 'male' | 'female' | 'other' })}
          >
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-stone mb-1">
            Date of Birth
          </label>
          <input
            type="date"
            className="almanac-input font-mono tabular-nums"
            value={input.dob}
            required
            onChange={(e) => setInput({ dob: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-stone mb-1">
            Time of Birth (24h)
          </label>
          <input
            type="time"
            step={1}
            className="almanac-input font-mono tabular-nums"
            value={input.tob}
            required
            onChange={(e) => setInput({ tob: e.target.value })}
          />
        </div>

        <div ref={wrapRef} className="relative">
          <div className="flex items-center justify-between mb-1">
            <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-stone">
              Exact Place (Street / Hospital / Village / City)
            </label>
            <button
              type="button"
              onClick={handleUseGps}
              className="text-[10px] font-mono font-semibold text-teal hover:underline"
              title="Use high-accuracy device GPS"
            >
              Use GPS
            </button>
          </div>
          <input
            type="text"
            className="almanac-input"
            value={query}
            placeholder="Search exact hospital, street, town…"
            onChange={(e) => handlePlaceChange(e.target.value)}
          />
          {searching && (
            <p className="text-[10px] font-mono text-stone mt-1">Searching OpenStreetMap…</p>
          )}
          {gpsStatus && !searching && (
            <p className="text-[10px] font-mono text-teal mt-1">{gpsStatus}</p>
          )}
          {open && results.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 bg-[#FAF6EE] border border-ink z-50 max-h-72 overflow-y-auto shadow-sm">
              {results.map((r, i) => (
                <button
                  key={`${r.name}-${i}`}
                  type="button"
                  onClick={() => handleSelectPlace(r)}
                  className="w-full text-left px-3 py-2 border-b border-rule last:border-b-0 hover:bg-paperDeep flex flex-col gap-0.5 text-xs"
                >
                  <span className="font-medium text-ink leading-snug">{r.name}</span>
                  <span className="font-mono text-[10px] text-stone tabular-nums">
                    {r.lat.toFixed(6)}, {r.lon.toFixed(6)}{r.precisionLabel ? ` · ${r.precisionLabel}` : ''}{r.tz ? ` · ${r.tz}` : ''}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Exact 6-decimal coordinates strip */}
      <div className="mt-3 pt-2 border-t border-rule/70 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-stone tabular-nums">
        <span>
          Exact Fix: <strong className="text-ink">{Math.abs(input.lat).toFixed(6)}°{input.lat >= 0 ? 'N' : 'S'}, {Math.abs(input.lon).toFixed(6)}°{input.lon >= 0 ? 'E' : 'W'}</strong>
        </span>
        <span>
          Timezone: <strong className="text-teal">{input.tz || 'UTC'} (UTC{input.utcOffset})</strong>
        </span>
      </div>

      <details className="mt-3 pt-3 border-t border-rule">
        <summary className="cursor-pointer text-[11px] font-semibold uppercase tracking-[0.1em] text-vermilion select-none">
          Manual Coordinates, Ayanamsa &amp; Calculation Method
        </summary>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-3">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-stone mb-1">Latitude (°N+ / °S−)</label>
            <input type="number" step="0.000001" className="almanac-input font-mono" value={input.lat} onChange={(e) => setInput({ lat: Number(e.target.value) })} />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-stone mb-1">Longitude (°E+ / °W−)</label>
            <input type="number" step="0.000001" className="almanac-input font-mono" value={input.lon} onChange={(e) => setInput({ lon: Number(e.target.value) })} />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-stone mb-1">UTC Offset (±HH:MM)</label>
            <input type="text" className="almanac-input font-mono" value={input.utcOffset} onChange={(e) => setInput({ utcOffset: e.target.value })} />
            <p className="text-[10px] font-mono text-teal mt-1">IANA: {input.tz}</p>
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-stone mb-1">Ayanamsa</label>
            <select className="almanac-input" value={input.ayanamsaSystem} onChange={(e) => setInput({ ayanamsaSystem: e.target.value })}>
              <option value="lahiri">Lahiri (Chitrapaksha)</option>
              <option value="kp">KP (Krishnamurti)</option>
              <option value="raman">B.V. Raman</option>
              <option value="fagan">Fagan-Bradley</option>
              <option value="tropical">Tropical (Sayana)</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-stone mb-1">Lunar Nodes (Rahu / Ketu)</label>
            <select className="almanac-input" value={input.nodeMode} onChange={(e) => setInput({ nodeMode: e.target.value as 'mean' | 'true' })}>
              <option value="mean">Mean Node (Traditional)</option>
              <option value="true">True Node (Osculating)</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-stone mb-1">House System</label>
            <select className="almanac-input" value={input.houseSystem} onChange={(e) => setInput({ houseSystem: e.target.value as 'whole_sign' | 'equal' })}>
              <option value="whole_sign">Whole Sign (Rashi Bhava)</option>
              <option value="equal">Equal House (30° from Lagna)</option>
            </select>
          </div>
        </div>
      </details>

      <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-rule">
        <div className="flex flex-wrap items-center gap-4 text-xs text-umber">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={showNextSignPct} onChange={(e) => setShowNextSignPct(e.target.checked)} className="accent-teal" />
            <span>D1 next-sign %</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={showDegrees} onChange={(e) => setShowDegrees(e.target.checked)} className="accent-vermilion" />
            <span>Degrees in chart</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={showOuter} onChange={(e) => setShowOuter(e.target.checked)} className="accent-vermilion" />
            <span>Include Uranus / Neptune / Pluto</span>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {savedNotice && <span className="text-[11px] font-mono font-semibold text-teal">{savedNotice}</span>}
          <button
            type="button"
            onClick={() => {
              const rec = saveCurrentChart();
              if (rec) {
                setSavedNotice(`Saved "${rec.label}"`);
                window.setTimeout(() => setSavedNotice(null), 2400);
              }
            }}
            className="border border-ink px-3.5 py-2 text-xs font-semibold uppercase tracking-widest text-ink hover:bg-paperDeep transition-colors"
          >
            Save Chart
          </button>
          <button type="submit" className="bg-ink text-parchment px-5 py-2 text-xs font-semibold uppercase tracking-widest hover:bg-vermilion transition-colors">
            Update &amp; Save
          </button>
        </div>
      </div>
    </form>
  );
}
