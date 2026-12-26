'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useChart } from '@/components/ChartContext';
import { KundliSVG } from '@/components/KundliSVG';
import { PageMotion } from '@/components/PageMotion';
import { ScienceNote } from '@/components/ScienceNote';
import { SIGNS, computeHouseSignSplits } from '@/lib/astro';
import { VARGA_LIST } from '@/lib/vargas';

const QUICK_KEYS = ['D1', 'D9', 'MOON', 'SUN', 'D10', 'D2'];

function downloadSvgById(id: string, filename: string) {
  const el = document.getElementById(id);
  if (!el) return;
  let src = new XMLSerializer().serializeToString(el);
  if (!src.includes('xmlns=')) src = src.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  const url = URL.createObjectURL(new Blob([src], { type: 'image/svg+xml;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ChartsPage() {
  const { chart, vargas, chartStyle, showDegrees, showOuter, setShowOuter, showNextSignPct, setShowNextSignPct, input } = useChart();
  const [selectedKey, setSelectedKey] = useState('D1');
  const [mode, setMode] = useState<'focus' | 'grid'>('focus');
  const [gridFilter, setGridFilter] = useState<'all' | 'shodash' | 'primary' | 'extra'>('all');
  const [selectedPlanetId, setSelectedPlanetId] = useState<string>('Sun');

  if (!chart || vargas.length === 0) return null;

  const activeVarga = vargas.find((v) => v.key === selectedKey) || vargas[0];
  const curIdx = VARGA_LIST.findIndex((v) => v.key === activeVarga.key);
  const visiblePlanets = chart.planets.filter((p) => showOuter || p.group === 'Navagraha');
  const spotlight = chart.planets.find((p) => p.id === selectedPlanetId) || visiblePlanets[0];
  const houseSplits = computeHouseSignSplits(chart.houseCusps);

  const filteredVargas = vargas.filter((v) => {
    if (gridFilter === 'all') return true;
    if (gridFilter === 'shodash') return v.category === 'shodash' || v.key === 'D1' || v.key === 'D9';
    return v.category === gridFilter;
  });

  return (
    <PageMotion>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-ink">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-vermilion">Folio 01 · Shodashvarga</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">Lagna &amp; Divisional Charts (D1–D60)</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex border border-ink text-[11px] font-semibold uppercase tracking-wider">
            <button type="button" onClick={() => setMode('focus')} className={`px-3 py-1.5 ${mode === 'focus' ? 'bg-ink text-parchment' : 'text-umber hover:bg-paper'}`}>
              Focus Plate
            </button>
            <button type="button" onClick={() => setMode('grid')} className={`px-3 py-1.5 ${mode === 'grid' ? 'bg-ink text-parchment' : 'text-umber hover:bg-paper'}`}>
              All 22 Plates
            </button>
          </div>
          <button
            type="button"
            onClick={() => downloadSvgById('focus-kundli-svg', `${activeVarga.key}-${input.dob}.svg`)}
            className="border border-rule px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-umber hover:border-ink hover:text-ink"
          >
            Export SVG
          </button>
        </div>
      </div>

      {/* Quick switch bar + full selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 py-4 border-b border-rule">
        <div className="flex flex-wrap gap-1.5">
          {QUICK_KEYS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => { setSelectedKey(k); setMode('focus'); }}
              className={`px-3 py-1 text-xs font-mono font-semibold border transition-colors ${
                selectedKey === k && mode === 'focus'
                  ? 'bg-vermilion text-parchment border-vermilion'
                  : 'bg-paper text-umber border-rule hover:border-ink'
              }`}
            >
              {k}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className="almanac-input w-auto min-w-[210px] py-1.5 text-xs font-mono"
            value={selectedKey}
            onChange={(e) => { setSelectedKey(e.target.value); setMode('focus'); }}
          >
            {VARGA_LIST.map((v) => (
              <option key={v.key} value={v.key}>{v.key} — {v.name}</option>
            ))}
          </select>
          <button type="button" onClick={() => setSelectedKey(VARGA_LIST[(curIdx - 1 + VARGA_LIST.length) % VARGA_LIST.length].key)} className="border border-rule px-2.5 py-1.5 text-xs font-mono hover:border-ink">
            ← Prev
          </button>
          <button type="button" onClick={() => setSelectedKey(VARGA_LIST[(curIdx + 1) % VARGA_LIST.length].key)} className="border border-rule px-2.5 py-1.5 text-xs font-mono hover:border-ink">
            Next →
          </button>
          <label className="inline-flex items-center gap-1.5 text-xs text-umber ml-2 cursor-pointer">
            <input type="checkbox" checked={showNextSignPct} onChange={(e) => setShowNextSignPct(e.target.checked)} className="accent-teal" />
            <span>Next sign %</span>
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs text-umber cursor-pointer">
            <input type="checkbox" checked={showOuter} onChange={(e) => setShowOuter(e.target.checked)} className="accent-vermilion" />
            <span>12 Planets</span>
          </label>
        </div>
      </div>

      {mode === 'focus' ? (
        <div className="mt-6 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Plate SVG */}
            <motion.div
              key={`${activeVarga.key}-${chartStyle}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="lg:col-span-5 bg-paper border border-ink p-4 sm:p-5"
            >
              <div className="flex items-baseline justify-between mb-3 pb-2 border-b border-rule">
                <h2 className="font-serif text-2xl font-semibold text-ink">{activeVarga.key} — {activeVarga.name}</h2>
                <span className="font-mono text-[11px] text-vermilion">As {activeVarga.ascSignName}</span>
              </div>
              <KundliSVG
                id="focus-kundli-svg"
                varga={activeVarga}
                style={chartStyle}
                showDegrees={showDegrees || activeVarga.key === 'D1'}
                showOuter={showOuter}
                showNextSignPct={showNextSignPct}
                houseSplits={houseSplits}
                highlightPlanetId={selectedPlanetId}
              />
              <p className="mt-3 text-xs text-umber leading-relaxed">{activeVarga.desc}</p>
              {activeVarga.key === 'D1' && showNextSignPct && (
                <p className="mt-1.5 text-[11px] font-mono text-teal">
                  Teal labels (+Sign %) show each house’s distinct share falling in the next zodiac sign (Sripati / Porphyry quadrant cusps).
                </p>
              )}
            </motion.div>

            {/* Right column: Planet Spotlight + Table */}
            <div className="lg:col-span-7 space-y-5">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-stone mb-2">
                  Highlight Planet Across Divisions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {visiblePlanets.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPlanetId(p.id)}
                      className={`px-2.5 py-1 text-xs font-mono border transition-colors ${
                        selectedPlanetId === p.id
                          ? 'border-vermilion bg-vermilionSoft text-vermilion font-bold'
                          : 'border-rule bg-paper text-ink hover:border-ink'
                      }`}
                    >
                      {p.symbol} {p.abbr}{p.isRetrograde ? '*' : ''}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cross-chart spotlight strip */}
              {spotlight && (
                <div className="bg-paper border-l-2 border-vermilion border-t border-r border-b border-rule p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                    <h3 className="font-serif text-xl font-semibold text-ink">
                      {spotlight.symbol} {spotlight.id} <span className="text-stone font-normal">({spotlight.sanskrit})</span>
                    </h3>
                    <span className="font-mono text-xs text-umber">
                      {spotlight.dignity}{spotlight.isRetrograde ? ' · Retrograde' : ''}{spotlight.isCombust ? ' · Combust' : ''}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pb-3 border-b border-rule">
                    <div><span className="text-stone block text-[10px] uppercase">D1 Sign</span><strong>{spotlight.signName}</strong></div>
                    <div><span className="text-stone block text-[10px] uppercase">Longitude</span><strong className="font-mono">{spotlight.dms}</strong></div>
                    <div><span className="text-stone block text-[10px] uppercase">Nakshatra</span><strong>{spotlight.nakshatra} P{spotlight.pada}</strong></div>
                    <div><span className="text-stone block text-[10px] uppercase">Speed</span><strong className="font-mono">{spotlight.speedDegPerDay.toFixed(3)}°/d</strong></div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-3">
                    {['D1', 'D2', 'D3', 'D4', 'D7', 'D9', 'D10', 'D12', 'D24', 'D30', 'D60'].map((k) => {
                      const v = vargas.find((x) => x.key === k);
                      const vp = v?.planets.find((x) => x.id === spotlight.id);
                      if (!vp) return null;
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setSelectedKey(k)}
                          className={`px-2 py-0.5 font-mono text-[11px] border ${k === activeVarga.key ? 'border-vermilion bg-vermilion text-parchment' : 'border-rule bg-[#FAF6EE] hover:border-ink'}`}
                        >
                          {k}: {vp.vSignAbbr} H{vp.vHouse}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Active Varga Planet Table */}
              <div className="overflow-x-auto border border-rule bg-[#FAF6EE]">
                <table className="ledger-table">
                  <thead>
                    <tr>
                      <th>Body</th>
                      <th>{activeVarga.key} Sign</th>
                      <th>Degree</th>
                      <th>House</th>
                      <th>Sign Lord</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="bg-paper/60">
                      <td className="font-semibold text-vermilion">As · Ascendant</td>
                      <td>{activeVarga.ascSignName}</td>
                      <td className="font-mono tabular-nums">{activeVarga.ascDms}</td>
                      <td className="font-mono">1</td>
                      <td className="text-stone">—</td>
                    </tr>
                    {activeVarga.planets
                      .filter((p) => showOuter || p.group === 'Navagraha')
                      .map((p) => (
                        <tr
                          key={p.id}
                          onClick={() => setSelectedPlanetId(p.id)}
                          className={`cursor-pointer ${selectedPlanetId === p.id ? 'bg-vermilionSoft/60' : ''}`}
                        >
                          <td>
                            <span style={{ color: p.inkColor }} className="font-semibold">{p.symbol} {p.id}</span>
                            {p.isRetrograde && <span className="ml-1 text-[10px] font-mono text-vermilion">(R)</span>}
                          </td>
                          <td>{p.vSignName}</td>
                          <td className="font-mono tabular-nums">{p.vDms}</td>
                          <td className="font-mono">{p.vHouse}</td>
                          <td className="text-umber">{p.vSignLord}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* D1 Next-Sign House Occupation Breakdown Ledger (Real Porphyry/Sripati Unequal Cusps) */}
          {activeVarga.key === 'D1' && showNextSignPct && (
            <section className="pt-6 border-t border-ink">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  D1 House Sign &amp; Next-Zodiac Occupation Percentage
                </h2>
                <span className="font-mono text-xs text-teal">
                  Sripati / Porphyry Quadrant Cusps (ASC {activeVarga.ascDms} · MC {chart.midheaven.dms})
                </span>
              </div>
              <div className="overflow-x-auto border border-rule bg-[#FAF6EE]">
                <table className="ledger-table">
                  <thead>
                    <tr>
                      <th>House</th>
                      <th>Width</th>
                      <th>Primary Sign</th>
                      <th>Primary Span</th>
                      <th>Primary %</th>
                      <th>Next Zodiac Sign</th>
                      <th>Next Span</th>
                      <th>Next %</th>
                      <th>Distribution</th>
                    </tr>
                  </thead>
                  <tbody>
                    {houseSplits.map((sp) => {
                      const curSign = SIGNS[sp.primarySignIdx];
                      const nextSign = SIGNS[sp.nextSignIdx];
                      return (
                        <tr key={sp.house}>
                          <td className="font-mono font-semibold">H{sp.house}</td>
                          <td className="font-mono tabular-nums text-stone">{sp.totalSpan.toFixed(1)}°</td>
                          <td>{curSign.name} <span className="text-stone">({curSign.sanskrit})</span></td>
                          <td className="font-mono tabular-nums text-umber">{sp.primaryStartDeg.toFixed(2)}° → {sp.primaryEndDeg.toFixed(2)}° ({sp.primaryDeg.toFixed(2)}°)</td>
                          <td className="font-mono tabular-nums font-semibold text-brass">{sp.primaryPct.toFixed(1)}%</td>
                          <td>{nextSign.name} <span className="text-stone">({nextSign.sanskrit})</span></td>
                          <td className="font-mono tabular-nums text-umber">{sp.nextDeg > 0 ? `0.00° → ${sp.nextEndDeg.toFixed(2)}° (${sp.nextDeg.toFixed(2)}°)` : '—'}</td>
                          <td className="font-mono tabular-nums font-semibold text-teal">{sp.nextPct.toFixed(1)}%</td>
                          <td>
                            <div className="flex w-28 h-2.5 border border-rule overflow-hidden bg-paper">
                              <div style={{ width: `${sp.primaryPct}%` }} className="bg-brass h-full" />
                              <div style={{ width: `${sp.nextPct}%` }} className="bg-teal h-full" />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-3">
                <ScienceNote
                  label="Why are house percentages different? (Science)"
                  title="Unequal Quadrant Geometry (Sripati / Porphyry Cusps)"
                  explanation="Because Earth’s axis is tilted 23.44° to the ecliptic plane, the Midheaven (MC — local meridian crossing) and Ascendant (ASC — eastern horizon crossing) are rarely exactly 90° apart in ecliptic longitude at non-equatorial latitudes. Trisecting each quadrant (MC→ASC, ASC→IC, IC→DESC, DESC→MC) yields houses with distinct degree widths, so each house overlaps the next zodiac sign by a different percentage."
                  formula="Q₁ = (IC − ASC)/3   |   Q₂ = (DESC − IC)/3   |   Primary % = min(span, 30° − startDeg) / span × 100"
                />
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="mt-6">
          <div className="flex flex-wrap gap-2 mb-5">
            {([
              ['all', 'All (22)'],
              ['shodash', 'Shodashvarga (16)'],
              ['primary', 'Primary'],
              ['extra', 'Additional'],
            ] as const).map(([f, label]) => (
              <button
                key={f}
                type="button"
                onClick={() => setGridFilter(f)}
                className={`px-3 py-1 text-xs font-mono border ${gridFilter === f ? 'bg-ink text-parchment border-ink' : 'bg-paper text-umber border-rule hover:border-ink'}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredVargas.map((v) => (
              <button
                key={v.key}
                type="button"
                onClick={() => { setSelectedKey(v.key); setMode('focus'); }}
                className="text-left bg-paper border border-rule hover:border-ink p-3 transition-colors flex flex-col"
              >
                <div className="flex items-baseline justify-between mb-2">
                  <span className="font-serif text-lg font-semibold text-ink">
                    <span className="font-mono text-xs text-vermilion mr-1.5">{v.key}</span>
                    {v.name}
                  </span>
                  <span className="font-mono text-[10px] text-stone">{v.ascSignName.slice(0, 3)}</span>
                </div>
                <KundliSVG varga={v} style={chartStyle} showDegrees={false} showOuter={showOuter} showNextSignPct={showNextSignPct} houseSplits={houseSplits} />
              </button>
            ))}
          </div>
        </div>
      )}
    </PageMotion>
  );
}
