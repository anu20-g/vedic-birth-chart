'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { calculateChart, ChartData } from '@/lib/astro';
import { buildVargaChart, VARGA_LIST, VargaChart } from '@/lib/vargas';
import { getUtcOffsetMinutesForLocal, formatOffsetMinutes, localToUtcDate, parseOffsetString } from '@/lib/locations';

export interface BirthInput {
  name: string;
  gender: 'male' | 'female' | 'other';
  dob: string;
  tob: string;
  place: string;
  lat: number;
  lon: number;
  tz: string;
  utcOffset: string;
  ayanamsaSystem: string;
  nodeMode: 'mean' | 'true';
  houseSystem: 'whole_sign' | 'equal';
}

export interface SavedChartRecord {
  id: string;
  label: string;
  savedAt: string;
  input: BirthInput;
  ascSignName: string;
  moonSignName: string;
  moonNakshatra: string;
}

interface ChartContextValue {
  input: BirthInput;
  setInput: (patch: Partial<BirthInput>) => void;
  chartStyle: 'north' | 'south';
  setChartStyle: (s: 'north' | 'south') => void;
  showDegrees: boolean;
  setShowDegrees: (v: boolean) => void;
  showOuter: boolean;
  setShowOuter: (v: boolean) => void;
  showNextSignPct: boolean;
  setShowNextSignPct: (v: boolean) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  savedCharts: SavedChartRecord[];
  saveCurrentChart: (override?: BirthInput, customLabel?: string) => SavedChartRecord | null;
  loadSavedChart: (id: string) => void;
  deleteSavedChart: (id: string) => void;
  chart: ChartData | null;
  vargas: VargaChart[];
}

const DEFAULT_INPUT: BirthInput = {
  name: '',
  gender: 'male',
  dob: '2000-01-01',
  tob: '12:00:00',
  place: 'New Delhi, India',
  lat: 28.6139,
  lon: 77.209,
  tz: 'Asia/Kolkata',
  utcOffset: '+05:30',
  ayanamsaSystem: 'lahiri',
  nodeMode: 'mean',
  houseSystem: 'whole_sign',
};

const STORAGE_KEY = 'jyotish_ephemeris_input_v2';
const SAVED_CHARTS_KEY = 'jyotish_saved_charts_v1';
const THEME_KEY = 'jyotish_theme_v1';
const ChartContext = createContext<ChartContextValue | null>(null);

function makeChartSignature(inp: BirthInput): string {
  return `${inp.dob}|${inp.tob.slice(0, 8)}|${inp.lat.toFixed(4)}|${inp.lon.toFixed(4)}|${(inp.name || '').trim().toLowerCase()}`;
}

export function ChartProvider({ children }: { children: React.ReactNode }) {
  const [input, setInputState] = useState<BirthInput>(DEFAULT_INPUT);
  const [hydrated, setHydrated] = useState(false);
  const [chartStyle, setChartStyle] = useState<'north' | 'south'>('north');
  const [showDegrees, setShowDegrees] = useState(false);
  const [showOuter, setShowOuter] = useState(true);
  const [showNextSignPct, setShowNextSignPct] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [savedCharts, setSavedCharts] = useState<SavedChartRecord[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setInputState((prev) => ({ ...prev, ...parsed }));
      }
      const savedList = localStorage.getItem(SAVED_CHARTS_KEY);
      if (savedList) {
        const parsedList = JSON.parse(savedList);
        if (Array.isArray(parsedList)) setSavedCharts(parsedList);
      }
      const savedTheme = localStorage.getItem(THEME_KEY);
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setTheme(savedTheme);
        if (savedTheme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
        else document.documentElement.removeAttribute('data-theme');
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
      if (next === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
      else document.documentElement.removeAttribute('data-theme');
      return next;
    });
  };

  const setInput = (patch: Partial<BirthInput>) => {
    setInputState((prev) => {
      const next = { ...prev, ...patch };
      if ((patch.dob || patch.tob || patch.tz) && next.tz && !patch.utcOffset) {
        const off = getUtcOffsetMinutesForLocal(next.dob, next.tob || '12:00:00', next.tz);
        next.utcOffset = formatOffsetMinutes(off);
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const chart = useMemo(() => {
    if (!hydrated) return null;
    const off = parseOffsetString(input.utcOffset);
    if (!input.dob || off === null || Number.isNaN(input.lat) || Number.isNaN(input.lon)) return null;
    const utcDate = localToUtcDate(input.dob, input.tob || '12:00:00', off);
    return calculateChart({
      utcDate,
      lat: input.lat,
      lon: input.lon,
      ayanamsaSystem: input.ayanamsaSystem,
      nodeMode: input.nodeMode,
      houseSystem: input.houseSystem,
    });
  }, [input, hydrated]);

  const vargas = useMemo(() => {
    if (!chart) return [];
    return VARGA_LIST.map((def) => buildVargaChart(chart, def));
  }, [chart]);

  const persistSaved = (list: SavedChartRecord[]) => {
    setSavedCharts(list);
    try { localStorage.setItem(SAVED_CHARTS_KEY, JSON.stringify(list)); } catch { /* ignore */ }
  };

  const saveCurrentChart = (override?: BirthInput, customLabel?: string): SavedChartRecord | null => {
    const targetInput = override ? { ...input, ...override } : input;
    const off = parseOffsetString(targetInput.utcOffset);
    if (!targetInput.dob || off === null || Number.isNaN(targetInput.lat) || Number.isNaN(targetInput.lon)) return null;
    const calc = override
      ? calculateChart({
          utcDate: localToUtcDate(targetInput.dob, targetInput.tob || '12:00:00', off),
          lat: targetInput.lat,
          lon: targetInput.lon,
          ayanamsaSystem: targetInput.ayanamsaSystem,
          nodeMode: targetInput.nodeMode,
          houseSystem: targetInput.houseSystem,
        })
      : chart;
    if (!calc) return null;
    const moon = calc.planets.find((p) => p.id === 'Moon')!;
    const label = (customLabel || targetInput.name || `${targetInput.dob} · ${targetInput.place.split(',')[0]}`).trim();
    const sig = makeChartSignature(targetInput);
    const existing = savedCharts.find((s) => makeChartSignature(s.input) === sig);
    const rec: SavedChartRecord = {
      id: existing?.id ?? `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label,
      savedAt: new Date().toISOString(),
      input: { ...targetInput },
      ascSignName: calc.ascendant.signName,
      moonSignName: moon.signName,
      moonNakshatra: moon.nakshatra,
    };
    const next = [rec, ...savedCharts.filter((s) => s.id !== rec.id)];
    persistSaved(next);
    return rec;
  };

  const loadSavedChart = (id: string) => {
    const found = savedCharts.find((s) => s.id === id);
    if (!found) return;
    setInput(found.input);
  };

  const deleteSavedChart = (id: string) => {
    persistSaved(savedCharts.filter((s) => s.id !== id));
  };

  // Auto-record the currently loaded chart once on first hydration if library is empty
  useEffect(() => {
    if (!hydrated || !chart) return;
    try {
      const existingRaw = localStorage.getItem(SAVED_CHARTS_KEY);
      if (!existingRaw) {
        saveCurrentChart();
      }
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, chart !== null]);

  return (
    <ChartContext.Provider
      value={{
        input, setInput,
        chartStyle, setChartStyle,
        showDegrees, setShowDegrees,
        showOuter, setShowOuter,
        showNextSignPct, setShowNextSignPct,
        theme, toggleTheme,
        savedCharts, saveCurrentChart, loadSavedChart, deleteSavedChart,
        chart, vargas,
      }}
    >
      {children}
    </ChartContext.Provider>
  );
}

export function useChart() {
  const ctx = useContext(ChartContext);
  if (!ctx) throw new Error('useChart must be used inside ChartProvider');
  return ctx;
}
