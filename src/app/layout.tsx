import type { Metadata } from 'next';
import { Cormorant_Garamond, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { ChartProvider } from '@/components/ChartContext';
import { ShellHeader } from '@/components/ShellHeader';

const serif = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-serif',
});

const sans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'Jyotish Ephemeris — Sidereal Birth Chart, D1–D60 & Gochar',
  description: 'Client-side Vedic astrology ephemeris computing 12 planetary longitudes, D1–D60 divisional charts, house sign occupation, Vimshottari Dasha, and live Gochar transits.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen flex flex-col bg-parchment text-ink font-sans">
        <ChartProvider>
          <ShellHeader />
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            {children}
          </main>
          <footer className="border-t border-rule mt-12 py-6 no-print">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-[11px] text-stone">
              <span className="font-mono">Computed locally via Astronomy Engine (VSOP87 / ELP2000 geocentric true-of-date).</span>
              <span>Zero tracking · No server storage · All calculations persist in your browser only.</span>
            </div>
          </footer>
        </ChartProvider>
      </body>
    </html>
  );
}
