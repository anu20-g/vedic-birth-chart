'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useChart } from './ChartContext';
import { PlaceResult, searchPlaces } from '@/lib/locations';

export function BirthForm({ onSubmitted }: { onSubmitted?: () => void }) {
  const { input, setInput, showDegrees, setShowDegrees, showOuter, setShowOuter, showNextSignPct, setShowNextSignPct } = useChart();
  const [query, setQuery] = useState(input.place);
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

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
    if (val.trim().length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }
    window.setTimeout(async () => {
      const list = await searchPlaces(val);
      setResults(list);
      setOpen(list.length > 0);
    }, 220);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmitted?.();
      }}
      className="bg-paper border border-rule p-4 sm:p-5"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
          <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-stone mb-1">
            Place of Birth
          </label>
          <input
            type="text"
            className="almanac-input"
            value={query}
            placeholder="Search city..."
            onChange={(e) => handlePlaceChange(e.target.value)}
          />
          {open && results.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 bg-[#FAF6EE] border border-ink z-50 max-h-60 overflow-y-auto">
              {results.map((r, i) => (
                <button
                  key={`${r.name}-${i}`}
                  type="button"
                  onClick={() => {
                    setQuery(r.name);
                    setInput({ place: r.name, lat: Number(r.lat.toFixed(4)), lon: Number(r.lon.toFixed(4)), tz: r.tz });
                    setOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 border-b border-rule last:border-b-0 hover:bg-paperDeep flex justify-between items-center gap-2 text-xs"
                >
                  <span className="font-medium text-ink">{r.name}</span>
                  <span className="font-mono text-[10px] text-stone shrink-0">{r.tz}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <details className="mt-4 pt-3 border-t border-rule">
        <summary className="cursor-pointer text-[11px] font-semibold uppercase tracking-[0.1em] text-vermilion select-none">
          Coordinates, Ayanamsa &amp; Calculation Method
        </summary>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-3">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-stone mb-1">Latitude (°N+ / °S−)</label>
            <input type="number" step="0.0001" className="almanac-input font-mono" value={input.lat} onChange={(e) => setInput({ lat: Number(e.target.value) })} />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-stone mb-1">Longitude (°E+ / °W−)</label>
            <input type="number" step="0.0001" className="almanac-input font-mono" value={input.lon} onChange={(e) => setInput({ lon: Number(e.target.value) })} />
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
        <button type="submit" className="bg-ink text-parchment px-5 py-2 text-xs font-semibold uppercase tracking-widest hover:bg-vermilion transition-colors">
          Update Ephemeris
        </button>
      </div>
    </form>
  );
}
