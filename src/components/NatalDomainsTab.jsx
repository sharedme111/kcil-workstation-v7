import React, { useMemo, useState } from 'react';
import { DEFAULT_DASHA_YEAR_DAYS, PLANET_ORDER, toSignDMS } from '../ephemeris/constants.js';
import { APPENDIX_B_META } from '../data/appendixB.js';

import { buildRelativeStrengthMatrix, evaluateAllAppendixBMatrix, evaluateDomainGroups } from '../engine/promise.js';
import {
  buildGoldenRule6Matrix, evaluateDiseaseDiagnostics, evaluateLongevityAndDeath,
  evaluateRaidRuleD15, evaluateServiceMatters,
} from '../engine/domains.js';
import { NorthIndianChartSVG, SouthIndianChartSVG } from './ChartsSvg.jsx';
import { GuideBanner, InfoTip, StatusBadge, getThemeTokens } from './ui.jsx';

export default function NatalDomainsTab({
  chart, kc, dashaYearDays = DEFAULT_DASHA_YEAR_DAYS, selectedEvent,
  natalSub, setNatalSub,
  chartStyle, setChartStyle, rotateHouse = 1, setRotateHouse,
  expandedNodes, setExpandedNodes,
  practitionerMode = false, setPractitionerMode,
  onFindDates,
  guideMode, onOpenLearn, darkMode,
}) {
  const { cardCls, subCardCls, inputCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);
  const [chartMode, setChartMode] = useState('bhava');
  const [matrixQuery, setMatrixQuery] = useState('');
  const [matrixHouse, setMatrixHouse] = useState('ALL');
  const [promisedOnly, setPromisedOnly] = useState(false);

  const strengthRows = useMemo(() => buildRelativeStrengthMatrix(chart, kc, selectedEvent), [chart, kc, selectedEvent]);
  const domainGroups = useMemo(() => evaluateDomainGroups(chart, kc), [chart, kc]);
  const allAppendixB = useMemo(() => evaluateAllAppendixBMatrix(chart, kc), [chart, kc]);

  // Phase 2 lazy domain computations
  const rule6Rows = useMemo(() => (natalSub === 'rule6' ? buildGoldenRule6Matrix(chart, kc) : []), [natalSub, chart, kc]);
  const longevityData = useMemo(() => (natalSub === 'domains' ? evaluateLongevityAndDeath(chart, kc, dashaYearDays) : null), [natalSub, chart, kc, dashaYearDays]);
  const diseaseData = useMemo(() => (natalSub === 'domains' ? evaluateDiseaseDiagnostics(chart, kc) : null), [natalSub, chart, kc]);
  const serviceRows = useMemo(() => (natalSub === 'domains' ? evaluateServiceMatters(chart, kc) : []), [natalSub, chart, kc]);
  const raidData = useMemo(() => (natalSub === 'domains' ? evaluateRaidRuleD15(chart, kc) : null), [natalSub, chart, kc]);

  const filteredMatrix = useMemo(() => {
    const q = matrixQuery.trim().toLowerCase();
    return allAppendixB.filter(({ ev, pass }) => {
      if (promisedOnly && !pass) return false;
      if (matrixHouse !== 'ALL' && ev.house !== Number(matrixHouse)) return false;
      if (q && !ev.name.toLowerCase().includes(q) && !`h${ev.house}`.includes(q)) return false;
      return true;
    });
  }, [allAppendixB, matrixQuery, matrixHouse, promisedOnly]);

  return (
    <div className="space-y-4 text-xs">
      {guideMode && <GuideBanner darkMode={darkMode} cardKey={`natal:${natalSub}`} onOpenLearn={onOpenLearn} />}

      <div className="flex flex-wrap gap-1.5 font-bold">
        {[
          ['chart', 'Natal Chart & Interlinks'],
          ['rule6', 'Golden Rule 6 (12×12 Matrix)'],
          ['matrix', `All-${allAppendixB.length} Appendix B Matrix`],
          ['domains', 'Domains, Longevity, Disease & Service'],
        ].map(([id, lbl]) => (
          <button key={id} type="button" onClick={() => setNatalSub(id)} className={`px-3 py-1.5 rounded-xl border ${natalSub === id ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}>
            {lbl}
          </button>
        ))}
      </div>

      {natalSub === 'chart' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-4 rounded-2xl border p-4 space-y-3 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <h3 className="font-extrabold text-sm">Chart Diagram</h3>
                <div className="flex gap-1">
                  <button type="button" onClick={() => setChartMode('bhava')} className={`px-2 py-1 rounded-lg border ${chartMode === 'bhava' ? 'bg-emerald-600 text-white border-emerald-600' : btnSoftCls}`}>Bhava</button>
                  <button type="button" onClick={() => setChartMode('rashi')} className={`px-2 py-1 rounded-lg border ${chartMode === 'rashi' ? 'bg-emerald-600 text-white border-emerald-600' : btnSoftCls}`}>Rashi</button>
                  <button type="button" onClick={() => setChartStyle('north')} className={`px-2 py-1 rounded-lg border ${chartStyle === 'north' ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}>North</button>
                  <button type="button" onClick={() => setChartStyle('south')} className={`px-2 py-1 rounded-lg border ${chartStyle === 'south' ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}>South</button>
                </div>
              </div>
              {chartStyle === 'north'
                ? <NorthIndianChartSVG chart={chart} dark={darkMode} mode={chartMode} />
                : <SouthIndianChartSVG chart={chart} dark={darkMode} mode={chartMode} />}
              <div className={`text-[11px] font-mono text-center space-y-1 ${mutedCls}`}>
                <div>Ayanamsa: {chart.ayanDMS} • GeoLat: {chart.geoLat.toFixed(4)}° • {chart.houseSystem}</div>
                <div>Moon: <b>{chart.planets.Mo.nak} P{chart.planets.Mo.pada}</b> • Asc: <b>{chart.cusps[0].nak} P{chart.cusps[0].pada}</b></div>
                {setRotateHouse && (
                  <div className="pt-1 flex items-center justify-center gap-1.5 font-sans">
                    <span className="font-bold">Rotate House:</span>
                    <select
                      aria-label="Chart Rotation House 1 to 12"
                      value={rotateHouse}
                      onChange={(e) => setRotateHouse(Number(e.target.value))}
                      className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold ${inputCls}`}
                    >
                      {Array.from({ length: 12 }, (_, i) => (
                        <option key={i + 1} value={i + 1}>House {i + 1}{i === 0 ? ' (Natal Asc)' : ' as Asc'}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>

            <div className={`lg:col-span-8 rounded-2xl border p-4 overflow-x-auto ${cardCls}`}>
              <h3 className="font-extrabold text-sm mb-2">12 Placidus Cusps (6-Level Subdivisions &amp; % Arc)</h3>
              <table className="w-full text-left border-collapse font-mono text-[11px]">
                <thead>
                  <tr className={`border-b ${darkMode ? 'border-slate-700' : 'border-slate-200'}`}>
                    <th className="py-1.5">Cusp</th><th>Sign &amp; DMS</th><th><InfoTip label="RL" tip="Sign Lord (broadest layer)" /></th><th><InfoTip label="StL" tip="Star Lord (Involvement)" /></th><th><InfoTip label="SL" tip="Sub Lord (Commitment)" /></th><th><InfoTip label="SSL" tip="Sub-Sub Lord — final decision-maker in KCIL" /></th><th><InfoTip label="SukL" tip="5th level Sukshma Lord" /></th><th><InfoTip label="PraL" tip="6th level Prana Lord" /></th><th><InfoTip label="Nav (Qtr)" tip="True Navamsa Nakshatra Quarter (Basic & Traditional Concepts Ch. 18 Table 18B)" /></th><th><InfoTip label="SS Arc%" tip="Position (0–100%) inside the Sub-Sub arc; used in BTR Gate 3 gender check" /></th>
                  </tr>
                </thead>
                <tbody>
                  {chart.cusps.map((c) => (
                    <tr key={c.cusp} className={`border-b ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                      <td className="py-1 font-bold">H{c.cusp}</td>
                      <td>{toSignDMS(c.deg)}</td>
                      <td>{c.rl}</td><td>{c.stl}</td><td>{c.sl}</td>
                      <td className="font-bold text-indigo-500">{c.ssl}</td>
                      <td>{c.sukl}</td><td>{c.pral}</td><td>{c.navamsa ? `${c.navamsa.short}(${c.navamsa.lord})` : '—'}</td><td>{c.ssArcPct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className={`rounded-2xl border p-4 overflow-x-auto ${cardCls}`}>
            <h3 className="font-extrabold text-sm mb-2">9 Planets — Positional Status (PS), Bunching &amp; 3-Planet Nodes</h3>
            <table className="w-full text-left border-collapse font-mono text-[11px]">
              <thead>
                <tr className={`border-b ${darkMode ? 'border-slate-700' : 'border-slate-200'}`}>
                  <th className="py-1.5">Planet</th><th>Sign &amp; DMS</th><th><InfoTip label="Bhava" tip="Placidus house occupied by the planet" /></th><th><InfoTip label="Nav (Qtr)" tip="True Navamsa Nakshatra Quarter Sign & Lord (Basic & Traditional Concepts Ch. 18 Table 18A)" /></th><th>RL-StL-SL-SSL</th><th><InfoTip label="PS" tip="Positional Status (5 rules). Only PS planets include occupied Bhava at Sub/SSL levels." /></th><th><InfoTip label="Bunched" tip="When Star=Sub (or PS + Self=Sub), Commitment shifts to SSL." /></th><th><InfoTip label="Inv (Star)" tip="Involvement: houses linked via Star Lord (+ Self if PS)" /></th><th><InfoTip label="Com (Sub)" tip="Commitment: PS-gated houses linked via effective Sub Lord (D1)" /></th><th><InfoTip label="End (SSL)" tip="End Result: PS-gated houses linked via SSL (must hit ≥1 relevant cusp per D2)" /></th>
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
                          ) : (
                            <span>{p}{pd.isRetrograde ? ' (R)' : ''}</span>
                          )}
                        </td>
                        <td>{toSignDMS(pd.deg)}</td>
                        <td>H{pd.bhava}</td>
                        <td title={`${pd.nak} Pada ${pd.pada}`}>{pd.navamsa ? `${pd.navamsa.short}(${pd.navamsa.lord})` : '—'}</td>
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
                          <td colSpan="6" className={mutedCls}>Non-merged 3-planet identity ({p} representing {rep})</td>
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

      {natalSub === 'rule6' && (
        <div className={`rounded-2xl border p-4 space-y-3 overflow-x-auto ${cardCls}`}>
          <div>
            <h3 className="font-extrabold text-sm">Golden Rule 6 Dynamic 12×12 Cuspal Interlink Matrix (Key to Learn Lesson 8)</h3>
            <p className={`text-[11px] mt-0.5 ${mutedCls}`}>
              Relative to any cusp X: <b>Favourable = 1, 3, 5, 9, 11</b> (green) • <b>Neutral = 2, 6, 10</b> (slate) • <b>Unfavourable = 4, 7, 8, 12</b> (rose). Bold tags mark active Inv/Com/End hits of cusp X’s SSL.
            </p>
          </div>
          <table className="w-full text-left border-collapse font-mono text-[11px]">
            <thead>
              <tr className={`border-b ${darkMode ? 'border-slate-700' : 'border-slate-200'}`}>
                <th className="py-1.5 pr-2">Cusp</th>
                <th className="pr-2">SSL</th>
                {Array.from({ length: 12 }, (_, i) => (
                  <th key={i} className="text-center px-1">H{i + 1}</th>
                ))}
                <th className="pl-2">Rule 6 Verdict</th>
              </tr>
            </thead>
            <tbody>
              {rule6Rows.map((row) => (
                <tr key={row.cusp} className={`border-b ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                  <td className="py-1.5 pr-2 font-bold">C{row.cusp}</td>
                  <td className="pr-2 font-bold text-indigo-500">{row.ssl}{row.hasPS ? '*' : ''}</td>
                  {row.cells.map((cell) => {
                    const bg = !cell.active
                      ? 'opacity-30'
                      : cell.polarity === 'FAV'
                        ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 font-bold'
                        : cell.polarity === 'ADV'
                          ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300 font-bold'
                          : 'bg-slate-500/15 font-semibold';
                    const mark = cell.active
                      ? `${cell.activeInInv ? 'I' : ''}${cell.activeInCom ? 'C' : ''}${cell.activeInEnd ? 'E' : ''}`
                      : '·';
                    return (
                      <td
                        key={cell.targetHouse}
                        title={`C${row.cusp} → H${cell.targetHouse} (${cell.dist}th from C${row.cusp}: ${cell.polarity})`}
                        className={`text-center px-1 py-1 rounded ${bg}`}
                      >
                        {mark}
                      </td>
                    );
                  })}
                  <td className="pl-2"><StatusBadge status={row.verdict} dark={darkMode} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {natalSub === 'matrix' && (
        <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-extrabold text-sm">{APPENDIX_B_META.title}</h3>
              <p className={`text-[11px] ${mutedCls}`}>{APPENDIX_B_META.adverseNote} • {APPENDIX_B_META.freqNote}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={matrixQuery}
                onChange={(e) => setMatrixQuery(e.target.value)}
                placeholder="Search 133 queries..."
                className={`px-2.5 py-1.5 rounded-lg border ${inputCls}`}
              />
              <select value={matrixHouse} onChange={(e) => setMatrixHouse(e.target.value)} className={`px-2.5 py-1.5 rounded-lg border ${inputCls}`}>
                <option value="ALL">All 12 Houses ({allAppendixB.length})</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                  <option key={h} value={String(h)}>House {h}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setPromisedOnly((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg border font-bold ${promisedOnly ? 'bg-emerald-600 text-white border-emerald-600' : btnSoftCls}`}
              >
                Promised Only
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[65vh] overflow-y-auto">
            {filteredMatrix.map(({ ev, status }) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => onFindDates && onFindDates(ev.id)}
                title="Click to find exact dates in Exact Timing"
                className={`p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 hover:border-indigo-500 transition ${subCardCls}`}
              >
                <div>
                  <div className="font-bold">H{ev.house}: {ev.name}</div>
                  <div className={`text-[10px] ${mutedCls}`}>
                    Pri:{ev.primary} | Sup:[{ev.supporting.join(',')}] {ev.bracketed?.length ? `| Brk:[${ev.bracketed.join(',')}]` : ''} | Adv:[{ev.negation.join(',')}]
                  </div>
                </div>
                <StatusBadge status={status} dark={darkMode} />
              </button>
            ))}
          </div>
        </div>
      )}

      {natalSub === 'domains' && (
        <div className="space-y-4">
          {/* Safeguard #1: Ethical Practitioner / Research Mode Toggle for Sensitive Medical & Longevity Tables */}
          <div className={`rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${practitionerMode ? 'border-amber-500/60 bg-amber-500/10' : cardCls}`}>
            <div className="space-y-0.5 max-w-2xl">
              <div className="font-extrabold text-xs">
                Practitioner / Research Mode: {practitionerMode ? 'UNLOCKED' : 'PROTECTED (Default)'}
              </div>
              <p className={`text-[11px] ${mutedCls}`}>
                Longevity tiers, infant mortality, death tables, and clinical disease alerts (Cancer / Blood) are hidden by default because a 15-second birth-time error can flip the 1st/8th SSLs—and astrological study is never a substitute for licensed medical care.
              </p>
            </div>
            {setPractitionerMode && (
              <button
                type="button"
                onClick={() => setPractitionerMode((v) => !v)}
                className={`px-3 py-1.5 rounded-xl border font-bold text-xs ${practitionerMode ? 'bg-amber-600 text-white border-amber-600' : btnSoftCls}`}
              >
                {practitionerMode ? 'Lock Sensitive Tables' : 'Unlock for Research / Study'}
              </button>
            )}
          </div>

          {/* Phase 2 Row 1: 3-Tier Longevity + Infant Mortality + Death Mode/Place & D15 Raid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {longevityData && !practitionerMode && (
              <div className={`rounded-2xl border p-4 space-y-2 ${cardCls}`}>
                <h3 className="font-extrabold text-sm">3-Tier Longevity, Infant Mortality &amp; Death Tables (Locked)</h3>
                <p className={`text-[11px] leading-relaxed ${mutedCls}`}>
                  Modality: <b>{longevityData.modality}</b> • Badhaka: <b>H{longevityData.badhaka}</b> • Life Houses: <b>[{longevityData.lifeHouses.join(',')}]</b>.
                  Unlock <b>Practitioner / Research Mode</b> above after verifying all 5 BTR gates to inspect lifespan tiers, infant mortality, and cause/place of death reference tables.
                </p>
              </div>
            )}
            {longevityData && practitionerMode && (
              <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sm">3-Tier Longevity, Infant Mortality &amp; Death Tables (Kalamsa Ch. 3 &amp; 6)</h3>
                  <StatusBadge status={longevityData.tierStatus} dark={darkMode} />
                </div>
                <div className={`p-2.5 rounded-xl border space-y-1 ${subCardCls}`}>
                  <div><b>Classified Lifespan Tier:</b> <span className="font-extrabold text-indigo-500">{longevityData.tier}</span></div>
                  <div><b>Asc Modality:</b> {longevityData.modality} • <b>Badhaka:</b> H{longevityData.badhaka} • <b>Life Houses:</b> [{longevityData.lifeHouses.join(',')}] • <b>Maraka:</b> [{longevityData.marakaHouses.join(',')}]</div>
                  <div><b>Asc SSL ({longevityData.ascSSL}):</b> <StatusBadge status={longevityData.ascLife.status} dark={darkMode} /> • <b>3rd SSL ({longevityData.c3SSL}):</b> <StatusBadge status={longevityData.c3Life.status} dark={darkMode} /> • <b>8th SSL ({longevityData.c8SSL}):</b> <StatusBadge status={longevityData.c8Life.status} dark={darkMode} /></div>
                  <div><b>Infant Mortality Rule (Birth {longevityData.birthDasha}):</b> <StatusBadge status={longevityData.infantMortalityRisk ? 'DENIED' : 'PASS'} dark={darkMode} /> • <b>Unnatural Flag:</b> {longevityData.unnaturalDeathFlag ? 'ALERT' : 'Clear'}</div>
                  <div><b>Suicide Promise (L9 Dual-Cusp):</b> {longevityData.suicidePromise ? 'ALERT' : 'Clear'} • <b>Attempt Signature (12→8):</b> {longevityData.suicideAttemptFlag ? 'Flag' : 'Clear'}</div>
                </div>
                <div className={`p-2.5 rounded-xl border space-y-1 text-[11px] ${subCardCls}`}>
                  <div className="font-bold">Cause / Mode of Death Reference (8th SSL Chain):</div>
                  {longevityData.causeModes.map((cm) => (
                    <div key={cm.planet}><b>{cm.planet}:</b> {cm.mode}</div>
                  ))}
                  <div className="font-bold pt-1">Place of Death Reference (Star Lord of 8th SSL, Kalamsa p.139):</div>
                  {longevityData.placeHints.map((ph) => (
                    <div key={ph.house}><b>H{ph.house}:</b> {ph.place}</div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-4">
              {diseaseData && (
                <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
                  <h3 className="font-extrabold text-sm">Medical &amp; Disease Modifiers (Kalamsa Ch. 9)</h3>
                  <div className="flex flex-wrap gap-1.5">
                    <span className={`px-2 py-1 rounded-lg border font-bold ${diseaseData.chronicFlag ? 'border-amber-500 text-amber-600' : subCardCls}`}>Saturn Chronic: {diseaseData.chronicFlag ? 'YES' : 'No'}</span>
                    <span className={`px-2 py-1 rounded-lg border font-bold ${diseaseData.surgeryFlag ? 'border-rose-500 text-rose-600' : subCardCls}`}>Mars Surgery: {diseaseData.surgeryFlag ? 'YES' : 'No'}</span>
                    <span className={`px-2 py-1 rounded-lg border font-bold ${diseaseData.undiagnosedFlag ? 'border-fuchsia-500 text-fuchsia-600' : subCardCls}`}>Ra/Ke Undiagnosed: {diseaseData.undiagnosedFlag ? 'YES' : 'No'}</span>
                    {practitionerMode ? (
                      <>
                        <span className={`px-2 py-1 rounded-lg border font-bold ${diseaseData.bloodDiseaseFlag ? 'border-rose-500 text-rose-600' : subCardCls}`}>Blood (5/11→6,8): {diseaseData.bloodDiseaseFlag ? 'FLAG' : 'Clear'}</span>
                        <span className={`px-2 py-1 rounded-lg border font-bold ${diseaseData.cancerFlag ? 'border-rose-500 text-rose-600' : subCardCls}`}>Cancer Sig (Strict 6,8,12): {diseaseData.cancerFlag ? 'FLAG' : 'Clear'}</span>
                        <span className={`px-2 py-1 rounded-lg border font-bold ${diseaseData.organTransplantFlag ? 'border-amber-500 text-amber-600' : subCardCls}`}>Organ Removal (Asc→6,8,12 + 3/9): {diseaseData.organTransplantFlag ? 'FLAG' : 'Clear'}</span>
                        <span className={`px-2 py-1 rounded-lg border font-bold ${diseaseData.congenitalDefectFlag ? 'border-fuchsia-500 text-fuchsia-600' : subCardCls}`}>Permanent Defect (6/12 SSL: StL→6/8/12, SL→1): {diseaseData.congenitalDefectFlag ? 'FLAG' : 'Clear'}</span>
                      </>
                    ) : (
                      <span className={`px-2 py-1 rounded-lg border ${subCardCls}`}>Severe Clinical Flags: Locked (Research Mode)</span>
                    )}
                  </div>
                  <div className={`p-2.5 rounded-xl border space-y-1 text-[11px] ${subCardCls}`}>
                    <div className="font-bold">Active Planetary Modifiers (Asc SSL {diseaseData.ascSSL} &amp; 6th SSL {diseaseData.c6SSL} Chains):</div>
                    {diseaseData.activeModifiers.map((m) => (
                      <div key={m.planet}><b>{m.planet} [{m.tag}]:</b> {m.detail}</div>
                    ))}
                    <div className="font-bold pt-1">Vulnerable Body Regions:</div>
                    <div>{diseaseData.vulnerableRegions.map((r) => `H${r.house} (${r.region})`).join(' • ')}</div>
                  </div>
                </div>
              )}

              {raidData && (
                <div className={`rounded-2xl border p-4 space-y-2 ${cardCls}`}>
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-sm">Govt Raid &amp; Scrutiny Diagnostic (Your True Horoscope Ch. 4)</h3>
                    <StatusBadge status={raidData.verdict} dark={darkMode} />
                  </div>
                  <div className={`p-2.5 rounded-xl border space-y-1 text-[11px] ${subCardCls}`}>
                    <div className="font-bold">{raidData.label}</div>
                    <div>Asc SSL ({raidData.ascCheck.planet}): [12→8: {raidData.ascCheck.row1 ? '✓' : '✗'}] • [1→12: {raidData.ascCheck.row2 ? '✓' : '✗'}] • [SSL fav 12: {raidData.ascCheck.endFav12 ? '✓' : '✗'}]</div>
                    <div>12th SSL ({raidData.c12Check.planet}): [12→8: {raidData.c12Check.row1 ? '✓' : '✗'}] • [1→12: {raidData.c12Check.row2 ? '✓' : '✗'}] • [SSL fav 12: {raidData.c12Check.endFav12 ? '✓' : '✗'}]</div>
                    <div>10th SSL ({raidData.c10SSL}) Govt Agency Gate (Star→12): <b>{raidData.c10Star12 ? 'YES' : 'No'}</b></div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Phase 2 Row 2: Kalamsa Ch. 11 Service-Matter Tables */}
          <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
            <h3 className="font-extrabold text-sm">Service-Matter Outcome Tables (Kalamsa Ch. 11 — Transfers A/B/C, Suspension, Reinstatement, Retirements &amp; Job Change)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {serviceRows.map((s) => (
                <div key={s.id} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${subCardCls}`}>
                  <div>
                    <div className="font-bold">{s.name}</div>
                    <div className={`text-[10px] ${mutedCls}`}>{s.rule} • C{s.cusp} SSL: <b>{s.cuspSSL}</b></div>
                  </div>
                  <StatusBadge status={s.status} dark={darkMode} />
                </div>
              ))}
            </div>
          </div>

          {/* Classic 6 Domain Groups */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {domainGroups.map((grp) => (
              <div key={grp.title} className={`rounded-2xl border p-4 space-y-2 ${cardCls}`}>
                <h3 className="font-extrabold text-sm">{grp.title}</h3>
                {grp.items.map(({ ev, priSSL, status }) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onFindDates && onFindDates(ev.id)}
                    title="Click to time this event"
                    className={`w-full p-2 rounded-xl border text-left flex items-center justify-between hover:border-indigo-500 transition ${subCardCls}`}
                  >
                    <span>{ev.name} (C{ev.primary} SSL: <b>{priSSL}</b>)</span>
                    <StatusBadge status={status} dark={darkMode} />
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
