'use client';

import React, { useState } from 'react';
import { useChart } from '@/components/ChartContext';
import { PageMotion } from '@/components/PageMotion';
import { ScienceNote } from '@/components/ScienceNote';
import { degToDMS } from '@/lib/astro';

export default function PlanetsPage() {
  const { chart, input, showOuter, setShowOuter } = useChart();
  const [filter, setFilter] = useState<'all' | 'retro' | 'combust' | 'dignified' | 'outer'>('all');
  const [sortBy, setSortBy] = useState<'order' | 'house' | 'speed' | 'deg'>('order');
  const [selectedId, setSelectedId] = useState<string>('Sun');

  if (!chart) return null;

  const list = chart.planets
    .filter((p) => (showOuter || p.group === 'Navagraha'))
    .filter((p) => {
      if (filter === 'retro') return p.isRetrograde;
      if (filter === 'combust') return p.isCombust;
      if (filter === 'dignified') return ['Exalted', 'Own Sign', 'Moolatrikona'].includes(p.dignity);
      if (filter === 'outer') return p.group === 'Outer';
      return true;
    });

  const sorted = [...list].sort((a, b) => {
    if (sortBy === 'house') return a.house - b.house;
    if (sortBy === 'speed') return Math.abs(b.speedDegPerDay) - Math.abs(a.speedDegPerDay);
    if (sortBy === 'deg') return a.siderealLon - b.siderealLon;
    return 0;
  });

  const active = chart.planets.find((p) => p.id === selectedId) || chart.planets[0];

  return (
    <PageMotion>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-ink">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-vermilion">Folio 02 · Ephemeris Ledger</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">12-Planet Sidereal Calculation</h1>
        </div>
        <div className="font-mono text-xs text-umber tabular-nums">
          Ayanamsa ({input.ayanamsaSystem.toUpperCase()}): <strong className="text-ink">{degToDMS(chart.ayanamsa)}</strong>
        </div>
      </div>

      {/* Filters & Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-4 border-b border-rule">
        <div className="flex flex-wrap gap-1.5">
          {([
            ['all', 'All'],
            ['retro', 'Retrograde'],
            ['combust', 'Combust'],
            ['dignified', 'Exalted / Own'],
            ['outer', 'Outer Only'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1 text-xs font-mono border ${filter === key ? 'bg-ink text-parchment border-ink' : 'bg-paper text-umber border-rule hover:border-ink'}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-umber">
            <input type="checkbox" checked={showOuter} onChange={(e) => setShowOuter(e.target.checked)} className="accent-vermilion" />
            <span>Include Uranus / Neptune / Pluto</span>
          </label>
          <select className="almanac-input w-auto py-1 text-xs font-mono" value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)}>
            <option value="order">Sort: Traditional</option>
            <option value="house">Sort: House (1–12)</option>
            <option value="deg">Sort: Longitude (0–360°)</option>
            <option value="speed">Sort: Daily Speed</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 items-start">
        <div className="lg:col-span-9 overflow-x-auto border border-rule bg-[#FAF6EE]">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Body</th>
                <th>Sanskrit</th>
                <th>Sign (Rashi)</th>
                <th>Deg. in Sign</th>
                <th>Sidereal Lon.</th>
                <th>House</th>
                <th>Nakshatra (Pada)</th>
                <th>Speed (°/d)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filter === 'all' && (
                <tr className="bg-paper/70">
                  <td className="font-semibold text-vermilion">As · Ascendant</td>
                  <td className="text-stone">Lagna</td>
                  <td>{chart.ascendant.signName}</td>
                  <td className="font-mono tabular-nums">{chart.ascendant.dms}</td>
                  <td className="font-mono tabular-nums">{chart.ascendant.fullDms}</td>
                  <td className="font-mono">1</td>
                  <td>{chart.ascendant.nakshatra} (P{chart.ascendant.pada})</td>
                  <td className="font-mono text-stone">—</td>
                  <td className="text-xs font-mono text-vermilion">Lagna</td>
                </tr>
              )}
              {sorted.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className={`cursor-pointer ${selectedId === p.id ? 'bg-vermilionSoft/60' : ''}`}
                >
                  <td>
                    <span style={{ color: p.inkColor }} className="font-semibold">{p.symbol} {p.id}</span>
                  </td>
                  <td className="text-umber">{p.sanskrit}</td>
                  <td>{p.signName} <span className="text-stone text-xs">({p.signAbbr})</span></td>
                  <td className="font-mono tabular-nums">{p.dms}</td>
                  <td className="font-mono tabular-nums">{p.fullDms}</td>
                  <td className="font-mono">H{p.house}</td>
                  <td>{p.nakshatra} (P{p.pada})</td>
                  <td className="font-mono tabular-nums">{p.speedDegPerDay.toFixed(4)}</td>
                  <td className="text-xs font-mono">
                    <span className={p.dignity === 'Exalted' ? 'text-teal font-semibold' : p.dignity === 'Debilitated' ? 'text-vermilion font-semibold' : 'text-umber'}>
                      {p.dignity}
                    </span>
                    {p.isRetrograde && <span className="ml-1.5 text-vermilion font-bold">R</span>}
                    {p.isCombust && <span className="ml-1.5 text-brass font-bold">C</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Selected Body Detail Column */}
        <aside className="lg:col-span-3 bg-paper border border-ink p-4 space-y-3">
          <div className="border-b border-rule pb-2">
            <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-stone">Selected Body</p>
            <h2 className="font-serif text-2xl font-semibold mt-0.5" style={{ color: active.inkColor }}>
              {active.symbol} {active.id}
            </h2>
            <p className="text-xs text-umber">{active.sanskrit} · {active.group}</p>
          </div>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between"><dt className="text-stone">Tropical Lon.</dt><dd className="font-mono tabular-nums">{degToDMS(active.tropicalLon)}</dd></div>
            <div className="flex justify-between"><dt className="text-stone">Sidereal Lon.</dt><dd className="font-mono tabular-nums font-semibold">{active.fullDms}</dd></div>
            <div className="flex justify-between"><dt className="text-stone">Sign Lord</dt><dd>{active.signLord}</dd></div>
            <div className="flex justify-between"><dt className="text-stone">Nakshatra</dt><dd>{active.nakshatra} (P{active.pada})</dd></div>
            <div className="flex justify-between"><dt className="text-stone">Nak. Lord</dt><dd>{active.nakLord}</dd></div>
            <div className="flex justify-between"><dt className="text-stone">Deity</dt><dd>{active.nakDeity}</dd></div>
            <div className="flex justify-between"><dt className="text-stone">Daily Motion</dt><dd className="font-mono tabular-nums">{active.speedDegPerDay.toFixed(5)}°/d</dd></div>
            <div className="flex justify-between"><dt className="text-stone">Retrograde</dt><dd className="font-mono">{active.isRetrograde ? 'Yes (Vakri)' : 'Direct'}</dd></div>
            <div className="flex justify-between"><dt className="text-stone">Combust</dt><dd className="font-mono">{active.isCombust ? 'Yes (Asta)' : 'No'}</dd></div>
          </dl>
        </aside>
      </div>
      <div className="mt-4">
        <ScienceNote
          label="How are longitude, retrograde & combustion computed? (Science)"
          title="Geocentric Ecliptic Vectors, Velocity Derivatives & Solar Elongation"
          explanation="Each planet’s position is computed from VSOP87/ELP2000 heliocentric series transformed into Earth-centered ecliptic coordinates corrected for light-time and aberration. Retrograde (R) flags trigger whenever finite-difference apparent velocity dλ/dt < 0. Combustion (C) flags trigger when a planet’s angular elongation from the Sun falls inside its classical visibility arc (lost in solar glare after sunset/before sunrise)."
          formula="Speed = (λ(t+1h) − λ(t−1h)) / 2h × 24h   |   Combust if |λ_planet − λ_Sun| ≤ orb"
        />
      </div>
    </PageMotion>
  );
}
