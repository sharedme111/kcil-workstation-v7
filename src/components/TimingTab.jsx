import React from 'react';
import { ArrowUpRight, Calendar, Clock, Loader2 } from 'lucide-react';
import { PLANET_NAMES } from '../ephemeris/constants.js';
import { castChart } from '../ephemeris/cusps.js';
import { buildEventCastBirth, parseDateTimeUTC } from '../ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../data/appendixB.js';
import { translatePromise } from '../data/guidance.js';
import { computeDashaAt, evaluateDashaTriplet } from '../engine/dasha.js';
import { evalPlanetStrict } from '../engine/promise.js';
import { evalTransitPlanetL11 } from '../engine/transit.js';
import { getDateRangePreset, getEventWindowRange, isValidDateStr, isValidTimeStr, normalizeDateInput, normalizeTimeInput } from '../engine/uxHelpers.js';
import { ChainInspector, EventPicker, GuideBanner, StatusBadge, getThemeTokens } from './ui.jsx';

export default function TimingTab({
  chart, kc, birth, btrIntegrity, todayStr, ayanMode, dashaYearDays,
  timingSub, setTimingSub,
  selectedEventId, setSelectedEventId, selectedEvent, natalPromise,
  finderStart, setFinderStart, finderEnd, setFinderEnd,
  stage2Eras = [], finderWindows, activeWin, stage4Data, finderDayRows, finderSelectedDay, finderLagnaRows, finderScanMeta,
  isScanningTiming = false,
  onRunStage5And6, onSelectStage5Day, onInspectDate,
  targetDate, setTargetDate, targetTime, setTargetTime,
  blindEventIds, setBlindEventIds,
  guideMode, onOpenLearn, darkMode,
}) {
  const { cardCls, subCardCls, inputCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);
  const targetDateValid = isValidDateStr(targetDate);
  const safeTargetDate = targetDateValid ? targetDate : normalizeDateInput(todayStr, '2026-01-01');
  const targetTimeValid = isValidTimeStr(targetTime);
  const safeTargetTime = targetTimeValid ? targetTime : normalizeTimeInput(targetTime, '12:00:00');

  const applyRangePreset = (yrs) => {
    const { start, end } = getDateRangePreset(todayStr, yrs);
    setFinderStart(start);
    setFinderEnd(end);
  };

  return (
    <div className="space-y-4">
      {guideMode && <GuideBanner darkMode={darkMode} cardKey={`timing:${timingSub}`} onOpenLearn={onOpenLearn} />}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <div className="flex flex-wrap gap-1.5">
          {[['finder', '6-Stage Exact Date & Time Finder'], ['dasha', '5-Level Dasha Explorer'], ['blind', 'Blind Chart Elimination']].map(([id, lbl]) => (
            <button key={id} type="button" onClick={() => setTimingSub(id)} className={`px-3 py-1.5 rounded-xl border ${timingSub === id ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}>
              {lbl}
            </button>
          ))}
        </div>

        {(birth.events || []).length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className={mutedCls}>Life Events:</span>
            {birth.events.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => {
                  setSelectedEventId(ev.eventId);
                  const { start, end } = getEventWindowRange(ev.date, 1);
                  setFinderStart(start);
                  setFinderEnd(end);
                  setTargetDate(ev.date);
                }}
                className="px-2 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-300 font-semibold hover:bg-amber-500/20 transition"
              >
                {ev.label} ({ev.date})
              </button>
            ))}
          </div>
        )}
      </div>

      {timingSub === 'finder' && (
        <div className="space-y-4 text-xs">
          <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-5 space-y-1">
                <span className={`block font-bold ${mutedCls}`}>Target Life Event (Search 125 Audited Topics)</span>
                <EventPicker value={selectedEventId} onChange={setSelectedEventId} darkMode={darkMode} />
              </div>
              <label className="md:col-span-2 space-y-1">
                <span className={`font-bold ${mutedCls}`}>Start Date</span>
                <input type="date" value={finderStart} onChange={(e) => setFinderStart(e.target.value)} className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`} />
              </label>
              <label className="md:col-span-2 space-y-1">
                <span className={`font-bold ${mutedCls}`}>End Date</span>
                <input type="date" value={finderEnd} onChange={(e) => setFinderEnd(e.target.value)} className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`} />
              </label>
              <div className="md:col-span-3">
                <button
                  type="button"
                  onClick={() => onRunStage5And6(activeWin)}
                  disabled={!activeWin || isScanningTiming}
                  className="w-full px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold inline-flex items-center justify-center gap-1.5"
                >
                  {isScanningTiming && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {isScanningTiming ? 'Scanning Transits...' : 'Run Stages 5 & 6'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className={`inline-flex items-center gap-1 font-bold ${mutedCls}`}><Calendar className="w-3 h-3" /> Quick Range:</span>
              {[1, 3, 5, 10].map((yrs) => (
                <button key={yrs} type="button" onClick={() => applyRangePreset(yrs)} className={`px-2 py-0.5 rounded-lg border font-semibold ${btnSoftCls}`}>
                  Next {yrs} Yr{yrs > 1 ? 's' : ''}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-7 rounded-2xl border p-4 space-y-2 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm">Stage 1 — Natal Promise &amp; Strength Assessment</h3>
                <div className="flex items-center gap-1.5">
                  {natalPromise.strength && (
                    <span title="Interpretive Summary Overlay (positive vs. adverse house-count summary on top of S.P. Khullar's strict linkage verdict)" className={`px-2 py-0.5 rounded-md font-mono font-bold text-[11px] cursor-help ${
                      natalPromise.strength.score >= 75 ? 'bg-emerald-500/15 text-emerald-600' :
                      natalPromise.strength.score >= 55 ? 'bg-indigo-500/15 text-indigo-600' :
                      natalPromise.strength.score >= 35 ? 'bg-amber-500/15 text-amber-600' :
                      'bg-rose-500/15 text-rose-600'
                    }`}>
                      Summary: {natalPromise.strength.score}% • {natalPromise.strength.label}
                    </span>
                  )}
                  <StatusBadge status={natalPromise.overall} dark={darkMode} />
                </div>
              </div>
              <p className={mutedCls}>{natalPromise.strength?.summary || translatePromise(natalPromise.overall, selectedEvent.name)}</p>
              {natalPromise.subLordCheck && (btrIntegrity?.score < 4 || !natalPromise.subLordCheck.agreesWithSSL) && (
                <div className={`p-2 rounded-xl border text-[11px] ${
                  btrIntegrity?.score < 4
                    ? 'border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-200'
                    : subCardCls
                }`}>
                  <b>Sub-Lord Stability Check (Kalamsa Ch. 14 p. 308):</b> Asc SL (<b>{natalPromise.subLordCheck.ascSL}</b>: {natalPromise.subLordCheck.ascSubStatus}) &amp; H{selectedEvent.primary} SL (<b>{natalPromise.subLordCheck.priSL}</b>: {natalPromise.subLordCheck.priSubStatus}) → <b>{natalPromise.subLordCheck.subOverall}</b>
                  {btrIntegrity?.score < 4 && (
                    <span className="block text-[10px] mt-0.5">Birth time is not yet rectified to the exact second (BTR {btrIntegrity.score}/5) — verify Sub Lord alongside Sub-Sub Lord until rectified.</span>
                  )}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <ChainInspector
                  label="Ascendant SSL"
                  planet={natalPromise.ascSSL}
                  evalResult={natalPromise.ascEval}
                  chart={chart}
                  kc={kc}
                  virtualList={natalPromise.ascVirtual}
                  darkMode={darkMode}
                />
                <ChainInspector
                  label={`House ${selectedEvent.primary} SSL`}
                  planet={natalPromise.priSSL}
                  evalResult={natalPromise.priEval}
                  chart={chart}
                  kc={kc}
                  virtualList={natalPromise.priVirtual}
                  darkMode={darkMode}
                />
              </div>
              {natalPromise.bracketedEval?.length > 0 && (
                <div className={`p-2 rounded-xl border flex flex-wrap items-center gap-2 text-[11px] ${subCardCls}`}>
                  <b>Supporting Bracketed Cusps:</b>
                  {natalPromise.bracketedEval.map((b) => (
                    <span key={b.cusp} className="inline-flex items-center gap-1">H{b.cusp} ({b.ssl}): <StatusBadge status={b.status} dark={darkMode} /></span>
                  ))}
                </div>
              )}
            </div>

            <div className={`lg:col-span-5 rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm">Stage 2 — Macro Progressed Era</h3>
                <span className={`text-[11px] ${mutedCls}`}>{finderStart.slice(0, 4)}–{finderEnd.slice(0, 4)}</span>
              </div>
              <p className={`text-[11px] ${mutedCls}`}>
                Checks whether the Progressed Ascendant’s Sign Lord supports <b>{selectedEvent.name}</b> during your selected years.
              </p>
              <div className="space-y-1.5">
                {stage2Eras.length === 0 ? (
                  <div className={`p-2.5 rounded-xl border ${subCardCls}`}>Select a valid date range after birth to evaluate Progressed Eras.</div>
                ) : stage2Eras.map((era, idx) => (
                  <div key={`${era.signIdx}-${idx}`} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${era.pass ? 'border-emerald-500/40 bg-emerald-500/5' : subCardCls}`}>
                    <div>
                      <div className="font-bold">{era.sign} Era (Sign Lord: {era.rl})</div>
                      <div className={`text-[10px] font-mono ${mutedCls}`}>{era.startYear}–{era.endYear} • Age {era.startAge}–{era.endAge}y • StL:{era.stl} SSL:{era.ssl}</div>
                    </div>
                    <StatusBadge status={era.status} dark={darkMode} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-6 rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm">Stage 3 — Qualifying Dasha Windows ({finderWindows.length})</h3>
                <span className={`text-[11px] ${mutedCls}`}>Click any window to scan days</span>
              </div>
              <div className="max-h-80 overflow-y-auto space-y-1.5">
                {finderWindows.length === 0 ? (
                  <div className={`p-4 rounded-xl border text-center space-y-2 ${subCardCls}`}>
                    <div>No qualifying MD–AD–PD windows found in {finderStart} → {finderEnd}.</div>
                    <button type="button" onClick={() => applyRangePreset(5)} className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold">
                      Expand to Next 5 Years
                    </button>
                  </div>
                ) : finderWindows.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    disabled={isScanningTiming}
                    onClick={() => onRunStage5And6(w)}
                    className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition disabled:opacity-60 ${activeWin?.id === w.id ? 'border-indigo-500 bg-indigo-500/10' : subCardCls}`}
                  >
                    <div>
                      <div className="font-mono font-bold">{w.startStr} → {w.endStr}</div>
                      {w.jointHouses && (
                        <div className={`text-[10px] font-mono ${mutedCls}`}>
                          Joint Houses: [{w.jointHouses.join(',')}] ({w.coveragePct}%) • {w.confidence || 'GOOD'}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold">{w.md}-{w.ad}-{w.pd}</span>
                      <StatusBadge status={w.pStatus} dark={darkMode} />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className={`lg:col-span-6 rounded-2xl border p-4 space-y-3 ${cardCls}`}>
              <h3 className="font-extrabold text-sm">Stages 4, 5 &amp; 6 — Progressed Lock, Transit Days &amp; Clock Times</h3>
              {stage4Data && (
                <div className={`p-3 rounded-xl border space-y-1.5 ${subCardCls}`}>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-bold">Stage 4 — Recast Progressed Chart ({stage4Data.midDate}) • {stage4Data.locked ? 'LOCKED' : 'PARTIAL'}</span>
                    {onInspectDate && (
                      <button type="button" onClick={() => onInspectDate(stage4Data.midDate, '12:00:00', 'progressed')} className="text-[11px] text-indigo-500 font-bold inline-flex items-center gap-0.5 hover:underline">
                        Open Chart <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span>Prog Asc: <StatusBadge status={stage4Data.ascNatalPass ? 'PASS' : 'FAIL'} dark={darkMode} /></span>
                    <span>Prog MD: <StatusBadge status={stage4Data.mdProg.status} dark={darkMode} /></span>
                    <span>Prog AD: <StatusBadge status={stage4Data.adProg.status} dark={darkMode} /></span>
                    <span>Prog PD: <StatusBadge status={stage4Data.pdProg.status} dark={darkMode} /></span>
                    <span>Indep H{selectedEvent.primary}: <StatusBadge status={stage4Data.indepPriPass ? 'PASS' : 'FAIL'} dark={darkMode} /></span>
                  </div>
                </div>
              )}

              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">
                    Stage 5 — Qualifying Transit Days ({finderDayRows.length}{finderScanMeta ? ` • ${finderScanMeta.scannedDays}/${finderScanMeta.totalWindowDays}d` : ''})
                  </span>
                  {finderDayRows.length > 0 && <span className={`text-[10px] ${mutedCls}`}>Click any day for Stage 6 times</span>}
                </div>
                {isScanningTiming ? (
                  <div className={`p-4 rounded-xl border flex items-center justify-center gap-2 font-semibold ${subCardCls}`}>
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-500" /> Scanning 4 daily transit checkpoints across window...
                  </div>
                ) : finderDayRows.length === 0 ? (
                  <div className={`p-2.5 rounded-xl border ${subCardCls}`}>
                    {finderScanMeta
                      ? `Scanned ${finderScanMeta.scannedDays} day(s): no day passed strict transit + Sun/Moon locks in this window. Try another Stage 3 window.`
                      : 'Click any Stage 3 window on the left to scan exact transit days & 24-hr clock times.'}
                  </div>
                ) : finderDayRows.map((d) => {
                  const isSel = finderSelectedDay === d.date;
                  return (
                    <div
                      key={d.date}
                      className={`p-2 rounded-lg border font-mono text-[11px] flex items-center justify-between gap-2 transition ${isSel ? 'border-indigo-500 bg-indigo-500/10' : subCardCls}`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectStage5Day && onSelectStage5Day(d.date)}
                        className="text-left flex-1 flex flex-wrap items-center justify-between gap-1"
                      >
                        <span><b>{d.date}{d.hitTime ? ` ${d.hitTime}` : ''}</b> • {d.tier === 'STRICT_4/4' ? 'Strict 4/4' : d.tier === 'CASCADE_3/4' ? 'Cascade 3/4' : 'Luminary'} ({d.excP}) • SD:{d.sd} PrD:{d.prd}</span>
                        <span className={mutedCls}>Mo:{d.moStL} Su:{d.suSL}</span>
                      </button>
                      {onInspectDate && (
                        <button
                          type="button"
                          onClick={() => onInspectDate(d.date, `${d.hitTime || '12:00'}:00`, 'transit')}
                          aria-label={`Inspect transit table for ${d.date}`}
                          title="Inspect full transit table & progressed chart for this day"
                          className="shrink-0 p-1 rounded hover:bg-indigo-500/20 text-indigo-500"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {finderLagnaRows.length > 0 && !isScanningTiming && (
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  <div className="font-bold flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-indigo-500" />
                    Stage 6 — 24-Hr Lagna &amp; Prana Clock Slots on {finderSelectedDay || finderLagnaRows[0]?.date} ({finderLagnaRows.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {finderLagnaRows.map((l, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onInspectDate && onInspectDate(l.date, l.time, 'transit')}
                        title="Click to inspect full Transit & Event Ascendant at this exact clock time"
                        className={`px-2 py-1 rounded-lg border font-mono text-[11px] hover:border-indigo-500 transition ${l.exactMatch ? 'border-emerald-500/50 bg-emerald-500/10' : subCardCls}`}
                      >
                        {l.time.slice(0, 5)} ({l.ascSign.slice(0, 3)} SSL:{l.ssl} PrD:{l.prana})
                      </button>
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
          <div className="flex flex-wrap items-center gap-2.5">
            <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={`px-3 py-1.5 rounded-xl border ${inputCls}`} />
            <input
              value={targetTime}
              onChange={(e) => setTargetTime(e.target.value)}
              onBlur={() => { if (isValidTimeStr(targetTime)) setTargetTime(normalizeTimeInput(targetTime)); }}
              className={`w-28 px-3 py-1.5 rounded-xl border font-mono ${targetTimeValid ? inputCls : 'border-rose-500 bg-rose-500/10 text-rose-600'}`}
            />
            <button type="button" onClick={() => { setTargetDate(todayStr); setTargetTime('12:00:00'); }} className={`px-2.5 py-1.5 rounded-xl border font-bold ${btnSoftCls}`}>
              Today
            </button>
            <div className="min-w-[220px] flex-1">
              <EventPicker value={selectedEventId} onChange={setSelectedEventId} darkMode={darkMode} compact />
            </div>
            {!targetTimeValid && <span className="text-[11px] font-bold text-rose-500">Invalid time — use HH:MM:SS</span>}
          </div>
          {(() => {
            const evBirth = buildEventCastBirth(birth, safeTargetDate, safeTargetTime);
            const { utcMs } = parseDateTimeUTC(evBirth.dob, evBirth.tob, evBirth.tzName, evBirth.tzOverride, Number(evBirth.lon));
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
                  const ev = evalPlanetStrict(chart, kc, lord, selectedEvent, { requireAllRelevant: rep, strictDashaEssential: true });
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
            <div className="flex items-center gap-2">
              <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={`px-3 py-1.5 rounded-xl border ${inputCls}`} />
              <button type="button" onClick={() => setTargetDate(todayStr)} className={`px-2.5 py-1.5 rounded-xl border font-bold ${btnSoftCls}`}>Today</button>
            </div>
          </div>
          {(() => {
            // v7.9.1 V-04 Fix: Hoist single DST/LMT-safe transit cast outside .map() and use shared evaluateDashaTriplet
            const blindBirth = buildEventCastBirth(birth, safeTargetDate, '12:00:00');
            const { utcMs } = parseDateTimeUTC(blindBirth.dob, blindBirth.tob, blindBirth.tzName, blindBirth.tzOverride, Number(blindBirth.lon));
            const da = computeDashaAt(chart.utcMs, chart.planets.Mo.deg, utcMs, dashaYearDays);
            const tr = castChart(blindBirth, { ayanMode, rotateHouse: 1 });
            return (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {blindEventIds.map((eid, idx) => {
                  const ev = APPENDIX_B_EVENTS.find((e) => e.id === eid) || APPENDIX_B_EVENTS[0];
                  const pri = evalPlanetStrict(chart, kc, chart.cusps[ev.primary - 1].ssl, ev, { isPrimaryCuspSSL: true });
                  const tri = evaluateDashaTriplet(chart, kc, da.MD, da.AD, da.PD, ev);
                  const trE = evalTransitPlanetL11(chart, kc, tr, ev.inauspicious ? 'Sa' : 'Ju', ev);
                  const winner = pri.pass && tri.seqPass && trE.gate3;
                  return (
                    <div key={idx} className={`p-3 rounded-xl border space-y-2 ${winner ? 'border-emerald-500 bg-emerald-500/10' : subCardCls}`}>
                      <EventPicker
                        value={eid}
                        onChange={(nextId) => setBlindEventIds((arr) => arr.map((x, i) => (i === idx ? nextId : x)))}
                        darkMode={darkMode}
                        compact
                      />
                      <div className="flex flex-wrap gap-2">
                        <span>Promise: <StatusBadge status={pri.status} dark={darkMode} /></span>
                        <span>AD ({da.AD}): <StatusBadge status={tri.aStatus} dark={darkMode} /></span>
                        <span>PD ({da.PD}): <StatusBadge status={tri.pStatus} dark={darkMode} /></span>
                        <span>L11 Tr: <StatusBadge status={trE.gate3 ? 'PASS' : 'FAIL'} dark={darkMode} /></span>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
