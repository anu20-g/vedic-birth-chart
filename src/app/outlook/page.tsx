'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useChart } from '@/components/ChartContext';
import { PageMotion } from '@/components/PageMotion';
import { ScienceNote } from '@/components/ScienceNote';
import { computeLifeOutlook, YearlyTrendPoint } from '@/lib/lifeForecast';

const SERIES_META: Array<{ key: keyof Pick<YearlyTrendPoint, 'health' | 'wealth' | 'career' | 'relationships' | 'growth'>; label: string; color: string }> = [
  { key: 'health', label: 'Health', color: 'var(--hex-svg-accent)' },
  { key: 'wealth', label: 'Wealth', color: '#8A6518' },
  { key: 'career', label: 'Career', color: 'var(--hex-svg-stroke)' },
  { key: 'relationships', label: 'Relationships', color: 'var(--hex-svg-teal)' },
  { key: 'growth', label: 'Growth & Travel', color: '#736A61' },
];

function TrendChartSVG({ points, activeYears }: { points: YearlyTrendPoint[]; activeYears: number }) {
  const w = 780;
  const h = 230;
  const padL = 34;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const sliced = points.slice(0, activeYears + 1);
  const xFor = (i: number) => padL + (sliced.length <= 1 ? 0 : (i / (sliced.length - 1)) * innerW);
  const yFor = (v: number) => padT + ((100 - v) / 100) * innerH;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto block" role="img" aria-label="20-year pillar trajectory chart">
      <rect x={0} y={0} width={w} height={h} fill="var(--hex-svg-bg)" stroke="var(--hex-svg-grid)" strokeWidth="0.7" />
      {[20, 40, 60, 80, 100].map((v) => (
        <g key={v}>
          <line x1={padL} y1={yFor(v)} x2={w - padR} y2={yFor(v)} stroke="var(--hex-svg-grid)" strokeWidth="0.4" strokeDasharray="3 3" />
          <text x={padL - 6} y={yFor(v) + 3} textAnchor="end" fontSize="9" fill="var(--hex-svg-muted)" fontFamily="var(--font-mono)">
            {v}
          </text>
        </g>
      ))}
      {sliced.map((pt, i) => {
        const step = sliced.length > 12 ? 2 : 1;
        if (i % step !== 0 && i !== sliced.length - 1) return null;
        return (
          <text key={pt.year} x={xFor(i)} y={h - 10} textAnchor="middle" fontSize="9" fill="var(--hex-svg-muted)" fontFamily="var(--font-mono)">
            {pt.year}
          </text>
        );
      })}
      {SERIES_META.map((s) => {
        const d = sliced
          .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(pt[s.key]).toFixed(1)}`)
          .join(' ');
        return (
          <path
            key={s.key}
            d={d}
            fill="none"
            stroke={s.color}
            strokeWidth={s.key === 'health' || s.key === 'wealth' ? 2.1 : 1.4}
            strokeOpacity={0.9}
          />
        );
      })}
    </svg>
  );
}

export default function OutlookPage() {
  const { chart, input } = useChart();
  const [selectedYears, setSelectedYears] = useState<2 | 5 | 10 | 15 | 20>(5);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ wealth: true });

  const toggleCard = (key: string) => setExpanded((m) => ({ ...m, [key]: !m[key] }));
  const setAllCards = (val: boolean) => {
    setExpanded({ health: val, wealth: val, career: val, relationships: val, growth: val });
  };

  const report = useMemo(() => (chart ? computeLifeOutlook(chart) : null), [chart]);
  const active = report?.horizons.find((h) => h.years === selectedYears) ?? null;

  if (!chart || !report || !active) {
    return (
      <PageMotion>
        <p className="text-sm text-umber">Loading ephemeris…</p>
      </PageMotion>
    );
  }

  return (
    <PageMotion>
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-ink">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-teal font-bold">
            Long-Horizon Forecast · {input.name || input.dob} ({chart.ascendant.signName} Lagna)
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">
            Health, Wealth &amp; Life Outlook (2 · 5 · 10 · 15 · 20 Years)
          </h1>
          <p className="text-xs text-umber mt-1 max-w-2xl">
            Computed directly from real VSOP87 Saturn, Jupiter, and Rahu/Ketu transits layered over your Vimshottari Mahadasha/Antardasha timeline and natal house lords.
          </p>
        </div>

        <div className="flex flex-wrap border border-ink text-xs font-mono font-semibold self-start lg:self-auto" role="group" aria-label="Forecast horizon">
          {([2, 5, 10, 15, 20] as const).map((yrs) => (
            <button
              key={yrs}
              type="button"
              onClick={() => setSelectedYears(yrs)}
              className={`px-3.5 py-2 transition-colors border-r last:border-r-0 border-ink ${
                selectedYears === yrs ? 'bg-ink text-parchment' : 'text-umber hover:bg-paper'
              }`}
            >
              {yrs} Yrs
            </button>
          ))}
        </div>
      </div>

      {/* Trajectory Line Chart */}
      <section className="mt-6 bg-paper border border-rule p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-ink">
              {active.label} Trend ({active.startIso.slice(0, 4)}–{active.endIso.slice(0, 4)})
            </h2>
            <p className="text-xs text-umber mt-0.5">{active.summary}</p>
          </div>
          <div className="flex flex-wrap gap-3 text-[11px] font-mono">
            {SERIES_META.map((s) => (
              <span key={s.key} className="inline-flex items-center gap-1.5 text-ink">
                <span className="inline-block w-3 h-0.5" style={{ backgroundColor: s.color }} />
                {s.label}
              </span>
            ))}
          </div>
        </div>
        <TrendChartSVG points={report.yearlyTrend} activeYears={selectedYears} />
      </section>

      {/* Active Dashas & Saturn/Jupiter Milestones */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-6">
        <div className="bg-card border border-rule p-4">
          <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-vermilion font-bold">
            Active Vimshottari Periods ({active.label})
          </p>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {active.activeDashas.map((d) => (
              <span key={d} className="font-mono text-xs border border-rule bg-paper px-2 py-0.5 text-ink">
                {d}
              </span>
            ))}
          </div>
          <Link href="/dasha/" className="inline-block text-[11px] font-mono text-teal hover:underline mt-3">
            Inspect full 120-year Dasha timeline →
          </Link>
        </div>

        <div className="bg-card border border-rule p-4">
          <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-brass font-bold">
            Key Saturn &amp; Jupiter Milestones
          </p>
          <ul className="mt-2 space-y-1.5 text-xs text-ink list-disc list-inside leading-relaxed">
            {active.keyMilestones.map((m) => <li key={m}>{m}</li>)}
          </ul>
        </div>
      </section>

      {/* 5 Life Pillars (Health, Wealth, Career, Relationships, Growth) */}
      <section className="mt-8 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
            Pillar-by-Pillar Breakdown — {active.label}
          </h2>
          <div className="flex gap-2 text-[11px] font-mono">
            <button type="button" onClick={() => setAllCards(true)} className="border border-rule px-2.5 py-1 hover:border-ink">
              Expand All 5
            </button>
            <button type="button" onClick={() => setAllCards(false)} className="border border-rule px-2.5 py-1 hover:border-ink">
              Collapse All
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {active.pillars.map((p) => {
            const isOpen = !!expanded[p.key];
            return (
              <div
                key={p.key}
                className={`bg-card border-l-2 border-t border-r border-b border-rule p-5 space-y-2.5 break-inside-avoid ${
                  p.tone === 'teal' ? 'border-l-teal' : p.tone === 'brass' ? 'border-l-brass' : 'border-l-vermilion'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-rule">
                  <h3 className="font-serif text-2xl font-semibold text-ink">{p.label}</h3>
                  <div className="font-mono text-right">
                    <span className="text-lg font-bold tabular-nums text-ink">{p.score}</span>
                    <span className="text-xs text-stone"> / 100 · </span>
                    <span className={`text-[11px] uppercase font-bold ${p.tone === 'teal' ? 'text-teal' : p.tone === 'brass' ? 'text-brass' : 'text-vermilion'}`}>
                      {p.rating}
                    </span>
                  </div>
                </div>

                <div className="w-full h-2 bg-paper border border-rule overflow-hidden">
                  <div
                    style={{ width: `${p.score}%` }}
                    className={`h-full ${p.tone === 'teal' ? 'bg-teal' : p.tone === 'brass' ? 'bg-brass' : 'bg-vermilion'}`}
                  />
                </div>

                <p className="font-mono text-[11px] font-semibold text-teal">
                  {p.deep.headlineBadge}
                </p>

                <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                  {p.drivers.map((d) => (
                    <span key={d} className="px-2 py-0.5 border border-rule bg-paper text-stone">
                      {d}
                    </span>
                  ))}
                </div>

                <p className="text-xs leading-relaxed">
                  <span className="font-mono text-[10px] uppercase font-bold text-vermilion mr-1.5">Cause</span>
                  <span className="text-ink">{p.cause}</span>
                </p>
                <p className="text-xs leading-relaxed">
                  <span className="font-mono text-[10px] uppercase font-bold text-teal mr-1.5">Simple Meaning</span>
                  <span className="text-ink">{p.meaning}</span>
                </p>
                <div className="border-l-2 border-brass scenario-strip px-3 py-1.5 text-xs">
                  <span className="font-mono text-[10px] uppercase font-bold text-brass mr-1.5">Practical Step</span>
                  <span className="text-umber">{p.practicalStep}</span>
                </div>

                <button
                  type="button"
                  onClick={() => toggleCard(p.key)}
                  className="mt-1 w-full border border-rule bg-paper hover:border-ink hover:bg-paperDeep py-1.5 px-3 text-[11px] font-mono uppercase tracking-wider font-semibold text-ink flex items-center justify-between transition-colors"
                >
                  <span>{isOpen ? 'Hide deep breakdown' : 'Read more — deep breakdown'}</span>
                  <span>{isOpen ? '▴' : '▾'}</span>
                </button>

                {isOpen && (
                  <div className="pt-3 mt-2 border-t border-rule space-y-3.5 text-xs">
                    {/* Sub-metrics KPI grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {p.deep.subMetrics.map((sm) => (
                        <div key={sm.label} className="border border-rule bg-paper/70 px-2.5 py-2">
                          <span className="block font-mono text-[9.5px] uppercase tracking-wider text-stone">
                            {sm.label}
                          </span>
                          <span className="block font-mono text-[11px] font-bold text-ink mt-0.5 leading-snug">
                            {sm.value}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Peak vs Watch years */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
                      <div className="border-l-2 border-teal bg-tealSoft/40 px-2.5 py-1.5">
                        <span className="block text-[9.5px] uppercase text-teal font-bold">Peak Years</span>
                        <span className="text-ink">{p.deep.peakYears}</span>
                      </div>
                      <div className="border-l-2 border-vermilion bg-vermilionSoft/40 px-2.5 py-1.5">
                        <span className="block text-[9.5px] uppercase text-vermilion font-bold">Watch / Caution Years</span>
                        <span className="text-ink">{p.deep.watchYears}</span>
                      </div>
                    </div>

                    {/* Governing Houses Audit */}
                    <div className="overflow-x-auto border border-rule">
                      <table className="ledger-table text-[11px]">
                        <thead>
                          <tr>
                            <th>House</th>
                            <th>Sign</th>
                            <th>Lord</th>
                            <th>State</th>
                          </tr>
                        </thead>
                        <tbody>
                          {p.deep.houseAudit.map((ha) => (
                            <tr key={ha.house}>
                              <td className="font-mono font-bold text-ink whitespace-normal min-w-[100px]">{ha.house}</td>
                              <td className="font-mono">{ha.sign}</td>
                              <td className="font-mono whitespace-normal min-w-[90px]">{ha.lord}</td>
                              <td className="font-mono text-[10px] text-umber whitespace-normal min-w-[115px]">{ha.state}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Hyper-detailed chart-grounded points */}
                    <div className="space-y-2.5">
                      {p.deep.deepPoints.map((dp) => (
                        <div key={dp.title} className="border-l-2 border-rule pl-2.5">
                          <p className="font-semibold text-ink">{dp.title}</p>
                          <p className="text-umber leading-relaxed mt-0.5">{dp.detail}</p>
                        </div>
                      ))}
                    </div>

                    {p.deep.disclaimer && (
                      <p className="text-[10.5px] font-mono text-stone bg-paper border border-rule p-2 leading-relaxed">
                        {p.deep.disclaimer}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Compact All-Horizons Comparison Ledger */}
      <section className="mt-10 pt-6 border-t border-ink">
        <h2 className="font-serif text-2xl font-semibold text-ink mb-3">Side-by-Side Horizon Comparison (2 / 5 / 10 / 15 / 20 Years)</h2>
        <div className="overflow-x-auto border border-rule bg-card">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Horizon</th>
                <th>Dates</th>
                <th>Health</th>
                <th>Wealth</th>
                <th>Career</th>
                <th>Relationships</th>
                <th>Growth</th>
                <th>Primary Focus</th>
              </tr>
            </thead>
            <tbody>
              {report.horizons.map((hz) => (
                <tr key={hz.years} className={hz.years === selectedYears ? 'bg-paper' : undefined}>
                  <td className="font-mono font-bold">
                    <button type="button" onClick={() => setSelectedYears(hz.years)} className="hover:text-vermilion underline-offset-2 hover:underline">
                      Next {hz.years} yrs
                    </button>
                  </td>
                  <td className="font-mono text-xs tabular-nums">{hz.startIso.slice(0, 4)}–{hz.endIso.slice(0, 4)}</td>
                  {hz.pillars.map((pl) => (
                    <td key={pl.key} className={`font-mono font-bold tabular-nums ${pl.tone === 'teal' ? 'text-teal' : pl.tone === 'brass' ? 'text-brass' : 'text-vermilion'}`}>
                      {pl.score}
                    </td>
                  ))}
                  <td className="text-xs text-umber whitespace-normal min-w-[220px]">{hz.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-6">
        <ScienceNote
          label="How These 2–20 Year Scores Are Calculated"
          title="Deterministic Planetary Index — Guidance, Not Guaranteed Outcomes"
          explanation="Each year from now to +20 years computes real sidereal positions of Saturn, Jupiter, and Rahu/Ketu relative to your natal Lagna and Moon, combines them with your running Vimshottari Mahadasha and Antardasha lords, and weights classical house rulerships (1/6/8/12 for health, 2/5/9/11 for wealth, 10/6/11 for career, 4/5/7/12 for relationships, 3/9/12 for growth). Real-world outcomes remain dominated by habits, medical care, financial discipline, and personal decisions."
          formula="Score(pillar, yr) = clamp(Base + NatalLordDignity + TransitHouseMod + DashaLordMod)"
        />
      </div>
    </PageMotion>
  );
}
