import type { Metadata } from 'next';
import './globals.css';
import { ChartProvider } from '@/components/ChartContext';
import { ShellHeader } from '@/components/ShellHeader';

export const metadata: Metadata = {
  title: 'Jyotish Ephemeris — Sidereal Birth Chart, D1–D60 & Gochar',
  description: 'Client-side Vedic astrology ephemeris computing 12 planetary longitudes, D1–D60 divisional charts, house sign occupation, Nakshatra spirit animal/tree/dosh/daan, Vimshottari Dasha, and live Gochar transits.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('jyotish_theme_v1');if(t==='dark'){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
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
