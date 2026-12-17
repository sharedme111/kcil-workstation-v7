import React, { useMemo } from 'react';
import { PLANET_ORDER, toSignDMS } from '../ephemeris/constants.js';
import { GUIDE_BANNERS } from '../data/guidance.js';
import { buildRelativeStrengthMatrix, evaluateAll66Matrix, evaluateDomainGroups } from '../engine/promise.js';
import { NorthIndianChartSVG, SouthIndianChartSVG } from './ChartsSvg.jsx';
import { GuideBanner, StatusBadge, getThemeTokens } from './ui.jsx';

export default function NatalDomainsTab({
  chart, kc, selectedEvent,
  natalSub, setNatalSub,
  chartStyle, setChartStyle,
  expandedNodes, setExpandedNodes,
  guideMode, darkMode,
}) {
  const { cardCls, subCardCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);
  const strengthRows = useMemo(() => buildRelativeStrengthMatrix(chart, kc, selectedEvent), [chart, kc, selectedEvent]);
  const domainGroups = useMemo(() => evaluateDomainGroups(chart, kc), [chart, kc]);
  const all66 = useMemo(() => evaluateAll66Matrix(chart, kc), [chart, kc]);

  return (
    <div className="space-y-4 text-xs">
      {guideMode && <GuideBanner darkMode={darkMode} title="Natal & Domains">{GUIDE_BANNERS.natal}</GuideBanner>}

      <div className="flex flex-wrap gap-1.5 font-bold">
        {[['chart', 'Natal Chart & Interlinks'], ['matrix', 'All-66 Selected Queries Matrix'], ['domains', '6 Domain Diagnostics']].map(([id, lbl]) => (
          <button key={id} type="button" onClick={() => setNatalSub(id)} className={`px-3 py-1.5 rounded-xl border ${natalSub === id ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}>
            {lbl}
          </button>
        ))}
      </div>

      {natalSub === 'chart' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-4 rounded-2xl border p-4 space-y-3 ${cardCls}`}>
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-sm">Chart Diagram</h3>
                <div className="flex gap-1">
                  <button type="button" onClick={() => setChartStyle('north')} className={`px-2 py-1 rounded-lg border ${chartStyle === 'north' ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}>North</button>
                  <button type="button" onClick={() => setChartStyle('south')} className={`px-2 py-1 rounded-lg border ${chartStyle === 'south' ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}>South</button>
                </div>
              </div>
              {chartStyle === 'north' ? <NorthIndianChartSVG chart={chart} dark={darkMode} /> : <SouthIndianChartSVG chart={chart} dark={darkMode} />}
              <div className={`text-[11px] font-mono text-center ${mutedCls}`}>
                Ayanamsa: {chart.ayanDMS} • GeoLat: {chart.geoLat.toFixed(4)}° • {chart.houseSystem}
              </div>
            </div>

            <div className={`lg:col-span-8 rounded-2xl border p-4 overflow-x-auto ${cardCls}`}>
              <h3 className="font-extrabold text-sm mb-2">12 Placidus Cusps (6-Level Subdivisions &amp; % Arc)</h3>
              <table className="w-full text-left border-collapse font-mono text-[11px]">
                <thead>
                  <tr className={`border-b ${darkMode ? 'border-slate-700' : 'border-slate-200'}`}>
                    <th className="py-1.5">Cusp</th><th>Sign &amp; DMS</th><th>RL</th><th>StL</th><th>SL</th><th>SSL</th><th>SukL</th><th>PraL</th><th>SS Arc%</th>
                  </tr>
                </thead>
                <tbody>
                  {chart.cusps.map((c) => (
                    <tr key={c.cusp} className={`border-b ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                      <td className="py-1 font-bold">H{c.cusp}</td>
                      <td>{toSignDMS(c.deg)}</td>
                      <td>{c.rl}</td><td>{c.stl}</td><td>{c.sl}</td>
                      <td className="font-bold text-indigo-500">{c.ssl}</td>
                      <td>{c.sukl}</td><td>{c.pral}</td><td>{c.ssArcPct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className={`rounded-2xl border p-4 overflow-x-auto ${cardCls}`}>
            <h3 className="font-extrabold text-sm mb-2">9 Planets — PS-Gated Interlinks (D1), Bunching &amp; 3-Planet Nodes (G1)</h3>
            <table className="w-full text-left border-collapse font-mono text-[11px]">
              <thead>
                <tr className={`border-b ${darkMode ? 'border-slate-700' : 'border-slate-200'}`}>
                  <th className="py-1.5">Planet</th><th>Sign &amp; DMS</th><th>Bhava</th><th>RL-StL-SL-SSL</th><th>PS</th><th>Bunched</th><th>Inv (Star)</th><th>Com (Sub)</th><th>End (SSL)</th>
                </tr>
              </thead>
              <tbody>
                {PLANET_ORDER.map((p) => {
                  const pd = chart.planets[p];
                  const a = kc.analysis[p];
                  const isNode = p === 'Ra' || p === 'Ke';
                  return (
                    <React.Fragment key={p}>
                      <tr className={`border-b ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                        <td className="py-1.5 font-bold">
                          {isNode ? (
                            <button type="button" onClick={() => setExpandedNodes((m) => ({ ...m, [p]: !m[p] }))} className="text-indigo-500 hover:underline">
                              {p} {expandedNodes[p] ? '▾' : '▸'} (3)
                            </button>
                          ) : p}
                        </td>
                        <td>{toSignDMS(pd.deg)}</td>
                        <td>H{pd.bhava}</td>
                        <td>{pd.rl}-{pd.stl}-{pd.sl}-<b>{pd.ssl}</b></td>
                        <td title={a.psReasons.join('; ')}>{a.hasPS ? <span className="text-emerald-500 font-bold">YES</span> : 'NO'}</td>
                        <td>{a.isBunched ? <span className="text-amber-500 font-bold">→{a.effectiveSub}</span> : '—'}</td>
                        <td>[{a.inv.join(',')}]</td>
                        <td>[{a.com.join(',')}]</td>
                        <td>[{a.end.join(',')}]</td>
                      </tr>
                      {isNode && expandedNodes[p] && a.identities.slice(1).map((rep) => (
                        <tr key={`${p}-${rep}`} className={darkMode ? 'bg-slate-800/40' : 'bg-indigo-50/40'}>
                          <td className="py-1 pl-4 text-indigo-500">↳ as {rep}</td>
                          <td colSpan="5" className={mutedCls}>Non-merged 3-planet identity ({p} representing {rep})</td>
                          <td>[{kc.analysis[rep].inv.join(',')}]</td>
                          <td>[{kc.analysis[rep].com.join(',')}]</td>
                          <td>[{kc.analysis[rep].end.join(',')}]</td>
                        </tr>
                      ))}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className={`rounded-2xl border p-4 space-y-2 ${cardCls}`}>
            <h3 className="font-extrabold text-sm">Relative Strength Matrix ({selectedEvent.name})</h3>
            <div className="flex flex-wrap gap-2">
              {strengthRows.map((r) => (
                <div key={r.planet} className={`px-3 py-1.5 rounded-xl border flex items-center gap-2 ${subCardCls}`}>
                  <span className="font-bold">{r.planet}</span>
                  <StatusBadge status={r.status} dark={darkMode} />
                  {r.hasPS && <span className="text-[10px] font-bold text-emerald-500">PS</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {natalSub === 'matrix' && (
        <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <h3 className="font-extrabold text-sm">All-66 Selected Queries from Appendix B (~110 in book) — Derived Adverse Cusps</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {all66.map(({ ev, status }) => (
              <div key={ev.id} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${subCardCls}`}>
                <div>
                  <div className="font-bold">H{ev.house}: {ev.name}</div>
                  <div className={`text-[10px] ${mutedCls}`}>Pri:{ev.primary} | Sup:[{ev.supporting.join(',')}] | Adverse:[{ev.negation.join(',')}]</div>
                </div>
                <StatusBadge status={status} dark={darkMode} />
              </div>
            ))}
          </div>
        </div>
      )}

      {natalSub === 'domains' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {domainGroups.map((grp) => (
            <div key={grp.title} className={`rounded-2xl border p-4 space-y-2 ${cardCls}`}>
              <h3 className="font-extrabold text-sm">{grp.title}</h3>
              {grp.items.map(({ ev, priSSL, status }) => (
                <div key={ev.id} className={`p-2 rounded-xl border flex items-center justify-between ${subCardCls}`}>
                  <span>{ev.name} (C{ev.primary} SSL: <b>{priSSL}</b>)</span>
                  <StatusBadge status={status} dark={darkMode} />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
