'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useChart } from '@/components/ChartContext';
import { PageMotion } from '@/components/PageMotion';

export default function SavedChartsPage() {
  const { savedCharts, loadSavedChart, deleteSavedChart, saveCurrentChart, input } = useChart();
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <PageMotion>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-ink">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-vermilion font-bold">
            Local Browser Library · Persistent Storage
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">
            Saved Charts
          </h1>
          <p className="text-xs text-umber mt-1 max-w-2xl">
            Every birth chart you submit or save is stored locally in your browser. Load any chart into the app or remove entries anytime.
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
                    <td className="text-xs text-umber max-w-[240px] truncate">{rec.input.place}</td>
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
                          className="border border-ink px-2.5 py-0.5 text-ink hover:bg-ink hover:text-parchment transition-colors"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSavedChart(rec.id)}
                          className="border border-rule px-2 py-0.5 text-stone hover:text-vermilion hover:border-vermilion"
                          aria-label={`Delete ${rec.label}`}
                        >
                          Delete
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
    </PageMotion>
  );
}
