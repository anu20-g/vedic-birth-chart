'use client';

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useChart } from '@/components/ChartContext';
import { KundliSVG } from '@/components/KundliSVG';
import { PageMotion } from '@/components/PageMotion';
import { ScienceNote } from '@/components/ScienceNote';
import { calculateGocharReading } from '@/lib/gochar';
import { scanRetrogradeWindows } from '@/lib/retrogrades';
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
  const [retroFilter, setRetroFilter] = useState<'all' | 'past' | 'active' | 'upcoming'>('all');
  const [openRetroIdx, setOpenRetroIdx] = useState<number | null>(null);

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

  const retroWindows = useMemo(() => {
    if (!chart || !gochar) return [];
    return scanRetrogradeWindows(chart, gochar.transitChart.utcDate, 15, 18);
  }, [chart, gochar]);

  if (!chart || !gochar) return null;

  const filteredRetros = retroWindows.filter((w) => retroFilter === 'all' || w.status === retroFilter);
  const fmtDate = (d: Date) => d.toISOString().slice(0, 10);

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
      <div className="my-5 space-y-3">
        <div className="flex flex-wrap gap-2">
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
        <ScienceNote
          title="How Gochar (Transits) & Sade Sati Work Astronomically"
          explanation="Gochar measures the angular separation between each planet’s current sidereal ecliptic longitude and your natal Moon (Chandra Lagna) or Ascendant. Sade Sati marks the ~7.5-year arc when Saturn (sidereal orbital period 29.46 years, ~2.45 years per 30° sign) traverses the 12th, 1st, and 2nd signs relative to the natal Moon."
          formula="House_from_Moon = ((sign(planet_now) - sign(Moon_natal) + 12) mod 12) + 1"
        />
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

      {/* Retrograde Obstacles Section (Already Happened · Active · Upcoming) */}
      <section className="mt-10 pt-6 border-t border-ink">
        <div className="space-y-3 mb-4">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-vermilion">
              Sky Retrograde Stations (−15 Mo to +18 Mo) · Mapped to {chart.ascendant.signName} Lagna
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink mt-0.5">
              Obstacles Timeline (Past, Active &amp; Upcoming Retrogrades)
            </h2>
            <p className="text-xs text-umber mt-1">
              Station dates are universal sky events computed from VSOP87 geocentric velocity flips (<code className="font-mono bg-paper px-1 border border-rule">dλ/dt &lt; 0</code>). House impacts and personal trigger badges below update uniquely for the loaded birth chart.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {([
              ['all', `All (${retroWindows.length})`],
              ['active', `Active (${retroWindows.filter((w) => w.status === 'active').length})`],
              ['upcoming', `Upcoming (${retroWindows.filter((w) => w.status === 'upcoming').length})`],
              ['past', `Past (${retroWindows.filter((w) => w.status === 'past').length})`],
            ] as const).map(([f, label]) => (
              <button
                key={f}
                type="button"
                onClick={() => { setRetroFilter(f); setOpenRetroIdx(null); }}
                className={`px-2.5 py-1 text-xs font-mono border whitespace-nowrap ${
                  retroFilter === f ? 'bg-ink text-parchment border-ink' : 'bg-paper text-umber border-rule hover:border-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <ScienceNote
          label="Why do retrograde planets happen? (Scientific Cause)"
          title="Optical Parallax & Synodic Overtakes (Not Actual Backward Motion)"
          explanation="No planet ever physically reverses its orbit around the Sun. Retrograde motion is a pure geometric projection effect caused by Earth and the other planet orbiting at different speeds (Kepler’s Third Law: T² ∝ a³). When Earth overtakes a slower outer planet (Mars, Jupiter, Saturn) near opposition — or when a faster inner planet (Mercury, Venus) overtakes Earth near inferior conjunction — the line-of-sight vector sweeps westward against distant background stars, making apparent ecliptic velocity dλ/dt turn negative."
          formula="Retrograde condition: dλ_geocentric / dt < 0  (Station occurs where dλ/dt = 0)"
          className="mb-4"
        />

        <div className="divide-y divide-rule border border-rule bg-[#FAF6EE]">
          {filteredRetros.length === 0 ? (
            <p className="p-4 text-xs text-stone">No retrograde windows match this filter.</p>
          ) : (
            filteredRetros.map((w, idx) => {
              const isOpen = openRetroIdx === idx;
              const badgeCls =
                w.status === 'active' ? 'border-vermilion bg-vermilionSoft text-vermilion'
                  : w.status === 'upcoming' ? 'border-brass bg-brassSoft text-brass'
                    : 'border-rule bg-paper text-stone';
              return (
                <div key={`${w.planet}-${w.startDate.toISOString()}`} className="transition-colors hover:bg-paper/60">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 items-center">
                    <div className="md:col-span-2 flex items-center gap-2">
                      <span className="font-semibold text-sm" style={{ color: w.inkColor }}>
                        {w.symbol} {w.planet}
                      </span>
                      <span className="text-[10px] font-mono text-stone">({w.sanskrit})</span>
                    </div>

                    <div className="md:col-span-3 font-mono text-xs text-ink tabular-nums">
                      {fmtDate(w.startDate)} → {fmtDate(w.endDate)}
                      <span className="block text-[10px] text-stone">{w.durationDays} days · {w.startSign}{w.endSign !== w.startSign ? ` ↔ ${w.endSign}` : ''}</span>
                    </div>

                    <div className="md:col-span-3 text-xs text-umber space-y-1">
                      <div>H{w.houseFromMoon} from Moon · H{w.houseFromLagna} from Lagna</div>
                      {w.personalTags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {w.personalTags.map((tag) => (
                            <span
                              key={tag}
                              className={`text-[10px] font-mono px-1.5 py-0.5 border ${
                                w.impactLevel === 'high'
                                  ? 'border-vermilion/50 bg-vermilionSoft text-vermilion'
                                  : 'border-brass/50 bg-brassSoft text-brass'
                              }`}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="md:col-span-4 flex flex-wrap items-center justify-between md:justify-end gap-2">
                      <span className={`px-2 py-0.5 text-[10px] font-mono uppercase font-bold border ${badgeCls}`}>
                        {w.status === 'past' ? 'Already Happened' : w.status === 'active' ? 'Active Now' : 'Upcoming'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setOpenRetroIdx(isOpen ? null : idx)}
                        className={`border px-2.5 py-1 text-[11px] font-mono font-semibold whitespace-nowrap ${
                          isOpen ? 'border-teal bg-teal text-parchment' : 'border-teal/50 text-teal hover:bg-tealSoft'
                        }`}
                      >
                        {isOpen ? 'Hide cause' : 'Explain obstacle & science ▾'}
                      </button>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden border-t border-rule bg-paper"
                      >
                        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                          <div>
                            <span className="block text-[10px] font-mono uppercase tracking-[0.12em] text-vermilion font-bold mb-1">
                              Obstacle Theme (Vedic Reading)
                            </span>
                            <p className="text-ink">{w.obstacleTheme}</p>
                          </div>
                          <div>
                            <span className="block text-[10px] font-mono uppercase tracking-[0.12em] text-teal font-bold mb-1">
                              Scientific / Orbital Cause
                            </span>
                            <p className="text-umber">{w.scientificCause}</p>
                            <p className="mt-1.5 font-mono text-[10px] text-stone">{w.orbitalNote}</p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>
      </section>
    </PageMotion>
  );
}
