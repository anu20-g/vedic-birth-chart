'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useChart, SavedChartRecord } from '@/components/ChartContext';
import { KundliSVG } from '@/components/KundliSVG';
import { PageMotion } from '@/components/PageMotion';
import { calculateChart } from '@/lib/astro';
import { buildVargaChart, VARGA_LIST } from '@/lib/vargas';
import { localToUtcDate, parseOffsetString } from '@/lib/locations';

const HANDOFF_KEY = 'jyotish_match_handoff_v1';

function buildChartFromRecord(rec: SavedChartRecord) {
  const off = parseOffsetString(rec.input.utcOffset) ?? 330;
  return calculateChart({
    utcDate: localToUtcDate(rec.input.dob, rec.input.tob || '12:00:00', off),
    lat: rec.input.lat,
    lon: rec.input.lon,
    ayanamsaSystem: rec.input.ayanamsaSystem,
    nodeMode: rec.input.nodeMode,
    houseSystem: rec.input.houseSystem,
  });
}

export default function SavedChartsPage() {
  const router = useRouter();
  const { savedCharts, loadSavedChart, deleteSavedChart, saveCurrentChart, chartStyle, showOuter, showDegrees, input } = useChart();
  const [leftId, setLeftId] = useState<string>('');
  const [rightId, setRightId] = useState<string>('');
  const [plate, setPlate] = useState<'D1' | 'D9'>('D1');
  const [notice, setNotice] = useState<string | null>(null);

  const effLeftId = leftId || savedCharts[0]?.id || '';
  const effRightId = rightId || savedCharts[1]?.id || savedCharts[0]?.id || '';

  const recA = savedCharts.find((s) => s.id === effLeftId) ?? null;
  const recB = savedCharts.find((s) => s.id === effRightId) ?? null;

  const chartA = useMemo(() => (recA ? buildChartFromRecord(recA) : null), [recA]);
  const chartB = useMemo(() => (recB ? buildChartFromRecord(recB) : null), [recB]);
  const vDef = useMemo(() => VARGA_LIST.find((v) => v.key === plate)!, [plate]);
  const vargaA = useMemo(() => (chartA ? buildVargaChart(chartA, vDef) : null), [chartA, vDef]);
  const vargaB = useMemo(() => (chartB ? buildVargaChart(chartB, vDef) : null), [chartB, vDef]);

  const handleOpenMatch = () => {
    if (!recA || !recB) return;
    try {
      sessionStorage.setItem(HANDOFF_KEY, JSON.stringify({ idA: recA.id, idB: recB.id }));
    } catch { /* ignore */ }
    router.push('/match/');
  };

  return (
    <PageMotion>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-ink">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-vermilion font-bold">
            Local Browser Library · Persistent Storage
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">
            Saved Charts &amp; Side-by-Side Comparison
          </h1>
          <p className="text-xs text-umber mt-1 max-w-2xl">
            Every birth chart you submit or save is stored locally inside your browser. Reload any chart in one click, inspect two charts side-by-side (D1 / D9 + all 12 planets), or send any pair straight into the password-protected Marriage Match page.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {notice && <span className="text-xs font-mono text-teal font-semibold">{notice}</span>}
          <button
            type="button"
            onClick={() => {
              const r = saveCurrentChart();
              if (r) {
                setNotice(`Saved "${r.label}"`);
                window.setTimeout(() => setNotice(null), 2200);
              }
            }}
            className="bg-ink text-parchment px-4 py-2 text-xs font-mono uppercase tracking-wider font-semibold hover:bg-vermilion transition-colors"
          >
            + Save Active ({input.name || input.dob})
          </button>
          <Link href="/reverse/" className="border border-ink px-3.5 py-2 text-xs font-mono uppercase tracking-wider font-semibold text-ink hover:bg-paper transition-colors">
            Add From Photo →
          </Link>
        </div>
      </div>

      {/* Saved Charts Table */}
      <section className="mt-6">
        <div className="flex items-baseline justify-between mb-2">
          <h2 className="font-serif text-2xl font-semibold text-ink">All Saved Charts ({savedCharts.length})</h2>
          <span className="text-[11px] font-mono text-stone">Stored locally · zero server uploads</span>
        </div>

        {savedCharts.length === 0 ? (
          <div className="border border-rule bg-paper p-6 text-sm text-umber">
            No charts saved yet. Click <strong>+ Save Active</strong> above or submit the Birth Form on <Link href="/" className="text-vermilion underline">Overview</Link>.
          </div>
        ) : (
          <div className="overflow-x-auto border border-rule bg-card">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Name / Label</th>
                  <th>DOB &amp; Time</th>
                  <th>Location</th>
                  <th>Lagna</th>
                  <th>Moon &amp; Nakshatra</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {savedCharts.map((rec) => (
                  <tr key={rec.id}>
                    <td className="font-semibold text-ink">
                      {rec.label}
                      <span className="block text-[10px] font-mono text-stone capitalize">{rec.input.gender}</span>
                    </td>
                    <td className="font-mono text-xs tabular-nums">
                      {rec.input.dob} · {rec.input.tob}
                    </td>
                    <td className="text-xs text-umber max-w-[210px] truncate">{rec.input.place}</td>
                    <td className="font-mono text-xs text-vermilion font-semibold">{rec.ascSignName}</td>
                    <td className="font-mono text-xs text-teal">{rec.moonSignName} ({rec.moonNakshatra})</td>
                    <td>
                      <div className="flex items-center gap-1.5 font-mono text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            loadSavedChart(rec.id);
                            setNotice(`Loaded "${rec.label}"`);
                            window.setTimeout(() => setNotice(null), 2000);
                          }}
                          className="border border-ink px-2 py-0.5 text-ink hover:bg-ink hover:text-parchment transition-colors"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => setLeftId(rec.id)}
                          className={`border px-2 py-0.5 ${effLeftId === rec.id ? 'border-vermilion bg-vermilionSoft text-vermilion font-bold' : 'border-rule text-stone hover:border-ink'}`}
                        >
                          Slot A
                        </button>
                        <button
                          type="button"
                          onClick={() => setRightId(rec.id)}
                          className={`border px-2 py-0.5 ${effRightId === rec.id ? 'border-teal bg-tealSoft text-teal font-bold' : 'border-rule text-stone hover:border-ink'}`}
                        >
                          Slot B
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSavedChart(rec.id)}
                          className="border border-rule px-2 py-0.5 text-stone hover:text-vermilion hover:border-vermilion"
                          aria-label={`Delete ${rec.label}`}
                        >
                          ×
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Side-by-Side Comparison */}
      {recA && recB && chartA && chartB && vargaA && vargaB && (
        <section className="mt-10 pt-6 border-t border-ink space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-teal font-bold">
                Quick Visual &amp; Planetary Comparison
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink mt-0.5">
                {recA.label} vs {recB.label}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex border border-ink text-xs font-mono font-semibold">
                <button type="button" onClick={() => setPlate('D1')} className={`px-3 py-1.5 ${plate === 'D1' ? 'bg-ink text-parchment' : 'text-umber hover:bg-paper'}`}>
                  D1 Rashi
                </button>
                <button type="button" onClick={() => setPlate('D9')} className={`px-3 py-1.5 ${plate === 'D9' ? 'bg-ink text-parchment' : 'text-umber hover:bg-paper'}`}>
                  D9 Navamsha
                </button>
              </div>
              <button
                type="button"
                onClick={handleOpenMatch}
                className="bg-vermilion text-parchment px-4 py-1.5 text-xs font-mono uppercase tracking-wider font-semibold hover:bg-ink transition-colors"
              >
                Open Full Match Report (Password Protected) →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-paper border border-rule p-4">
              <div className="flex justify-between items-baseline mb-2 pb-1.5 border-b border-rule">
                <h3 className="font-serif text-xl font-semibold text-ink">{recA.label} · {plate}</h3>
                <span className="font-mono text-xs text-vermilion">As {vargaA.ascSignName}</span>
              </div>
              <KundliSVG varga={vargaA} style={chartStyle} showOuter={showOuter} showDegrees={showDegrees} />
            </div>

            <div className="bg-paper border border-rule p-4">
              <div className="flex justify-between items-baseline mb-2 pb-1.5 border-b border-rule">
                <h3 className="font-serif text-xl font-semibold text-ink">{recB.label} · {plate}</h3>
                <span className="font-mono text-xs text-teal">As {vargaB.ascSignName}</span>
              </div>
              <KundliSVG varga={vargaB} style={chartStyle} showOuter={showOuter} showDegrees={showDegrees} />
            </div>
          </div>

          {/* 12-Planet Side-by-Side Ledger */}
          <div className="overflow-x-auto border border-rule bg-card">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Planet</th>
                  <th>{recA.label} (Sign · House · Deg)</th>
                  <th>{recA.label} Dignity</th>
                  <th>{recB.label} (Sign · House · Deg)</th>
                  <th>{recB.label} Dignity</th>
                </tr>
              </thead>
              <tbody>
                {chartA.planets.map((pA, i) => {
                  const pB = chartB.planets[i];
                  const sameSign = pA.signIdx === pB.signIdx;
                  return (
                    <tr key={pA.id}>
                      <td className="font-semibold planet-ink" style={{ color: pA.inkColor }}>{pA.symbol} {pA.id}</td>
                      <td className="font-mono text-xs">
                        {pA.signName} · H{pA.house} · {pA.dms}{pA.isRetrograde ? ' (R)' : ''}
                      </td>
                      <td className="font-mono text-[11px] text-stone">{pA.dignity}</td>
                      <td className="font-mono text-xs">
                        {pB.signName} · H{pB.house} · {pB.dms}{pB.isRetrograde ? ' (R)' : ''}
                        {sameSign && <span className="ml-1.5 text-[10px] font-bold text-teal uppercase">Same Sign</span>}
                      </td>
                      <td className="font-mono text-[11px] text-stone">{pB.dignity}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </PageMotion>
  );
}
