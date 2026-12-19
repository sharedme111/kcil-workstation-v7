import React, { useMemo, useState } from 'react';
import {
  AlertTriangle, ArrowUpRight, Calendar, ChevronDown, ChevronUp, Clock, Compass,
  Layers, Loader2, MapPin, ShieldAlert, Sparkles, Sun, Users,
} from 'lucide-react';
import { CITY_PRESETS, PLANET_NAMES } from '../ephemeris/constants.js';
import { castChart } from '../ephemeris/cusps.js';
import { buildEventCastBirth, formatDateInTimezone, parseDateTimeUTC } from '../ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../data/appendixB.js';
import { translatePromise } from '../data/guidance.js';
import { computeDashaAt, evalSubPeriodLord, evaluateDashaTriplet } from '../engine/dasha.js';
import { evaluateNatalPromise } from '../engine/promise.js';
import { evalTransitPlanetL11 } from '../engine/transit.js';
import {
  buildPlainTimingSummary, formatCheckpointLabel, formatFriendlyDate, formatFriendlyDateRange,
  formatFriendlyTime12h, formatPlanetChain, getDateRangePreset, getEventWindowRange,
  isDaytimeClockSlot, isValidDateStr, isValidTimeStr, normalizeDateInput, normalizeTimeInput,
} from '../engine/uxHelpers.js';
import { ChainInspector, EventPicker, GuideBanner, StatusBadge, getThemeTokens } from './ui.jsx';

const RELATIVE_PERSPECTIVES = [
  { house: 1, simple: 'Myself', pro: 'Self (H1)' },
  { house: 9, simple: 'My Father', pro: 'Father (H9)' },
  { house: 4, simple: 'My Mother', pro: 'Mother (H4)' },
  { house: 7, simple: 'My Spouse / Partner', pro: 'Spouse (H7)' },
  { house: 5, simple: 'My 1st Child', pro: '1st Child (H5)' },
  { house: 3, simple: 'My Younger Sibling', pro: 'Younger Sib (H3)' },
  { house: 11, simple: 'My Elder Sibling', pro: 'Elder Sib (H11)' },
];

export default function TimingTab({
  chart, kc, birth, btrIntegrity, todayStr, ayanMode, dashaYearDays,
  simpleMode = false,
  rotateHouse = 1, setRotateHouse,
  timingSub, setTimingSub,
  selectedEventId, setSelectedEventId, selectedEvent, natalPromise,
  finderStart, setFinderStart, finderEnd, setFinderEnd,
  stage2Eras = [], finderRankResult, finderWindows, activeWin, stage4Data,
  finderDayRows, finderSelectedDay, finderLagnaRows, finderSookshmaRows = [], finderScanMeta,
  timingEventLoc, setTimingEventLoc,
  useLiveRPsInTiming = false, setUseLiveRPsInTiming, liveRP,
  lagnaStepMin = 2, setLagnaStepMin,
  isScanningTiming = false,
  onRunStage5And6, onSelectStage5Day, onInspectDate,
  targetDate, setTargetDate, targetTime, setTargetTime,
  blindEventIds, setBlindEventIds,
  guideMode, onOpenLearn, darkMode,
}) {
  const { cardCls, subCardCls, inputCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);
  const [sortByRank, setSortByRank] = useState(true);
  const [overrideDenialGate, setOverrideDenialGate] = useState(false);
  const [showTechBreakdown, setShowTechBreakdown] = useState(false);
  const [daytimeOnly, setDaytimeOnly] = useState(true);

  const targetDateValid = isValidDateStr(targetDate);
  const safeTargetDate = targetDateValid ? targetDate : normalizeDateInput(todayStr, '2026-01-01');
  const targetTimeValid = isValidTimeStr(targetTime);
  const safeTargetTime = targetTimeValid ? targetTime : normalizeTimeInput(targetTime, '12:00:00');

  const isDeniedNatally = natalPromise.overall === 'DENIED';
  const showTimingWindows = !isDeniedNatally || overrideDenialGate;

  const displayedWindows = sortByRank
    ? (finderRankResult?.windows || finderWindows || [])
    : (finderRankResult?.chronological || finderWindows || []);
  const topWindows = finderRankResult?.topWindows || displayedWindows.slice(0, 3);

  const plainSummary = useMemo(
    () => buildPlainTimingSummary({
      selectedEvent,
      natalPromise,
      topWindows,
      finderDayRows,
      finderLagnaRows,
      finderSelectedDay,
      btrIntegrity,
    }),
    [selectedEvent, natalPromise, topWindows, finderDayRows, finderLagnaRows, finderSelectedDay, btrIntegrity]
  );

  const visibleLagnaRows = useMemo(() => {
    if (!daytimeOnly) return finderLagnaRows;
    const filtered = finderLagnaRows.filter((l) => isDaytimeClockSlot(l.startTime || l.time));
    return filtered.length > 0 ? filtered : finderLagnaRows;
  }, [finderLagnaRows, daytimeOnly]);

  const applyRangePreset = (yrs) => {
    const { start, end } = getDateRangePreset(todayStr, yrs);
    setFinderStart(start);
    setFinderEnd(end);
  };

  const tierPillCls = (tier) => {
    if (tier === 'PEAK') return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/40';
    if (tier === 'STRONG') return 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/40';
    if (tier === 'GOOD') return 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/40';
    return 'bg-slate-500/10 text-slate-500 border-slate-400/30';
  };

  const tierPlain = (tier) => {
    if (tier === 'PEAK') return 'Top Match';
    if (tier === 'STRONG') return 'Strong Match';
    if (tier === 'GOOD') return 'Good Match';
    return 'Moderate';
  };

  return (
    <div className="space-y-4">
      {guideMode && !simpleMode && <GuideBanner darkMode={darkMode} cardKey={`timing:${timingSub}`} onOpenLearn={onOpenLearn} />}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <div className="flex flex-wrap gap-1.5">
          {(simpleMode
            ? [['finder', 'Find Event Dates & Times'], ['dasha', 'Check Any Specific Date']]
            : [['finder', '6-Stage Exact Date & Time Finder'], ['dasha', '5-Level Dasha Explorer'], ['blind', 'Blind Chart Elimination']]
          ).map(([id, lbl]) => (
            <button key={id} type="button" onClick={() => setTimingSub(id)} className={`px-3 py-1.5 rounded-xl border ${timingSub === id ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}>
              {lbl}
            </button>
          ))}
        </div>

        {(birth.events || []).length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className={mutedCls}>Saved Milestones:</span>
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
                  if (ev.time) setTargetTime(ev.time);
                  if (ev.eventLoc && setTimingEventLoc) setTimingEventLoc(ev.eventLoc);
                }}
                className="px-2 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-300 font-semibold hover:bg-amber-500/20 transition"
              >
                {ev.label} ({simpleMode ? formatFriendlyDate(ev.date) : ev.date})
              </button>
            ))}
          </div>
        )}
      </div>

      {timingSub === 'finder' && (
        <div className="space-y-4 text-xs">
          {/* CONTROLS CARD */}
          <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-5 space-y-1">
                <span className={`block font-bold ${mutedCls}`}>
                  {simpleMode ? 'What Event Are You Asking About?' : 'Target Life Event (Search 133 Audited Topics)'}
                </span>
                <EventPicker
                  value={selectedEventId}
                  onChange={(id) => { setSelectedEventId(id); setOverrideDenialGate(false); }}
                  simpleMode={simpleMode}
                  darkMode={darkMode}
                />
              </div>
              <label className="md:col-span-2 space-y-1">
                <span className={`font-bold ${mutedCls}`}>From Date</span>
                <input type="date" value={finderStart} onChange={(e) => setFinderStart(e.target.value)} className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`} />
              </label>
              <label className="md:col-span-2 space-y-1">
                <span className={`font-bold ${mutedCls}`}>To Date</span>
                <input type="date" value={finderEnd} onChange={(e) => setFinderEnd(e.target.value)} className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`} />
              </label>
              <div className="md:col-span-3">
                <button
                  type="button"
                  onClick={() => onRunStage5And6(activeWin)}
                  disabled={!activeWin || !showTimingWindows || isScanningTiming}
                  className="w-full px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold inline-flex items-center justify-center gap-1.5"
                >
                  {isScanningTiming && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {isScanningTiming
                    ? 'Finding Exact Days...'
                    : simpleMode
                      ? 'Find Exact Days & Hours'
                      : 'Run Stages 5 & 6'}
                </button>
              </div>
            </div>

            {/* Quick Range + Relative Perspective + Event City + Optional Live RPs */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-500/15 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`inline-flex items-center gap-1 font-bold ${mutedCls}`}><Calendar className="w-3 h-3" /> Quick Range:</span>
                {[1, 3, 5, 10].map((yrs) => (
                  <button key={yrs} type="button" onClick={() => applyRangePreset(yrs)} className={`px-2 py-0.5 rounded-lg border font-semibold ${btnSoftCls}`}>
                    Next {yrs}Y
                  </button>
                ))}
              </div>

              {setRotateHouse && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`inline-flex items-center gap-1 font-bold ${mutedCls}`}>
                    <Users className="w-3 h-3 text-indigo-500" /> {simpleMode ? 'For Whom:' : 'Perspective:'}
                  </span>
                  <select
                    aria-label="Relative Perspective House Rotation"
                    value={rotateHouse}
                    onChange={(e) => setRotateHouse(Number(e.target.value))}
                    className={`px-2 py-1 rounded-lg border font-semibold ${rotateHouse !== 1 ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300' : inputCls}`}
                  >
                    {RELATIVE_PERSPECTIVES.map((rp) => (
                      <option key={rp.house} value={rp.house}>{simpleMode ? rp.simple : rp.pro}</option>
                    ))}
                  </select>
                </div>
              )}

              {setTimingEventLoc && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`inline-flex items-center gap-1 font-bold ${mutedCls}`}><MapPin className="w-3 h-3 text-indigo-500" /> Event City:</span>
                  <select
                    aria-label="Event Location for Transit & Lagna"
                    value={timingEventLoc?.place || '__BIRTH__'}
                    onChange={(e) => {
                      if (e.target.value === '__BIRTH__') {
                        setTimingEventLoc(null);
                        return;
                      }
                      const preset = CITY_PRESETS.find((c) => c.name === e.target.value);
                      if (preset) {
                        setTimingEventLoc({ place: preset.name, lat: preset.lat, lon: preset.lon, tzName: preset.tzName, tzOverride: '' });
                      }
                    }}
                    className={`px-2 py-1 rounded-lg border font-semibold max-w-[200px] ${timingEventLoc ? 'border-indigo-500 bg-indigo-500/10' : inputCls}`}
                  >
                    <option value="__BIRTH__">Same as Birth ({birth.place})</option>
                    {CITY_PRESETS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
              )}

              {!simpleMode && setUseLiveRPsInTiming && (
                <button
                  type="button"
                  onClick={() => setUseLiveRPsInTiming((v) => !v)}
                  title="Weight Stage 3, 5, and 6 results with current Lesson 14 Live Ruling Planets"
                  className={`px-2.5 py-1 rounded-lg border font-bold inline-flex items-center gap-1 transition ${useLiveRPsInTiming ? 'bg-emerald-600 text-white border-emerald-600' : btnSoftCls}`}
                >
                  <Compass className="w-3 h-3" /> Live RPs (L14): {useLiveRPsInTiming ? 'ON' : 'OFF'}
                </button>
              )}
            </div>

            {!simpleMode && useLiveRPsInTiming && liveRP && (
              <div className={`px-3 py-1.5 rounded-xl border text-[11px] font-mono flex flex-wrap items-center justify-between gap-2 ${subCardCls}`}>
                <span><b>Active Live RPs ({liveRP.place}, {liveRP.tStr}):</b> Asc [{(liveRP.rpAscRanked || []).join(', ')}] • Moon [{(liveRP.rpMoonRanked || []).join(', ')}]</span>
                <span className={mutedCls}>Indirect: {(liveRP.indirectQualified || []).map((x) => x.planet).join(', ') || 'None'}</span>
              </div>
            )}
          </div>

          {/* v8.1 PLAIN-ENGLISH TIMING ANSWER SUMMARY BOX (Always Visible at Top!) */}
          <div className={`rounded-2xl border p-4 space-y-3 ${
            plainSummary.denied
              ? 'border-rose-500/50 bg-rose-500/10'
              : darkMode
                ? 'bg-gradient-to-br from-indigo-950/50 via-slate-900 to-slate-900 border-indigo-700/60'
                : 'bg-gradient-to-br from-indigo-50/80 via-white to-white border-indigo-200'
          }`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="text-[11px] font-extrabold uppercase tracking-wide text-indigo-600 dark:text-indigo-300">
                  Plain-English Answer Summary
                </div>
                <h3 className="text-sm sm:text-base font-extrabold">{plainSummary.verdictHeadline}</h3>
              </div>
              <StatusBadge status={natalPromise.overall} plainOnly={simpleMode} dark={darkMode} />
            </div>

            {!plainSummary.denied && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <div className={`p-3 rounded-xl border space-y-1 ${cardCls}`}>
                  <div className={`text-[10px] font-bold uppercase ${mutedCls}`}>1. Best Broad Period</div>
                  {plainSummary.bestPeriodText ? (
                    <>
                      <div className="font-extrabold text-sm text-indigo-600 dark:text-indigo-300">{plainSummary.bestPeriodText}</div>
                      <div className={`text-[11px] ${mutedCls}`}>
                        {plainSummary.bestPeriodScore}% {tierPlain(plainSummary.bestPeriodTier)} • {plainSummary.bestPeriodPlanets}
                      </div>
                    </>
                  ) : (
                    <div className={`text-[11px] ${mutedCls}`}>No strong period in {formatFriendlyDateRange(finderStart, finderEnd)}. Try clicking "+5Y" above.</div>
                  )}
                </div>

                <div className={`p-3 rounded-xl border space-y-1 ${cardCls}`}>
                  <div className={`text-[10px] font-bold uppercase ${mutedCls}`}>2. Best Specific Days</div>
                  {plainSummary.topDays.length > 0 ? (
                    <>
                      <div className="font-extrabold text-sm text-emerald-600 dark:text-emerald-400">
                        {plainSummary.topDays.map((d) => d.label).join(' • ')}
                      </div>
                      <div className={`text-[11px] ${mutedCls}`}>
                        Click any day below to inspect exact clock windows.
                      </div>
                    </>
                  ) : (
                    <div className="space-y-1.5">
                      <div className={`text-[11px] ${mutedCls}`}>Not scanned yet for this period.</div>
                      {activeWin && (
                        <button
                          type="button"
                          disabled={isScanningTiming}
                          onClick={() => onRunStage5And6(activeWin)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px]"
                        >
                          {isScanningTiming ? 'Scanning...' : 'Scan Exact Days Now →'}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className={`p-3 rounded-xl border space-y-1 ${cardCls}`}>
                  <div className={`text-[10px] font-bold uppercase ${mutedCls}`}>
                    3. Best Daytime Hours {plainSummary.selectedDayLabel ? `(${plainSummary.selectedDayLabel})` : ''}
                  </div>
                  {plainSummary.bestHours.length > 0 ? (
                    <>
                      <div className="font-extrabold text-sm text-indigo-600 dark:text-indigo-300">
                        {plainSummary.bestHours.map((h) => h.label).join(' • ')}
                      </div>
                      <div className={`text-[11px] ${mutedCls}`}>
                        Local time at {timingEventLoc?.place || birth.place}
                      </div>
                    </>
                  ) : (
                    <div className={`text-[11px] ${mutedCls}`}>
                      Scan days first to see hour-by-hour clock windows.
                    </div>
                  )}
                </div>
              </div>
            )}

            {plainSummary.caution && (
              <div className="p-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200 text-[11px] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                <span>{plainSummary.caution}</span>
              </div>
            )}

            {simpleMode && (
              <div className="pt-1 flex items-center justify-between flex-wrap gap-2">
                <span className={`text-[11px] ${mutedCls}`}>
                  {natalPromise.strength?.summary || translatePromise(natalPromise.overall, selectedEvent.name)}
                </span>
                <button
                  type="button"
                  onClick={() => setShowTechBreakdown((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 ${btnSoftCls}`}
                >
                  {showTechBreakdown ? 'Hide Astrology Breakdown' : 'Show Detailed Astrology Breakdown'}
                  {showTechBreakdown ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>
            )}
          </div>

          {/* STAGE 1 + STAGE 2 (Always shown in Pro Mode; collapsible in Simple Mode) */}
          {(!simpleMode || showTechBreakdown) && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className={`lg:col-span-7 rounded-2xl border p-4 space-y-2 ${cardCls}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-extrabold text-sm">
                    Stage 1 — Natal Promise &amp; Strength Assessment {rotateHouse !== 1 && <span className="text-amber-500">(Rotated to H{rotateHouse})</span>}
                  </h3>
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
                  <h3 className="font-extrabold text-sm">Stage 2 — Macro Progressed Era (365.25d)</h3>
                  <span className={`text-[11px] ${mutedCls}`}>{finderStart.slice(0, 4)}–{finderEnd.slice(0, 4)}</span>
                </div>
                <p className={`text-[11px] ${mutedCls}`}>
                  Checks whether the Progressed Ascendant’s Sign Lord (or SSL) supports <b>{selectedEvent.name}</b> during your selected years.
                </p>
                <div className="space-y-1.5">
                  {stage2Eras.length === 0 ? (
                    <div className={`p-2.5 rounded-xl border ${subCardCls}`}>Select a valid date range after birth to evaluate Progressed Eras.</div>
                  ) : stage2Eras.map((era, idx) => (
                    <div key={`${era.signIdx}-${idx}`} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${era.pass ? 'border-emerald-500/40 bg-emerald-500/5' : subCardCls}`}>
                      <div>
                        <div className="font-bold">{era.sign} Era (Sign Lord: {formatPlanetChain([era.rl])})</div>
                        <div className={`text-[10px] font-mono ${mutedCls}`} title={era.snapshotDate ? `StL/SSL snapshot at ${era.snapshotDate} (Sign Lord governs full era)` : undefined}>{era.startYear}–{era.endYear} • Age {era.startAge}–{era.endAge}y • Entry StL:{era.stl} SSL:{era.ssl}</div>
                      </div>
                      <StatusBadge status={era.status} plainOnly={simpleMode} dark={darkMode} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STAGE 1 DENIAL GATE BANNER */}
          {isDeniedNatally && (
            <div className="rounded-2xl border border-rose-500/50 bg-rose-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <div className="font-extrabold text-sm text-rose-600 dark:text-rose-300">
                    {simpleMode
                      ? 'Not Promised in This Chart — Dates Are Hidden'
                      : 'Stage 1 Natal Denial Gate — Timing Suppressed (Key to Learn L8 / Kalamsa Ch. 14)'}
                  </div>
                  <p className="text-[11px] text-rose-700/90 dark:text-rose-200/90">
                    {simpleMode
                      ? 'When a birth chart blocks an event, timing windows are hidden so you do not get false hope. Double-check your birth time if you believe this should be a Yes.'
                      : 'S.P. Khullar’s fundamental rule: an event that is DENIED natally will not manifest even during supportive Dashas or Transits. Verify your birth time first before timing.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOverrideDenialGate((v) => !v)}
                className="px-3 py-1.5 rounded-xl border border-rose-500/60 bg-white/80 dark:bg-slate-900/70 text-rose-600 dark:text-rose-300 font-bold text-[11px]"
              >
                {overrideDenialGate ? 'Hide Dates Again' : 'View Dates Anyway'}
              </button>
            </div>
          )}

          {/* TOP 3 MULTI-CLOCK BOUNDED WINDOWS SPOTLIGHT */}
          {showTimingWindows && topWindows.length > 0 && (
            <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-500" />
                  {simpleMode
                    ? `Top ${topWindows.length} Most Likely Date Periods (Click Any Period to Scan Exact Days)`
                    : `Top ${topWindows.length} Multi-Clock Bounded Windows (${finderRankResult?.totalQualifying ?? displayedWindows.length} Qualifying Found)`}
                </h3>
                {!simpleMode && (
                  <span className={`text-[11px] ${mutedCls}`}>
                    Ranked by Stage 2 Era + Stage 3 Dasha + Stage 4 Progressed Lock + Stage 5 Transit{useLiveRPsInTiming ? ' + Live RPs' : ''}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {topWindows.map((w, idx) => (
                  <button
                    key={w.id}
                    type="button"
                    disabled={isScanningTiming}
                    onClick={() => onRunStage5And6(w)}
                    className={`p-3 rounded-xl border text-left space-y-1.5 transition hover:border-indigo-500 ${activeWin?.id === w.id ? 'border-indigo-500 bg-indigo-500/10' : subCardCls}`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-extrabold text-xs">
                        #{idx + 1} • {simpleMode ? formatPlanetChain([w.md, w.ad, w.pd]) : `${w.md}-${w.ad}-${w.pd}`}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md border font-mono font-bold text-[10px] ${tierPillCls(w.convergenceTier)}`}>
                        {w.convergenceScore}% {simpleMode ? tierPlain(w.convergenceTier) : w.convergenceTier}
                      </span>
                    </div>
                    <div className="font-bold text-[12px]">
                      {simpleMode ? formatFriendlyDateRange(w.startStr, w.endStr) : `${w.startStr} → ${w.endStr}`}
                    </div>
                    {simpleMode ? (
                      <div className={`text-[10.5px] ${mutedCls}`}>
                        {w.progLocked ? 'All major timing clocks aligned ✓' : 'Strong planetary window — click to see best days'}
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1 text-[10px] font-mono">
                        <span className={`px-1.5 py-0.5 rounded ${w.eraPass ? 'bg-emerald-500/15 text-emerald-600' : 'bg-slate-500/10 opacity-70'}`}>Era:{w.eraPass ? '✓' : '·'}</span>
                        <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-600">Dasha:{w.coveragePct}%</span>
                        <span className={`px-1.5 py-0.5 rounded ${w.progLocked ? 'bg-emerald-500/15 text-emerald-600 font-bold' : 'bg-amber-500/10 text-amber-600'}`}>Prog:{w.progLocked ? 'LOCK' : `${w.breakdown?.progPts || 0}/30`}</span>
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-600">Tr:{w.transitPulse}/15</span>
                        {useLiveRPsInTiming && <span className={`px-1.5 py-0.5 rounded ${w.rpConfirmed ? 'bg-emerald-500/15 text-emerald-600 font-bold' : 'bg-slate-500/10'}`}>RP:{w.rpMatchCount}/3</span>}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STAGES 3, 4, 5 & 6 */}
          {showTimingWindows && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className={`lg:col-span-5 rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-extrabold text-sm">
                    {simpleMode
                      ? `All Qualifying Date Periods (${displayedWindows.length})`
                      : `Stage 3 — Qualifying Dasha Windows (${displayedWindows.length}${finderRankResult?.truncated ? ` / ${finderRankResult.totalQualifying}` : ''})`}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSortByRank((v) => !v)}
                    className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${btnSoftCls}`}
                  >
                    Sort: {sortByRank ? 'Best Match' : 'Date Order'}
                  </button>
                </div>
                <div className="max-h-96 overflow-y-auto space-y-1.5">
                  {displayedWindows.length === 0 ? (
                    <div className={`p-4 rounded-xl border text-center space-y-2 ${subCardCls}`}>
                      <div>No matching periods found in {formatFriendlyDateRange(finderStart, finderEnd)}.</div>
                      <button type="button" onClick={() => applyRangePreset(5)} className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold">
                        Expand to Next 5 Years
                      </button>
                    </div>
                  ) : displayedWindows.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      disabled={isScanningTiming}
                      onClick={() => onRunStage5And6(w)}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition disabled:opacity-60 ${activeWin?.id === w.id ? 'border-indigo-500 bg-indigo-500/10' : subCardCls}`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold flex flex-wrap items-center gap-1.5">
                          <span className={simpleMode ? '' : 'font-mono'}>
                            {simpleMode ? formatFriendlyDateRange(w.startStr, w.endStr) : `${w.startStr} → ${w.endStr}`}
                          </span>
                          {w.convergenceScore !== undefined && (
                            <span className={`px-1.5 py-0.2 rounded border text-[9px] font-mono ${tierPillCls(w.convergenceTier)}`}>
                              {w.convergenceScore}%
                            </span>
                          )}
                          {w.progLocked && <span className="px-1.5 py-0.2 rounded bg-emerald-600 text-white text-[9px] font-sans">{simpleMode ? 'ALL CLOCKS ✓' : 'PROG LOCK'}</span>}
                          {!simpleMode && useLiveRPsInTiming && w.rpConfirmed && <span className="px-1.5 py-0.2 rounded bg-sky-600 text-white text-[9px] font-sans">RP ✓</span>}
                        </div>
                        {simpleMode ? (
                          <div className={`text-[10.5px] ${mutedCls}`}>{formatPlanetChain([w.md, w.ad, w.pd])}</div>
                        ) : w.jointHouses && (
                          <div className={`text-[10px] font-mono ${mutedCls}`}>
                            Houses: [{w.jointHouses.join(',')}] ({w.coveragePct}%) • {w.mStatus}/{w.aStatus}/{w.pStatus}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!simpleMode && <span className="font-bold">{w.md}-{w.ad}-{w.pd}</span>}
                        <StatusBadge status={w.pStatus} plainOnly={simpleMode} dark={darkMode} />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className={`lg:col-span-7 rounded-2xl border p-4 space-y-3 ${cardCls}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-extrabold text-sm">
                    {simpleMode
                      ? 'Exact Best Days & Clock Hours'
                      : 'Stages 4, 5 & 6 — Progressed Lock, Sookshma Days & Exact Clock Bands'}
                  </h3>
                  {timingEventLoc && <span className="text-[10px] font-mono text-indigo-500 font-bold">City: {timingEventLoc.place}</span>}
                </div>

                {(!simpleMode || showTechBreakdown) && stage4Data && (
                  <div className={`p-3 rounded-xl border space-y-1.5 ${subCardCls}`}>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-bold">Stage 4 — Recast Progressed Chart ({stage4Data.midDate}) • {stage4Data.locked ? 'LOCKED' : 'PARTIAL'}</span>
                      {onInspectDate && !simpleMode && (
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

                {/* SOOKSHMA (SD) DAY-BANDS STRIP + PLAIN LEGEND */}
                {finderSookshmaRows.length > 0 && !isScanningTiming && (
                  <div className={`p-2.5 rounded-xl border space-y-1.5 ${subCardCls}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold inline-flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-indigo-500" />
                        {simpleMode
                          ? 'Sub-Week Day Bands Inside This Period'
                          : `Sookshma (SD) Day-Bands inside ${activeWin?.md}-${activeWin?.ad}-${activeWin?.pd}`}
                      </span>
                      <span className={`text-[10px] ${mutedCls}`}>
                        <b className="text-emerald-600">Green</b> = Best days • <b>Grey</b> = Neutral • <span className="line-through text-rose-500">Crossed</span> = Unlikely
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[10px]">
                      {finderSookshmaRows.map((sd) => (
                        <span
                          key={sd.id}
                          title={`${formatPlanetChain([sd.sd])}: ${formatFriendlyDateRange(sd.startStr, sd.endStr)} (${sd.durationDays}d) -> ${sd.status}`}
                          className={`px-2 py-0.5 rounded-lg border ${simpleMode ? '' : 'font-mono'} ${
                            sd.pass
                              ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold'
                              : sd.denied
                                ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 line-through opacity-75'
                                : 'border-slate-400/30 opacity-60'
                          }`}
                        >
                          {simpleMode
                            ? `${formatPlanetChain([sd.sd])} (${sd.startStr.slice(5)} to ${sd.endStr.slice(5)})`
                            : `${sd.sd} (${sd.startStr.slice(5)}..${sd.endStr.slice(5)})`}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* STAGE 5 FULL-WINDOW RANKED DAYS */}
                <div className="space-y-1.5 max-h-52 overflow-y-auto">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">
                      {simpleMode
                        ? `Best Specific Days (${finderDayRows.length}${finderScanMeta ? ` of ${finderScanMeta.totalQualifyingDays ?? finderDayRows.length} matching days` : ''})`
                        : `Stage 5 — Top Ranked Transit Days (${finderDayRows.length}${finderScanMeta ? ` of ${finderScanMeta.totalQualifyingDays ?? finderDayRows.length} qualifying • ${finderScanMeta.scannedDays}/${finderScanMeta.totalWindowDays}d scanned` : ''})`}
                    </span>
                    {finderDayRows.length > 0 && <span className={`text-[10px] ${mutedCls}`}>Click any day to see clock hours</span>}
                  </div>
                  {isScanningTiming ? (
                    <div className={`p-4 rounded-xl border flex items-center justify-center gap-2 font-semibold ${subCardCls}`}>
                      <Loader2 className="w-4 h-4 animate-spin text-indigo-500" /> Scanning every day in this period...
                    </div>
                  ) : finderDayRows.length === 0 ? (
                    <div className={`p-2.5 rounded-xl border ${subCardCls}`}>
                      {finderScanMeta
                        ? `Checked ${finderScanMeta.scannedDays} day(s): no day passed all transit locks in this window. Try clicking another period on the left.`
                        : 'Click any Top Period on the left (or "Scan Exact Days Now") to find the clearest dates & clock hours.'}
                    </div>
                  ) : finderDayRows.map((d) => {
                    const isSel = finderSelectedDay === d.date;
                    return (
                      <div
                        key={d.date}
                        className={`p-2 rounded-lg border text-[11px] flex items-center justify-between gap-2 transition ${simpleMode ? '' : 'font-mono'} ${isSel ? 'border-indigo-500 bg-indigo-500/10' : subCardCls}`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectStage5Day && onSelectStage5Day(d.date)}
                          className="text-left flex-1 flex flex-wrap items-center justify-between gap-1"
                        >
                          {simpleMode ? (
                            <span className="flex flex-wrap items-center gap-1.5">
                              <b>{formatFriendlyDate(d.date)}</b>
                              <span className="px-1.5 py-0.2 rounded bg-indigo-500/15 text-indigo-600 font-bold text-[10px]">{d.dayScore}% Match</span>
                              <span className={mutedCls}>({formatCheckpointLabel(d.hitTime)} peak)</span>
                              {d.sdPass && <span className="text-emerald-600 font-bold text-[10px]">• Day ruler aligned ✓</span>}
                            </span>
                          ) : (
                            <>
                              <span className="flex flex-wrap items-center gap-1">
                                <b>{d.date}</b>
                                {d.hitTime && <span className={mutedCls} title="6-hour transit scan checkpoint (not an exact event time)">[{formatCheckpointLabel(d.hitTime)}]</span>}
                                {d.dayScore !== undefined && <span className="px-1 rounded bg-indigo-500/15 text-indigo-600 font-bold text-[10px]">{d.dayScore}%</span>}
                                <span>• {d.tier === 'STRICT_4/4' ? 'Strict 4/4' : d.tier === 'CASCADE_3/4' ? 'Cascade 3/4' : 'Luminary'} ({d.excP})</span>
                                <span className={d.sdPass ? 'text-emerald-600 font-bold' : mutedCls}>SD:{d.sd}{d.sdPass ? '✓' : ''}</span>
                                <span className={d.prdPass ? 'text-emerald-600 font-bold' : mutedCls}>PrD:{d.prd}{d.prdPass ? '✓' : ''}</span>
                                {d.nadiCount > 0 && <span className="px-1 rounded bg-amber-500/15 text-amber-600 text-[9px]">Nadi×{d.nadiCount}</span>}
                                {d.rpMatch && <span className="px-1 rounded bg-sky-500/15 text-sky-600 text-[9px]">RP✓</span>}
                              </span>
                              <span className={mutedCls}>Mo:{d.moStL} Su:{d.suSL}</span>
                            </>
                          )}
                        </button>
                        {onInspectDate && !simpleMode && (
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

                {/* STAGE 6 HIGH-PRECISION BOUNDED CLOCK WINDOWS */}
                {!isScanningTiming && (finderLagnaRows.length > 0 || finderSelectedDay) && (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-indigo-500" />
                        {simpleMode
                          ? `Best Clock Hours on ${formatFriendlyDate(finderSelectedDay || finderLagnaRows[0]?.date)} (${visibleLagnaRows.length})`
                          : `Stage 6 — Exact Event-Ascendant & Prana Clock Windows on ${finderSelectedDay || finderLagnaRows[0]?.date} (${visibleLagnaRows.length})`}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        <button
                          type="button"
                          onClick={() => setDaytimeOnly((v) => !v)}
                          className={`px-2 py-0.5 rounded border font-bold inline-flex items-center gap-1 ${daytimeOnly ? 'bg-amber-500/15 border-amber-500/50 text-amber-700 dark:text-amber-300' : btnSoftCls}`}
                        >
                          <Sun className="w-3 h-3" /> {daytimeOnly ? 'Daytime (7 AM–10 PM)' : 'All 24 Hours'}
                        </button>
                        {!simpleMode && setLagnaStepMin && (
                          <div className="flex items-center gap-1">
                            <span className={mutedCls}>Step:</span>
                            {[1, 2, 5, 15].map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => {
                                  setLagnaStepMin(m);
                                  if (finderSelectedDay && onSelectStage5Day) onSelectStage5Day(finderSelectedDay, m);
                                }}
                                className={`px-1.5 py-0.5 rounded border font-bold ${lagnaStepMin === m ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}
                              >
                                {m}m
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    {visibleLagnaRows.length === 0 ? (
                      <div className={`p-2 rounded-lg border text-[11px] ${subCardCls}`}>No clock slot matched on this day.</div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {visibleLagnaRows.map((l, idx) => {
                          const start12 = formatFriendlyTime12h(l.startTime || l.time);
                          const end12 = l.endTime && l.endTime !== (l.startTime || l.time) ? formatFriendlyTime12h(l.endTime) : null;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => !simpleMode && onInspectDate && onInspectDate(l.date, l.time, 'transit')}
                              title={`Score ${l.score || 0}% | Asc ${l.ascSign} SL:${l.sl} SSL:${l.ssl} | Prana ${formatPlanetChain([l.prana])} (${l.pranaPass ? 'PASS' : 'WEAK'})`}
                              className={`px-2.5 py-1 rounded-lg border text-[11px] hover:border-indigo-500 transition text-left ${simpleMode ? '' : 'font-mono'} ${l.exactMatch ? 'border-emerald-500/60 bg-emerald-500/10' : subCardCls}`}
                            >
                              {simpleMode ? (
                                <>
                                  <b>{end12 ? `${start12} – ${end12}` : start12}</b>
                                  <span className={`ml-1.5 text-[10px] ${mutedCls}`}>({l.score ?? 0}% match)</span>
                                </>
                              ) : (
                                <>
                                  <b>{(l.startTime || l.time).slice(0, 5)}{l.endTime && l.endTime !== l.startTime ? `–${l.endTime.slice(0, 5)}` : ''}</b>
                                  {' '}({l.ascSign.slice(0, 3)} {l.sl}/{l.ssl} • PrD:{l.prana}{l.pranaPass ? '✓' : ''} • {l.score ?? ''}%)
                                </>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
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
              <EventPicker value={selectedEventId} onChange={setSelectedEventId} simpleMode={simpleMode} darkMode={darkMode} compact />
            </div>
            {!targetTimeValid && <span className="text-[11px] font-bold text-rose-500">Invalid time — use HH:MM:SS</span>}
          </div>
          {(() => {
            const evBirth = buildEventCastBirth(birth, safeTargetDate, safeTargetTime, timingEventLoc);
            const { utcMs } = parseDateTimeUTC(evBirth.dob, evBirth.tob, evBirth.tzName, evBirth.tzOverride, Number(evBirth.lon));
            const d = computeDashaAt(chart.utcMs, chart.planets.Mo.deg, utcMs, dashaYearDays);
            const tri = evaluateDashaTriplet(chart, kc, d.MD, d.AD, d.PD, selectedEvent);
            const sdE = evalSubPeriodLord(chart, kc, d.SD, selectedEvent);
            const prE = evalSubPeriodLord(chart, kc, d.PrD, selectedEvent);
            const levels = [
              [simpleMode ? 'Major Chapter (Years)' : 'Mahadasha (MD)', d.MD, d.mdRange, tri.mStatus],
              [simpleMode ? 'Sub-Chapter (Months)' : 'Bhukti (AD)', d.AD, d.adRange, tri.aStatus],
              [simpleMode ? 'Focus Window (Weeks)' : 'Antara (PD)', d.PD, d.pdRange, tri.pStatus],
              [simpleMode ? 'Short Band (Days)' : 'Sookshma (SD)', d.SD, d.sdRange, sdE.status],
              [simpleMode ? 'Exact Slot (Hours)' : 'Prana (PrD)', d.PrD, d.prRange, prE.status],
            ];
            return (
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                {levels.map(([lbl, lord, rng, st]) => (
                  <div key={lbl} className={`p-3 rounded-xl border space-y-1.5 ${subCardCls}`}>
                    <div className={`font-bold ${mutedCls}`}>{lbl}</div>
                    <div className="text-base font-extrabold">{PLANET_NAMES[lord]} {!simpleMode && `(${lord})`}</div>
                    <StatusBadge status={st} plainOnly={simpleMode} dark={darkMode} />
                    <div className="font-mono text-[10px] opacity-75">
                      {(() => {
                        const sDob = formatDateInTimezone(new Date(rng[0]), birth.tzName || 'Asia/Kolkata', birth.tzOverride ?? '', Number(birth.lon) || 0).dob;
                        const eDob = formatDateInTimezone(new Date(rng[1]), birth.tzName || 'Asia/Kolkata', birth.tzOverride ?? '', Number(birth.lon) || 0).dob;
                        return simpleMode ? formatFriendlyDateRange(sDob, eDob) : `${sDob} → ${eDob}`;
                      })()}
                    </div>
                  </div>
                ))}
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
            const blindBirth = buildEventCastBirth(birth, safeTargetDate, '12:00:00', timingEventLoc);
            const { utcMs } = parseDateTimeUTC(blindBirth.dob, blindBirth.tob, blindBirth.tzName, blindBirth.tzOverride, Number(blindBirth.lon));
            const da = computeDashaAt(chart.utcMs, chart.planets.Mo.deg, utcMs, dashaYearDays);
            const tr = castChart(blindBirth, { ayanMode, rotateHouse: 1 });
            return (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {blindEventIds.map((eid, idx) => {
                  const ev = APPENDIX_B_EVENTS.find((e) => e.id === eid) || APPENDIX_B_EVENTS[0];
                  const prom = evaluateNatalPromise(chart, kc, ev);
                  const promPass = ['DIRECT', 'INDIRECT', 'OBSTRUCTED', 'WEAK_PROMISE'].includes(prom.overall);
                  const tri = evaluateDashaTriplet(chart, kc, da.MD, da.AD, da.PD, ev);
                  const trE = evalTransitPlanetL11(chart, kc, tr, ev.inauspicious ? 'Sa' : 'Ju', ev);
                  const winner = promPass && tri.seqPass && trE.gate3;
                  return (
                    <div key={idx} className={`p-3 rounded-xl border space-y-2 ${winner ? 'border-emerald-500 bg-emerald-500/10' : subCardCls}`}>
                      <EventPicker
                        value={eid}
                        onChange={(nextId) => setBlindEventIds((arr) => arr.map((x, i) => (i === idx ? nextId : x)))}
                        darkMode={darkMode}
                        compact
                      />
                      <div className="flex flex-wrap gap-2">
                        <span>Promise: <StatusBadge status={prom.overall} dark={darkMode} /></span>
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
