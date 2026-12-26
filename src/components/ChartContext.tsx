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
const ChartContext = createContext<ChartContextValue | null>(null);

export function ChartProvider({ children }: { children: React.ReactNode }) {
  const [input, setInputState] = useState<BirthInput>(DEFAULT_INPUT);
  const [hydrated, setHydrated] = useState(false);
  const [chartStyle, setChartStyle] = useState<'north' | 'south'>('north');
  const [showDegrees, setShowDegrees] = useState(false);
  const [showOuter, setShowOuter] = useState(true);
  const [showNextSignPct, setShowNextSignPct] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setInputState((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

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

  return (
    <ChartContext.Provider
      value={{
        input, setInput,
        chartStyle, setChartStyle,
        showDegrees, setShowDegrees,
        showOuter, setShowOuter,
        showNextSignPct, setShowNextSignPct,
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
