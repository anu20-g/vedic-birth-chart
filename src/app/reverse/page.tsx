'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useChart } from '@/components/ChartContext';
import { PageMotion } from '@/components/PageMotion';
import { ScienceNote } from '@/components/ScienceNote';
import { SIGNS } from '@/lib/astro';
import { reverseGeocode } from '@/lib/locations';
import {
  parseChartOcrText,
  ReverseCandidate,
  solveBirthFromChart,
  TargetPlanetConstraint,
} from '@/lib/reverseChart';

const DEFAULT_CONSTRAINTS: TargetPlanetConstraint[] = [
  'Asc', 'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu',
].map((id) => ({ id: id as TargetPlanetConstraint['id'], signIdx: null, degInSign: null }));

const TIMEZONE_OPTIONS = [
  { label: 'India / Sri Lanka (IST +05:30)', value: '330' },
  { label: 'Nepal (+05:45)', value: '345' },
  { label: 'Bangladesh (+06:00)', value: '360' },
  { label: 'UAE / Gulf (+04:00)', value: '240' },
  { label: 'UK / UTC (+00:00)', value: '0' },
  { label: 'Central Europe (+01:00)', value: '60' },
  { label: 'Singapore (+08:00)', value: '480' },
  { label: 'Japan (+09:00)', value: '540' },
  { label: 'Australia East (+10:00)', value: '600' },
  { label: 'US Eastern (-05:00)', value: '-300' },
  { label: 'US Central (-06:00)', value: '-360' },
  { label: 'US Pacific (-08:00)', value: '-480' },
  { label: 'Search Entire Globe (no timezone)', value: 'global' },
];

export default function ReverseLookupPage() {
  const router = useRouter();
  const { setInput, saveCurrentChart, input } = useChart();

  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [ocrText, setOcrText] = useState('');
  const [ocrStatus, setOcrStatus] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  const [constraints, setConstraints] = useState<TargetPlanetConstraint[]>(DEFAULT_CONSTRAINTS);
  const [startYear, setStartYear] = useState(1975);
  const [endYear, setEndYear] = useState(2026);
  const [ayanamsa, setAyanamsa] = useState(input.ayanamsaSystem || 'lahiri');
  const [tzChoice, setTzChoice] = useState('330');

  const [solving, setSolving] = useState(false);
  const [results, setResults] = useState<ReverseCandidate[] | null>(null);
  const [resolvedNames, setResolvedNames] = useState<Record<number, string>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (imgUrl) URL.revokeObjectURL(imgUrl);
    setImgUrl(URL.createObjectURL(file));
    setOcrText('');
    setOcrStatus('Image loaded. Click "Scan Image with OCR" to extract signs & degrees automatically, or enter them manually below.');
  };

  const handleRunOcr = async () => {
    if (!imgUrl) return;
    setScanning(true);
    setOcrStatus('Loading OCR engine locally in your browser (first run downloads English traineddata)…');
    try {
      const Tesseract = await import('tesseract.js');
      const res = await Tesseract.recognize(imgUrl, 'eng', {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            setOcrStatus(`Reading chart image… ${Math.round((m.progress || 0) * 100)}%`);
          }
        },
      });
      const text = res.data?.text || '';
      setOcrText(text);
      const parsed = parseChartOcrText(text);
      const foundCount = parsed.filter((c) => c.signIdx !== null).length;
      setConstraints(parsed);
      setOcrStatus(
        foundCount > 0
          ? `Extracted ${foundCount} placement(s). Please visually verify every row against the picture before solving!`
          : 'Text was read, but no clear planet+sign rows were matched (common on diagonal diamond Kundli images). Use the raw text below and set each sign manually.'
      );
    } catch (err) {
      setOcrStatus(`OCR failed: ${err instanceof Error ? err.message : 'Unable to read image.'}`);
    } finally {
      setScanning(false);
    }
  };

  const updateConstraint = (idx: number, patch: Partial<TargetPlanetConstraint>) => {
    setConstraints((prev) => prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  };

  const handleSolve = () => {
    const activeCount = constraints.filter((c) => c.id !== 'Asc' && c.signIdx !== null).length;
    if (activeCount < 2) {
      setStatusMsg('Enter at least 2 planet signs (ideally Saturn, Jupiter, Sun, Moon, plus Ascendant) to uniquely recover date/time.');
      return;
    }
    setStatusMsg(null);
    setSolving(true);
    setResolvedNames({});
    // Allow paint before synchronous ephemeris scan
    window.setTimeout(() => {
      const offMin = tzChoice === 'global' ? null : Number(tzChoice);
      const solved = solveBirthFromChart({
        constraints,
        startYear: Math.max(1900, Math.min(startYear, endYear)),
        endYear: Math.min(2050, Math.max(startYear, endYear)),
        ayanamsaSystem: ayanamsa,
        offsetMinutes: offMin,
      });
      setResults(solved);
      setSolving(false);
      if (solved.length === 0) {
        setStatusMsg('No exact ephemeris date matched those placements in the selected year range. Widen the years or double-check sign/degree entries.');
      }
    }, 40);
  };

  const handleGeocodeResult = async (idx: number, cand: ReverseCandidate) => {
    if (cand.lat === null || cand.lon === null) return;
    setResolvedNames((m) => ({ ...m, [idx]: 'Looking up exact town/city…' }));
    const geo = await reverseGeocode(cand.lat, cand.lon);
    setResolvedNames((m) => ({ ...m, [idx]: `${geo.name} (${geo.tz})` }));
  };

  const handleLoadAndSave = (cand: ReverseCandidate, idx: number) => {
    const placeName = resolvedNames[idx]?.includes('(')
      ? resolvedNames[idx].split('(')[0].trim()
      : cand.locationLabel;
    const tzMap: Record<number, string> = {
      330: 'Asia/Kolkata', 345: 'Asia/Kathmandu', 360: 'Asia/Dhaka',
      240: 'Asia/Dubai', 0: 'UTC', 60: 'Europe/Berlin', 480: 'Asia/Singapore',
      540: 'Asia/Tokyo', 600: 'Australia/Sydney', '-300': 'America/New_York',
      '-360': 'America/Chicago', '-480': 'America/Los_Angeles',
    };
    const nextInput = {
      ...input,
      name: `Recovered ${cand.dob}`,
      dob: cand.dob,
      tob: cand.tob,
      lat: cand.lat ?? 28.6139,
      lon: cand.lon ?? 77.209,
      utcOffset: cand.utcOffset,
      tz: tzMap[cand.offsetMinutes] ?? 'UTC',
      place: placeName,
      ayanamsaSystem: ayanamsa,
    };
    setInput(nextInput);
    saveCurrentChart(nextInput, `Recovered ${cand.dob}`);
    router.push('/');
  };

  return (
    <PageMotion>
      <div className="pb-5 border-b border-ink">
        <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-vermilion font-bold">
          Inverse Ephemeris Solver · Real Client-Side OCR + VSOP87 Math
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">
          Recover Exact Date, Time &amp; Location From a Chart Picture
        </h1>
        <p className="text-xs text-umber mt-1 max-w-3xl leading-relaxed">
          Upload a screenshot or photo of a Vedic birth chart (or planetary table). Browser OCR reads visible planet signs and degrees right on your device (no server uploads). Verify each row beside your photo, then let the real VSOP87/ELP2000 astronomical solver pinpoint the matching birth date, UTC/local time, and geographic coordinate band.
        </p>
      </div>

      {/* Upload + OCR Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-paper border border-ink p-4 space-y-3">
            <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-stone font-bold">
              Step 1 · Upload Chart Picture (PNG / JPG / WEBP)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="block w-full text-xs text-umber file:mr-3 file:py-1.5 file:px-3 file:border file:border-ink file:bg-card file:text-ink file:font-mono file:text-[11px] file:cursor-pointer hover:file:bg-paperDeep"
            />
            {imgUrl && (
              <>
                <div className="border border-rule bg-card p-2 max-h-96 overflow-auto">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imgUrl} alt="Uploaded birth chart" className="w-full h-auto block" />
                </div>
                <button
                  type="button"
                  disabled={scanning}
                  onClick={handleRunOcr}
                  className="w-full bg-teal text-parchment py-2 text-xs font-mono uppercase tracking-wider font-semibold hover:bg-ink transition-colors disabled:opacity-50"
                >
                  {scanning ? 'Scanning Image…' : 'Scan Image with OCR'}
                </button>
              </>
            )}
            {ocrStatus && <p className="text-xs font-mono text-teal leading-relaxed">{ocrStatus}</p>}
          </div>

          {ocrText && (
            <details className="border border-rule bg-card p-3">
              <summary className="text-[11px] font-mono uppercase text-stone cursor-pointer font-semibold">
                View Raw Extracted OCR Text
              </summary>
              <pre className="text-[10px] font-mono text-umber mt-2 whitespace-pre-wrap max-h-48 overflow-auto">
                {ocrText}
              </pre>
            </details>
          )}
        </div>

        {/* Step 2: Verify Placements + Search Params */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-card border border-rule p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-rule">
              <h2 className="font-serif text-2xl font-semibold text-ink">Step 2 · Verify Signs &amp; Degrees</h2>
              <button
                type="button"
                onClick={() => setConstraints(DEFAULT_CONSTRAINTS.map((c) => ({ ...c })))}
                className="text-[11px] font-mono text-vermilion hover:underline"
              >
                Clear all
              </button>
            </div>

            <div className="overflow-x-auto border border-rule">
              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>Body</th>
                    <th>Sidereal Sign (Rashi)</th>
                    <th>Exact Degree in Sign (0–29.99, Optional)</th>
                  </tr>
                </thead>
                <tbody>
                  {constraints.map((c, idx) => (
                    <tr key={c.id}>
                      <td className={`font-mono font-bold ${c.id === 'Asc' ? 'text-vermilion' : 'text-ink'}`}>
                        {c.id === 'Asc' ? 'Asc (Lagna)' : c.id}
                      </td>
                      <td>
                        <select
                          className="almanac-input py-1 text-xs"
                          value={c.signIdx === null ? '' : String(c.signIdx)}
                          onChange={(e) => updateConstraint(idx, { signIdx: e.target.value === '' ? null : Number(e.target.value) })}
                        >
                          <option value="">— Unknown / Skip —</option>
                          {SIGNS.map((s) => (
                            <option key={s.id} value={String(s.id)}>
                              {s.id + 1}. {s.name} ({s.sanskrit})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max="29.99"
                          placeholder="e.g. 14.50 (blank = any deg)"
                          className="almanac-input py-1 text-xs font-mono"
                          value={c.degInSign === null ? '' : String(c.degInSign)}
                          onChange={(e) =>
                            updateConstraint(idx, {
                              degInSign: e.target.value === '' ? null : Math.max(0, Math.min(29.99, Number(e.target.value))),
                            })
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Search Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              <div>
                <label className="block text-[10px] font-mono uppercase text-stone mb-1">Start Year</label>
                <input type="number" className="almanac-input font-mono text-xs" value={startYear} min={1900} max={2040} onChange={(e) => setStartYear(Number(e.target.value))} />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-stone mb-1">End Year</label>
                <input type="number" className="almanac-input font-mono text-xs" value={endYear} min={1900} max={2050} onChange={(e) => setEndYear(Number(e.target.value))} />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-stone mb-1">Ayanamsa</label>
                <select className="almanac-input text-xs" value={ayanamsa} onChange={(e) => setAyanamsa(e.target.value)}>
                  <option value="lahiri">Lahiri</option>
                  <option value="kp">KP</option>
                  <option value="raman">B.V. Raman</option>
                  <option value="fagan">Fagan-Bradley</option>
                  <option value="tropical">Tropical</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-stone mb-1">Timezone / Country Hint</label>
                <select className="almanac-input text-xs" value={tzChoice} onChange={(e) => setTzChoice(e.target.value)}>
                  {TIMEZONE_OPTIONS.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {statusMsg && <p className="text-xs font-mono text-vermilion">{statusMsg}</p>}

            <button
              type="button"
              disabled={solving}
              onClick={handleSolve}
              className="w-full bg-ink text-parchment py-2.5 text-xs font-mono uppercase tracking-widest font-semibold hover:bg-vermilion transition-colors disabled:opacity-50"
            >
              {solving ? 'Solving Real Ephemeris Across Years…' : 'Step 3 · Solve Exact Date, Time & Location'}
            </button>
          </div>
        </div>
      </section>

      {/* Solver Results */}
      {results && results.length > 0 && (
        <section className="mt-10 pt-6 border-t border-ink space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
            Recovered Candidates ({results.length}) — Ranked by Astronomical Fit
          </h2>
          <div className="space-y-4">
            {results.map((cand, idx) => (
              <div key={`${cand.dob}-${cand.tob}-${idx}`} className={`border-l-2 ${idx === 0 ? 'border-l-teal' : 'border-l-brass'} border-t border-r border-b border-rule bg-card p-5 space-y-3`}>
                <div className="flex flex-wrap items-start justify-between gap-3 pb-2 border-b border-rule">
                  <div>
                    <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-stone">
                      Rank #{idx + 1} · Fit {cand.confidence}% · Matched {cand.matchedCount}/{cand.totalConstraints}
                    </p>
                    <h3 className="font-serif text-2xl font-semibold text-ink mt-0.5 tabular-nums">
                      {cand.dob} · {cand.tob} <span className="text-sm font-mono font-normal text-stone">(UTC{cand.utcOffset})</span>
                    </h3>
                    <p className="font-mono text-xs text-teal mt-0.5">
                      {resolvedNames[idx] || cand.locationLabel}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleGeocodeResult(idx, cand)}
                      className="border border-rule px-3 py-1.5 text-[11px] font-mono hover:border-ink transition-colors"
                    >
                      Find Nearest City Name
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadAndSave(cand, idx)}
                      className="bg-ink text-parchment px-3.5 py-1.5 text-[11px] font-mono uppercase tracking-wider font-semibold hover:bg-vermilion transition-colors"
                    >
                      Load &amp; Save Chart →
                    </button>
                  </div>
                </div>

                <p className="text-xs text-umber leading-relaxed">{cand.locationNote}</p>

                <div className="overflow-x-auto border border-rule">
                  <table className="ledger-table">
                    <thead>
                      <tr><th>Body</th><th>Input Target</th><th>Computed at {cand.dob} {cand.tob}</th><th>Error (°)</th></tr>
                    </thead>
                    <tbody>
                      {cand.perPlanetErrors.map((e) => (
                        <tr key={e.id}>
                          <td className="font-mono font-bold">{e.id}</td>
                          <td className="font-mono text-xs">{e.expected}</td>
                          <td className="font-mono text-xs">{e.actual}</td>
                          <td className={`font-mono text-xs font-bold tabular-nums ${e.errDeg <= 1 ? 'text-teal' : e.errDeg <= 3 ? 'text-brass' : 'text-vermilion'}`}>
                            {e.errDeg.toFixed(2)}°
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="mt-8">
        <ScienceNote
          label="Exact Physical Limits of Chart Inversion"
          title="Why Degrees + Timezone Determine Unique Coordinates"
          explanation="Astronomically, Saturn (~29.5 yr), Jupiter (~12 yr), and Rahu (~18.6 yr) narrow the birth date to a few days across decades; Sun pins the day of year, and Moon (~13.2°/day) pins the UTC hour (minutes if exact degrees are given). Because Earth rotates 15°/hour, a single chart’s Ascendant (Lagna) defines a 1D curve of valid (latitude, longitude) points for a given UTC instant — adding the person’s country/timezone collapses that curve to a tight local city band."
          formula="tan(φ) = −[cos(RAMC)/tan(λ_asc) + sin(RAMC)·cos(ε)] / sin(ε)"
        />
      </div>
    </PageMotion>
  );
}
