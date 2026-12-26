'use client';

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useChart } from '@/components/ChartContext';
import { KundliSVG } from '@/components/KundliSVG';
import { PageMotion } from '@/components/PageMotion';
import { ScienceNote } from '@/components/ScienceNote';
import { calculateGocharReading } from '@/lib/gochar';
import { buildPersonalTimeline } from '@/lib/personalTimeline';
import { computeDoubleTransit } from '@/lib/bphs';
import { computeJaiminiProfile } from '@/lib/jaimini';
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
  const [eventFilter, setEventFilter] = useState<'all' | 'past' | 'active' | 'upcoming'>('all');
  const [kindFilter, setKindFilter] = useState<'all' | 'dasha' | 'saturn' | 'jupiter' | 'retrograde'>('all');
  const [openEventId, setOpenEventId] = useState<string | null>(null);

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

  const personalEvents = useMemo(() => {
    if (!chart || !gochar) return [];
    return buildPersonalTimeline(chart, gochar.transitChart.utcDate);
  }, [chart, gochar]);

  const doubleTransit = useMemo(() => {
    if (!chart || !gochar) return [];
    return computeDoubleTransit(chart, gochar.transitChart);
  }, [chart, gochar]);

  const jaimini = useMemo(() => (chart ? computeJaiminiProfile(chart) : null), [chart]);

  if (!chart || !gochar) return null;

  const tMs = gochar.transitChart.utcDate.getTime();
  const activeChara = jaimini?.charaDasha.periods.find((p) => tMs >= p.start.getTime() && tMs < p.end.getTime());
  const activeMand = jaimini?.mandookaDasha.periods.find((p) => tMs >= p.start.getTime() && tMs < p.end.getTime());

  const byKind = personalEvents.filter((ev) => kindFilter === 'all' || ev.kind === kindFilter);
  const filteredEvents = byKind.filter((ev) => eventFilter === 'all' || ev.status === eventFilter);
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
          <span className="block text-[10px] font-mono uppercase tracking-[0.1em] text-stone">Active Dasha Convergence</span>
          <span className="font-serif text-base font-semibold text-ink block leading-tight">
            {gochar.activeDasha ? `${gochar.activeDasha.lord} MD` : 'Outside 120-yr'}
            {activeChara ? ` · Chara ${activeChara.signName}` : ''}
          </span>
          <span className="block font-mono text-[10px] text-teal tabular-nums mt-0.5">
            {activeMand ? `Mandooka ${activeMand.signName} · ` : ''}{gochar.transitChart.ascendant.signName} Lagna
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

      {/* K.N. Rao Double Transit Activation (Saturn + Jupiter) */}
      <section className="mb-8 bg-paper border border-ink p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 mb-3 border-b border-rule">
          <h2 className="font-serif text-xl font-semibold text-ink">
            K.N. Rao Double Transit Activation (Saturn + Jupiter)
          </h2>
          <span className="font-mono text-[10px] uppercase tracking-wider text-stone">
            Astrology, Destiny &amp; the Wheel of Time
          </span>
        </div>
        {doubleTransit.length === 0 ? (
          <p className="text-xs text-stone">No single house receives both Saturn and Jupiter simultaneously on this date.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {doubleTransit.map((dt) => (
              <div key={dt.signName} className="bg-[#FAF6EE] border-l-2 border-teal border-t border-r border-b border-rule p-3 text-xs">
                <div className="flex justify-between items-baseline">
                  <strong className="font-serif text-lg text-ink">
                    {dt.signName} · H{dt.houseFromLagna} (Lagna) / H{dt.houseFromMoon} (Moon)
                  </strong>
                </div>
                <p className="text-umber mt-1">{dt.theme}</p>
                <p className="font-mono text-[10px] text-stone mt-1.5">
                  Saturn: {dt.saturnVia} · Jupiter: {dt.jupiterVia}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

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

      {/* Personalized Life Events & Obstacles Timeline (UNIQUE to this birth chart) */}
      <section className="mt-10 pt-6 border-t border-ink">
        <div className="space-y-3 mb-4">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-vermilion">
              Chart-Specific Events · {chart.ascendant.signName} Lagna · {chart.dasha.startingNak} Moon
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink mt-0.5">
              Personal Events &amp; Obstacles Timeline (Past, Active &amp; Upcoming)
            </h2>
            <p className="text-xs text-umber mt-1">
              Every event below is computed uniquely from <strong>your birth Moon degree, Lagna, and natal planet signs</strong> — combining your Vimshottari Antardasha (Bhukti) shifts, Sade Sati / Kantaka / Ashtama Shani / Saturn Return, Guru Gochar house passages, and only those retrogrades that strike a personal natal point.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {([
              ['all', `All (${byKind.length})`],
              ['active', `Active (${byKind.filter((w) => w.status === 'active').length})`],
              ['upcoming', `Upcoming (${byKind.filter((w) => w.status === 'upcoming').length})`],
              ['past', `Past (${byKind.filter((w) => w.status === 'past').length})`],
            ] as const).map(([f, label]) => (
              <button
                key={f}
                type="button"
                onClick={() => { setEventFilter(f); setOpenEventId(null); }}
                className={`px-2.5 py-1 text-xs font-mono border whitespace-nowrap ${
                  eventFilter === f ? 'bg-ink text-parchment border-ink' : 'bg-paper text-umber border-rule hover:border-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {([
              ['all', 'All Types'],
              ['dasha', 'Bhukti / Dasha'],
              ['saturn', 'Saturn Cycles'],
              ['jupiter', 'Guru Gochar'],
              ['retrograde', 'Personal Retrograde Hits'],
            ] as const).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => { setKindFilter(k); setOpenEventId(null); }}
                className={`px-2 py-0.5 text-[11px] font-mono border whitespace-nowrap ${
                  kindFilter === k ? 'bg-teal text-parchment border-teal' : 'bg-[#FAF6EE] text-stone border-rule hover:border-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <ScienceNote
          label="Why do these events change completely for different birth charts? (Science)"
          title="Individual Lunar Clock + Synodic Transit Alignment"
          explanation="Two people born on different dates or times have different Moon longitudes (changing every Antardasha Bhukti date), different Moon signs (shifting Sade Sati, Dhaiya, and Guru Gochar years), and different natal planet signs (changing which retrograde stations actually cross their chart). No two distinct charts share the same personal timeline."
          formula="Bhukti_date = birthDate + Σ(Maha_i × Antara_j / 120)   |   House_now = ((sign_now − sign_Moon_natal + 12) mod 12) + 1"
          className="mb-4"
        />

        <div className="divide-y divide-rule border border-rule bg-[#FAF6EE]">
          {filteredEvents.length === 0 ? (
            <p className="p-4 text-xs text-stone">No personal events match these filters.</p>
          ) : (
            filteredEvents.map((ev) => {
              const isOpen = openEventId === ev.id;
              const badgeCls =
                ev.status === 'active' ? 'border-vermilion bg-vermilionSoft text-vermilion'
                  : ev.status === 'upcoming' ? 'border-brass bg-brassSoft text-brass'
                    : 'border-rule bg-paper text-stone';
              const kindColor =
                ev.tone === 'vermilion' ? 'text-vermilion' : ev.tone === 'teal' ? 'text-teal' : 'text-brass';
              return (
                <div key={ev.id} className="transition-colors hover:bg-paper/60">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 items-center">
                    <div className="md:col-span-4">
                      <span className={`block text-[10px] font-mono uppercase tracking-wider font-bold ${kindColor}`}>
                        {ev.kind}
                      </span>
                      <div className="font-serif text-lg font-semibold text-ink leading-tight">{ev.title}</div>
                      <div className="text-[11px] font-mono text-stone mt-0.5">{ev.subtitle}</div>
                    </div>

                    <div className="md:col-span-3 font-mono text-xs text-ink tabular-nums">
                      {fmtDate(ev.startDate)} → {fmtDate(ev.endDate)}
                    </div>

                    <div className="md:col-span-5 flex flex-wrap items-center justify-between md:justify-end gap-2">
                      <span className={`px-2 py-0.5 text-[10px] font-mono uppercase font-bold border ${badgeCls}`}>
                        {ev.status === 'past' ? 'Already Happened' : ev.status === 'active' ? 'Active Now' : 'Upcoming'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setOpenEventId(isOpen ? null : ev.id)}
                        className={`border px-2.5 py-1 text-[11px] font-mono font-semibold whitespace-nowrap ${
                          isOpen ? 'border-teal bg-teal text-parchment' : 'border-teal/50 text-teal hover:bg-tealSoft'
                        }`}
                      >
                        {isOpen ? 'Hide cause' : 'Explain event & science ▾'}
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
                              Personal Reading (For This Birth Chart)
                            </span>
                            <p className="text-ink">{ev.summary}</p>
                          </div>
                          <div>
                            <span className="block text-[10px] font-mono uppercase tracking-[0.12em] text-teal font-bold mb-1">
                              Astronomical / Mathematical Basis
                            </span>
                            <p className="text-umber">{ev.science}</p>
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
