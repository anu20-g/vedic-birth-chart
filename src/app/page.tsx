'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useChart } from '@/components/ChartContext';
import { BirthForm } from '@/components/BirthForm';
import { KundliSVG } from '@/components/KundliSVG';
import { PageMotion } from '@/components/PageMotion';
import { ScienceNote } from '@/components/ScienceNote';
import { degToDMS, computeHouseSignSplits } from '@/lib/astro';

export default function OverviewPage() {
  const { chart, vargas, chartStyle, showDegrees, showOuter, showNextSignPct, input } = useChart();
  const [formOpen, setFormOpen] = useState(true);

  const d1 = vargas.find((v) => v.key === 'D1');
  const moon = chart?.planets.find((p) => p.id === 'Moon');
  const sun = chart?.planets.find((p) => p.id === 'Sun');
  const houseSplits = chart ? computeHouseSignSplits(chart.houseCusps) : [];
  const nextPct = houseSplits[0]?.nextPct ?? 0;

  return (
    <PageMotion>
      {/* Editorial Asymmetric Masthead Spread */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-8 border-b border-ink">
        <div className="lg:col-span-7 flex flex-col justify-between gap-6">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-vermilion mb-2">
              Natal Record &amp; Sidereal Desk
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold leading-[1.06] text-ink">
              Birth chart calculation grounded in real ephemeris math.
            </h1>
            <p className="mt-3 text-sm sm:text-[15px] text-umber max-w-2xl leading-relaxed">
              Enter date, time, and birthplace to compute the sidereal Lagna, all twelve planetary bodies (Navagraha plus Uranus, Neptune, and Pluto), twenty-two divisional plates from D1 through D60, house sign occupation percentages, Vimshottari Mahadasha with Antardasha, and live Gochar transits.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-stone">
                Birth Details — {input.place}
              </span>
              <button
                type="button"
                onClick={() => setFormOpen((o) => !o)}
                className="text-[11px] font-semibold text-vermilion hover:underline"
              >
                {formOpen ? 'Hide form' : 'Edit details'}
              </button>
            </div>
            {formOpen && <BirthForm onSubmitted={() => setFormOpen(false)} />}
          </div>
        </div>

        {/* Live D1 Rashi Plate on the right */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="bg-paper border border-ink p-4 sm:p-5">
            <div className="flex items-baseline justify-between mb-3 pb-2 border-b border-rule">
              <div>
                <h2 className="font-serif text-xl font-semibold text-ink">Plate I · D1 Rashi</h2>
                <p className="text-[11px] font-mono text-stone">
                  {chart ? `Lagna ${chart.ascendant.signName} ${chart.ascendant.dms}` : 'Loading ephemeris...'}
                </p>
              </div>
              {d1 && showNextSignPct && (
                <span className="text-[10px] font-mono font-semibold text-teal bg-tealSoft px-2 py-0.5 border border-teal/30">
                  +Next {nextPct.toFixed(1)}%
                </span>
              )}
            </div>

            {d1 && (
              <KundliSVG
                varga={d1}
                style={chartStyle}
                showDegrees={showDegrees}
                showOuter={showOuter}
                showNextSignPct={showNextSignPct}
                houseSplits={houseSplits}
              />
            )}

            <div className="mt-3 pt-3 border-t border-rule flex flex-wrap justify-between items-center gap-2 text-xs">
              <Link href="/charts/" className="font-semibold text-vermilion hover:underline">
                Inspect D1–D60 Plates →
              </Link>
              <Link href="/transits/" className="font-semibold text-teal hover:underline">
                Open Future Reading →
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Ruled Panchang Summary Strip (no uniform rounded cards) */}
      {chart && moon && sun && (
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-b border-rule divide-y sm:divide-y-0 sm:divide-x divide-rule py-5">
          {[
            { k: 'Lagna (Asc)', v: chart.ascendant.signName, s: `${chart.ascendant.dms} · ${chart.ascendant.nakshatra}` },
            { k: 'Moon Rashi', v: moon.signName, s: `${moon.dms} · ${moon.nakshatra} P${moon.pada}` },
            { k: 'Sun Rashi', v: sun.signName, s: `${sun.dms} · ${sun.nakshatra} P${sun.pada}` },
            { k: 'Tithi / Yoga', v: chart.panchang.tithi, s: chart.panchang.yoga },
            { k: 'Ayanamsa', v: degToDMS(chart.ayanamsa), s: input.ayanamsaSystem.toUpperCase() },
            { k: 'Julian Day', v: chart.julianDay.toFixed(4), s: chart.utcDate.toISOString().slice(0, 16).replace('T', ' ') + 'Z' },
          ].map((item) => (
            <div key={item.k} className="py-2 sm:py-0 sm:px-4 first:sm:pl-0 last:sm:pr-0">
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-stone">{item.k}</div>
              <div className="font-serif text-lg font-semibold text-ink mt-0.5 leading-tight">{item.v}</div>
              <div className="text-[11px] font-mono text-umber mt-0.5 tabular-nums">{item.s}</div>
            </div>
          ))}
        </section>
      )}
      {chart && (
        <div className="mt-4">
          <ScienceNote
            label="Why do Sidereal (Vedic) & Tropical longitudes differ? (Science)"
            title="Axial Precession of the Earth (Ayanamsa)"
            explanation="Earth’s rotational axis wobbles like a spinning top over a ~25,772-year cycle due to solar and lunar gravitational torque on Earth’s equatorial bulge. This shifts the vernal equinox westward by ~50.29 arcseconds per year relative to fixed background stars. Vedic (sidereal) astrology subtracts this cumulative shift — the Lahiri (Chitrapaksha) Ayanamsa — from tropical longitudes so zodiac signs stay aligned with physical constellations."
            formula="λ_sidereal = (λ_tropical − Ayanamsa) mod 360°   |   Precession rate ≈ 50.29″ / year"
          />
        </div>
      )}

      {/* Editorial Chapter Index linking consistently to every inner route */}
      <section className="mt-8">
        <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-stone mb-4">Index of Folios</p>
        <div className="divide-y divide-rule border-t border-b border-rule">
          {[
            { num: '01', href: '/charts/', title: 'Lagna & Divisional Charts (D1–D60)', note: 'Switch between North and South Indian plates, inspect D1 next-sign occupation percentages, browse all 22 Vargas, and export SVG.' },
            { num: '02', href: '/planets/', title: '12-Planet Ephemeris Ledger', note: 'Tropical and sidereal longitudes, speeds, retrograde & combustion states, dignities, and Nakshatra deities for all 12 bodies.' },
            { num: '03', href: '/jaimini/', title: 'Jaimini Sutras, Mandooka Dasha & BPHS Yogas', note: '7 Chara Karakas (AK–DK), Arudha & Upapada Lagna, K.N. Rao Chara Dasha, 96-year Mandooka frog-leap Dasha, and classical BPHS Yogas.' },
            { num: '04', href: '/nakshatra/', title: 'Birth Nakshatra, Dosh & Daan', note: 'Spirit animal (Yoni), sacred tree/plant, strengths, watch-outs, interests, substances to avoid, birth-default dosh, and chart-specific daan.' },
            { num: '05', href: '/transits/', title: 'Future Reading (Gochar & Double Transit)', note: 'Live/future transits, K.N. Rao Saturn+Jupiter Double Transit, personal Bhukti/Sade Sati/Guru/Retrograde timeline, and Prashna chart.' },
            { num: '06', href: '/dasha/', title: 'Vimshottari Mahadasha & Antardasha', note: '120-year sequence derived from exact Moon Nakshatra longitude with clickable Bhukti sub-periods.' },
            { num: '07', href: '/match/', title: 'Marriage & Love Compatibility (Password Protected)', note: 'Private Ashtakoota 36-pt Guna Milan, Manglik check, synastry spark, timing windows, love languages, and partner behavior guide.' },
          ].map((row) => (
            <Link
              key={row.href}
              href={row.href}
              className="group grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 py-4 hover:bg-paper transition-colors px-2 -mx-2"
            >
              <span className="md:col-span-1 font-mono text-xs text-vermilion tabular-nums">{row.num}</span>
              <span className="md:col-span-4 font-serif text-xl font-semibold text-ink group-hover:text-vermilion transition-colors">
                {row.title}
              </span>
              <span className="md:col-span-6 text-sm text-umber">{row.note}</span>
              <span className="md:col-span-1 font-mono text-xs text-stone md:text-right self-center group-hover:text-ink">Open →</span>
            </Link>
          ))}
        </div>
      </section>
    </PageMotion>
  );
}
