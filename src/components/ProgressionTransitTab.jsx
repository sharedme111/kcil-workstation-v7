import React, { useMemo, useState } from 'react';
import { DEFAULT_DASHA_YEAR_DAYS, KTAS_DASHA_YEAR_DAYS, PLANET_ORDER, toSignDMS } from '../ephemeris/constants.js';
import { APPENDIX_B_EVENTS } from '../data/appendixB.js';

import { evalPlanetStrict } from '../engine/promise.js';
import { evaluateMarkeshCriteria } from '../engine/dasha.js';
import { buildMacroEraMap, castProgressedChart } from '../engine/progression.js';
import { evaluateTransitDay } from '../engine/transit.js';
import { isValidDateStr, isValidTimeStr, normalizeDateInput, normalizeTimeInput } from '../engine/uxHelpers.js';
import { EventPicker, GuideBanner, InfoTip, StatusBadge, getThemeTokens } from './ui.jsx';

export default function ProgressionTransitTab({
  chart, kc, birth, todayStr, ayanMode, dashaYearDays,
  selectedEventId, setSelectedEventId, selectedEvent, progSub, setProgSub,
  targetDate, setTargetDate, targetTime, setTargetTime,
  targetEventLoc = null, setTargetEventLoc = null,
  guideMode, onOpenLearn, darkMode,
}) {
  const { cardCls, subCardCls, inputCls, btnSoftCls } = getThemeTokens(darkMode);
  const dateValid = isValidDateStr(targetDate);
  const safeDate = dateValid ? targetDate : normalizeDateInput(todayStr, '2026-01-01');
  const timeValid = isValidTimeStr(targetTime);
  const safeTime = timeValid ? targetTime : normalizeTimeInput(targetTime, '12:00:00');

  // v7.9 BUG-09 Fix: Default Progression Year to 365.25d (True Astrology v4.3 parity: <1" error on YTH Ch. 5-6 charts!)
  const [progYearDays, setProgYearDays] = useState(KTAS_DASHA_YEAR_DAYS);
  const progData = useMemo(
    () => castProgressedChart(chart, birth, safeDate, safeTime, selectedEvent.primary, progYearDays, targetEventLoc),
    [chart, birth, safeDate, safeTime, selectedEvent.primary, progYearDays, targetEventLoc]
  );

  const macroEras = useMemo(() => buildMacroEraMap(chart, 80, 10, kc), [chart, kc]);

  const trData = useMemo(
    () => evaluateTransitDay(chart, kc, birth, safeDate, safeTime, selectedEvent, { ayanMode, dashaYearDays, eventLoc: targetEventLoc }),
    [chart, kc, birth, safeDate, safeTime, selectedEvent, ayanMode, dashaYearDays, targetEventLoc]
  );

  const deathEvent = useMemo(
    () => APPENDIX_B_EVENTS.find((e) => e.id === 'h8_unnatural_death') || selectedEvent,
    [selectedEvent]
  );

  const markeshRows = useMemo(
    () => [trData.da.MD, trData.da.AD, trData.da.PD].map((p) => evaluateMarkeshCriteria(chart, kc, p, deathEvent)),
    [chart, kc, trData.da, deathEvent]
  );

  return (
    <div className="space-y-4 text-xs">
      {guideMode && <GuideBanner darkMode={darkMode} cardKey={`progressed:${progSub}`} onOpenLearn={onOpenLearn} />}

      <div className={`rounded-2xl border p-3.5 space-y-2.5 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-1.5 font-bold">
            <button type="button" onClick={() => setProgSub('progressed')} className={`px-3 py-1.5 rounded-xl border ${progSub === 'progressed' ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}>Full Progressed Chart &amp; Era</button>
            <button type="button" onClick={() => setProgSub('transit')} className={`px-3 py-1.5 rounded-xl border ${progSub === 'transit' ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}>L11 Transit, Markesh &amp; Zero Longevity</button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {setSelectedEventId && (
              <div className="min-w-[220px] max-w-[280px]">
                <EventPicker value={selectedEventId} onChange={setSelectedEventId} darkMode={darkMode} compact />
              </div>
            )}
            <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={`px-2.5 py-1.5 rounded-lg border ${inputCls}`} />
            <input
              value={targetTime}
              onChange={(e) => setTargetTime(e.target.value)}
              onBlur={() => { if (isValidTimeStr(targetTime)) setTargetTime(normalizeTimeInput(targetTime)); }}
              title={timeValid ? 'Target local time (HH:MM:SS)' : 'Invalid time — use HH:MM:SS'}
              className={`w-24 px-2.5 py-1.5 rounded-lg border font-mono ${timeValid ? inputCls : 'border-rose-500 bg-rose-500/10 text-rose-600'}`}
            />
            {todayStr && (
              <button type="button" onClick={() => { setTargetDate(todayStr); setTargetTime('12:00:00'); if (setTargetEventLoc) setTargetEventLoc(null); }} className={`px-2.5 py-1.5 rounded-lg border font-bold ${btnSoftCls}`}>
                Today
              </button>
            )}
          </div>
        </div>
        {(birth.events || []).length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="opacity-70 font-bold">Stored Life Events:</span>
            {birth.events.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => {
                  if (setSelectedEventId) setSelectedEventId(ev.eventId);
                  setTargetDate(ev.date);
                  setTargetTime(ev.time || '12:00:00');
                  if (setTargetEventLoc) setTargetEventLoc(ev.eventLoc || null);
                }}
                className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-300 font-semibold hover:bg-amber-500/20"
              >
                {ev.label} ({ev.date})
              </button>
            ))}
          </div>
        )}
      </div>

      {progSub === 'progressed' ? (
        <div className="space-y-4">
          {progData.invalidPreBirth && (
            <div className="rounded-xl border border-amber-500/60 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-200">
              <b>Pre-Birth Target Date Warning:</b> Selected date ({targetDate}) is earlier than birth ({birth.dob}); progression is clamped at Age 0.00 yrs (natal chart).
            </div>
          )}
          <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-extrabold text-sm">Full Recast Progressed Chart (Age {progData.ageYears.toFixed(2)} yrs)</h3>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={progYearDays}
                  onChange={(e) => setProgYearDays(Number(e.target.value))}
                  title="365.25d reproduces True Astrology v4.3 (YTH Ch. 5-6) progressed longitudes within <1 arcsecond"
                  className={`px-2 py-1 rounded-lg border text-[11px] font-bold ${inputCls}`}
                >
                  <option value={DEFAULT_DASHA_YEAR_DAYS}>Prog Year: 365.2422 d (Book Dasha)</option>
                  <option value={KTAS_DASHA_YEAR_DAYS}>Prog Year: 365.25 d (True Astrology v4.3 Parity)</option>
                </select>
                <span className="font-mono font-bold text-indigo-500">
                  Prog Asc: {toSignDMS(progData.progAsc.deg)} ({progData.progAsc.rl}-{progData.progAsc.stl}-{progData.progAsc.sl}-{progData.progAsc.ssl})
                </span>
              </div>
            </div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <b>Independent Progressed Primary Cusp (H{selectedEvent.primary}):</b> {toSignDMS(progData.indepPrimary.deg)} ({progData.indepPrimary.rl}-{progData.indepPrimary.stl}-{progData.indepPrimary.sl}-<b>{progData.indepPrimary.ssl}</b>)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-[11px] border-collapse">
                <thead>
                  <tr className={`border-b ${darkMode ? 'border-slate-700' : 'border-slate-200'}`}>
                    <th className="py-1.5">Prog Planet</th><th>Sign &amp; DMS</th><th>Prog Bhava</th><th>RL-StL-SL-SSL</th><th>Prog Verdict ({selectedEvent.name})</th>
                  </tr>
                </thead>
                <tbody>
                  {PLANET_ORDER.map((p) => {
                    const pp = progData.chart.planets[p];
                    const ev = evalPlanetStrict(progData.chart, progData.kc, p, selectedEvent);
                    return (
                      <tr key={p} className={`border-b ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                        <td className="py-1 font-bold">{p}</td>
                        <td>{toSignDMS(pp.deg)}</td>
                        <td>H{pp.bhava}</td>
                        <td>{pp.rl}-{pp.stl}-{pp.sl}-<b>{pp.ssl}</b></td>
                        <td><StatusBadge status={ev.status} dark={darkMode} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className={`rounded-2xl border p-4 space-y-2 ${cardCls}`}>
            <h3 className="font-extrabold text-sm">Macro Era Map (0–80 Years Ascendant Progression)</h3>
            <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5 font-mono text-[11px]">
              {macroEras.map((e) => (
                <div key={e.age} className={`p-2 rounded-xl border ${subCardCls}`}>
                  <div className="font-bold">Age {e.age}</div>
                  <div>{e.sign} ({e.rl})</div>
                  <div className="text-indigo-500">{e.stl}-{e.sl}-{e.ssl}</div>
                  {e.deathEraWarning && <div className="text-[10px] font-bold text-rose-500">8+12 Era</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className={`p-3 rounded-2xl border flex items-center justify-between ${cardCls}`}>
              <span><b>ETr Moon StL ({trData.tr.planets.Mo.stl}) ↔ Pri SSL ({trData.priSSL})</b></span>
              <StatusBadge status={trData.moLock ? 'PASS' : 'FAIL'} dark={darkMode} />
            </div>
            <div className={`p-3 rounded-2xl border flex items-center justify-between ${cardCls}`}>
              <span><b>ETr Sun SL ({trData.tr.planets.Su.sl}) ↔ Pri SSL ({trData.priSSL})</b></span>
              <StatusBadge status={trData.suLock ? 'PASS' : 'FAIL'} dark={darkMode} />
            </div>
            <div className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${cardCls}`}>
              {selectedEvent.isDeath ? (
                <>
                  <span>
                    <b>
                      Zero Longevity (App.A + YTH Ch.5:
                      {' '}Mo4:{trData.zeroLonDetails?.moonMatch ? `✓(${trData.zeroLonDetails?.moonRule4Type})` : '✗'}
                      {' '}Asc:{trData.zeroLonDetails?.ascMatch ? '✓' : '✗'}
                      {' '}D8:{trData.zeroLonDetails?.death8thMatch ? '✓' : '✗'}
                      {' '}Per:{trData.zeroLonDetails?.periodLordsMatch ? '✓' : '✗'}
                      {' '}SD/PrD:{trData.zeroLonDetails?.sdPrdMatch ? '✓' : '✗'}
                      {' '}SaRL:{trData.zeroLonDetails?.saturnSignOk ? '✓' : '✗'}
                      {' '}Mk:{trData.zeroLonDetails?.markeshOk ? '✓' : '✗'}
                      {' '}AscSSL:{trData.zeroLonDetails?.ascCommitsDeath ? '✓' : '✗'})
                    </b>
                  </span>
                  <StatusBadge status={trData.zeroLonDetails?.fullTriggered ? 'DENIED' : (trData.zeroLonDetails?.moonMatch ? 'OBSTRUCTED' : 'CLEAR')} dark={darkMode} />
                </>
              ) : (
                <>
                  <span><b>Zero Longevity</b> (Death-Time Only — N/A for non-death queries)</span>
                  <StatusBadge status="NEUTRAL" dark={darkMode} />
                </>
              )}
            </div>
            <div className={`p-3 rounded-2xl border flex items-center justify-between ${cardCls}`}>
              <span><b>Nadi SSL-Arc ({trData.nadi.sameSslArcHits?.length || 0} exact) • {trData.excP} Excite</b></span>
              <StatusBadge status={trData.nadi.hasSameSslArc || trData.excitationPass ? 'PASS' : 'FAIL'} dark={darkMode} />
            </div>
          </div>

          <div className={`rounded-2xl border p-4 overflow-x-auto ${cardCls}`}>
            <h3 className="font-extrabold text-sm mb-2">Lesson 11 Strict Transit AND-Cascade (Active Dasha Lords + Ju/Sa/Su/Mo)</h3>
            <table className="w-full text-left font-mono text-[11px] border-collapse">
              <thead>
                <tr className={`border-b ${darkMode ? 'border-slate-700' : 'border-slate-200'}`}>
                  <th className="py-1.5">Planet</th><th>Transit Pos</th><th><InfoTip label="RL Gate" tip="Sign Lord Gatekeeper — MUST pass first (Lesson 11)" /></th><th><InfoTip label="StL" tip="Transit Star Lord must qualify" /></th><th><InfoTip label="SL" tip="Transit Sub Lord must qualify" /></th><th><InfoTip label="SSL" tip="Transit Sub-Sub Lord must qualify" /></th><th><InfoTip label="L11 Cascade" tip="Strict AND-cascade: PASS only when Sign AND Star AND Sub AND SSL all qualify" /></th>
                </tr>
              </thead>
              <tbody>
                {trData.trRows.map((r) => (
                  <tr key={r.pCode} className={`border-b ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                    <td className="py-1 font-bold">{r.pCode}</td>
                    <td>{toSignDMS(r.tp.deg)}</td>
                    <td>{r.tp.rl} {r.rlPass ? '✓' : '✗'}</td>
                    <td>{r.tp.stl} {r.stlPass ? '✓' : '✗'}</td>
                    <td>{r.tp.sl} {r.slPass ? '✓' : '✗'}</td>
                    <td>{r.tp.ssl} {r.sslPass ? '✓' : '✗'}</td>
                    <td><StatusBadge status={r.gatePass ? 'PASS' : 'FAIL'} dark={darkMode} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className={`rounded-2xl border p-4 space-y-2 ${cardCls}`}>
            <h3 className="font-extrabold text-sm">Markesh 4-Criteria Check (Active MD/AD/PD for {targetDate})</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {markeshRows.map((m, idx) => (
                <div key={`${m.planet}-${idx}`} className={`p-3 rounded-xl border space-y-1 ${subCardCls}`}>
                  <div className="flex justify-between font-bold"><span>Lord: {m.planet}</span><StatusBadge status={m.qualified ? 'PASS' : 'FAIL'} dark={darkMode} /></div>
                  <div>1/8/Bad Co-Ruler: {m.isCoRulerOrOccupant ? '✓' : '✗'} • ↔8th SSL: {m.relatesTo8thSSL ? '✓' : '✗'} • Maraka: {m.hasMaraka ? '✓' : '✗'} • All-3: {m.allIdentitiesPass ? '✓' : '✗'}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
