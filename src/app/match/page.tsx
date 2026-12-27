'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useChart } from '@/components/ChartContext';
import { PageMotion } from '@/components/PageMotion';
import { ScienceNote } from '@/components/ScienceNote';
import { KundliSVG } from '@/components/KundliSVG';
import { EncyclopedicDossier } from '@/components/EncyclopedicDossier';
import { calculateChart } from '@/lib/astro';
import { buildVargaChart, VARGA_LIST } from '@/lib/vargas';
import { computeCompatibility } from '@/lib/compatibility';
import {
  PlaceResult,
  getUtcOffsetMinutesForLocal,
  formatOffsetMinutes,
  localToUtcDate,
  parseOffsetString,
  resolveTimezoneForCoords,
  searchPlaces,
} from '@/lib/locations';

import {
  clearLockout,
  decryptVaultJson,
  EncryptedRecord,
  encryptVaultJson,
  getLockoutState,
  recordFailedAttempt,
  unlockVaultWithPassword,
} from '@/lib/vaultCrypto';

const VAULT_STORAGE_KEY = 'jyotish_match_vault_v2';
const LEGACY_B_ACTIVE_KEY = 'jyotish_candidate_b_active_v1';
const LEGACY_B_SAVED_KEY = 'jyotish_candidate_b_profiles_v1';
const LEGACY_UNLOCK_KEY = 'jyotish_match_unlocked_v1';
const INACTIVITY_LOCK_MS = 10 * 60 * 1000; // Auto-lock after 10 min idle

interface SavedCandidateB {
  id: string;
  label: string;
  name: string;
  gender: 'male' | 'female' | 'other';
  dob: string;
  tob: string;
  place: string;
  lat: number;
  lon: number;
  tz: string;
  offset: string;
}

interface VaultPayload {
  active: {
    name: string;
    gender: 'male' | 'female' | 'other';
    dob: string;
    tob: string;
    place: string;
    lat: number;
    lon: number;
    tz: string;
    offset: string;
  };
  saved: SavedCandidateB[];
}

const fmt = (d: Date) => d.toISOString().slice(0, 10);

export default function MatchPage() {
  const { chart: chartA, input: inputA, setInput: setInputA, savedCharts, chartStyle, showOuter } = useChart();
  const [vaultKey, setVaultKey] = useState<CryptoKey | null>(null);
  const [pwInput, setPwInput] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [plateView, setPlateView] = useState<'D1' | 'D9'>('D1');

  const unlocked = vaultKey !== null;

  const [bName, setBName] = useState('');
  const [bGender, setBGender] = useState<'male' | 'female' | 'other'>(inputA.gender === 'male' ? 'female' : 'male');
  const [bDob, setBDob] = useState('2001-05-14');
  const [bTob, setBTob] = useState('09:30:00');
  const [bPlace, setBPlace] = useState('Mumbai, Maharashtra, India');
  const [bLat, setBLat] = useState(19.07609);
  const [bLon, setBLon] = useState(72.877426);
  const [bTz, setBTz] = useState('Asia/Kolkata');
  const [bOffset, setBOffset] = useState('+05:30');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [openDrop, setOpenDrop] = useState(false);
  const [savedProfiles, setSavedProfiles] = useState<SavedCandidateB[]>([]);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [bHydrated, setBHydrated] = useState(false);
  const timerRef = useRef<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Clean up any legacy sessionStorage bypass flag & monitor brute-force cooldown
  useEffect(() => {
    try { sessionStorage.removeItem(LEGACY_UNLOCK_KEY); } catch { /* ignore */ }
    const tick = () => {
      const st = getLockoutState();
      const rem = Math.max(0, Math.ceil((st.lockedUntilMs - Date.now()) / 1000));
      setCooldownSec(rem);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Auto-lock after 10 minutes of inactivity (wipes in-memory CryptoKey)
  useEffect(() => {
    if (!vaultKey) return;
    let idleTimer = window.setTimeout(() => handleLock(), INACTIVITY_LOCK_MS);
    const resetIdle = () => {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => handleLock(), INACTIVITY_LOCK_MS);
    };
    const evs = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    evs.forEach((e) => window.addEventListener(e, resetIdle, { passive: true }));
    return () => {
      window.clearTimeout(idleTimer);
      evs.forEach((e) => window.removeEventListener(e, resetIdle));
    };
  }, [vaultKey]);

  // Persist encrypted Candidate B vault in localStorage whenever unlocked & changed
  useEffect(() => {
    if (!vaultKey || !bHydrated) return;
    const payload: VaultPayload = {
      active: {
        name: bName, gender: bGender, dob: bDob, tob: bTob,
        place: bPlace, lat: bLat, lon: bLon, tz: bTz, offset: bOffset,
      },
      saved: savedProfiles,
    };
    void encryptVaultJson(vaultKey, payload).then((enc) => {
      try { localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(enc)); } catch { /* ignore */ }
    });
  }, [vaultKey, bHydrated, bName, bGender, bDob, bTob, bPlace, bLat, bLon, bTz, bOffset, savedProfiles]);

  const handleSaveCandidateB = () => {
    const label = bName.trim() || `${bDob} (${bPlace.split(',')[0]})`;
    const entry: SavedCandidateB = {
      id: `${Date.now()}`,
      label,
      name: bName,
      gender: bGender,
      dob: bDob,
      tob: bTob,
      place: bPlace,
      lat: bLat,
      lon: bLon,
      tz: bTz,
      offset: bOffset,
    };
    const next = [entry, ...savedProfiles.filter((p) => !(p.dob === bDob && p.tob === bTob && p.name === bName))];
    setSavedProfiles(next);
    setSaveFeedback(`Encrypted & saved "${label}"`);
    window.setTimeout(() => setSaveFeedback(null), 2400);
  };

  const handleLoadCandidateB = (p: SavedCandidateB) => {
    setBName(p.name);
    setBGender(p.gender);
    setBDob(p.dob);
    setBTob(p.tob);
    setBPlace(p.place);
    setBLat(p.lat);
    setBLon(p.lon);
    setBTz(p.tz);
    setBOffset(p.offset);
  };

  const handleDeleteSavedB = (id: string) => {
    setSavedProfiles((prev) => prev.filter((p) => p.id !== id));
  };

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpenDrop(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const st = getLockoutState();
    if (st.lockedUntilMs > Date.now()) {
      setCooldownSec(Math.ceil((st.lockedUntilMs - Date.now()) / 1000));
      setPwError('Too many failed attempts. Please wait for cooldown.');
      return;
    }

    setPwError(null);
    setVerifying(true);
    const key = await unlockVaultWithPassword(pwInput.trim());
    setVerifying(false);

    if (!key) {
      const next = recordFailedAttempt();
      const rem = Math.max(0, Math.ceil((next.lockedUntilMs - Date.now()) / 1000));
      setCooldownSec(rem);
      setPwError(
        rem > 0
          ? `Incorrect passphrase. Locked for ${rem}s.`
          : `Incorrect passphrase (${next.fails}/5 attempts before lockout).`
      );
      return;
    }

    clearLockout();
    setCooldownSec(0);
    setPwInput('');

    // Decrypt AES-256-GCM vault if present, or migrate any legacy plaintext Candidate B once & delete plaintext
    let loaded = false;
    try {
      const rawVault = localStorage.getItem(VAULT_STORAGE_KEY);
      if (rawVault) {
        const rec = JSON.parse(rawVault) as EncryptedRecord;
        const data = await decryptVaultJson<VaultPayload>(key, rec);
        if (data?.active) {
          setBName(data.active.name || '');
          setBGender(data.active.gender || 'female');
          setBDob(data.active.dob || '2001-05-14');
          setBTob(data.active.tob || '09:30:00');
          setBPlace(data.active.place || 'Mumbai, Maharashtra, India');
          setBLat(Number(data.active.lat) || 19.07609);
          setBLon(Number(data.active.lon) || 72.877426);
          setBTz(data.active.tz || 'Asia/Kolkata');
          setBOffset(data.active.offset || '+05:30');
          loaded = true;
        }
        if (Array.isArray(data?.saved)) setSavedProfiles(data.saved);
      }

      if (!loaded) {
        const legActive = localStorage.getItem(LEGACY_B_ACTIVE_KEY);
        if (legActive) {
          const a = JSON.parse(legActive);
          if (typeof a.name === 'string') setBName(a.name);
          if (a.gender === 'male' || a.gender === 'female' || a.gender === 'other') setBGender(a.gender);
          if (typeof a.dob === 'string') setBDob(a.dob);
          if (typeof a.tob === 'string') setBTob(a.tob);
          if (typeof a.place === 'string') setBPlace(a.place);
          if (typeof a.lat === 'number') setBLat(a.lat);
          if (typeof a.lon === 'number') setBLon(a.lon);
          if (typeof a.tz === 'string') setBTz(a.tz);
          if (typeof a.offset === 'string') setBOffset(a.offset);
        }
        const legSaved = localStorage.getItem(LEGACY_B_SAVED_KEY);
        if (legSaved) {
          const list = JSON.parse(legSaved);
          if (Array.isArray(list)) setSavedProfiles(list);
        }
        // Wipe legacy plaintext storage immediately after migration
        localStorage.removeItem(LEGACY_B_ACTIVE_KEY);
        localStorage.removeItem(LEGACY_B_SAVED_KEY);
      }
    } catch {
      // ignore storage errors
    }

    setBHydrated(true);
    setVaultKey(key);

    // Apply optional one-shot handoff from /saved/ strictly AFTER password unlock
    try {
      const handoffRaw = sessionStorage.getItem('jyotish_match_handoff_v1');
      if (handoffRaw) {
        sessionStorage.removeItem('jyotish_match_handoff_v1');
        const { idA, idB } = JSON.parse(handoffRaw) as { idA?: string; idB?: string };
        const recA = savedCharts.find((s) => s.id === idA);
        const recB = savedCharts.find((s) => s.id === idB);
        if (recA) setInputA(recA.input);
        if (recB) {
          setBName(recB.input.name || recB.label);
          setBGender(recB.input.gender);
          setBDob(recB.input.dob);
          setBTob(recB.input.tob);
          setBPlace(recB.input.place);
          setBLat(recB.input.lat);
          setBLon(recB.input.lon);
          setBTz(recB.input.tz);
          setBOffset(recB.input.utcOffset);
        }
      }
    } catch { /* ignore */ }
  };

  const handleLock = () => {
    setVaultKey(null);
    setBHydrated(false);
    setPwInput('');
    setBName('');
    setSavedProfiles([]);
  };

  const handlePlaceSearch = (val: string) => {
    setBPlace(val);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (val.trim().length < 2) { setResults([]); setOpenDrop(false); return; }
    timerRef.current = window.setTimeout(async () => {
      const list = await searchPlaces(val);
      setResults(list);
      setOpenDrop(list.length > 0);
    }, 300);
  };

  const handlePickPlace = async (r: PlaceResult) => {
    setBPlace(r.name);
    setBLat(r.lat);
    setBLon(r.lon);
    setOpenDrop(false);
    const tz = r.tz || (await resolveTimezoneForCoords(r.lat, r.lon, r.countryCode));
    setBTz(tz);
    setBOffset(formatOffsetMinutes(getUtcOffsetMinutesForLocal(bDob, bTob, tz)));
  };

  const chartB = useMemo(() => {
    const off = parseOffsetString(bOffset);
    if (!bDob || off === null) return null;
    return calculateChart({
      utcDate: localToUtcDate(bDob, bTob || '12:00:00', off),
      lat: bLat, lon: bLon,
      ayanamsaSystem: inputA.ayanamsaSystem,
      nodeMode: inputA.nodeMode,
      houseSystem: inputA.houseSystem,
    });
  }, [bDob, bTob, bOffset, bLat, bLon, inputA.ayanamsaSystem, inputA.nodeMode, inputA.houseSystem]);

  const report = useMemo(() => {
    if (!unlocked || !chartA || !chartB) return null;
    return computeCompatibility(
      chartA,
      chartB,
      inputA.gender,
      bGender,
      inputA.name || 'Candidate A',
      bName || 'Candidate B'
    );
  }, [unlocked, chartA, chartB, inputA.gender, bGender, inputA.name, bName]);

  if (!unlocked) {
    return (
      <PageMotion>
        <div className="max-w-md mx-auto my-12 bg-paper border border-ink p-6 sm:p-8">
          <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-vermilion mb-1">
            Private Folio · Restricted Access
          </p>
          <h1 className="font-serif text-3xl font-semibold text-ink">
            Marriage &amp; Love Compatibility
          </h1>
          <p className="text-xs text-umber mt-2 leading-relaxed">
            Enter the access password to unlock the full synastry dossier: Ashtakoota (36 pts), D9 Navamsha, Jaimini AK/DK/UL/AL, Dosha Audit, Cross-Aspects, House Overlays, Love Languages, Playbooks, Timing, and Guidance.
          </p>

          <form onSubmit={handleUnlock} className="mt-5 space-y-4">
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-stone mb-1">
                Password
              </label>
              <input
                type="password"
                className="almanac-input font-mono"
                value={pwInput}
                onChange={(e) => setPwInput(e.target.value)}
                placeholder="Enter password…"
                required
                autoFocus
              />
            </div>
            {pwError && <p className="text-xs font-mono text-vermilion">{pwError}</p>}
            <button
              type="submit"
              disabled={verifying || cooldownSec > 0}
              className="w-full bg-ink text-parchment py-2.5 text-xs font-semibold uppercase tracking-widest hover:bg-vermilion transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {cooldownSec > 0
                ? `Locked (${cooldownSec}s)`
                : verifying
                  ? 'Deriving Key (PBKDF2)…'
                  : 'Unlock Encrypted Vault'}
            </button>
          </form>
        </div>
      </PageMotion>
    );
  }

  if (!chartA || !chartB || !report) return null;

  const d1Def = VARGA_LIST.find((v) => v.key === 'D1')!;
  const d1A = buildVargaChart(chartA, d1Def);
  const d1B = buildVargaChart(chartB, d1Def);
  const activeA = plateView === 'D1' ? d1A : report.d9Summary.d9A;
  const activeB = plateView === 'D1' ? d1B : report.d9Summary.d9B;

  return (
    <PageMotion>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-ink">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-vermilion">
            Private Dossier · Ashtakoota · D9 · Jaimini · Synastry · Timing
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">
            Marriage Matching &amp; Love Compatibility Dossier
          </h1>
        </div>
        <button
          type="button"
          onClick={handleLock}
          className="border border-rule px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-umber hover:border-ink hover:text-ink self-start md:self-auto"
        >
          Lock Page
        </button>
      </div>

      {/* Candidate A + Candidate B Inputs */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-6 pb-6 border-b border-rule">
        <div className="lg:col-span-4 bg-paper border border-rule p-4">
          <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-stone">Candidate A (Loaded Chart)</p>
          <h2 className="font-serif text-2xl font-semibold text-ink mt-0.5">
            {inputA.name || 'Candidate A'} <span className="text-sm font-mono font-normal text-stone capitalize">({inputA.gender})</span>
          </h2>
          <p className="font-mono text-xs text-umber mt-1">{inputA.dob} · {inputA.tob}</p>
          <p className="text-xs text-stone mt-0.5 line-clamp-2">{inputA.place}</p>
          <p className="font-mono text-xs text-teal mt-2">
            Lagna: {chartA.ascendant.signName} · Moon: {chartA.planets.find((p) => p.id === 'Moon')!.signName}
          </p>
          {savedCharts.length > 0 && (
            <div className="mt-3 pt-2.5 border-t border-rule">
              <label className="block text-[10px] font-mono uppercase text-stone mb-1">Switch from Saved Library</label>
              <select
                className="almanac-input py-1 text-xs"
                defaultValue=""
                onChange={(e) => {
                  const found = savedCharts.find((s) => s.id === e.target.value);
                  if (found) setInputA(found.input);
                }}
              >
                <option value="">Choose saved chart…</option>
                {savedCharts.map((s) => (
                  <option key={s.id} value={s.id}>{s.label} ({s.input.dob})</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="lg:col-span-8 bg-paper border border-ink p-4">
          <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-vermilion font-semibold mb-2">
            Candidate B (Partner Details)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-stone mb-1">Name</label>
              <input type="text" className="almanac-input" value={bName} placeholder="Partner name" onChange={(e) => setBName(e.target.value)} />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-stone mb-1">Gender</label>
              <select className="almanac-input" value={bGender} onChange={(e) => setBGender(e.target.value as typeof bGender)}>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-stone mb-1">Date of Birth</label>
              <input type="date" className="almanac-input font-mono" value={bDob} onChange={(e) => setBDob(e.target.value)} />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-stone mb-1">Time (24h)</label>
              <input type="time" step={1} className="almanac-input font-mono" value={bTob} onChange={(e) => setBTob(e.target.value)} />
            </div>
          </div>
          <div ref={wrapRef} className="relative mt-3">
            <label className="block text-[10px] font-mono uppercase text-stone mb-1">Birth Place (OpenStreetMap 6-Decimal Accuracy)</label>
            <input type="text" className="almanac-input" value={bPlace} onChange={(e) => handlePlaceSearch(e.target.value)} placeholder="Search exact city, town, village, hospital…" />
            {openDrop && results.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-[#FAF6EE] border border-ink z-50 max-h-60 overflow-y-auto">
                {results.map((r, i) => (
                  <button
                    key={`${r.name}-${i}`}
                    type="button"
                    onClick={() => handlePickPlace(r)}
                    className="w-full text-left px-3 py-2 border-b border-rule last:border-b-0 hover:bg-paperDeep text-xs"
                  >
                    <div className="font-medium text-ink">{r.name}</div>
                    <div className="font-mono text-[10px] text-stone">{r.lat.toFixed(6)}, {r.lon.toFixed(6)}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
            <p className="font-mono text-[10px] text-stone tabular-nums">
              Fix: {bLat.toFixed(6)}°, {bLon.toFixed(6)}° · {bTz} (UTC{bOffset}) · Auto-saved
            </p>
            <div className="flex items-center gap-2">
              {saveFeedback && <span className="font-mono text-[10px] text-teal font-semibold">{saveFeedback}</span>}
              <button
                type="button"
                onClick={handleSaveCandidateB}
                className="bg-ink text-parchment px-3 py-1 text-[10px] font-mono uppercase tracking-wider font-semibold hover:bg-teal transition-colors"
              >
                Save Candidate B
              </button>
            </div>
          </div>

          {savedCharts.length > 0 && (
            <div className="mt-3 pt-2.5 border-t border-rule">
              <label className="block text-[10px] font-mono uppercase text-stone mb-1">Load Partner from Saved Library ({savedCharts.length})</label>
              <select
                className="almanac-input py-1 text-xs"
                defaultValue=""
                onChange={(e) => {
                  const found = savedCharts.find((s) => s.id === e.target.value);
                  if (!found) return;
                  setBName(found.input.name || found.label);
                  setBGender(found.input.gender);
                  setBDob(found.input.dob);
                  setBTob(found.input.tob);
                  setBPlace(found.input.place);
                  setBLat(found.input.lat);
                  setBLon(found.input.lon);
                  setBTz(found.input.tz);
                  setBOffset(found.input.utcOffset);
                }}
              >
                <option value="">Choose saved chart for Candidate B…</option>
                {savedCharts.map((s) => (
                  <option key={s.id} value={s.id}>{s.label} ({s.input.dob})</option>
                ))}
              </select>
            </div>
          )}

          {savedProfiles.length > 0 && (
            <div className="mt-3 pt-2.5 border-t border-rule">
              <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-stone mb-1.5">
                Saved Candidate B Profiles ({savedProfiles.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {savedProfiles.map((p) => (
                  <div key={p.id} className="inline-flex items-center border border-rule bg-[#FAF6EE] text-[11px] font-mono">
                    <button
                      type="button"
                      onClick={() => handleLoadCandidateB(p)}
                      className="px-2 py-1 text-ink hover:bg-paperDeep transition-colors"
                      title={`Load ${p.label} (${p.dob} ${p.tob})`}
                    >
                      {p.label} · {p.dob}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSavedB(p.id)}
                      className="px-1.5 py-1 border-l border-rule text-stone hover:text-vermilion hover:bg-vermilionSoft"
                      aria-label={`Remove ${p.label}`}
                      title="Delete saved profile"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 1. Headline Verdict & 5-Domain Computed Scorecards */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-6">
        <div className="lg:col-span-4 bg-paper border border-ink p-5 flex flex-col justify-between">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-stone">Ashtakoota Guna Milan</p>
            <p className="font-serif text-5xl font-semibold text-vermilion mt-1 tabular-nums">
              {report.totalScore} <span className="text-2xl text-stone font-normal">/ 36</span>
            </p>
            <p className="font-mono text-xs font-bold text-ink mt-1">{report.verdict}</p>
            <div className="w-full h-2.5 border border-ink bg-[#FAF6EE] mt-3 overflow-hidden">
              <div style={{ width: `${(report.totalScore / 36) * 100}%` }} className="h-full bg-vermilion" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-rule">
            <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-teal font-bold">Will They Fall in Love?</p>
            <p className="font-serif text-xl font-semibold text-ink mt-0.5">{report.lovePotential}</p>
            <p className="text-xs text-umber mt-1 leading-snug">{report.loveSummary}</p>
          </div>
        </div>

        <div className="lg:col-span-8 bg-[#FAF6EE] border border-rule p-5">
          <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-stone mb-3">
            5-Domain Compatibility Breakdown (Derived from Kootas, D9, Jaimini &amp; Aspects)
          </p>
          <div className="space-y-3.5">
            {report.domainScores.map((ds) => (
              <div key={ds.domain}>
                <div className="flex justify-between items-baseline text-xs mb-1">
                  <span>
                    <strong className="text-ink">{ds.domain}</strong>
                    <span className="ml-2 font-mono text-[10px] text-stone">{ds.basis}</span>
                  </span>
                  <span className="font-mono font-bold tabular-nums text-ink">{ds.score}%</span>
                </div>
                <div className="w-full h-2 bg-paper border border-rule overflow-hidden">
                  <div
                    style={{ width: `${ds.score}%` }}
                    className={`h-full ${ds.score >= 70 ? 'bg-teal' : ds.score >= 48 ? 'bg-brass' : 'bg-vermilion'}`}
                  />
                </div>
                <p className="text-[11px] text-umber mt-0.5">{ds.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Classical Dosha Audit Matrix */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {report.doshaAudits.map((da) => (
          <div
            key={da.name}
            className={`border-l-2 border-t border-r border-b border-rule p-3.5 bg-[#FAF6EE] ${
              da.tone === 'teal' ? 'border-l-teal' : da.tone === 'brass' ? 'border-l-brass' : 'border-l-vermilion'
            }`}
          >
            <span className="text-[10px] font-mono uppercase tracking-wider text-stone">{da.name}</span>
            <p className={`font-serif text-xl font-semibold mt-0.5 ${da.tone === 'teal' ? 'text-teal' : da.tone === 'brass' ? 'text-brass' : 'text-vermilion'}`}>
              {da.status}
            </p>
            <p className="text-xs text-umber mt-1 leading-snug">{da.detail}</p>
          </div>
        ))}
      </section>
      <p className="text-[11px] font-mono text-stone mt-2">
        Manglik Check — A: {report.manglikA.note} · B: {report.manglikB.note}
      </p>

      {/* 3. Side-by-Side D1 Rashi & D9 Navamsha Comparison */}
      <section className="mt-10 pt-6 border-t border-ink">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
              Natal (D1) &amp; Soul / Marriage (D9 Navamsha) Plates
            </h2>
            <p className="text-xs text-umber mt-0.5">
              Vargottama (same sign in D1 &amp; D9) — A: <strong>{report.d9Summary.vargottamaA.join(', ') || 'None'}</strong> · B: <strong>{report.d9Summary.vargottamaB.join(', ') || 'None'}</strong>
            </p>
          </div>
          <div className="flex border border-ink text-xs font-mono font-semibold">
            <button type="button" onClick={() => setPlateView('D1')} className={`px-3 py-1.5 ${plateView === 'D1' ? 'bg-ink text-parchment' : 'text-umber hover:bg-paper'}`}>
              D1 Rashi
            </button>
            <button type="button" onClick={() => setPlateView('D9')} className={`px-3 py-1.5 ${plateView === 'D9' ? 'bg-ink text-parchment' : 'text-umber hover:bg-paper'}`}>
              D9 Navamsha
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-paper border border-rule p-4">
            <div className="flex justify-between items-baseline mb-2 pb-1.5 border-b border-rule">
              <h3 className="font-serif text-xl font-semibold">{inputA.name || 'Candidate A'} · {plateView}</h3>
              <span className="font-mono text-xs text-stone">As {activeA.ascSignName}</span>
            </div>
            <KundliSVG varga={activeA} style={chartStyle} showOuter={showOuter} />
          </div>
          <div className="bg-paper border border-rule p-4">
            <div className="flex justify-between items-baseline mb-2 pb-1.5 border-b border-rule">
              <h3 className="font-serif text-xl font-semibold">{bName || 'Candidate B'} · {plateView}</h3>
              <span className="font-mono text-xs text-stone">As {activeB.ascSignName}</span>
            </div>
            <KundliSVG varga={activeB} style={chartStyle} showOuter={showOuter} />
          </div>
        </div>
        <div className="mt-3 bg-[#FAF6EE] border border-rule p-3 text-xs text-umber space-y-1">
          {report.d9Summary.d9Notes.map((n) => <p key={n}>• {n}</p>)}
        </div>
      </section>

      {/* 4. Jaimini Marriage Locks (AK, DK, UL, AL) */}
      <section className="mt-10 pt-6 border-t border-ink">
        <div className="mb-3">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
            Jaimini Marriage Locks (AK, DK, Upapada &amp; Arudha Lagna)
          </h2>
          <p className="text-xs text-umber mt-1 max-w-3xl">
            A classical Vedic check that looks at 4 personal markers in each birth chart to see whether the two people naturally feel like “the right match” for marriage and how the world sees them.
          </p>
        </div>
        <div className="overflow-x-auto border border-rule bg-[#FAF6EE]">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>What It Means (Simple Terms)</th>
                <th>{inputA.name || 'Candidate A'}</th>
                <th>{bName || 'Candidate B'}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-mono font-bold text-vermilion">AK</td>
                <td className="whitespace-normal min-w-[230px]">
                  <strong className="text-ink">Atmakaraka</strong>
                  <span className="block text-[11px] text-umber">Your core life lesson and main personal growth theme in this lifetime (highest-degree planet).</span>
                </td>
                <td className="font-mono">{report.jaiminiMatch.akA}</td>
                <td className="font-mono">{report.jaiminiMatch.akB}</td>
              </tr>
              <tr>
                <td className="font-mono font-bold text-teal">DK</td>
                <td className="whitespace-normal min-w-[230px]">
                  <strong className="text-ink">Darakaraka (Spouse Planet)</strong>
                  <span className="block text-[11px] text-umber">Describes the personality and vibe of the partner your chart points toward (lowest-degree planet).</span>
                </td>
                <td className="font-mono">{report.jaiminiMatch.dkA}</td>
                <td className="font-mono">{report.jaiminiMatch.dkB}</td>
              </tr>
              <tr>
                <td className="font-mono font-bold text-brass">UL</td>
                <td className="whitespace-normal min-w-[230px]">
                  <strong className="text-ink">Upapada Lagna (Marriage Point)</strong>
                  <span className="block text-[11px] text-umber">Shows the actual setting, style, and stability of your committed marriage.</span>
                </td>
                <td className="font-mono">{report.jaiminiMatch.ulA}</td>
                <td className="font-mono">{report.jaiminiMatch.ulB}</td>
              </tr>
              <tr>
                <td className="font-mono font-bold text-ink">AL</td>
                <td className="whitespace-normal min-w-[230px]">
                  <strong className="text-ink">Arudha Lagna (Public Image)</strong>
                  <span className="block text-[11px] text-umber">How friends, family, and society naturally view each person from the outside.</span>
                </td>
                <td className="font-mono">{report.jaiminiMatch.alA}</td>
                <td className="font-mono">{report.jaiminiMatch.alB}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="mt-3 border-l-2 border-teal bg-tealSoft/50 border-t border-r border-b border-rule p-3.5 text-xs space-y-1.5 leading-relaxed">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-teal font-bold">What Matches Between These Two Charts</p>
          {report.jaiminiMatch.crossLinks.map((cl) => <p key={cl}>• {cl}</p>)}
        </div>
      </section>

      {/* 5. Elemental & Modality Balance */}
      <section className="mt-10 pt-6 border-t border-ink grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-paper border border-rule p-5">
          <h3 className="font-serif text-xl font-semibold text-ink pb-2 border-b border-rule mb-3">
            Elemental Balance (Navagraha Counts)
          </h3>
          {(['Fire', 'Earth', 'Air', 'Water'] as const).map((el) => (
            <div key={el} className="mb-3 last:mb-0 text-xs">
              <div className="flex justify-between font-mono mb-1">
                <span>{el}</span>
                <span>A: {report.elementA.elements[el]} · B: {report.elementB.elements[el]}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="h-2 bg-[#FAF6EE] border border-rule"><div style={{ width: `${(report.elementA.elements[el] / 9) * 100}%` }} className="h-full bg-vermilion" /></div>
                <div className="h-2 bg-[#FAF6EE] border border-rule"><div style={{ width: `${(report.elementB.elements[el] / 9) * 100}%` }} className="h-full bg-teal" /></div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-paper border border-rule p-5">
          <h3 className="font-serif text-xl font-semibold text-ink pb-2 border-b border-rule mb-3">
            Modality Pace (Chara · Sthira · Dwiswabhava)
          </h3>
          {(['Movable', 'Fixed', 'Dual'] as const).map((mod) => (
            <div key={mod} className="mb-3 last:mb-0 text-xs">
              <div className="flex justify-between font-mono mb-1">
                <span>{mod}</span>
                <span>A: {report.elementA.modalities[mod]} · B: {report.elementB.modalities[mod]}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="h-2 bg-[#FAF6EE] border border-rule"><div style={{ width: `${(report.elementA.modalities[mod] / 9) * 100}%` }} className="h-full bg-vermilion" /></div>
                <div className="h-2 bg-[#FAF6EE] border border-rule"><div style={{ width: `${(report.elementB.modalities[mod] / 9) * 100}%` }} className="h-full bg-teal" /></div>
              </div>
            </div>
          ))}
          <p className="text-[11px] font-mono text-stone mt-3">Red bar = Candidate A · Teal bar = Candidate B</p>
        </div>
      </section>

      {/* 6. Cross-Chart Angular Aspects & House Overlays */}
      <section className="mt-10 pt-6 border-t border-ink space-y-6">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
            Cross-Chart Angular Synastry Aspects ({report.synastryAspects.length})
          </h2>
          <p className="text-xs text-umber mt-1 mb-2 max-w-3xl">
            Checks exact degree angles between both people’s key love planets (within 5–8°). Smaller “orb” numbers mean a stronger everyday feeling. Quick key: <strong>0° Blend</strong> · <strong>180° Mirror/Pull</strong> · <strong>120° Easy Flow</strong> · <strong>60° Friendly</strong> · <strong>90° Spark + Tension</strong>. (For all 81 planet pairs — even wider angles — see Chapter IV below.)
          </p>
          {report.synastryAspects.length === 0 ? (
            <p className="text-xs text-stone border border-rule bg-paper p-4">No tight degree-to-degree aspects within 5–8° between the core love planets. Check Chapter IV below for whole-sign interactions.</p>
          ) : (
            <div className="overflow-x-auto border border-rule bg-[#FAF6EE]">
              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>Aspect Pair</th>
                    <th>Angle</th>
                    <th>Orb</th>
                    <th>What It Means in Simple Terms</th>
                  </tr>
                </thead>
                <tbody>
                  {report.synastryAspects.map((a, i) => (
                    <tr key={`${a.pair}-${i}`}>
                      <td className={`font-mono font-semibold whitespace-normal min-w-[160px] ${a.tone === 'teal' ? 'text-teal' : a.tone === 'brass' ? 'text-brass' : 'text-vermilion'}`}>{a.pair}</td>
                      <td className="font-mono tabular-nums">{a.angle.toFixed(1)}°</td>
                      <td className="font-mono tabular-nums">{a.orb.toFixed(1)}°</td>
                      <td className="text-umber whitespace-normal min-w-[260px] leading-relaxed">{a.meaning}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div>
          <p className="text-xs text-umber mb-2.5 max-w-3xl">
            <strong>How to read the two tables below:</strong> Every “house” is one area of life (H1 = self, H7 = marriage, H10 = career, H12 = privacy, etc.). These tables show which part of each person’s life the other person’s planets activate when they spend time together.
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="overflow-x-auto border border-rule bg-[#FAF6EE]">
              <div className="px-3.5 py-2 border-b border-rule bg-paper font-serif text-lg font-semibold">
                {bName || 'Candidate B'}’s Planets inside {inputA.name || 'Candidate A'}’s Houses
              </div>
              <table className="ledger-table">
                <thead><tr><th>Planet</th><th>House</th><th>What It Does Here (Simple Terms)</th></tr></thead>
                <tbody>
                  {report.bInAHouses.map((ov) => (
                    <tr key={ov.planet}>
                      <td className="font-semibold" style={{ color: ov.inkColor }}>{ov.symbol} {ov.planet}</td>
                      <td className="font-mono font-bold">H{ov.inHouse}</td>
                      <td className="text-umber whitespace-normal min-w-[220px] leading-relaxed">{ov.meaning}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="overflow-x-auto border border-rule bg-[#FAF6EE]">
              <div className="px-3.5 py-2 border-b border-rule bg-paper font-serif text-lg font-semibold">
                {inputA.name || 'Candidate A'}’s Planets inside {bName || 'Candidate B'}’s Houses
              </div>
              <table className="ledger-table">
                <thead><tr><th>Planet</th><th>House</th><th>What It Does Here (Simple Terms)</th></tr></thead>
                <tbody>
                  {report.aInBHouses.map((ov) => (
                    <tr key={ov.planet}>
                      <td className="font-semibold" style={{ color: ov.inkColor }}>{ov.symbol} {ov.planet}</td>
                      <td className="font-mono font-bold">H{ov.inHouse}</td>
                      <td className="text-umber whitespace-normal min-w-[220px] leading-relaxed">{ov.meaning}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Detailed Love Interest Profiles (Both Candidates) */}
      <section className="mt-10 pt-6 border-t border-ink">
        <div className="mb-4">
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-vermilion font-bold">
            Individual Romantic Blueprint · D1 7th · 5th · Venus · Mars · Moon · Jaimini DK/UL · D9
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink mt-0.5">
            Detailed Love Interest Profiles (Who Each Candidate Falls For)
          </h2>
          <p className="text-xs text-umber mt-1 max-w-3xl">
            Computed independently from each person’s natal birth chart — revealing the exact partner archetype they naturally gravitate toward, immediate attraction triggers, hard dealbreakers, falling style, likely meeting settings, long-term Navamsha evolution, and a concrete everyday scenario.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[
            { label: `${inputA.name || 'Candidate A'} (${inputA.gender})`, li: report.loveInterestA, accent: 'text-vermilion', border: 'border-l-vermilion' },
            { label: `${bName || 'Candidate B'} (${bGender})`, li: report.loveInterestB, accent: 'text-teal', border: 'border-l-teal' },
          ].map(({ label, li, accent, border }) => (
            <div key={label} className={`bg-[#FAF6EE] border-l-2 ${border} border-t border-r border-b border-rule p-5 space-y-3.5 text-xs leading-relaxed break-inside-avoid`}>
              <div className="pb-2.5 border-b border-rule">
                <p className={`text-[10px] font-mono uppercase tracking-[0.12em] font-bold ${accent}`}>{label}</p>
                <h3 className="font-serif text-2xl font-semibold text-ink mt-0.5">{li.archetype}</h3>
                <p className="font-mono text-[10px] text-stone mt-1 leading-snug">{li.chartBasis}</p>
              </div>

              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] font-bold text-ink mb-1">Who They Naturally Fall For</p>
                <ul className="list-disc list-inside space-y-1 text-ink">
                  {li.partnerTraits.map((t) => <li key={t}>{t}</li>)}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="border border-rule bg-paper/50 p-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] font-bold text-teal mb-1">Immediate Triggers</p>
                  <ul className="list-disc list-inside space-y-1 text-umber">
                    {li.immediateTriggers.map((tr) => <li key={tr}>{tr}</li>)}
                  </ul>
                </div>
                <div className="border border-rule bg-paper/50 p-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] font-bold text-vermilion mb-1">Dealbreakers / Turn-Offs</p>
                  <ul className="list-disc list-inside space-y-1 text-umber">
                    {li.dealbreakers.map((db) => <li key={db}>{db}</li>)}
                  </ul>
                </div>
              </div>

              <p><strong>How They Fall in Love:</strong> <span className="text-umber">{li.howTheyFall}</span></p>
              <p><strong>How They Show Love:</strong> <span className="text-umber">{li.howTheyShowLove}</span></p>
              <p><strong>Likely Meeting Context:</strong> <span className="text-umber">{li.likelyMeetingContext}</span></p>
              <p><strong>D9 Navamsha Long-Term Shift:</strong> <span className="text-umber">{li.d9Layer}</span></p>

              <div className="border-l-2 border-brass bg-[#F2EBDC] px-3 py-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] font-bold text-brass mb-0.5">Example Scenario (Cause → Attraction)</p>
                <p className="text-umber italic">{li.exampleScenario}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Love Languages + Male & Female Playbooks */}
      <section className="mt-10 pt-6 border-t border-ink">
        <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink mb-4">
          Love Languages &amp; Detailed Partner Playbooks
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
          {[
            { label: `${inputA.name || 'Candidate A'} (${inputA.gender})`, ll: report.loveLangA, accent: 'text-vermilion' },
            { label: `${bName || 'Candidate B'} (${bGender})`, ll: report.loveLangB, accent: 'text-teal' },
          ].map(({ label, ll, accent }) => (
            <div key={label} className="bg-[#FAF6EE] border border-rule p-5">
              <p className={`text-[10px] font-mono uppercase tracking-[0.12em] font-bold ${accent}`}>{label}</p>
              <h3 className="font-serif text-2xl font-semibold text-ink mt-1">{ll.primary}</h3>
              <p className="text-xs font-mono text-teal mt-0.5">Secondary: {ll.secondary}</p>
              <p className="text-[11px] font-mono text-stone mt-1">{ll.basis}</p>
              <p className="text-xs text-ink mt-3"><strong>Core Need:</strong> {ll.needs}</p>
              <p className="text-xs text-umber mt-1.5"><strong>Ideal Date Style:</strong> {ll.bestDateStyle}</p>
              <p className="text-xs text-vermilion mt-1.5"><strong>Avoid:</strong> {ll.turnOff}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            { title: 'How the Male Should Behave (Full Playbook)', pb: report.malePlaybook, border: 'border-l-ink' },
            { title: 'How the Female Should Behave (Full Playbook)', pb: report.femalePlaybook, border: 'border-l-vermilion' },
          ].map(({ title, pb, border }) => (
            <div key={title} className={`bg-paper border-l-2 ${border} border-t border-r border-b border-rule p-5 space-y-2.5 text-xs leading-relaxed`}>
              <h3 className="font-serif text-xl font-semibold text-ink pb-2 border-b border-rule">{title}</h3>
              <p><strong>Courtship:</strong> {pb.courtship}</p>
              <p><strong>Daily Rhythm:</strong> {pb.dailyRhythm}</p>
              <p><strong>Communication Style:</strong> {pb.mercuryStyle}</p>
              <p><strong>During Conflict:</strong> {pb.duringConflict}</p>
              <p><strong>Long-Term Anchor:</strong> {pb.longTerm}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 9. If Candidates Are Not Interested */}
      <section className="mt-10 pt-6 border-t border-ink">
        <div className="mb-4">
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-brass">Respectful Guidance · Mutual Consent First</p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink mt-0.5">
            If One or Both Candidates Are Not Interested (What To Do)
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-[#FAF6EE] border border-rule p-5">
            <h3 className="font-serif text-xl font-semibold text-vermilion pb-2 border-b border-rule">Likely Chart Reasons</h3>
            <ul className="mt-3 space-y-2 text-xs text-ink list-disc list-inside">
              {report.notInterestedPlan.likelyReasons.map((r) => <li key={r}>{r}</li>)}
            </ul>
          </div>
          <div className="bg-[#FAF6EE] border border-rule p-5">
            <h3 className="font-serif text-xl font-semibold text-teal pb-2 border-b border-rule">Respectful Practical Steps</h3>
            <ul className="mt-3 space-y-2 text-xs text-ink list-disc list-inside">
              {report.notInterestedPlan.practicalSteps.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </div>
          <div className="bg-[#FAF6EE] border border-rule p-5">
            <h3 className="font-serif text-xl font-semibold text-brass pb-2 border-b border-rule">Sattvic Remedies for Clarity</h3>
            <ul className="mt-3 space-y-2 text-xs text-ink list-disc list-inside">
              {report.notInterestedPlan.remediesForClarity.map((r) => <li key={r}>{r}</li>)}
            </ul>
          </div>
        </div>
        <div className="mt-4 bg-paper border-l-2 border-ink border-t border-r border-b border-rule p-4">
          <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-stone font-bold mb-1">When to Move On Gracefully</p>
          <p className="text-sm text-ink">{report.notInterestedPlan.whenToMoveOn}</p>
        </div>
      </section>

      {/* 10. Timing Windows (Next 5 Years) */}
      <section className="mt-10 pt-6 border-t border-ink">
        <div className="mb-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
              When It Activates (Next 5 Years Timing Windows)
            </h2>
            <span className="font-mono text-xs text-stone">Double Transit + Personal Periods (Bhuktis)</span>
          </div>
          <p className="text-xs text-umber mt-1.5 max-w-3xl leading-relaxed bg-paper border border-rule p-3">
            <strong>How to read these dates:</strong> A <strong>Period (Bhukti)</strong> is a personal chapter when love or marriage themes wake up inside one person’s life. A <strong>Double Transit</strong> happens when Saturn (commitment) and Jupiter (growth/blessings) both point at the same marriage spot at the same time. Watch <strong>HIGH</strong> rows first — especially when <strong>BOTH</strong> people’s charts light up together.
          </p>
        </div>
        <div className="overflow-x-auto border border-rule bg-[#FAF6EE]">
          <table className="ledger-table">
            <thead>
              <tr><th>Window / Who</th><th>Dates</th><th>Strength</th><th>What It Means &amp; Why (Simple Terms)</th></tr>
            </thead>
            <tbody>
              {report.timingWindows.map((w, i) => (
                <tr key={`${w.period}-${i}`}>
                  <td className="font-semibold text-ink whitespace-normal min-w-[175px]">{w.period}</td>
                  <td className="font-mono tabular-nums whitespace-nowrap">{fmt(w.start)} → {fmt(w.end)}</td>
                  <td className="font-mono text-xs uppercase font-bold">
                    <span className={w.strength === 'high' ? 'text-vermilion' : 'text-teal'}>{w.strength}</span>
                  </td>
                  <td className="whitespace-normal min-w-[270px] leading-relaxed">
                    <span className="text-ink block">{w.simpleMeaning}</span>
                    <span className="text-[11px] text-stone block mt-0.5">{w.trigger}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 11. Full Ashtakoota 8-Koota Weighted Table */}
      <section className="mt-10 pt-6 border-t border-ink">
        <h2 className="font-serif text-2xl font-semibold text-ink mb-3">Ashtakoota Weighted Breakdown (8 Kootas)</h2>
        <div className="overflow-x-auto border border-rule bg-[#FAF6EE]">
          <table className="ledger-table">
            <thead>
              <tr><th>Koota</th><th>Domain</th><th>Candidate A</th><th>Candidate B</th><th>Score</th><th>Weight Bar</th><th>Note</th></tr>
            </thead>
            <tbody>
              {report.kootas.map((k) => (
                <tr key={k.name}>
                  <td className="font-semibold text-ink">{k.name}</td>
                  <td className="text-stone">{k.sanskrit}</td>
                  <td className="font-mono">{k.aVal}</td>
                  <td className="font-mono">{k.bVal}</td>
                  <td className="font-mono font-bold tabular-nums">{k.score} / {k.max}</td>
                  <td>
                    <div className="w-20 h-2 bg-paper border border-rule overflow-hidden">
                      <div style={{ width: `${(k.score / k.max) * 100}%` }} className={`h-full ${k.score / k.max >= 0.7 ? 'bg-teal' : k.score / k.max >= 0.4 ? 'bg-brass' : 'bg-vermilion'}`} />
                    </div>
                  </td>
                  <td className="text-umber whitespace-normal min-w-[200px]">{k.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4">
          <ScienceNote
            label="Scientific & Psychological Context for Compatibility"
            title="Lunar Mansion Geometry vs Real Relationship Health"
            explanation="Ashtakoota Guna Milan maps the modular angular distance between two natal Moon longitudes (27 Nakshatra divisions) into classical social, biological, and temperament heuristics. Astronomically, this measures orbital phase geometry rather than determining free will. Long-term relationship durability depends primarily on shared values, emotional responsiveness, conflict repair, and consistent communication."
            formula="Guna_Total = Varna(1) + Vashya(2) + Tara(3) + Yoni(4) + Maitri(5) + Gana(6) + Bhakoot(7) + Nadi(8) = 36"
          />
        </div>
      </section>

      {/* 12. Complete 12-Chapter Encyclopedic Volume (Print-Ready PDF Dossier) */}
      <EncyclopedicDossier
        chartA={chartA}
        chartB={chartB}
        nameA={inputA.name || 'Candidate A'}
        nameB={bName || 'Candidate B'}
        report={report}
      />
    </PageMotion>
  );
}
