'use client';

import React, { useMemo, useState } from 'react';
import { useChart } from '@/components/ChartContext';
import { PageMotion } from '@/components/PageMotion';
import { ScienceNote } from '@/components/ScienceNote';
import { computeJaiminiProfile, SignDashaPeriod } from '@/lib/jaimini';
import { detectBPHSYogas } from '@/lib/bphs';

const fmt = (d: Date) => d.toISOString().slice(0, 10);

function SignDashaBlock({
  title,
  note,
  periods,
  selectedIdx,
  onSelect,
}: {
  title: string;
  note: string;
  periods: SignDashaPeriod[];
  selectedIdx: number;
  onSelect: (idx: number) => void;
}) {
  const now = Date.now();
  const sel = periods[selectedIdx] ?? periods[0];

  return (
    <div className="bg-paper border border-ink p-4 sm:p-5">
      <div className="pb-3 mb-3 border-b border-rule">
        <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>
        <p className="text-xs text-umber mt-0.5">{note}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 divide-y divide-rule border border-rule bg-[#FAF6EE]">
          {periods.map((p, idx) => {
            const isNow = now >= p.start.getTime() && now < p.end.getTime();
            const isSel = idx === selectedIdx;
            return (
              <button
                key={`${p.signName}-${idx}`}
                type="button"
                onClick={() => onSelect(idx)}
                className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                  isSel ? 'bg-vermilionSoft border-l-4 border-l-vermilion' : 'hover:bg-paper'
                }`}
              >
                <div>
                  <span className="font-serif text-lg font-semibold text-ink">{p.signName}</span>
                  <span className="ml-1.5 text-[10px] font-mono text-stone">H{p.houseFromLagna}</span>
                  {p.planetsInSign.length > 0 && (
                    <span className="ml-1.5 text-[10px] font-mono text-teal">[{p.planetsInSign.join(',')}]</span>
                  )}
                  {isNow && <span className="ml-2 text-[10px] font-mono uppercase text-vermilion font-bold">Now</span>}
                  <div className="font-mono text-[11px] text-umber tabular-nums">
                    {fmt(p.start)} → {fmt(p.end)}
                  </div>
                </div>
                <span className="font-mono text-xs text-stone tabular-nums shrink-0">{p.years} yr</span>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7 overflow-x-auto border border-rule bg-[#FAF6EE]">
          <div className="px-3.5 py-2 border-b border-rule bg-paper/70 flex justify-between items-baseline">
            <span className="font-serif text-lg font-semibold text-ink">{sel.signName} — 12 Sign Antardashas</span>
            <span className="font-mono text-[11px] text-stone">{sel.years} yrs (Lord: {sel.lord})</span>
          </div>
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Antardasha Sign</th>
                <th>Start</th>
                <th>End</th>
                <th>State</th>
              </tr>
            </thead>
            <tbody>
              {sel.antardashas.map((ad, idx) => {
                const isNow = now >= ad.start.getTime() && now < ad.end.getTime();
                return (
                  <tr key={`${ad.signName}-${idx}`} className={isNow ? 'bg-tealSoft' : ''}>
                    <td className="font-semibold text-ink">{sel.signName} – {ad.signName}</td>
                    <td className="font-mono tabular-nums">{fmt(ad.start)}</td>
                    <td className="font-mono tabular-nums">{fmt(ad.end)}</td>
                    <td className="font-mono text-xs">{isNow ? <strong className="text-teal">Active</strong> : <span className="text-stone">—</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function JaiminiPage() {
  const { chart } = useChart();
  const jaimini = useMemo(() => (chart ? computeJaiminiProfile(chart) : null), [chart]);
  const yogas = useMemo(() => (chart ? detectBPHSYogas(chart) : []), [chart]);

  const now = Date.now();
  const [charaIdx, setCharaIdx] = useState<number | null>(null);
  const [mandIdx, setMandIdx] = useState<number | null>(null);

  if (!chart || !jaimini) return null;

  const activeChara = jaimini.charaDasha.periods.findIndex((p) => now >= p.start.getTime() && now < p.end.getTime());
  const activeMand = jaimini.mandookaDasha.periods.findIndex((p) => now >= p.start.getTime() && now < p.end.getTime());

  return (
    <PageMotion>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-ink">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-vermilion">
            Classical Synthesis · Jaimini Sutras · BPHS · K.N. Rao
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">
            Jaimini Systems, Mandooka Dasha &amp; BPHS Yogas
          </h1>
          <p className="text-xs text-umber mt-1">
            Sign-based predictive systems uniquely anchored to <strong>{chart.ascendant.signName} Lagna</strong> and planetary degrees inside each sign. Runs 100% locally in your browser — two users never share state.
          </p>
        </div>
        <div className="font-mono text-xs text-umber">
          AL: <strong className="text-ink">{jaimini.arudhaLagna.signName} (H{jaimini.arudhaLagna.houseFromLagna})</strong>
          <span className="mx-2 text-rule">|</span>
          UL: <strong className="text-teal">{jaimini.upapadaLagna.signName} (H{jaimini.upapadaLagna.houseFromLagna})</strong>
        </div>
      </div>

      {/* 7 Chara Karakas (Degree-Ranked Significators) */}
      <section className="mt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            7 Chara Karakas (Jaimini Sutras · K.N. Rao Scheme)
          </h2>
          <span className="font-mono text-xs text-stone">Ranked descending by degree within sign (0°–30°)</span>
        </div>
        <div className="overflow-x-auto border border-rule bg-[#FAF6EE]">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Role</th>
                <th>Planet</th>
                <th>Degree in Sign</th>
                <th>Sign &amp; House</th>
                <th>Domain of Life</th>
              </tr>
            </thead>
            <tbody>
              {jaimini.karakas.map((k) => (
                <tr key={k.code}>
                  <td className="font-mono font-bold text-vermilion">{k.code}</td>
                  <td className="font-semibold text-ink">{k.role}</td>
                  <td className="font-semibold" style={{ color: k.planet.inkColor }}>
                    {k.planet.symbol} {k.planet.id}
                  </td>
                  <td className="font-mono tabular-nums">{k.planet.dms}</td>
                  <td className="font-mono">{k.planet.signName} (H{k.planet.house})</td>
                  <td className="text-umber whitespace-normal min-w-[220px]">{k.significance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3">
          <ScienceNote
            label="How Chara Karakas & Arudha Lagna work (Jaimini Math)"
            title="Modular Intra-Sign Ranking & Reflective Mirroring"
            explanation="Unlike fixed Naisargika Karakas, Jaimini Chara Karakas change for every birth chart based on the modular remainder (λ mod 30°) of the 7 classical planets. Even two people born a few days apart can swap Atmakaraka (AK) and Darakaraka (DK). Arudha Lagna (AL) and Upapada Lagna (UL) reflect the distance from a house to its lord an equal number of signs forward, applying Jaimini’s 1st/7th house exception."
            formula="d = (sign(lord) − sign(H) + 12) mod 12   |   AL = (sign(lord) + d) mod 12 (if 1st→10th, if 7th→4th)"
          />
        </div>
      </section>

      {/* BPHS Classical Yogas Detected in This Chart */}
      <section className="mt-10 pt-6 border-t border-ink">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            BPHS Classical Yogas Detected ({yogas.length})
          </h2>
          <span className="font-mono text-xs text-stone">Brihat Parashara Hora Shastra · Exact D1 Combinations</span>
        </div>
        {yogas.length === 0 ? (
          <p className="text-sm text-stone border border-rule bg-paper p-4">No major classical textbook Yogas triggered in this D1 placement.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {yogas.map((y, idx) => (
              <div
                key={`${y.name}-${idx}`}
                className={`border-l-2 border-t border-r border-b border-rule p-4 bg-[#FAF6EE] ${
                  y.tone === 'teal' ? 'border-l-teal' : y.tone === 'brass' ? 'border-l-brass' : 'border-l-vermilion'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-serif text-xl font-semibold text-ink">{y.name}</h3>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-stone">{y.category}</span>
                </div>
                <p className="font-mono text-[11px] text-umber mt-1">{y.basis}</p>
                <p className="text-xs text-ink mt-2 leading-relaxed">{y.effect}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Jaimini Chara Dasha (K.N. Rao) */}
      <section className="mt-10 pt-6 border-t border-ink space-y-6">
        <SignDashaBlock
          title={`Jaimini Chara Dasha (${jaimini.charaDasha.direction})`}
          note="K.N. Rao method (Astrology, Destiny and the Wheel of Time): direction set by the 9th sign from Lagna; duration = count from sign to its lord (own sign = 12 years)."
          periods={jaimini.charaDasha.periods}
          selectedIdx={charaIdx ?? (activeChara >= 0 ? activeChara : 0)}
          onSelect={setCharaIdx}
        />

        {/* Jaimini Mandooka (Frog-Leap) Dasha */}
        <SignDashaBlock
          title="Jaimini Mandooka (Frog-Leap) Dasha"
          note={jaimini.mandookaDasha.sequenceNote}
          periods={jaimini.mandookaDasha.periods}
          selectedIdx={mandIdx ?? (activeMand >= 0 ? activeMand : 0)}
          onSelect={setMandIdx}
        />
      </section>
    </PageMotion>
  );
}
