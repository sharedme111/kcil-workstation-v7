import React from 'react';
import { PLANET_ORDER, SIGNS } from '../ephemeris/constants.js';

export function NorthIndianChartSVG({ chart, dark, mode = 'bhava' }) {
  const isRashi = mode === 'rashi';
  const ascSignIdx = chart.cusps[0].signIdx;
  const byHouse = Array.from({ length: 12 }, () => []);
  PLANET_ORDER.forEach((p) => {
    const slot = isRashi
      ? ((chart.planets[p].signIdx - ascSignIdx + 12) % 12)
      : (chart.planets[p].bhava - 1);
    byHouse[slot].push(p);
  });
  const coords = [
    [150, 62], [75, 28], [28, 75], [75, 150], [28, 225], [75, 272],
    [150, 238], [225, 272], [272, 225], [225, 150], [272, 75], [225, 28],
  ];
  const stroke = dark ? '#475569' : '#94a3b8';
  const text = dark ? '#e2e8f0' : '#0f172a';
  const sub = dark ? '#94a3b8' : '#64748b';
  return (
    <svg viewBox="0 0 300 300" className="w-full max-w-[300px] mx-auto select-none">
      <rect x="2" y="2" width="296" height="296" fill="none" stroke={stroke} strokeWidth="1.5" />
      <line x1="2" y1="2" x2="298" y2="298" stroke={stroke} strokeWidth="1" />
      <line x1="298" y1="2" x2="2" y2="298" stroke={stroke} strokeWidth="1" />
      <polygon points="150,2 298,150 150,298 2,150" fill="none" stroke={stroke} strokeWidth="1.2" />
      {coords.map(([x, y], i) => {
        const sIdx = isRashi ? (ascSignIdx + i) % 12 : chart.cusps[i].signIdx;
        return (
          <g key={i}>
            <text x={x} y={y - 10} textAnchor="middle" fontSize="9" fill={sub} fontWeight="600">
              {isRashi ? `R${i + 1}` : `H${i + 1}`} ({SIGNS[sIdx].short})
            </text>
            <text x={x} y={y + 6} textAnchor="middle" fontSize="10" fill={text} fontWeight="700">
              {byHouse[i].join(' ') || '—'}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function SouthIndianChartSVG({ chart, dark, mode = 'rashi' }) {
  const isBhava = mode === 'bhava';
  const bySign = Array.from({ length: 12 }, () => []);
  PLANET_ORDER.forEach((p) => {
    const sIdx = isBhava
      ? chart.cusps[chart.planets[p].bhava - 1].signIdx
      : chart.planets[p].signIdx;
    bySign[sIdx].push(isBhava ? `${p}(${chart.planets[p].bhava})` : p);
  });
  const cells = [
    [11, 0, 0], [0, 1, 0], [1, 2, 0], [2, 3, 0],
    [10, 0, 1], [3, 3, 1],
    [9, 0, 2], [4, 3, 2],
    [8, 0, 3], [7, 1, 3], [6, 2, 3], [5, 3, 3],
  ];
  const stroke = dark ? '#475569' : '#94a3b8';
  const text = dark ? '#e2e8f0' : '#0f172a';
  const sub = dark ? '#94a3b8' : '#64748b';
  return (
    <svg viewBox="0 0 300 300" className="w-full max-w-[300px] mx-auto select-none">
      <rect x="2" y="2" width="296" height="296" fill="none" stroke={stroke} strokeWidth="1.5" />
      {cells.map(([sIdx, col, row]) => {
        const x = 2 + col * 74;
        const y = 2 + row * 74;
        const isAsc = chart.cusps[0].signIdx === sIdx;
        return (
          <g key={sIdx}>
            <rect x={x} y={y} width="74" height="74" fill="none" stroke={stroke} strokeWidth="1" />
            <text x={x + 5} y={y + 14} fontSize="9" fill={isAsc ? '#6366f1' : sub} fontWeight="700">
              {SIGNS[sIdx].short}{isAsc ? ' ★Asc' : ''}
            </text>
            <text x={x + 37} y={y + 42} textAnchor="middle" fontSize={isBhava ? '8.5' : '10'} fill={text} fontWeight="700">
              {bySign[sIdx].join(' ') || '—'}
            </text>
          </g>
        );
      })}
      <text x="150" y="145" textAnchor="middle" fontSize="11" fill={text} fontWeight="800">
        {isBhava ? 'Bhava Chalit' : 'Rashi Chart'}
      </text>
      <text x="150" y="162" textAnchor="middle" fontSize="9" fill={sub}>Ayan: {chart.ayanDMS}</text>
    </svg>
  );
}
