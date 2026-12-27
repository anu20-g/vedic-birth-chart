'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useChart } from '@/components/ChartContext';
import { PageMotion } from '@/components/PageMotion';
import { ScienceNote } from '@/components/ScienceNote';
import { SIGNS } from '@/lib/astro';
import {
  formatOffsetMinutes,
  getUtcOffsetMinutesForLocal,
  parseOffsetString,
  PlaceResult,
  resolveTimezoneForCoords,
  reverseGeocode,
  searchPlaces,
} from '@/lib/locations';
import {
  FixedLocation,
  mergeConstraints,
  OcrWordBox,
  parseChartOcrText,
  parseSpatialWords,
  preprocessChartImage,
  PreprocessedImages,
  ReverseCandidate,
  solveBirthFromChart,
  TargetPlanetConstraint,
} from '@/lib/reverseChart';

const DEFAULT_CONSTRAINTS: TargetPlanetConstraint[] = [
  'Asc', 'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu',
].map((id) => ({ id: id as TargetPlanetConstraint['id'], signIdx: null, degInSign: null }));

function collectWordsFromPage(data: { blocks?: Array<{ paragraphs?: Array<{ lines?: Array<{ words?: OcrWordBox[] }> }> }> | null }): OcrWordBox[] {
  const words: OcrWordBox[] = [];
  if (!data?.blocks) return words;
  for (const b of data.blocks) {
    for (const p of b.paragraphs ?? []) {
      for (const l of p.lines ?? []) {
        for (const w of l.words ?? []) words.push(w);
      }
    }
  }
  return words;
}

export default function ReverseLookupPage() {
  const router = useRouter();
  const { setInput, saveCurrentChart, input } = useChart();

  // Required Fixed Location Constant (user MUST enter before solving)
  const [locQuery, setLocQuery] = useState('');
  const [locResults, setLocResults] = useState<PlaceResult[]>([]);
  const [locOpen, setLocOpen] = useState(false);
  const [locSearching, setLocSearching] = useState(false);
  const [fixedLocation, setFixedLocation] = useState<FixedLocation | null>(null);
  const [manualLat, setManualLat] = useState('');
  const [manualLon, setManualLon] = useState('');
  const [manualOffset, setManualOffset] = useState('+05:30');
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  // Image + Multi-pass OCR
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [preprocessed, setPreprocessed] = useState<PreprocessedImages | null>(null);
  const [previewMode, setPreviewMode] = useState<'original' | 'enhanced' | 'binary'>('original');
  const [ocrText, setOcrText] = useState('');
  const [ocrStatus, setOcrStatus] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  // Constraints & Search
  const [constraints, setConstraints] = useState<TargetPlanetConstraint[]>(DEFAULT_CONSTRAINTS);
  const [startYear, setStartYear] = useState(1975);
  const [endYear, setEndYear] = useState(2026);
  const [ayanamsa, setAyanamsa] = useState(input.ayanamsaSystem || 'lahiri');
  const [solving, setSolving] = useState(false);
  const [results, setResults] = useState<ReverseCandidate[] | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setLocOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const handleLocSearch = (val: string) => {
    setLocQuery(val);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (val.trim().length < 2) {
      setLocResults([]);
      setLocOpen(false);
      return;
    }
    setLocSearching(true);
    timerRef.current = window.setTimeout(async () => {
      const list = await searchPlaces(val);
      setLocResults(list);
      setLocOpen(list.length > 0);
      setLocSearching(false);
    }, 300);
  };

  const lockPlace = async (name: string, lat: number, lon: number, countryCode?: string, knownTz?: string) => {
    const tz = knownTz || (await resolveTimezoneForCoords(lat, lon, countryCode));
    const midDate = `${Math.round((startYear + endYear) / 2)}-01-15`;
    const offsetMinutes = getUtcOffsetMinutesForLocal(midDate, '12:00:00', tz);
    setLocQuery(name);
    setManualLat(lat.toFixed(6));
    setManualLon(lon.toFixed(6));
    setManualOffset(formatOffsetMinutes(offsetMinutes));
    setFixedLocation({ name, lat, lon, tz, offsetMinutes });
    setLocOpen(false);
    setStatusMsg(null);
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) { setGpsStatus('GPS unavailable in this browser.'); return; }
    setGpsStatus('Acquiring GPS…');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const res = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
        await lockPlace(res.name, res.lat, res.lon, undefined, res.tz);
        setGpsStatus(`Locked (±${Math.round(pos.coords.accuracy)} m)`);
      },
      (err) => setGpsStatus(err.message || 'Location denied.'),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleApplyManualCoords = () => {
    const lat = Number(manualLat);
    const lon = Number(manualLon);
    const offMin = parseOffsetString(manualOffset);
    if (!Number.isFinite(lat) || lat < -80 || lat > 80 || !Number.isFinite(lon) || lon < -180 || lon > 180 || offMin === null) {
      setStatusMsg('Enter valid Latitude (−80..80), Longitude (−180..180), and UTC offset (e.g. +05:30).');
      return;
    }
    const label = locQuery.trim() || `${lat.toFixed(4)}°, ${lon.toFixed(4)}°`;
    setFixedLocation({ name: label, lat, lon, tz: `UTC${formatOffsetMinutes(offMin)}`, offsetMinutes: offMin });
    setStatusMsg(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (imgUrl) URL.revokeObjectURL(imgUrl);
    const url = URL.createObjectURL(file);
    setImgUrl(url);
    setPreprocessed(null);
    setPreviewMode('original');
    setOcrText('');
    setOcrStatus('Image loaded. Click "Enhanced Multi-Pass OCR" to preprocess & extract signs/degrees.');
  };

  const handleRunOcr = async () => {
    if (!imgUrl) return;
    setScanning(true);
    setOcrStatus('Stage 1/3: Upscaling, auto-inverting dark mode & Otsu thresholding image…');
    let worker: Awaited<ReturnType<(typeof import('tesseract.js'))['createWorker']>> | null = null;
    try {
      const prep = await preprocessChartImage(imgUrl);
      setPreprocessed(prep);

      setOcrStatus(
        `Stage 2/3: Running Table Block OCR (${prep.wasInverted ? 'dark chart auto-inverted · ' : ''}${prep.width}×${prep.height}px)…`
      );
      const Tesseract = await import('tesseract.js');
      worker = await Tesseract.createWorker('eng');

      // Pass 1: High-contrast enhanced grayscale (best for planetary tables & PDF exports)
      await worker.setParameters({ tessedit_pageseg_mode: Tesseract.PSM.SINGLE_BLOCK });
      const res1 = await worker.recognize(prep.enhancedDataUrl, {}, { text: true, blocks: true });
      const text1 = res1.data?.text || '';
      const words1 = collectWordsFromPage(res1.data);

      // Pass 2: Otsu binarized black/white + SPARSE_TEXT (best for North/South diamond/box Kundlis)
      setOcrStatus('Stage 3/3: Running Sparse Kundli Grid OCR + spatial sign-number matching…');
      await worker.setParameters({ tessedit_pageseg_mode: Tesseract.PSM.SPARSE_TEXT });
      const res2 = await worker.recognize(prep.binaryDataUrl, {}, { text: true, blocks: true });
      const text2 = res2.data?.text || '';
      const words2 = collectWordsFromPage(res2.data);

      const tParsed1 = parseChartOcrText(text1);
      const tParsed2 = parseChartOcrText(text2);
      const sParsed1 = parseSpatialWords(words1);
      const sParsed2 = parseSpatialWords(words2);

      const merged = mergeConstraints(tParsed1, tParsed2, sParsed1, sParsed2);
      setConstraints(merged);
      setOcrText(`=== PASS 1 (ENHANCED TABLE) ===\n${text1}\n\n=== PASS 2 (BINARY SPARSE GRID) ===\n${text2}`);

      const foundCount = merged.filter((c) => c.signIdx !== null).length;
      const degCount = merged.filter((c) => c.degInSign !== null).length;
      const fromSpatial = merged.filter((c, i) => c.signIdx !== null && tParsed1[i].signIdx === null && tParsed2[i].signIdx === null).length;

      setOcrStatus(
        foundCount > 0
          ? `Extracted ${foundCount}/10 bodies (${degCount} with exact degrees${fromSpatial > 0 ? `, ${fromSpatial} via spatial chart layout` : ''}). Verify every row against the picture before solving.`
          : 'No clear planet/sign pairs matched. Inspect the raw OCR text or switch to Enhanced/Binary preview to check contrast, then set signs manually.'
      );
    } catch (err) {
      setOcrStatus(`OCR failed: ${err instanceof Error ? err.message : 'Unable to read image.'}`);
    } finally {
      if (worker) {
        try { await worker.terminate(); } catch { /* ignore */ }
      }
      setScanning(false);
    }
  };

  const updateConstraint = (idx: number, patch: Partial<TargetPlanetConstraint>) => {
    setConstraints((prev) => prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  };

  const handleSolve = () => {
    if (!fixedLocation) {
      setStatusMsg('Birth location is REQUIRED as a fixed constant. Search & select a city/place (or apply Lat/Lon) in Step 1 first.');
      return;
    }
    const activeCount = constraints.filter((c) => c.id !== 'Asc' && c.signIdx !== null).length;
    if (activeCount < 2) {
      setStatusMsg('Enter at least 2 planet signs (ideally Saturn, Jupiter, Sun, Moon, plus Ascendant) to recover exact DOB & time.');
      return;
    }
    setStatusMsg(null);
    setSolving(true);
    window.setTimeout(() => {
      const solved = solveBirthFromChart({
        constraints,
        startYear: Math.max(1900, Math.min(startYear, endYear)),
        endYear: Math.min(2050, Math.max(startYear, endYear)),
        ayanamsaSystem: ayanamsa,
        fixedLocation,
      }).map((cand) => {
        // Recompute DST-accurate local offset for each candidate's actual calendar date (fixes summer DST in US/UK/EU)
        if (!fixedLocation.tz.startsWith('UTC')) {
          const dstOffMin = getUtcOffsetMinutesForLocal(cand.dob, cand.tob, fixedLocation.tz);
          if (dstOffMin !== cand.offsetMinutes) {
            const shifted = new Date(cand.utcDate.getTime() + dstOffMin * 60000).toISOString();
            return {
              ...cand,
              dob: shifted.slice(0, 10),
              tob: shifted.slice(11, 19),
              offsetMinutes: dstOffMin,
              utcOffset: formatOffsetMinutes(dstOffMin),
            };
          }
        }
        return cand;
      });
      setResults(solved);
      setSolving(false);
      if (solved.length === 0) {
        setStatusMsg('No ephemeris date matched those placements in the selected year range. Widen the years or double-check sign/degree entries.');
      }
    }, 40);
  };

  const handleLoadAndSave = (cand: ReverseCandidate) => {
    const nextInput = {
      ...input,
      name: `Recovered ${cand.dob}`,
      dob: cand.dob,
      tob: cand.tob,
      lat: cand.lat,
      lon: cand.lon,
      utcOffset: cand.utcOffset,
      tz: cand.tz,
      place: cand.locationLabel,
      ayanamsaSystem: ayanamsa,
    };
    setInput(nextInput);
    saveCurrentChart(nextInput, `Recovered ${cand.dob}`);
    router.push('/');
  };

  const activePreviewUrl =
    previewMode === 'enhanced' && preprocessed ? preprocessed.enhancedDataUrl
    : previewMode === 'binary' && preprocessed ? preprocessed.binaryDataUrl
    : imgUrl;

  return (
    <PageMotion>
      <div className="pb-5 border-b border-ink">
        <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-vermilion font-bold">
          Inverse Ephemeris Solver · Fixed Birthplace + Multi-Pass Enhanced OCR
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">
          Recover Exact Date &amp; Time From a Chart Picture
        </h1>
        <p className="text-xs text-umber mt-1 max-w-3xl leading-relaxed">
          Enter the person’s <strong>birth location as a required constant</strong> (locks the horizon equations to exact coordinates), upload the chart photo for <strong>auto-inverted, Otsu-enhanced dual-pass OCR + spatial Kundli layout reading</strong>, verify the signs/degrees, and solve exact DOB and local birth time down to ±2 minutes.
        </p>
      </div>

      {/* STEP 1: REQUIRED FIXED BIRTH LOCATION CONSTANT */}
      <section className="mt-6 bg-paper border border-ink p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-vermilion font-bold">
              Step 1 · Required Constant — Exact Birth Location
            </p>
            <p className="text-xs text-umber mt-0.5">
              Mandatory so the solver pins the exact eastern horizon (Ascendant) without location guesswork.
            </p>
          </div>
          <span className={`font-mono text-[10px] uppercase font-bold px-2 py-1 border ${fixedLocation ? 'border-teal bg-tealSoft text-teal' : 'border-vermilion bg-vermilionSoft text-vermilion'}`}>
            {fixedLocation ? '✓ Location Locked' : 'Required — Not Set'}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
          <div ref={wrapRef} className="relative lg:col-span-6">
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] font-mono uppercase text-stone font-semibold">Search City / Town / Hospital *</label>
              <div className="flex gap-3 text-[10px] font-mono">
                <button
                  type="button"
                  onClick={() => void lockPlace(input.place, input.lat, input.lon, undefined, input.tz)}
                  className="text-brass hover:underline font-semibold"
                >
                  Use Active ({input.place.split(',')[0]})
                </button>
                <button type="button" onClick={handleUseGps} className="text-teal hover:underline font-semibold">
                  Use GPS
                </button>
              </div>
            </div>
            <input
              type="text"
              required
              className="almanac-input"
              value={locQuery}
              placeholder="Required: search exact birth city, town, or village…"
              onChange={(e) => handleLocSearch(e.target.value)}
            />
            {locSearching && <p className="text-[10px] font-mono text-stone mt-1">Searching OpenStreetMap…</p>}
            {gpsStatus && !locSearching && <p className="text-[10px] font-mono text-teal mt-1">{gpsStatus}</p>}
            {locOpen && locResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-card border border-ink z-50 max-h-60 overflow-y-auto">
                {locResults.map((r, i) => (
                  <button
                    key={`${r.name}-${i}`}
                    type="button"
                    onClick={() => void lockPlace(r.name, r.lat, r.lon, r.countryCode, r.tz)}
                    className="w-full text-left px-3 py-2 border-b border-rule last:border-b-0 hover:bg-paperDeep text-xs"
                  >
                    <div className="font-medium text-ink">{r.name}</div>
                    <div className="font-mono text-[10px] text-stone">{r.lat.toFixed(6)}, {r.lon.toFixed(6)}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 grid grid-cols-3 sm:grid-cols-4 gap-2 items-end">
            <div>
              <label className="block text-[10px] font-mono uppercase text-stone mb-1">Lat</label>
              <input type="number" step="0.0001" className="almanac-input py-1.5 text-xs font-mono" value={manualLat} placeholder="28.6139" onChange={(e) => setManualLat(e.target.value)} />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-stone mb-1">Lon</label>
              <input type="number" step="0.0001" className="almanac-input py-1.5 text-xs font-mono" value={manualLon} placeholder="77.2090" onChange={(e) => setManualLon(e.target.value)} />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-stone mb-1">UTC Off</label>
              <input type="text" className="almanac-input py-1.5 text-xs font-mono" value={manualOffset} placeholder="+05:30" onChange={(e) => setManualOffset(e.target.value)} />
            </div>
            <button
              type="button"
              onClick={handleApplyManualCoords}
              className="col-span-3 sm:col-span-1 border border-ink bg-card px-2 py-2 text-[10px] font-mono uppercase font-semibold hover:bg-ink hover:text-parchment transition-colors"
            >
              Lock Coords
            </button>
          </div>
        </div>

        {fixedLocation && (
          <p className="font-mono text-[11px] text-teal tabular-nums">
            Constant Locked: <strong>{fixedLocation.name}</strong> · {fixedLocation.lat.toFixed(6)}°, {fixedLocation.lon.toFixed(6)}° · {fixedLocation.tz} (UTC{formatOffsetMinutes(fixedLocation.offsetMinutes)})
          </p>
        )}
      </section>

      {/* STEP 2 & STEP 3 */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-paper border border-ink p-4 space-y-3">
            <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-stone font-bold">
              Step 2 · Upload Chart Photo &amp; Enhanced OCR
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="block w-full text-xs text-umber file:mr-3 file:py-1.5 file:px-3 file:border file:border-ink file:bg-card file:text-ink file:font-mono file:text-[11px] file:cursor-pointer hover:file:bg-paperDeep"
            />
            {imgUrl && (
              <>
                {preprocessed && (
                  <div className="flex border border-ink text-[10px] font-mono font-semibold">
                    {([
                      ['original', 'Original'],
                      ['enhanced', 'Enhanced Gray'],
                      ['binary', 'Binary B/W'],
                    ] as const).map(([m, label]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPreviewMode(m)}
                        className={`flex-1 py-1 ${previewMode === m ? 'bg-ink text-parchment' : 'text-umber hover:bg-paperDeep'}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
                <div className="border border-rule bg-card p-2 max-h-96 overflow-auto">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={activePreviewUrl || imgUrl} alt="Chart preview" className="w-full h-auto block" />
                </div>
                <button
                  type="button"
                  disabled={scanning}
                  onClick={handleRunOcr}
                  className="w-full bg-teal text-parchment py-2 text-xs font-mono uppercase tracking-wider font-semibold hover:bg-ink transition-colors disabled:opacity-50"
                >
                  {scanning ? 'Running Dual-Pass OCR…' : 'Enhanced Multi-Pass OCR Scan'}
                </button>
              </>
            )}
            {ocrStatus && <p className="text-xs font-mono text-teal leading-relaxed">{ocrStatus}</p>}
          </div>

          {ocrText && (
            <details className="border border-rule bg-card p-3">
              <summary className="text-[11px] font-mono uppercase text-stone cursor-pointer font-semibold">
                View Raw Dual-Pass OCR Output
              </summary>
              <pre className="text-[10px] font-mono text-umber mt-2 whitespace-pre-wrap max-h-56 overflow-auto">
                {ocrText}
              </pre>
            </details>
          )}
        </div>

        {/* Step 3: Verify Placements + Year Range */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-card border border-rule p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-rule">
              <h2 className="font-serif text-2xl font-semibold text-ink">Step 3 · Verify Signs &amp; Degrees</h2>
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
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
            </div>

            {statusMsg && <p className="text-xs font-mono text-vermilion">{statusMsg}</p>}

            <button
              type="button"
              disabled={solving || !fixedLocation}
              onClick={handleSolve}
              className="w-full select-none bg-ink text-parchment py-2.5 text-xs font-mono uppercase tracking-widest font-semibold hover:bg-vermilion transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {!fixedLocation
                ? 'Lock Birth Location in Step 1 First'
                : solving
                  ? 'Solving Ephemeris at Fixed Location…'
                  : 'Step 4 · Solve Exact Date & Time'}
            </button>
          </div>
        </div>
      </section>

      {/* Results */}
      {results && results.length > 0 && (
        <section className="mt-10 pt-6 border-t border-ink space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
            Recovered Date &amp; Time Candidates ({results.length})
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
                    {cand.validWindow && (
                      <p className="font-mono text-[11px] font-bold text-brass mt-0.5">
                        Valid Time Window (signs-only): {cand.validWindow}
                      </p>
                    )}
                    <p className="font-mono text-xs text-teal mt-0.5">
                      {cand.locationLabel} ({cand.lat.toFixed(5)}°, {cand.lon.toFixed(5)}°)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleLoadAndSave(cand)}
                    className="bg-ink text-parchment px-3.5 py-1.5 text-[11px] font-mono uppercase tracking-wider font-semibold hover:bg-vermilion transition-colors"
                  >
                    Load &amp; Save Chart →
                  </button>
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
          label="Why Fixed Location + Dual-Pass OCR Sharpens Accuracy"
          title="Eliminating Horizon Ambiguity & Image Artifacts"
          explanation="Because Earth rotates 15° per hour, fixing the exact birthplace (latitude, longitude) turns the Ascendant equation into a direct clock: each degree of Lagna shifts local birth time by roughly ~4 minutes. On the vision side, dark-mode inversion, 2.2× upscaling, percentile contrast stretching, Otsu binarization, dual-pass Tesseract (SINGLE_BLOCK for tables + SPARSE_TEXT for diamond/box charts), and spatial sign-number proximity matching handle screenshots, PDFs, and mobile chart photos far better than raw single-pass OCR."
          formula="LST = GAST + λ_fixed   |   Asc(t) = atan2(cos RAMC, −[sin RAMC·cos ε + tan φ_fixed·sin ε])"
        />
      </div>
    </PageMotion>
  );
}
