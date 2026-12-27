'use client';

import React, { useMemo, useState } from 'react';
import { useChart } from '@/components/ChartContext';
import { PageMotion } from '@/components/PageMotion';
import { ScienceNote } from '@/components/ScienceNote';
import { degToDMS } from '@/lib/astro';
import { BodyCategory, computeAll24Bodies } from '@/lib/celestial24';

export default function PlanetsPage() {
  const { chart, input } = useChart();
  const [catFilter, setCatFilter] = useState<'all' | BodyCategory>('all');
  const [sortBy, setSortBy] = useState<'order' | 'house' | 'deg'>('order');
  const [selectedId, setSelectedId] = useState<string>('Sun');

  const all24 = useMemo(() => (chart ? computeAll24Bodies(chart) : []), [chart]);

  if (!chart) return null;

  const list = all24.filter((p) => (catFilter === 'all' ? true : p.category === catFilter));

  const sorted = [...list].sort((a, b) => {
    if (sortBy === 'house') return a.house - b.house;
    if (sortBy === 'deg') return a.siderealLon - b.siderealLon;
    return 0;
  });

  const active = all24.find((p) => p.id === selectedId) || all24[0];

  return (
    <PageMotion>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-ink">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-vermilion">Folio 02 · Complete Ephemeris Ledger</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">All 24 Celestial Bodies &amp; Sensitive Points</h1>
          <p className="text-xs text-umber mt-1 max-w-2xl">
            9 Navagraha + 3 Outer Planets + 3 Minor/Lunar Points (Chiron, Lilith, Part of Fortune) + 5 BPHS Shadow Upagrahas + 4 Special Lagnas (Gulika, Hora, Ghati, Sri Lagna).
          </p>
        </div>
        <div className="font-mono text-xs text-umber tabular-nums">
          Ayanamsa ({input.ayanamsaSystem.toUpperCase()}): <strong className="text-ink">{degToDMS(chart.ayanamsa)}</strong>
        </div>
      </div>

      {/* Category Filters & Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-4 border-b border-rule">
        <div className="flex flex-wrap gap-1.5">
          {([
            ['all', 'All (24)'],
            ['Navagraha', 'Navagraha (9)'],
            ['Outer', 'Outer (3)'],
            ['Minor & Lunar', 'Minor & Lunar (3)'],
            ['Upagraha', 'Upagrahas (5)'],
            ['Special Lagna', 'Special Lagnas (4)'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setCatFilter(key)}
              className={`px-3 py-1 text-xs font-mono border ${catFilter === key ? 'bg-ink text-parchment border-ink' : 'bg-paper text-umber border-rule hover:border-ink'}`}
            >
              {label}
            </button>
          ))}
        </div>

        <select className="almanac-input w-auto py-1 text-xs font-mono" value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)}>
          <option value="order">Sort: Category Order</option>
          <option value="house">Sort: House (1–12)</option>
          <option value="deg">Sort: Longitude (0–360°)</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 items-start">
        <div className="lg:col-span-8 overflow-x-auto border border-rule bg-card">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Body</th>
                <th>Category</th>
                <th>Sign</th>
                <th>Deg. in Sign</th>
                <th>Sidereal Lon.</th>
                <th>House</th>
                <th>Nakshatra (P)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {catFilter === 'all' && (
                <tr className="bg-paper/70">
                  <td className="font-semibold text-vermilion">As · Ascendant</td>
                  <td className="text-[11px] font-mono text-stone">Reference</td>
                  <td>{chart.ascendant.signName}</td>
                  <td className="font-mono tabular-nums">{chart.ascendant.dms}</td>
                  <td className="font-mono tabular-nums">{chart.ascendant.fullDms}</td>
                  <td className="font-mono">H1</td>
                  <td>{chart.ascendant.nakshatra} (P{chart.ascendant.pada})</td>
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
                    <span style={{ color: p.inkColor }} className="font-semibold planet-ink">{p.symbol} {p.id}</span>
                    <span className="block text-[10px] text-stone">{p.sanskrit}</span>
                  </td>
                  <td className="font-mono text-[10px] uppercase text-stone">{p.category}</td>
                  <td>{p.signName} <span className="text-stone text-xs">({p.signAbbr})</span></td>
                  <td className="font-mono tabular-nums text-xs">{p.dms}</td>
                  <td className="font-mono tabular-nums text-xs">{p.fullDms}</td>
                  <td className="font-mono">H{p.house}</td>
                  <td className="text-xs">{p.nakshatra} (P{p.pada})</td>
                  <td className="text-[11px] font-mono text-umber">{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Selected Body Detail Column */}
        <aside className="lg:col-span-4 bg-paper border border-ink p-4 space-y-3 lg:sticky lg:top-28">
          <div className="border-b border-rule pb-2">
            <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-stone">{active.category}</p>
            <h2 className="font-serif text-2xl font-semibold mt-0.5 planet-ink" style={{ color: active.inkColor }}>
              {active.symbol} {active.id}
            </h2>
            <p className="text-xs text-umber">{active.sanskrit}</p>
          </div>
          <p className="text-xs text-ink leading-relaxed bg-card border-l-2 border-teal px-2.5 py-2">
            {active.effect}
          </p>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between gap-2"><dt className="text-stone">Tropical Lon.</dt><dd className="font-mono tabular-nums">{degToDMS(active.tropicalLon)}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-stone">Sidereal Lon.</dt><dd className="font-mono tabular-nums font-semibold">{active.fullDms}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-stone">Sign &amp; Lord</dt><dd>{active.signName} ({active.signLord})</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-stone">House</dt><dd className="font-mono">H{active.house}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-stone">Nakshatra</dt><dd>{active.nakshatra} (P{active.pada}) · {active.nakLord}</dd></div>
            {active.speedDegPerDay !== null && (
              <div className="flex justify-between gap-2"><dt className="text-stone">Daily Motion</dt><dd className="font-mono tabular-nums">{active.speedDegPerDay.toFixed(5)}°/d</dd></div>
            )}
            <div className="flex justify-between gap-2"><dt className="text-stone">Status</dt><dd className="font-mono text-right">{active.status}</dd></div>
          </dl>
          <div className="pt-2 border-t border-rule">
            <span className="block text-[9.5px] font-mono uppercase tracking-wider text-stone">Exact Formula / Source</span>
            <p className="font-mono text-[11px] text-teal mt-0.5">{active.formula}</p>
          </div>
        </aside>
      </div>
      <div className="mt-4">
        <ScienceNote
          label="How all 24 celestial bodies & points are computed"
          title="VSOP87, JPL Minor-Body Elements, Meeus Lunar Apogee & BPHS Math"
          explanation="The 9 Navagraha and 3 outer planets use real VSOP87/ELP2000 geocentric coordinates. Chiron uses JPL 2060 osculating Keplerian elements converted from heliocentric to geocentric ecliptic. Black Moon Lilith uses Meeus Ch. 47 mean lunar apogee. The 5 Aprakashita Upagrahas (Dhuma, Vyatipata, Parivesha, Indrachapa, Upaketu) follow exact BPHS Ch. 3 solar offsets, while Gulika, Hora Lagna, Ghati Lagna, and Sri Lagna use exact sunrise search at your birth coordinates."
          formula="HL = Sun(rise) + 30°/hr  |  GL = Sun(rise) + 30°/24m  |  Dhuma = Sun + 133°20′"
        />
      </div>
    </PageMotion>
  );
}
