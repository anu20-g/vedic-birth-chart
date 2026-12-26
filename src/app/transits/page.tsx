'use client';

import React, { useMemo, useState } from 'react';
import { useChart } from '@/components/ChartContext';
import { KundliSVG } from '@/components/KundliSVG';
import { PageMotion } from '@/components/PageMotion';
import { calculateGocharReading } from '@/lib/gochar';
import { getUtcOffsetMinutesForLocal, localToUtcDate, parseOffsetString } from '@/lib/locations';

function nowLocalStrings(tzOffset: string) {
  const now = new Date();
  const off = parseOffsetString(tzOffset) ?? 330;
  const iso = new Date(now.getTime() + off * 60000).toISOString();
  return { dob: iso.slice(0, 10), tob: iso.slice(11, 19) };
}

export default function TransitsPage() {
  const { chart, vargas, input, chartStyle, showDegrees, showOuter } = useChart();
  const initial = useMemo(() => nowLocalStrings(input.utcOffset), [input.utcOffset]);
  const [tDob, setTDob] = useState(initial.dob);
  const [tTob, setTTob] = useState(initial.tob);
  const [refMode, setRefMode] = useState<'moon' | 'lagna' | 'prashna'>('moon');

  const gochar = useMemo(() => {
    if (!chart || !tDob) return null;
    const off = input.tz ? getUtcOffsetMinutesForLocal(tDob, tTob || '12:00:00', input.tz) : (parseOffsetString(input.utcOffset) ?? 0);
    const utcDate = localToUtcDate(tDob, tTob || '12:00:00', off);
    return calculateGocharReading(chart, {
      utcDate,
      lat: input.lat,
      lon: input.lon,
      ayanamsaSystem: input.ayanamsaSystem,
      nodeMode: input.nodeMode,
      houseSystem: input.houseSystem,
    });
  }, [chart, tDob, tTob, input]);

  if (!chart || !gochar) return null;

  const d1 = vargas.find((v) => v.key === 'D1')!;
  const transitVarga = gochar.views[refMode];

  const jumpMonths = (m: number) => {
    const [y, mo, d] = tDob.split('-').map(Number);
    const target = new Date(Date.UTC(y, mo - 1 + m, d));
    setTDob(target.toISOString().slice(0, 10));
  };

  return (
    <PageMotion>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-ink">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-teal">Folio 03 · Gochar &amp; Prashna</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">Future Reading &amp; Live Transits</h1>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => { const n = nowLocalStrings(input.utcOffset); setTDob(n.dob); setTTob(n.tob); }}
            className="bg-teal text-parchment px-3 py-1.5 text-xs font-mono font-semibold uppercase tracking-wider hover:opacity-90"
          >
            Live Now
          </button>
          {[1, 6, 12, 60].map((m) => (
            <button key={m} type="button" onClick={() => jumpMonths(m)} className="border border-rule px-2.5 py-1.5 text-xs font-mono text-umber hover:border-ink">
              +{m >= 12 ? `${m / 12} Yr` : `${m} Mo`}
            </button>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-4 border-b border-rule items-end">
        <div>
          <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-stone mb-1">Transit Date</label>
          <input type="date" className="almanac-input font-mono" value={tDob} onChange={(e) => setTDob(e.target.value)} />
        </div>
        <div>
          <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-stone mb-1">Transit Time (24h)</label>
          <input type="time" step={1} className="almanac-input font-mono" value={tTob} onChange={(e) => setTTob(e.target.value)} />
        </div>
        <div>
          <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-stone mb-1">Reference Frame</label>
          <select className="almanac-input" value={refMode} onChange={(e) => setRefMode(e.target.value as typeof refMode)}>
            <option value="moon">From Natal Moon (Chandra Gochar)</option>
            <option value="lagna">From Natal Lagna (Lagna Gochar)</option>
            <option value="prashna">Standalone Moment (Prashna Lagna)</option>
          </select>
        </div>
        <div className="bg-paper border border-rule px-3 py-2">
          <span className="block text-[10px] font-mono uppercase tracking-[0.1em] text-stone">Active Natal Dasha</span>
          <span className="font-serif text-lg font-semibold text-ink">
            {gochar.activeDasha ? `${gochar.activeDasha.lord} Mahadasha` : 'Outside 120-yr cycle'}
          </span>
          <span className="block font-mono text-[10px] text-teal tabular-nums">
            {gochar.transitChart.ascendant.signName} Lagna · {gochar.transitChart.utcDate.toISOString().slice(0, 16).replace('T', ' ')}Z
          </span>
        </div>
      </div>

      {/* Vedic Gochar Alerts */}
      <div className="flex flex-wrap gap-2 my-5">
        {gochar.alerts.length === 0 ? (
          <span className="text-xs text-stone">No major Sade Sati, Ashtama Shani, or Chandrashtama flags active for this timestamp.</span>
        ) : (
          gochar.alerts.map((a, i) => (
            <span
              key={i}
              className={`text-xs font-mono px-2.5 py-1 border ${
                a.tone === 'danger' ? 'border-vermilion bg-vermilionSoft text-vermilion'
                  : a.tone === 'warn' ? 'border-brass bg-brassSoft text-brass'
                    : 'border-teal/40 bg-tealSoft text-teal'
              }`}
            >
              <strong>{a.planet}</strong> ({a.signName}, H{a.houseFromMoon} from Moon): {a.label}
            </span>
          ))
        )}
      </div>

      {/* Side-by-side comparison plates */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-paper border border-ink p-4">
          <div className="flex justify-between items-baseline mb-2 pb-2 border-b border-rule">
            <h2 className="font-serif text-xl font-semibold">Birth Chart · D1 Rashi</h2>
            <span className="font-mono text-[11px] text-stone">As {d1.ascSignName}</span>
          </div>
          <KundliSVG varga={d1} style={chartStyle} showDegrees={showDegrees} showOuter={showOuter} />
        </div>

        <div className="bg-paper border border-teal p-4">
          <div className="flex justify-between items-baseline mb-2 pb-2 border-b border-rule">
            <h2 className="font-serif text-xl font-semibold text-teal">{transitVarga.name}</h2>
            <span className="font-mono text-[11px] text-teal">{transitVarga.ascSignName}</span>
          </div>
          <KundliSVG varga={transitVarga} style={chartStyle} showDegrees={showDegrees} showOuter={showOuter} />
        </div>
      </div>

      {/* 12-planet transit comparison ledger */}
      <div className="overflow-x-auto border border-rule bg-[#FAF6EE]">
        <table className="ledger-table">
          <thead>
            <tr>
              <th>Body</th>
              <th>Transit Sign</th>
              <th>Degree</th>
              <th>Nakshatra</th>
              <th>Birth Sign</th>
              <th>From Moon</th>
              <th>From Lagna</th>
              <th>Speed (°/d)</th>
              <th>Gochar Assessment</th>
            </tr>
          </thead>
          <tbody>
            {gochar.comparisons
              .filter((p) => showOuter || p.group === 'Navagraha')
              .map((p) => (
                <tr key={p.id}>
                  <td className="font-semibold" style={{ color: p.inkColor }}>
                    {p.symbol} {p.id}{p.isRetrograde ? ' *' : ''}{p.isCombust ? ' ^' : ''}
                  </td>
                  <td>{p.signName}</td>
                  <td className="font-mono tabular-nums">{p.dms}</td>
                  <td>{p.nakshatra} (P{p.pada})</td>
                  <td className="text-stone">{p.natalSignName}</td>
                  <td className="font-mono font-semibold">H{p.houseFromMoon}</td>
                  <td className="font-mono">H{p.houseFromLagna}</td>
                  <td className="font-mono tabular-nums">{p.speedDegPerDay.toFixed(4)}</td>
                  <td className="text-xs font-mono">
                    {p.gocharTags.length ? p.gocharTags.map((t) => t.label).join(' · ') : '—'}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </PageMotion>
  );
}
