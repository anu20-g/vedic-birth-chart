'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { useChart } from './ChartContext';
import { degToDMS } from '@/lib/astro';

const NAV_ITEMS = [
  { href: '/', label: 'Overview' },
  { href: '/charts/', label: 'Charts (D1–D60)' },
  { href: '/planets/', label: '12 Planets' },
  { href: '/jaimini/', label: 'Jaimini & BPHS' },
  { href: '/nakshatra/', label: 'Nakshatra & Daan' },
  { href: '/transits/', label: 'Future Reading' },
  { href: '/outlook/', label: '20-Yr Outlook' },
  { href: '/dasha/', label: 'Dasha' },
  { href: '/saved/', label: 'Saved Charts' },
  { href: '/reverse/', label: 'Photo → DOB' },
  { href: '/match/', label: 'Match (Private)' },
];

export function ShellHeader() {
  const pathname = usePathname();
  const { input, chart, chartStyle, setChartStyle, theme, toggleTheme } = useChart();

  const isActive = (href: string) => {
    const clean = pathname.endsWith('/') ? pathname : `${pathname}/`;
    return clean === href;
  };

  return (
    <header className="border-b border-ink bg-parchment sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Masthead row */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-b border-rule">
          <Link href="/" className="flex items-baseline gap-3 group">
            <svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true" className="shrink-0 translate-y-0.5">
              <circle cx="14" cy="14" r="12" fill="none" stroke="var(--hex-svg-stroke)" strokeWidth="1.2" />
              <polygon points="14,3 25,14 14,25 3,14" fill="none" stroke="var(--hex-svg-accent)" strokeWidth="1.2" />
              <circle cx="14" cy="14" r="2.2" fill="var(--hex-svg-accent)" />
            </svg>
            <div>
              <span className="font-serif text-2xl sm:text-[26px] font-semibold leading-none text-ink tracking-tight">
                Jyotish Ephemeris
              </span>
              <span className="hidden md:inline-block ml-3 text-[11px] uppercase tracking-[0.14em] text-stone">
                Sidereal Almanac · VSOP87 / ELP2000
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark or light theme"
              className="border border-ink px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider font-semibold text-ink hover:bg-paper transition-colors"
              title="Switch between light parchment and warm night-ink theme"
            >
              {theme === 'dark' ? '☀ Light' : '☾ Dark'}
            </button>
            <div className="flex border border-ink text-[11px] font-semibold uppercase tracking-wider" role="group" aria-label="Chart format">
              <button
                type="button"
                onClick={() => setChartStyle('north')}
                className={`px-2.5 py-1 transition-colors ${chartStyle === 'north' ? 'bg-ink text-parchment' : 'text-umber hover:bg-paper'}`}
              >
                North
              </button>
              <button
                type="button"
                onClick={() => setChartStyle('south')}
                className={`px-2.5 py-1 transition-colors ${chartStyle === 'south' ? 'bg-ink text-parchment' : 'text-umber hover:bg-paper'}`}
              >
                South
              </button>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:inline-block border border-rule px-2.5 py-1 text-[11px] uppercase tracking-wider font-semibold text-umber hover:border-ink hover:text-ink transition-colors"
            >
              Print
            </button>
          </div>
        </div>

        {/* Navigation + live birth record strip */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-1">
          <nav className="flex overflow-x-auto no-scrollbar -mb-px" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              const isFuture = item.href === '/transits/';
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative px-3 sm:px-4 py-2.5 text-xs sm:text-[13px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? isFuture ? 'text-teal font-semibold' : 'text-vermilion font-semibold'
                      : isFuture ? 'text-teal/90 hover:text-teal' : 'text-umber hover:text-ink'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-ink-rule"
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className={`absolute left-0 right-0 bottom-0 h-[2px] ${isFuture ? 'bg-teal' : 'bg-vermilion'}`}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {chart && (
            <div className="hidden lg:flex items-center gap-3 text-[11px] font-mono text-stone tabular-nums py-1.5">
              <span>{input.name || input.place.split(',')[0]}</span>
              <span className="text-rule">|</span>
              <span className="capitalize">{input.gender}</span>
              <span className="text-rule">|</span>
              <span>{input.dob} {input.tob.slice(0, 5)}</span>
              <span className="text-rule">|</span>
              <span className="text-ink font-medium">As {chart.ascendant.signAbbr} {degToDMS(chart.ascendant.degInSign).slice(0, 7)}</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
