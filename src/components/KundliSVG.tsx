'use client';

import React from 'react';
import { VargaChart, VargaPlanet } from '@/lib/vargas';
import { HouseSignSplit } from '@/lib/astro';

const SIGN_ABBR = ['Ar', 'Ta', 'Ge', 'Cn', 'Le', 'Vi', 'Li', 'Sc', 'Sg', 'Cp', 'Aq', 'Pi'];

function planetLabel(p: VargaPlanet, showDegrees: boolean) {
  const r = p.isRetrograde ? '*' : '';
  const c = p.isCombust ? '^' : '';
  const d = showDegrees ? ` ${Math.floor(p.vDegInSign)}°` : '';
  return `${p.abbr}${r}${c}${d}`;
}

export function KundliSVG({
  varga,
  style = 'north',
  showDegrees = false,
  showOuter = true,
  showNextSignPct = false,
  houseSplits,
  highlightPlanetId,
  className = '',
  id,
}: {
  varga: VargaChart;
  style?: 'north' | 'south';
  showDegrees?: boolean;
  showOuter?: boolean;
  showNextSignPct?: boolean;
  houseSplits?: HouseSignSplit[];
  highlightPlanetId?: string | null;
  className?: string;
  id?: string;
}) {
  const showOcc = showNextSignPct && varga.key === 'D1';

  const getNextOccLabel = (houseIdx: number, fallbackSignIdx: number) => {
    if (houseSplits && houseSplits[houseIdx]) {
      const sp = houseSplits[houseIdx];
      return `+${SIGN_ABBR[sp.nextSignIdx]} ${sp.nextPct.toFixed(1)}%`;
    }
    const nextPct = Math.round((Number(varga.ascDegInSign || 0) / 30) * 1000) / 10;
    return `+${SIGN_ABBR[(fallbackSignIdx + 1) % 12]} ${nextPct.toFixed(1)}%`;
  };

  if (style === 'south') {
    const cell = 88;
    const pad = 4;
    const signGrid: Record<number, [number, number]> = {
      11: [0, 0], 0: [1, 0], 1: [2, 0], 2: [3, 0],
      3: [3, 1], 4: [3, 2], 5: [3, 3], 6: [2, 3],
      7: [1, 3], 8: [0, 3], 9: [0, 2], 10: [0, 1],
    };

    return (
      <svg id={id} viewBox="0 0 360 360" className={`w-full h-auto block ${className}`} role="img" aria-label={`${varga.key} ${varga.name}`}>
        <rect x="4" y="4" width="352" height="352" fill="var(--hex-svg-bg)" stroke="var(--hex-svg-stroke)" strokeWidth="1.5" />
        {Array.from({ length: 12 }, (_, s) => {
          const [col, row] = signGrid[s];
          const x = pad + col * cell;
          const y = pad + row * cell;
          const isLagna = s === varga.ascSign;
          const items = varga.bySign[s].filter((p) => showOuter || p.group === 'Navagraha');
          const houseIdx = (s - varga.ascSign + 12) % 12;

          return (
            <g key={s}>
              <rect
                x={x}
                y={y}
                width={cell}
                height={cell}
                fill={isLagna ? 'var(--hex-svg-lagna-fill)' : 'var(--hex-svg-bg)'}
                stroke="var(--hex-svg-grid)"
                strokeWidth="1"
              />
              {isLagna && (
                <>
                  <line x1={x} y1={y + 16} x2={x + 16} y2={y} stroke="var(--hex-svg-accent)" strokeWidth="2" />
                  <text x={x + 5} y={y + cell - 6} fontSize="9.5" fontWeight="700" fill="var(--hex-svg-accent)" fontFamily="var(--font-mono)">As</text>
                </>
              )}
              <text x={x + cell - 5} y={y + 12} textAnchor="end" fontSize="9" fill="var(--hex-svg-muted)" fontFamily="var(--font-mono)">
                {s + 1} {SIGN_ABBR[s]}
              </text>
              {showOcc && (
                <text x={x + cell - 5} y={y + cell - 6} textAnchor="end" fontSize="7.8" fontWeight="600" fill="var(--hex-svg-teal)" fontFamily="var(--font-mono)">
                  {getNextOccLabel(houseIdx, s)}
                </text>
              )}
              {items.map((p, i) => {
                const r = Math.floor(i / 2);
                const c = i % 2;
                const px = x + (c === 0 ? 23 : 63);
                const py = y + 30 + r * 14;
                const isHl = highlightPlanetId === p.id;
                return (
                  <text
                    key={p.id}
                    x={px}
                    y={py}
                    textAnchor="middle"
                    className={isHl ? undefined : 'planet-ink'}
                    fontSize={isHl ? '12' : '10.2'}
                    fontWeight={isHl ? '800' : '700'}
                    fill={isHl ? 'var(--hex-svg-accent)' : p.inkColor}
                    fontFamily="var(--font-mono)"
                  >
                    {planetLabel(p, showDegrees)}
                  </text>
                );
              })}
            </g>
          );
        })}
        <rect x={pad + cell} y={pad + cell} width={cell * 2} height={cell * 2} fill="var(--hex-svg-center)" stroke="var(--hex-svg-grid)" strokeWidth="1" />
        <text x="180" y="166" textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--hex-svg-accent)" fontFamily="var(--font-serif)">
          {varga.key}
        </text>
        <text x="180" y="186" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--hex-svg-stroke)" fontFamily="var(--font-sans)">
          {varga.name}
        </text>
        <text x="180" y="204" textAnchor="middle" fontSize="9.5" fill="var(--hex-svg-muted)" fontFamily="var(--font-mono)">
          Lagna: {varga.ascSignName}
        </text>
      </svg>
    );
  }

  // North Indian Diamond Plate
  const housePos = [
    { x: 180, y: 80, sx: 180, sy: 148, ox: 180, oy: 128 },
    { x: 90, y: 36, sx: 90, sy: 74, ox: 90, oy: 58 },
    { x: 38, y: 88, sx: 72, sy: 92, ox: 42, oy: 126 },
    { x: 82, y: 176, sx: 148, sy: 180, ox: 88, oy: 222 },
    { x: 38, y: 266, sx: 72, sy: 268, ox: 42, oy: 236 },
    { x: 90, y: 314, sx: 90, sy: 286, ox: 90, oy: 336 },
    { x: 180, y: 274, sx: 180, sy: 212, ox: 180, oy: 232 },
    { x: 270, y: 314, sx: 270, sy: 286, ox: 270, oy: 336 },
    { x: 322, y: 266, sx: 288, sy: 268, ox: 318, oy: 236 },
    { x: 278, y: 176, sx: 212, sy: 180, ox: 272, oy: 222 },
    { x: 322, y: 88, sx: 288, sy: 92, ox: 318, oy: 126 },
    { x: 270, y: 36, sx: 270, sy: 74, ox: 270, oy: 58 },
  ];

  return (
    <svg id={id} viewBox="0 0 360 360" className={`w-full h-auto block ${className}`} role="img" aria-label={`${varga.key} ${varga.name}`}>
      <rect x="4" y="4" width="352" height="352" fill="var(--hex-svg-bg)" stroke="var(--hex-svg-stroke)" strokeWidth="1.6" />
      <g stroke="var(--hex-svg-grid)" strokeWidth="1.1" fill="none">
        <line x1="4" y1="4" x2="356" y2="356" />
        <line x1="356" y1="4" x2="4" y2="356" />
        <polygon points="180,4 356,180 180,356 4,180" />
      </g>
      {/* Subtle tint on Lagna diamond (House 1) */}
      <polygon points="180,4 268,92 180,180 92,92" fill="var(--hex-svg-accent)" fillOpacity="0.09" />

      {Array.from({ length: 12 }, (_, idx) => {
        const h = idx + 1;
        const curSignIdx = (varga.ascSign + idx) % 12;
        const pos = housePos[idx];
        const items = varga.byHouse[idx].filter((p) => showOuter || p.group === 'Navagraha');
        const perRow = h === 1 || h === 4 || h === 7 || h === 10 ? 3 : 2;
        const lineH = showDegrees ? 13 : 12.5;
        const rows: VargaPlanet[][] = [];
        for (let i = 0; i < items.length; i += perRow) rows.push(items.slice(i, i + perRow));
        const startY = pos.y - ((rows.length - 1) * lineH) / 2;

        return (
          <g key={h}>
            <text x={pos.sx} y={pos.sy} textAnchor="middle" dominantBaseline="central" fontSize="10.5" fontWeight="600" fill="var(--hex-svg-muted)" fontFamily="var(--font-mono)">
              {curSignIdx + 1}
            </text>
            {showOcc && (
              <text x={pos.ox} y={pos.oy} textAnchor="middle" dominantBaseline="central" fontSize="8.2" fontWeight="700" fill="var(--hex-svg-teal)" fontFamily="var(--font-mono)">
                {getNextOccLabel(idx, curSignIdx)}
              </text>
            )}
            {rows.map((row, rIdx) => (
              <text key={rIdx} x={pos.x} y={startY + rIdx * lineH} textAnchor="middle" dominantBaseline="central" fontSize="10.5" fontWeight="700" fontFamily="var(--font-mono)">
                {row.map((p, pIdx) => {
                  const isHl = highlightPlanetId === p.id;
                  return (
                    <tspan
                      key={p.id}
                      className={isHl ? undefined : 'planet-ink'}
                      fill={isHl ? 'var(--hex-svg-accent)' : p.inkColor}
                      fontSize={isHl ? '12' : '10.5'}
                      fontWeight={isHl ? '800' : '700'}
                    >
                      {pIdx > 0 ? ' ' : ''}{planetLabel(p, showDegrees)}
                    </tspan>
                  );
                })}
              </text>
            ))}
          </g>
        );
      })}
      <text x="180" y="174" textAnchor="middle" dominantBaseline="central" fontSize="11" fontWeight="700" fill="var(--hex-svg-accent)" fillOpacity="0.72" fontFamily="var(--font-mono)">
        {varga.key}
      </text>
      <text x="180" y="189" textAnchor="middle" dominantBaseline="central" fontSize="8" fontWeight="600" fill="var(--hex-svg-muted)" fillOpacity="0.82" fontFamily="var(--font-mono)">
        {varga.ascSignName.slice(0, 3).toUpperCase()}
      </text>
    </svg>
  );
}
