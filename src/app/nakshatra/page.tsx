'use client';

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useChart } from '@/components/ChartContext';
import { PageMotion } from '@/components/PageMotion';
import { ScienceNote } from '@/components/ScienceNote';
import { NAKSHATRA_PROFILES, computeDaanRecommendations } from '@/lib/nakshatraProfile';

export default function NakshatraPage() {
  const { chart } = useChart();
  const [expandedIdx, setExpandedIdx] = useState<number | null>(0);

  const moon = chart?.planets.find((p) => p.id === 'Moon');
  const profile = moon ? NAKSHATRA_PROFILES[moon.nakshatra] : null;
  const daanList = useMemo(() => (chart ? computeDaanRecommendations(chart) : []), [chart]);

  if (!chart || !moon || !profile) return null;

  const doshStyle =
    profile.birthDosh.severity === 'significant'
      ? 'border-vermilion bg-vermilionSoft text-vermilion'
      : profile.birthDosh.severity === 'mild'
        ? 'border-brass bg-brassSoft text-brass'
        : 'border-teal/50 bg-tealSoft text-teal';

  return (
    <PageMotion>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-ink">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-vermilion">
            Folio 03 · Janma Nakshatra Profile
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">
            {profile.name} Nakshatra · Pada {moon.pada}
          </h1>
          <p className="text-sm text-umber mt-1">
            Derived strictly from your birth Moon ({moon.signName} {moon.dms}), independent of other planets.
          </p>
        </div>
        <div className="font-mono text-xs text-umber tabular-nums">
          Lord: <strong className="text-ink">{moon.nakLord}</strong> · Gana: <strong className="text-ink">{profile.gana}</strong> · Deity: <strong className="text-ink">{profile.deity}</strong>
        </div>
      </div>

      {/* Birth-Default Nakshatra Dosh Banner */}
      <section className={`mt-6 border p-4 sm:p-5 ${doshStyle}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] font-semibold">
            Birth-Default Nakshatra Dosh
          </span>
          <span className="font-mono text-xs uppercase font-bold">
            {profile.birthDosh.severity === 'significant' ? 'Requires Shanti Attention' : profile.birthDosh.severity === 'mild' ? 'Mild Consideration' : 'Clear / Auspicious'}
          </span>
        </div>
        <h2 className="font-serif text-2xl font-semibold mt-1">{profile.birthDosh.name}</h2>
        <p className="text-sm mt-1 opacity-90">{profile.birthDosh.note}</p>
        <div className="mt-3">
          <ScienceNote
            label="Why does Nakshatra Dosh happen? (Scientific & Structural Context)"
            title="Lunar Mansion Partitioning (27 × 13°20') & Elemental Junctions"
            explanation="The 360° sidereal ecliptic is divided into 27 equal lunar mansions of 13°20′ (13.333°), closely matching the Moon’s 27.32-day sidereal orbital period (~1 mansion per day). Traditional Gandmool doshas occur specifically at the 3 exact geometric junctions where a 30° sign boundary and a Nakshatra boundary coincide simultaneously (Pisces–Aries, Cancer–Leo, Scorpio–Sagittarius). Spirit animal (Yoni), tree (Vriksha), and Daan traditions encode mnemonic, ecological, and behavioral-restraint practices linked to each star rather than a physical force."
            formula="Nakshatra_index = floor(λ_Moon_sidereal / (360° / 27))   |   Pada = floor(offset / 3°20′) + 1"
          />
        </div>
      </section>

      {/* Core Birth-Star Identity Ledger (Spirit Animal, Sacred Tree, Symbol) */}
      <section className="grid grid-cols-1 md:grid-cols-3 border-b border-rule divide-y md:divide-y-0 md:divide-x divide-rule mt-6 pb-6">
        <div className="py-3 md:py-0 md:pr-6">
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-stone">Spirit Animal (Yoni)</p>
          <p className="font-serif text-2xl font-semibold text-ink mt-1">{profile.yoniAnimal}</p>
          <p className="text-xs font-mono text-umber mt-1">Polarity: {profile.yoniPair}</p>
        </div>
        <div className="py-3 md:py-0 md:px-6">
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-stone">Sacred Tree / Plant (Vriksha)</p>
          <p className="font-serif text-2xl font-semibold text-ink mt-1">{profile.sacredTree}</p>
          <p className="text-xs text-umber mt-1">{profile.botanicalNote}</p>
        </div>
        <div className="py-3 md:py-0 md:pl-6">
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-stone">Traditional Symbol &amp; Deity</p>
          <p className="font-serif text-2xl font-semibold text-ink mt-1">{profile.symbol}</p>
          <p className="text-xs text-umber mt-1">Presiding Deity: {profile.deity} · {profile.gana} Gana</p>
        </div>
      </section>

      {/* Pros, Cons, Interests & Harmful/Avoid Substances */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        <div className="bg-paper border border-rule p-5">
          <h3 className="font-serif text-xl font-semibold text-teal pb-2 border-b border-rule">
            Strengths (Pros)
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-ink list-disc list-inside">
            {profile.pros.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="bg-paper border border-rule p-5">
          <h3 className="font-serif text-xl font-semibold text-vermilion pb-2 border-b border-rule">
            Watch-Outs (Cons)
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-ink list-disc list-inside">
            {profile.cons.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="bg-[#FAF6EE] border border-rule p-5">
          <h3 className="font-serif text-xl font-semibold text-ink pb-2 border-b border-rule">
            Natural Interests &amp; Affinities
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-umber list-disc list-inside">
            {profile.interests.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="bg-[#FAF6EE] border border-vermilion/40 p-5">
          <h3 className="font-serif text-xl font-semibold text-vermilion pb-2 border-b border-rule">
            Substances &amp; Triggers to Avoid
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-umber list-disc list-inside">
            {profile.avoidSubstances.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Personalized Daan Ledger (House, Lord, Rashi & Planetary Amalgamations) */}
      <section className="mt-10 pt-6 border-t border-ink">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-brass">
              Chart-Specific Charitable Remedies
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink mt-0.5">
              Recommended Daan (By Nakshatra, House, Lord &amp; Conjunctions)
            </h2>
          </div>
          <span className="font-mono text-xs text-stone">{daanList.length} remedies derived from chart</span>
        </div>

        <div className="divide-y divide-rule border border-rule bg-[#FAF6EE]">
          {daanList.map((d, i) => {
            const isOpen = expandedIdx === i;
            return (
              <div key={`${d.category}-${i}`} className="transition-colors hover:bg-paper/60">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 items-center">
                  <div className="md:col-span-2 flex md:flex-col gap-2 md:gap-0.5 items-baseline">
                    <span className={`font-mono text-[10px] uppercase font-bold tracking-wider ${d.priority === 'high' ? 'text-vermilion' : d.priority === 'medium' ? 'text-brass' : 'text-teal'}`}>
                      {d.priority}
                    </span>
                    <span className="text-xs font-semibold text-ink">{d.category}</span>
                  </div>

                  <div className="md:col-span-3 text-xs text-umber leading-snug">
                    {d.trigger}
                  </div>

                  <div className="md:col-span-4 text-sm text-ink leading-snug">
                    {d.remedy}
                  </div>

                  <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-3">
                    <span className="font-mono text-xs text-umber">{d.day}</span>
                    <button
                      type="button"
                      onClick={() => setExpandedIdx(isOpen ? null : i)}
                      className={`border px-2.5 py-1 text-[11px] font-mono font-semibold whitespace-nowrap transition-colors ${
                        isOpen
                          ? 'border-ink bg-ink text-parchment'
                          : 'border-vermilion/60 text-vermilion hover:bg-vermilionSoft'
                      }`}
                    >
                      {isOpen ? 'Hide details' : 'Read more →'}
                    </button>
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden border-t border-rule bg-paper"
                    >
                      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs leading-relaxed">
                        <div className="md:col-span-2 lg:col-span-3 pb-3 border-b border-rule/80">
                          <span className="block text-[10px] font-mono uppercase tracking-[0.12em] text-vermilion font-semibold mb-1">
                            Exact Chart Basis (Why Recommended)
                          </span>
                          <p className="text-ink text-sm">{d.details.why}</p>
                        </div>

                        <div>
                          <span className="block text-[10px] font-mono uppercase tracking-[0.12em] text-stone font-semibold mb-1">
                            Exact Items &amp; Quantity
                          </span>
                          <p className="text-ink">{d.details.exactItems}</p>
                        </div>

                        <div>
                          <span className="block text-[10px] font-mono uppercase tracking-[0.12em] text-stone font-semibold mb-1">
                            Optimal Day &amp; Timing (Hora)
                          </span>
                          <p className="text-ink">{d.details.timing}</p>
                        </div>

                        <div>
                          <span className="block text-[10px] font-mono uppercase tracking-[0.12em] text-stone font-semibold mb-1">
                            Proper Recipient (Patra)
                          </span>
                          <p className="text-ink">{d.details.recipient}</p>
                        </div>

                        <div>
                          <span className="block text-[10px] font-mono uppercase tracking-[0.12em] text-stone font-semibold mb-1">
                            Method &amp; Sankalpa
                          </span>
                          <p className="text-ink">{d.details.procedure}</p>
                        </div>

                        <div>
                          <span className="block text-[10px] font-mono uppercase tracking-[0.12em] text-vermilion font-semibold mb-1">
                            Precautions (What Not to Do)
                          </span>
                          <p className="text-ink">{d.details.precaution}</p>
                        </div>

                        <div>
                          <span className="block text-[10px] font-mono uppercase tracking-[0.12em] text-teal font-semibold mb-1">
                            Traditional Japa Mantra
                          </span>
                          <p className="font-mono text-ink bg-[#FAF6EE] border border-rule px-2.5 py-1.5">{d.details.mantra}</p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        <p className="mt-3 text-[11px] text-stone">
          Traditional Jyotish guidance based on classical Nakshatra Yoni/Vriksha lore and Parashari Daan principles. Intended for cultural and reflective study, not medical advice.
        </p>
      </section>
    </PageMotion>
  );
}
