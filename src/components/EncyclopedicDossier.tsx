'use client';

import React, { useMemo, useState } from 'react';
import { ChartData, degToDMS } from '@/lib/astro';
import { MatchReport } from '@/lib/compatibility';
import { generateEncyclopedicDossier } from '@/lib/encyclopedicMatch';

const fmt = (d: Date) => d.toISOString().slice(0, 10);

function Chapter({
  num,
  title,
  subtitle,
  open,
  onToggle,
  children,
}: {
  num: string;
  title: string;
  subtitle: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <section id={`ch-${num}`} className="border border-ink bg-[#FAF6EE] break-inside-auto print-chapter">
      <button
        type="button"
        onClick={onToggle}
        className="w-full text-left px-4 sm:px-5 py-3.5 bg-paper border-b border-rule flex items-center justify-between gap-4 hover:bg-paperDeep transition-colors no-print-btn"
      >
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-vermilion font-bold">
            Chapter {num}
          </span>
          <h3 className="font-serif text-xl sm:text-2xl font-semibold text-ink leading-tight">{title}</h3>
          <p className="text-xs text-stone mt-0.5">{subtitle}</p>
        </div>
        <span className="font-mono text-xs text-umber border border-rule px-2 py-1 shrink-0 no-print">
          {open ? 'Hide ▴' : 'Expand ▾'}
        </span>
      </button>
      <div className={`${open ? 'block' : 'hidden print:block'} p-4 sm:p-5 space-y-4`}>
        {children}
      </div>
    </section>
  );
}

function CauseEffectScenario({
  cause,
  effect,
  scenario,
  effectLabel,
}: {
  cause: string;
  effect: string;
  scenario: string;
  effectLabel: string;
}) {
  return (
    <div className="mt-2.5 space-y-1.5 text-xs leading-relaxed">
      <div className="border-l-2 border-vermilion pl-2.5 py-0.5">
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] font-bold text-vermilion mr-1.5">Cause</span>
        <span className="text-ink">{cause}</span>
      </div>
      <div className="border-l-2 border-teal pl-2.5 py-0.5">
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] font-bold text-teal mr-1.5">Effect ({effectLabel})</span>
        <span className="text-ink">{effect}</span>
      </div>
      <div className="border-l-2 border-brass bg-[#F2EBDC] pl-2.5 pr-2 py-1.5">
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] font-bold text-brass mr-1.5">Example Scenario</span>
        <span className="text-umber italic">{scenario}</span>
      </div>
    </div>
  );
}

export function EncyclopedicDossier({
  chartA,
  chartB,
  nameA,
  nameB,
  report,
}: {
  chartA: ChartData;
  chartB: ChartData;
  nameA: string;
  nameB: string;
  report: MatchReport;
}) {
  const dossier = useMemo(() => generateEncyclopedicDossier(chartA, chartB, report, nameA, nameB), [chartA, chartB, report, nameA, nameB]);
  const chapterNums = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({
    I: true, II: false, III: false, IV: false, V: false, VI: false,
    VII: false, VIII: false, IX: false, X: false, XI: false, XII: false,
  });

  const setAll = (val: boolean) => {
    const next: Record<string, boolean> = {};
    for (const c of chapterNums) next[c] = val;
    setOpenMap(next);
  };

  const handlePrintFullPdf = () => {
    setAll(true);
    window.setTimeout(() => window.print(), 250);
  };

  return (
    <section className="mt-12 pt-8 border-t-2 border-ink space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-vermilion font-bold">
            Exhaustive Compendium · 12 Chapters · Print-Ready Book Format
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">
            Complete Encyclopedic Marriage &amp; Synastry Volume
          </h2>
          <p className="text-xs text-umber mt-1 max-w-3xl">
            Every planetary longitude, all 22 divisional chart comparisons (44 charts), 8 Kootas, full 9×9 (81-pair) synastry matrix, 24 house-overlay essays, 12-house Sripati comparison, full Jaimini/Mandooka timelines, BPHS yogas, 10-year quarter-by-quarter forecast (40 intervals), communication scripts, and complete Daan remedies — with explicit <strong>Cause → Effect ({nameA} ↔ {nameB}) → Example Scenario</strong> reasoning throughout Chapters II–VI.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 no-print">
          <button type="button" onClick={() => setAll(true)} className="border border-rule px-3 py-1.5 text-xs font-mono hover:border-ink">
            Expand All 12
          </button>
          <button type="button" onClick={() => setAll(false)} className="border border-rule px-3 py-1.5 text-xs font-mono hover:border-ink">
            Collapse All
          </button>
          <button
            type="button"
            onClick={handlePrintFullPdf}
            className="bg-ink text-parchment px-4 py-1.5 text-xs font-mono uppercase tracking-wider font-semibold hover:bg-vermilion transition-colors"
          >
            Print / Save Full PDF Dossier
          </button>
        </div>
      </div>

      {/* Chapter Quick Jump Bar */}
      <div className="flex flex-wrap gap-1.5 no-print">
        {chapterNums.map((c) => (
          <a
            key={c}
            href={`#ch-${c}`}
            onClick={() => setOpenMap((m) => ({ ...m, [c]: true }))}
            className="px-2.5 py-1 text-[11px] font-mono border border-rule bg-paper hover:border-ink"
          >
            Ch. {c}
          </a>
        ))}
      </div>

      <div className="space-y-5">
        {/* CHAPTER I */}
        <Chapter num="I" title="Complete 12-Planet Comparative Ephemeris" subtitle={`${nameA} vs ${nameB} · Tropical, Sidereal, Ayanamsa, Speed, Retrograde, Combustion & Dignity`} open={openMap.I} onToggle={() => setOpenMap((m) => ({ ...m, I: !m.I }))}>
          {[{ label: nameA, ch: chartA }, { label: nameB, ch: chartB }].map(({ label, ch }) => (
            <div key={label} className="space-y-1.5">
              <h4 className="font-serif text-lg font-semibold text-ink">
                {label} — Lagna {ch.ascendant.signName} {ch.ascendant.dms} · MC {ch.midheaven.signName} {ch.midheaven.dms} · Ayanamsa {degToDMS(ch.ayanamsa)} · JD {ch.julianDay.toFixed(5)}
              </h4>
              <div className="overflow-x-auto border border-rule">
                <table className="ledger-table">
                  <thead>
                    <tr><th>Body</th><th>Tropical Lon.</th><th>Sidereal Lon.</th><th>Sign (Deg)</th><th>House</th><th>Nakshatra (P)</th><th>Nak Lord</th><th>Deity</th><th>Speed</th><th>State</th></tr>
                  </thead>
                  <tbody>
                    {ch.planets.map((p) => (
                      <tr key={p.id}>
                        <td className="font-semibold" style={{ color: p.inkColor }}>{p.symbol} {p.id}</td>
                        <td className="font-mono text-[11px] tabular-nums">{degToDMS(p.tropicalLon)}</td>
                        <td className="font-mono text-[11px] tabular-nums">{p.fullDms}</td>
                        <td className="font-mono text-[11px]">{p.signAbbr} {p.dms}</td>
                        <td className="font-mono">H{p.house}</td>
                        <td>{p.nakshatra} ({p.pada})</td>
                        <td className="font-mono text-[11px]">{p.nakLord}</td>
                        <td className="text-stone text-[11px]">{p.nakDeity}</td>
                        <td className="font-mono text-[11px] tabular-nums">{p.speedDegPerDay.toFixed(4)}</td>
                        <td className="font-mono text-[10px]">{p.dignity}{p.isRetrograde ? ' · R' : ''}{p.isCombust ? ' · C' : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </Chapter>

        {/* CHAPTER II */}
        <Chapter num="II" title="All 22 Divisional Charts Audit (D1–D60 × 2 = 44 Charts)" subtitle="Side-by-side Lagna, Venus, Jupiter, Moon, Axis Geometry & Full Domain Interpretation" open={openMap.II} onToggle={() => setOpenMap((m) => ({ ...m, II: !m.II }))}>
          <div className="space-y-3">
            {dossier.vargaComparisons.map((v) => (
              <div key={v.key} className="border border-rule bg-paper/40 p-3.5 break-inside-avoid">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1.5 border-b border-rule">
                  <h4 className="font-serif text-lg font-semibold text-ink"><span className="font-mono text-xs text-vermilion mr-1.5">{v.key}</span>{v.name}</h4>
                  <span className={`font-mono text-[10px] uppercase font-bold ${v.verdict === 'Harmonious' ? 'text-teal' : v.verdict === 'Magnetic' ? 'text-brass' : v.verdict === 'Challenging' ? 'text-vermilion' : 'text-stone'}`}>
                    Axis {v.lagnaAxis} · {v.verdict}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono mt-2">
                  <div><span className="text-stone">{nameA} Lagna:</span> {v.aLagna}</div>
                  <div><span className="text-stone">{nameB} Lagna:</span> {v.bLagna}</div>
                  <div><span className="text-stone">Venus:</span> {v.aVenus} / {v.bVenus}</div>
                  <div><span className="text-stone">Jupiter:</span> {v.aJupiter} / {v.bJupiter}</div>
                </div>
                <CauseEffectScenario cause={v.cause} effect={v.effect} scenario={v.scenario} effectLabel={`${nameA} ↔ ${nameB}`} />
              </div>
            ))}
          </div>
        </Chapter>

        {/* CHAPTER III */}
        <Chapter num="III" title="Exhaustive Ashtakoota 8-Koota Classical Commentary" subtitle="Intermediate values, weighting shares, strengths, risks & cancellation rules" open={openMap.III} onToggle={() => setOpenMap((m) => ({ ...m, III: !m.III }))}>
          <div className="space-y-3">
            {dossier.kootaEssays.map((e) => (
              <div key={e.title} className="border-l-2 border-vermilion border-t border-r border-b border-rule bg-paper/40 p-3.5 break-inside-avoid">
                <h4 className="font-serif text-lg font-semibold text-ink">{e.title}</h4>
                <p className="font-mono text-[11px] text-teal mt-0.5">{e.basis}</p>
                <p className="text-[11px] text-stone mt-1">{e.body}</p>
                <CauseEffectScenario cause={e.cause} effect={e.effect} scenario={e.scenario} effectLabel={`${nameA} ↔ ${nameB}`} />
              </div>
            ))}
          </div>
        </Chapter>

        {/* CHAPTER IV */}
        <Chapter num="IV" title="Complete 9 × 9 Cross-Planet Synastry Matrix (All 81 Pairs)" subtitle="Exact angular separation, degree orb, aspect name, sign axis & psychological interaction for every Navagraha pair" open={openMap.IV} onToggle={() => setOpenMap((m) => ({ ...m, IV: !m.IV }))}>
          <div className="space-y-2">
            {dossier.crossMatrix81.map((row, i) => (
              <div key={i} className="border border-rule bg-paper/30 p-3 break-inside-avoid text-xs">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <strong className="font-mono text-ink">{row.aPlanet} ↔ {row.bPlanet}</strong>
                  <span className={`font-mono text-[10px] font-bold uppercase ${row.nature === 'Harmonious' ? 'text-teal' : row.nature === 'Magnetic' ? 'text-brass' : row.nature === 'Challenging' ? 'text-vermilion' : 'text-stone'}`}>
                    {row.separation.toFixed(2)}° · {row.aspectName} ({row.orb.toFixed(2)}°) · {row.nature}
                  </span>
                </div>
                <CauseEffectScenario cause={row.cause} effect={row.effect} scenario={row.scenario} effectLabel={`${nameA} ↔ ${nameB}`} />
              </div>
            ))}
          </div>
        </Chapter>

        {/* CHAPTER V */}
        <Chapter num="V" title="Dual House-Overlay Codex (24 Complete Planet-in-House Essays)" subtitle="Every planet of Candidate B inside Candidate A’s houses, and vice versa" open={openMap.V} onToggle={() => setOpenMap((m) => ({ ...m, V: !m.V }))}>
          <h4 className="font-serif text-xl font-semibold text-teal pb-1 border-b border-rule">{nameB}’s Planets Inside {nameA}’s Lagna Houses</h4>
          <div className="space-y-2.5">
            {dossier.bInAEssays.map((e) => (
              <div key={e.title} className="border border-rule bg-paper/40 p-3 break-inside-avoid text-xs">
                <div className="font-serif text-base font-semibold text-ink">{e.title}</div>
                <div className="font-mono text-[10px] text-stone mt-0.5">{e.basis}</div>
                <p className="text-[11px] text-stone mt-1">{e.body}</p>
                <CauseEffectScenario cause={e.cause} effect={e.effect} scenario={e.scenario} effectLabel={`${nameA} ↔ ${nameB}`} />
              </div>
            ))}
          </div>
          <h4 className="font-serif text-xl font-semibold text-vermilion pb-1 border-b border-rule mt-6">{nameA}’s Planets Inside {nameB}’s Lagna Houses</h4>
          <div className="space-y-2.5">
            {dossier.aInBEssays.map((e) => (
              <div key={e.title} className="border border-rule bg-paper/40 p-3 break-inside-avoid text-xs">
                <div className="font-serif text-base font-semibold text-ink">{e.title}</div>
                <div className="font-mono text-[10px] text-stone mt-0.5">{e.basis}</div>
                <p className="text-[11px] text-stone mt-1">{e.body}</p>
                <CauseEffectScenario cause={e.cause} effect={e.effect} scenario={e.scenario} effectLabel={`${nameA} ↔ ${nameB}`} />
              </div>
            ))}
          </div>
        </Chapter>

        {/* CHAPTER VI */}
        <Chapter num="VI" title="Complete 12-House Comparative Audit (Sripati Widths & Next-Sign %)" subtitle="House-by-house sign, lord placement, dignity, width, next-sign overlap & synthesis" open={openMap.VI} onToggle={() => setOpenMap((m) => ({ ...m, VI: !m.VI }))}>
          <div className="space-y-3">
            {dossier.houseComparisons.map((hc) => (
              <div key={hc.house} className="border border-rule bg-paper/40 p-3.5 break-inside-avoid text-xs">
                <div className="flex flex-wrap justify-between items-baseline gap-2 pb-1.5 border-b border-rule">
                  <h4 className="font-serif text-lg font-semibold text-ink">House {hc.house} — {hc.domain}</h4>
                  <span className="font-mono text-[10px] text-stone">A Width {hc.aWidth} ({hc.aNextPct}) · B Width {hc.bWidth} ({hc.bNextPct})</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px] mt-2">
                  <div><strong className="text-vermilion">{nameA}:</strong> {hc.aSign} · Lord {hc.aLord} ({hc.aLordPos}) · Occupants: {hc.aOccupants}</div>
                  <div><strong className="text-teal">{nameB}:</strong> {hc.bSign} · Lord {hc.bLord} ({hc.bLordPos}) · Occupants: {hc.bOccupants}</div>
                </div>
                <CauseEffectScenario cause={hc.cause} effect={hc.effect} scenario={hc.scenario} effectLabel={`${nameA} ↔ ${nameB}`} />
              </div>
            ))}
          </div>
        </Chapter>

        {/* CHAPTER VII */}
        <Chapter num="VII" title="Complete Jaimini Chara & Mandooka (Frog-Leap) Dasha Ledgers" subtitle="All 7 Chara Karakas, AL/UL, 12 Chara Dasha periods & 12 Mandooka Dasha periods for BOTH charts" open={openMap.VII} onToggle={() => setOpenMap((m) => ({ ...m, VII: !m.VII }))}>
          {[{ label: nameA, j: dossier.jaiminiA }, { label: nameB, j: dossier.jaiminiB }].map(({ label, j }) => (
            <div key={label} className="space-y-3 border-b border-rule pb-5 last:border-b-0">
              <h4 className="font-serif text-xl font-semibold text-ink">{label} — AL: {j.arudhaLagna.signName} · UL: {j.upapadaLagna.signName} · Chara: {j.charaDasha.direction}</h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="overflow-x-auto border border-rule">
                  <div className="px-3 py-1.5 bg-paper font-mono text-[10px] uppercase font-bold">Chara Dasha (K.N. Rao)</div>
                  <table className="ledger-table">
                    <thead><tr><th>Sign</th><th>Dates</th><th>Yrs</th><th>In Sign</th></tr></thead>
                    <tbody>
                      {j.charaDasha.periods.map((p, i) => (
                        <tr key={i}><td className="font-semibold">{p.signName} (H{p.houseFromLagna})</td><td className="font-mono text-[11px]">{fmt(p.start)} → {fmt(p.end)}</td><td className="font-mono">{p.years}</td><td className="font-mono text-[10px]">{p.planetsInSign.join(',') || '—'}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="overflow-x-auto border border-rule">
                  <div className="px-3 py-1.5 bg-paper font-mono text-[10px] uppercase font-bold">Mandooka (Frog-Leap) Dasha</div>
                  <table className="ledger-table">
                    <thead><tr><th>Sign</th><th>Dates</th><th>Yrs</th><th>In Sign</th></tr></thead>
                    <tbody>
                      {j.mandookaDasha.periods.map((p, i) => (
                        <tr key={i}><td className="font-semibold">{p.signName} (H{p.houseFromLagna})</td><td className="font-mono text-[11px]">{fmt(p.start)} → {fmt(p.end)}</td><td className="font-mono">{p.years}</td><td className="font-mono text-[10px]">{p.planetsInSign.join(',') || '—'}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ))}
        </Chapter>

        {/* CHAPTER VIII */}
        <Chapter num="VIII" title="Complete BPHS Classical Yogas Audit (Both Charts)" subtitle="All detected Raja, Mahapurusha, Dhana, Parivartana, Vipreet & Challenge Yogas" open={openMap.VIII} onToggle={() => setOpenMap((m) => ({ ...m, VIII: !m.VIII }))}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {[{ label: nameA, list: dossier.yogasA }, { label: nameB, list: dossier.yogasB }].map(({ label, list }) => (
              <div key={label} className="space-y-2.5">
                <h4 className="font-serif text-xl font-semibold text-ink">{label} ({list.length} Yogas)</h4>
                {list.map((y, i) => (
                  <div key={i} className="border border-rule bg-paper/40 p-3 break-inside-avoid text-xs">
                    <div className="font-semibold text-ink">{y.name} <span className="font-mono text-[10px] text-stone uppercase ml-1">{y.category}</span></div>
                    <div className="font-mono text-[10px] text-teal mt-0.5">{y.basis}</div>
                    <p className="text-umber mt-1">{y.effect}</p>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Chapter>

        {/* CHAPTER IX */}
        <Chapter num="IX" title="Janma Nakshatra Side-by-Side Comparison" subtitle="Spirit Animal (Yoni), Sacred Tree (Vriksha), Gana, Birth Dosh, Pros/Cons, Interests & Avoid Substances" open={openMap.IX} onToggle={() => setOpenMap((m) => ({ ...m, IX: !m.IX }))}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[{ label: nameA, n: dossier.nakA }, { label: nameB, n: dossier.nakB }].map(({ label, n }) => n && (
              <div key={label} className="border border-rule bg-paper/40 p-4 space-y-2 text-xs break-inside-avoid">
                <h4 className="font-serif text-2xl font-semibold text-ink">{label} — {n.name}</h4>
                <p className="font-mono text-[11px] text-stone">Deity: {n.deity} · Gana: {n.gana} · Symbol: {n.symbol}</p>
                <p><strong>Spirit Animal (Yoni):</strong> {n.yoniAnimal} ({n.yoniPair})</p>
                <p><strong>Sacred Tree / Plant:</strong> {n.sacredTree}</p>
                <p><strong>Birth Dosh:</strong> {n.birthDosh.name} ({n.birthDosh.severity}) — {n.birthDosh.note}</p>
                <p><strong>Pros:</strong> {n.pros.join('; ')}</p>
                <p><strong>Cons:</strong> {n.cons.join('; ')}</p>
                <p><strong>Interests:</strong> {n.interests.join('; ')}</p>
                <p><strong>Avoid Substances:</strong> {n.avoidSubstances.join('; ')}</p>
              </div>
            ))}
          </div>
        </Chapter>

        {/* CHAPTER X */}
        <Chapter num="X" title="Full 10-Year Quarter-by-Quarter Transit & Dasha Forecast (40 Real Intervals)" subtitle="Saturn, Jupiter, Rahu, Ketu, Double Transit & running Vimshottari Bhuktis for BOTH candidates" open={openMap.X} onToggle={() => setOpenMap((m) => ({ ...m, X: !m.X }))}>
          <div className="overflow-x-auto border border-rule">
            <table className="ledger-table">
              <thead>
                <tr><th>Quarter</th><th>Date</th><th>Sky (Sa/Ju/Ra/Ke)</th><th>A Bhukti</th><th>B Bhukti</th><th>A (Sa/Ju Mo)</th><th>B (Sa/Ju Mo)</th><th>Double Transit</th><th>Key Focus</th></tr>
              </thead>
              <tbody>
                {dossier.decadeForecast.map((q) => (
                  <tr key={q.label}>
                    <td className="font-mono font-bold">{q.label}</td>
                    <td className="font-mono text-[11px]">{q.dateIso}</td>
                    <td className="font-mono text-[11px]">{q.saturnSign}/{q.jupiterSign}/{q.rahuSign}/{q.ketuSign}</td>
                    <td className="font-mono text-[11px]">{q.aDashas}</td>
                    <td className="font-mono text-[11px]">{q.bDashas}</td>
                    <td className="font-mono text-[11px]">H{q.aSatHouseMo}/H{q.aJupHouseMo}</td>
                    <td className="font-mono text-[11px]">H{q.bSatHouseMo}/H{q.bJupHouseMo}</td>
                    <td className="font-mono text-[11px] text-teal">{q.doubleTransitSigns.join(', ') || '—'}</td>
                    <td className="text-[11px] text-umber whitespace-normal min-w-[150px]">{q.focus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Chapter>

        {/* CHAPTER XI */}
        <Chapter num="XI" title="Scenario Communication Scripts (Courtship, Conflict, Finances, Space)" subtitle="Exact practical dialogues mapped to Venus, Mars, Mercury & Bhakoot" open={openMap.XI} onToggle={() => setOpenMap((m) => ({ ...m, XI: !m.XI }))}>
          <div className="space-y-3">
            {dossier.communicationScripts.map((sc) => (
              <div key={sc.scenario} className="border border-rule bg-paper/40 p-4 break-inside-avoid text-xs space-y-2">
                <h4 className="font-serif text-xl font-semibold text-ink">{sc.scenario}</h4>
                <p><strong>Male Partner Script:</strong> {sc.maleScript}</p>
                <p><strong>Female Partner Script:</strong> {sc.femaleScript}</p>
                <p className="font-mono text-[10px] text-stone">{sc.chartReason}</p>
              </div>
            ))}
          </div>
        </Chapter>

        {/* CHAPTER XII */}
        <Chapter num="XII" title="Complete Personalized Daan & Remedy Protocols (Both Candidates)" subtitle="Exact quantities, Hora timing, recipients, Sankalpa, precautions & 108× Japa mantras" open={openMap.XII} onToggle={() => setOpenMap((m) => ({ ...m, XII: !m.XII }))}>
          {[{ label: nameA, list: dossier.daanA }, { label: nameB, list: dossier.daanB }].map(({ label, list }) => (
            <div key={label} className="space-y-2.5 border-b border-rule pb-5 last:border-b-0">
              <h4 className="font-serif text-xl font-semibold text-ink">{label} — {list.length} Specific Daan Recommendations</h4>
              {list.map((d, i) => (
                <div key={i} className="border border-rule bg-paper/40 p-3.5 break-inside-avoid text-xs space-y-1">
                  <div className="flex flex-wrap justify-between items-baseline gap-2">
                    <strong className="text-ink">{d.category}: {d.trigger}</strong>
                    <span className="font-mono text-[10px] uppercase font-bold text-vermilion">{d.priority} · {d.day}</span>
                  </div>
                  <p className="text-umber"><strong>Why:</strong> {d.details.why}</p>
                  <p><strong>Items &amp; Quantity:</strong> {d.details.exactItems}</p>
                  <p><strong>Timing:</strong> {d.details.timing} · <strong>Recipient:</strong> {d.details.recipient}</p>
                  <p><strong>Procedure:</strong> {d.details.procedure}</p>
                  <p className="text-vermilion"><strong>Precaution:</strong> {d.details.precaution}</p>
                  <p className="font-mono text-[11px] text-teal"><strong>Mantra:</strong> {d.details.mantra}</p>
                </div>
              ))}
            </div>
          ))}
        </Chapter>
      </div>
    </section>
  );
}
