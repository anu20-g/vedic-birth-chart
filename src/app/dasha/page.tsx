'use client';

import React, { useState } from 'react';
import { useChart } from '@/components/ChartContext';
import { PageMotion } from '@/components/PageMotion';
import { ScienceNote } from '@/components/ScienceNote';

const fmt = (d: Date) => d.toISOString().slice(0, 10);

export default function DashaPage() {
  const { chart } = useChart();
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  if (!chart) return null;

  const now = Date.now();
  const activeIdx = chart.dasha.periods.findIndex((p) => now >= p.start.getTime() && now < p.end.getTime());
  const effIdx = selectedIdx ?? (activeIdx >= 0 ? activeIdx : 0);
  const selected = chart.dasha.periods[effIdx];

  return (
    <PageMotion>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-ink">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-vermilion">Folio 04 · 120-Year Cycle</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">Vimshottari Mahadasha &amp; Antardasha</h1>
        </div>
        <div className="font-mono text-xs text-umber">
          Birth Nakshatra: <strong className="text-ink">{chart.dasha.startingNak}</strong> · Balance: <strong className="text-vermilion">{chart.dasha.startingLord} ({chart.dasha.balanceYears.toFixed(2)} yrs)</strong>
        </div>
      </div>

      {/* Proportional 120-year timeline bar */}
      <div className="mt-6 mb-5">
        <div className="flex w-full h-7 border border-ink overflow-hidden">
          {chart.dasha.periods.map((p, idx) => {
            const isNow = idx === activeIdx;
            const isSel = idx === effIdx;
            return (
              <button
                key={p.lord}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                style={{ width: `${(p.years / 120) * 100}%` }}
                title={`${p.lord}: ${fmt(p.start)} → ${fmt(p.end)}`}
                className={`h-full border-r border-ink/30 last:border-r-0 text-[10px] font-mono font-semibold truncate px-1 transition-colors ${
                  isSel ? 'bg-vermilion text-parchment' : isNow ? 'bg-brass text-parchment' : 'bg-paper text-ink hover:bg-paperDeep'
                }`}
              >
                {p.lord.slice(0, 2)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Mahadasha List */}
        <div className="lg:col-span-5 divide-y divide-rule border border-rule bg-[#FAF6EE]">
          {chart.dasha.periods.map((p, idx) => {
            const isNow = idx === activeIdx;
            const isSel = idx === effIdx;
            return (
              <button
                key={p.lord}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`w-full text-left px-4 py-3 flex items-center justify-between transition-colors ${
                  isSel ? 'bg-vermilionSoft border-l-4 border-l-vermilion' : 'hover:bg-paper'
                }`}
              >
                <div>
                  <span className="font-serif text-lg font-semibold text-ink">{p.lord}</span>
                  {isNow && <span className="ml-2 text-[10px] font-mono uppercase tracking-wider text-teal font-bold">Current</span>}
                  {p.isBalance && <span className="ml-2 text-[10px] font-mono text-stone">(Balance)</span>}
                  <div className="font-mono text-[11px] text-umber tabular-nums mt-0.5">{fmt(p.start)} → {fmt(p.end)}</div>
                </div>
                <span className="font-mono text-xs text-stone tabular-nums">{p.years.toFixed(2)} yr</span>
              </button>
            );
          })}
        </div>

        {/* Antardasha (Bhukti) Sub-Periods */}
        <div className="lg:col-span-7 bg-paper border border-ink p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 mb-3 border-b border-rule">
            <h2 className="font-serif text-2xl font-semibold text-ink">{selected.lord} Mahadasha — Antardasha (Bhukti)</h2>
            <span className="font-mono text-xs text-stone tabular-nums">{fmt(selected.start)} → {fmt(selected.end)}</span>
          </div>
          <div className="overflow-x-auto bg-[#FAF6EE] border border-rule">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Sub-Period</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Duration</th>
                  <th>State</th>
                </tr>
              </thead>
              <tbody>
                {selected.antardashas.map((ad) => {
                  const isNow = now >= ad.start.getTime() && now < ad.end.getTime();
                  return (
                    <tr key={ad.lord} className={isNow ? 'bg-tealSoft' : ''}>
                      <td className="font-semibold text-ink">{selected.lord} – {ad.lord}</td>
                      <td className="font-mono tabular-nums">{fmt(ad.start)}</td>
                      <td className="font-mono tabular-nums">{fmt(ad.end)}</td>
                      <td className="font-mono tabular-nums text-umber">{(ad.years * 12).toFixed(1)} mo</td>
                      <td className="font-mono text-xs">{isNow ? <strong className="text-teal">Active</strong> : <span className="text-stone">—</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="mt-4">
        <ScienceNote
          label="How is Vimshottari Dasha calculated? (Math & Science)"
          title="Proportional Lunar Interpolation Over a 120-Year Sequence"
          explanation="Vimshottari Dasha uses the Moon’s exact fractional position inside its birth Nakshatra (0 to 13°20′) as a clock hand. The remaining fraction multiplied by that Nakshatra lord’s assigned span gives the birth balance; the remaining 8 Mahadashas follow in a fixed 120-year cyclic sum (7+20+6+10+7+18+16+19+17 = 120). Each Antardasha (Bhukti) scales proportionally to the product of both lords divided by 120."
          formula="Balance = (1 − frac_in_Nak) × Years_lord   |   Bhukti = (Years_Maha × Years_Antara) / 120"
        />
      </div>
    </PageMotion>
  );
}
