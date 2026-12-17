import React from 'react';
import { PLANET_NAMES } from '../ephemeris/constants.js';
import { castChart } from '../ephemeris/cusps.js';
import { parseDateTimeUTC } from '../ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../data/appendixB.js';
import { translatePromise } from '../data/guidance.js';
import { computeDashaAt } from '../engine/dasha.js';
import { evalPlanetStrict } from '../engine/promise.js';
import { evalTransitPlanetL11 } from '../engine/transit.js';
import { GuideBanner, InfoTip, StatusBadge, getThemeTokens } from './ui.jsx';

export default function TimingTab({
  chart, kc, birth, ayanMode, dashaYearDays,
  timingSub, setTimingSub,
  selectedEventId, setSelectedEventId, selectedEvent, natalPromise,
  finderStart, setFinderStart, finderEnd, setFinderEnd,
  finderWindows, activeWin, stage4Data, finderDayRows, finderLagnaRows, finderScanMeta, onRunStage5And6,
  targetDate, setTargetDate, targetTime, setTargetTime,
  blindEventIds, setBlindEventIds,
  guideMode, onOpenLearn, darkMode,
}) {
  const { cardCls, subCardCls, inputCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);

  return (
    <div className="space-y-4">
      {guideMode && <GuideBanner darkMode={darkMode} cardKey={`timing:${timingSub}`} onOpenLearn={onOpenLearn} />}

      <div className="flex flex-wrap gap-1.5 text-xs font-bold">
        {[['finder', '6-Stage Exact Date & Time Finder'], ['dasha', '5-Level Dasha Explorer'], ['blind', 'Blind Chart Elimination']].map(([id, lbl]) => (
          <button key={id} type="button" onClick={() => setTimingSub(id)} className={`px-3 py-1.5 rounded-xl border ${timingSub === id ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}>
            {lbl}
          </button>
        ))}
      </div>

      {timingSub === 'finder' && (
        <div className="space-y-4 text-xs">
          <div className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end ${cardCls}`}>
            <label className="md:col-span-5 space-y-1">
              <span className={`font-bold ${mutedCls}`}>Full 115 Appendix B Queries (Key to Learn + Kalamsa)</span>
              <select value={selectedEventId} onChange={(e) => setSelectedEventId(e.target.value)} className={`w-full px-3 py-2 rounded-xl border font-semibold ${inputCls}`}>
                {APPENDIX_B_EVENTS.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    H{ev.house} — {ev.name} [Pri:{ev.primary} | Sup:{ev.supporting.join(',')} | Freq:{ev.freq.toUpperCase()}]
                  </option>
                ))}
              </select>
            </label>
            <label className="md:col-span-2 space-y-1">
              <span className={`font-bold ${mutedCls}`}>Start Date</span>
              <input type="date" value={finderStart} onChange={(e) => setFinderStart(e.target.value)} className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`} />
            </label>
            <label className="md:col-span-2 space-y-1">
              <span className={`font-bold ${mutedCls}`}>End Date</span>
              <input type="date" value={finderEnd} onChange={(e) => setFinderEnd(e.target.value)} className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`} />
            </label>
            <div className="md:col-span-3">
              <button type="button" onClick={() => onRunStage5And6(activeWin)} disabled={!activeWin} className="w-full px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold">
                Run Stages 5 &amp; 6 on Selected
              </button>
            </div>
          </div>

          <div className={`rounded-2xl border p-4 space-y-2 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-extrabold text-sm">Stage 1 — Natal Promise Gate (D1 PS-Gating, D2 Essential SSL, D3 Linkage Denial, G1 3-Branch Nodes)</h3>
              <StatusBadge status={natalPromise.overall} dark={darkMode} />
            </div>
            <p className={mutedCls}>{translatePromise(natalPromise.overall, selectedEvent.name)}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div className={`p-3 rounded-xl border ${subCardCls}`}>
                <div className="flex justify-between font-bold"><span>Ascendant SSL ({natalPromise.ascSSL})</span><StatusBadge status={natalPromise.ascEval.status} dark={darkMode} /></div>
                <div className={`mt-1 ${mutedCls}`}>Inv: [{kc.analysis[natalPromise.ascSSL].inv.join(',')}] • Com: [{kc.analysis[natalPromise.ascSSL].com.join(',')}] • End: [{kc.analysis[natalPromise.ascSSL].end.join(',')}]</div>
              </div>
              <div className={`p-3 rounded-xl border ${subCardCls}`}>
                <div className="flex justify-between font-bold"><span>Primary Cusp H{selectedEvent.primary} SSL ({natalPromise.priSSL})</span><StatusBadge status={natalPromise.priEval.status} dark={darkMode} /></div>
                <div className={`mt-1 ${mutedCls}`}>Inv: [{kc.analysis[natalPromise.priSSL].inv.join(',')}] • Com: [{kc.analysis[natalPromise.priSSL].com.join(',')}] • End: [{kc.analysis[natalPromise.priSSL].end.join(',')}]</div>
              </div>
            </div>
            {natalPromise.bracketedEval?.length > 0 && (
              <div className={`p-2.5 rounded-xl border flex flex-wrap items-center gap-2 ${subCardCls}`}>
                <b>D7 Bracketed Cusps:</b>
                {natalPromise.bracketedEval.map((b) => (
                  <span key={b.cusp} className="inline-flex items-center gap-1">H{b.cusp} (SSL {b.ssl}): <StatusBadge status={b.status} dark={darkMode} /></span>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-6 rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
              <h3 className="font-extrabold text-sm">Stage 3 — Sequential Dasha Windows (Rule 10 + D9 Repetition)</h3>
              <div className="max-h-72 overflow-y-auto space-y-1.5">
                {finderWindows.length === 0 ? (
                  <div className={`p-4 rounded-xl border text-center ${subCardCls}`}>No qualifying MD–AD–PD windows in this date range.</div>
                ) : finderWindows.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onRunStage5And6(w)}
                    className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition ${activeWin?.id === w.id ? 'border-indigo-500 bg-indigo-500/10' : subCardCls}`}
                  >
                    <div className="font-mono font-bold">{w.startStr} → {w.endStr}</div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold">{w.md}-{w.ad}-{w.pd}</span>
                      <StatusBadge status={w.pStatus} dark={darkMode} />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className={`lg:col-span-6 rounded-2xl border p-4 space-y-3 ${cardCls}`}>
              <h3 className="font-extrabold text-sm">Stage 4, 5 &amp; 6 — Progressed Lock (G3), L11 Transit (D5/G2) &amp; 24h Lagna</h3>
              {stage4Data && (
                <div className={`p-3 rounded-xl border space-y-1.5 ${subCardCls}`}>
                  <div className="font-bold">Stage 4 Full Progressed Chart ({stage4Data.midDate}) — {stage4Data.locked ? 'LOCKED (All Progressed Checks Agree)' : 'PARTIAL (Some Progressed Checks Missing)'}</div>
                  <div className="flex flex-wrap gap-2">
                    <span>Prog Asc: <StatusBadge status={stage4Data.ascNatalPass ? 'PASS' : 'FAIL'} dark={darkMode} /></span>
                    <span>Prog MD: <StatusBadge status={stage4Data.mdProg.status} dark={darkMode} /></span>
                    <span>Prog AD: <StatusBadge status={stage4Data.adProg.status} dark={darkMode} /></span>
                    <span>Prog PD: <StatusBadge status={stage4Data.pdProg.status} dark={darkMode} /></span>
                    <span>Indep H{selectedEvent.primary}: <StatusBadge status={stage4Data.indepPriPass ? 'PASS' : 'FAIL'} dark={darkMode} /></span>
                  </div>
                </div>
              )}

              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                <div className="font-bold">Stage 5 — Qualifying Transit Days (4×/Day Intraday L11 Cascade{finderScanMeta ? ` • ${finderScanMeta.scannedDays}/${finderScanMeta.totalWindowDays}d` : ""})</div>
                {finderDayRows.length === 0 ? (
                  <div className={`p-2.5 rounded-xl border ${subCardCls}`}>Select a Stage 3 window and click Run Stages 5 &amp; 6.</div>
                ) : finderDayRows.map((d) => (
                  <div key={d.date} className={`p-2 rounded-lg border font-mono text-[11px] flex justify-between ${subCardCls}`}>
                    <span><b>{d.date}{d.hitTime ? ` ${d.hitTime}` : ''}</b> | {d.tier || (d.exc4 ? '4/4' : '3/4')} ({d.excP}) | SD:{d.sd} PrD:{d.prd}</span>
                    <span>Mo:{d.moStL} SuSL:{d.suSL}</span>
                  </div>
                ))}
              </div>

              {finderLagnaRows.length > 0 && (
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  <div className="font-bold">Stage 6 — 24-Hr Daily Lagna &amp; Prana Clock-Time Slots</div>
                  <div className="flex flex-wrap gap-1.5">
                    {finderLagnaRows.map((l, idx) => (
                      <span key={idx} className={`px-2 py-1 rounded-lg border font-mono text-[11px] ${subCardCls}`}>
                        {l.time.slice(0, 5)} ({l.ascSign.slice(0, 3)} SSL:{l.ssl} PrD:{l.prana})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {timingSub === 'dasha' && (
        <div className={`rounded-2xl border p-4 space-y-3 text-xs ${cardCls}`}>
          <div className="flex flex-wrap items-center gap-3">
            <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={`px-3 py-1.5 rounded-xl border ${inputCls}`} />
            <input value={targetTime} onChange={(e) => setTargetTime(e.target.value)} className={`w-28 px-3 py-1.5 rounded-xl border font-mono ${inputCls}`} />
            <span className={mutedCls}>Dasha Year: <b>{dashaYearDays} days</b></span>
          </div>
          {(() => {
            const { utcMs } = parseDateTimeUTC(targetDate, targetTime, birth.tzName, birth.tzOverride);
            const d = computeDashaAt(chart.utcMs, chart.planets.Mo.deg, utcMs, dashaYearDays);
            const levels = [
              ['Mahadasha (MD)', d.MD, d.mdRange, d.MD === d.AD],
              ['Bhukti (AD)', d.AD, d.adRange, d.MD === d.AD || d.AD === d.PD],
              ['Antara (PD)', d.PD, d.pdRange, d.AD === d.PD],
              ['Sookshma (SD)', d.SD, d.sdRange, false],
              ['Prana (PrD)', d.PrD, d.prRange, false],
            ];
            return (
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                {levels.map(([lbl, lord, rng, rep]) => {
                  const ev = evalPlanetStrict(chart, kc, lord, selectedEvent, { requireAllRelevant: rep });
                  return (
                    <div key={lbl} className={`p-3 rounded-xl border space-y-1.5 ${subCardCls}`}>
                      <div className={`font-bold ${mutedCls}`}>{lbl}</div>
                      <div className="text-base font-extrabold">{PLANET_NAMES[lord]} ({lord})</div>
                      <StatusBadge status={ev.status} dark={darkMode} />
                      <div className="font-mono text-[10px] opacity-75">
                        {new Date(rng[0]).toISOString().slice(0, 10)} → {new Date(rng[1]).toISOString().slice(0, 10)}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {timingSub === 'blind' && (
        <div className={`rounded-2xl border p-4 space-y-3 text-xs ${cardCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-extrabold text-sm">Multiple-Option Blind Chart Elimination (Key to Learn L15)</h3>
            <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={`px-3 py-1.5 rounded-xl border ${inputCls}`} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {blindEventIds.map((eid, idx) => {
              const ev = APPENDIX_B_EVENTS.find((e) => e.id === eid) || APPENDIX_B_EVENTS[0];
              const pri = evalPlanetStrict(chart, kc, chart.cusps[ev.primary - 1].ssl, ev, { isPrimaryCuspSSL: true });
              const { utcMs } = parseDateTimeUTC(targetDate, '12:00:00', birth.tzName, birth.tzOverride);
              const da = computeDashaAt(chart.utcMs, chart.planets.Mo.deg, utcMs, dashaYearDays);
              const adE = evalPlanetStrict(chart, kc, da.AD, ev);
              const pdE = evalPlanetStrict(chart, kc, da.PD, ev);
              const tr = castChart({ ...birth, dob: targetDate, tob: '12:00:00' }, { ayanMode, rotateHouse: 1 });
              const trE = evalTransitPlanetL11(chart, kc, tr, ev.inauspicious ? 'Sa' : 'Ju', ev);
              const winner = pri.pass && adE.pass && pdE.pass && trE.gate3;
              return (
                <div key={idx} className={`p-3 rounded-xl border space-y-2 ${winner ? 'border-emerald-500 bg-emerald-500/10' : subCardCls}`}>
                  <select
                    value={eid}
                    onChange={(e) => setBlindEventIds((arr) => arr.map((x, i) => (i === idx ? e.target.value : x)))}
                    className={`w-full px-2.5 py-1.5 rounded-lg border font-bold ${inputCls}`}
                  >
                    {APPENDIX_B_EVENTS.map((o) => <option key={o.id} value={o.id}>H{o.house}: {o.name}</option>)}
                  </select>
                  <div className="flex flex-wrap gap-2">
                    <span>Promise: <StatusBadge status={pri.status} dark={darkMode} /></span>
                    <span>AD ({da.AD}): <StatusBadge status={adE.status} dark={darkMode} /></span>
                    <span>PD ({da.PD}): <StatusBadge status={pdE.status} dark={darkMode} /></span>
                    <span>L11 Tr: <StatusBadge status={trE.gate3 ? 'PASS' : 'FAIL'} dark={darkMode} /></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
