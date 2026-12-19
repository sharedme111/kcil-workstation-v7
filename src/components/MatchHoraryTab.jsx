import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, MapPin, RefreshCw, Shuffle } from 'lucide-react';
import { BOOK_REFERENCE_CHARTS, CITY_PRESETS, DEFAULT_DASHA_YEAR_DAYS, TIMEZONE_PRESETS, toSignDMS } from '../ephemeris/constants.js';
import { castChart } from '../ephemeris/cusps.js';
import { APPENDIX_B_EVENTS } from '../data/appendixB.js';
import { explainHoraryVerdict, explainMatchSummary } from '../data/guidance.js';
import { analyzeKhullarChart } from '../engine/interlinks.js';
import { HORARY_2193, castHoraryChart, compareTwins, evaluateSevenStepMatch } from '../engine/horaryMatch.js';
import { clampHoraryNumber, isValidDateStr, isValidTimeStr, normalizeDateInput, normalizeTimeInput } from '../engine/uxHelpers.js';
import { EventPicker, GuideBanner, StatusBadge, getThemeTokens } from './ui.jsx';

export default function MatchHoraryTab({
  birth, chart, kc, ayanMode, dashaYearDays = DEFAULT_DASHA_YEAR_DAYS,
  selectedEventId, setSelectedEventId, selectedEvent,
  mthSub, setMthSub,
  partnerBirth, setPartnerBirth,
  horaryMode, setHoraryMode, horaryNum, setHoraryNum,
  judgmentLoc, setJudgmentLoc, rpNow, setRpNow,
  guideMode, onOpenLearn, darkMode,
}) {
  const { cardCls, subCardCls, inputCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);
  const [editPartnerOpen, setEditPartnerOpen] = useState(false);
  const [partnerLatRaw, setPartnerLatRaw] = useState(String(partnerBirth.lat ?? ''));
  const [partnerLonRaw, setPartnerLonRaw] = useState(String(partnerBirth.lon ?? ''));
  const [horaryDraft, setHoraryDraft] = useState(String(horaryNum ?? 1));

  useEffect(() => { setPartnerLatRaw(String(partnerBirth.lat ?? '')); }, [partnerBirth.lat]);
  useEffect(() => { setPartnerLonRaw(String(partnerBirth.lon ?? '')); }, [partnerBirth.lon]);
  useEffect(() => { setHoraryDraft(String(horaryNum ?? 1)); }, [horaryNum]);
  const horLoc = judgmentLoc || birth;
  const partnerDobValid = isValidDateStr(partnerBirth.dob);
  const partnerTobValid = isValidTimeStr(partnerBirth.tob);
  const safePartnerBirth = useMemo(
    () => ({
      ...partnerBirth,
      dob: partnerDobValid ? partnerBirth.dob : normalizeDateInput(partnerBirth.dob, '1990-01-01'),
      tob: partnerTobValid ? partnerBirth.tob : normalizeTimeInput(partnerBirth.tob, '12:00:00'),
    }),
    [partnerBirth, partnerDobValid, partnerTobValid]
  );

  const partnerChart = useMemo(() => castChart(safePartnerBirth, { ayanMode, rotateHouse: 1 }), [safePartnerBirth, ayanMode]);
  const partnerKc = useMemo(() => analyzeKhullarChart(partnerChart), [partnerChart]);

  const matchRes = useMemo(() => {
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage') || selectedEvent;
    return evaluateSevenStepMatch(chart, kc, partnerChart, partnerKc, marEv, {
      genderA: birth.gender || 'M',
      genderB: partnerBirth.gender || 'F',
      dashaYearDays,
      refDate: rpNow,
    });
  }, [chart, kc, partnerChart, partnerKc, selectedEvent, birth.gender, partnerBirth.gender, dashaYearDays, rpNow]);

  const twinsRes = useMemo(() => compareTwins(chart, partnerChart, kc, partnerKc, birth.gender, partnerBirth.gender), [chart, partnerChart, kc, partnerKc, birth.gender, partnerBirth.gender]);

  const horaryData = useMemo(
    () => castHoraryChart(horLoc, rpNow, horaryMode, horaryNum, selectedEvent, ayanMode, birth.gender || 'M'),
    [horLoc, rpNow, horaryMode, horaryNum, selectedEvent, ayanMode, birth.gender]
  );

  // Compact collapsible Partner / Co-Twin editor shared cleanly by Matchmaking & Twins (zero clutter when collapsed)
  const partnerBar = (
    <div className={`rounded-2xl border p-3 space-y-2.5 ${cardCls}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-extrabold">Chart B ({mthSub === 'twins' ? 'Co-Twin' : 'Partner'}): {partnerBirth.name} ({partnerBirth.gender})</span>
          <span className={`font-mono ${mutedCls}`}>{partnerBirth.dob} {partnerBirth.tob} • {partnerBirth.place} ({partnerBirth.tzOverride !== '' && partnerBirth.tzOverride !== undefined ? `UTC${Number(partnerBirth.tzOverride) >= 0 ? '+' : ''}${partnerBirth.tzOverride}` : partnerBirth.tzName})</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value=""
            onChange={(e) => {
              const ref = BOOK_REFERENCE_CHARTS.find((c) => c.id === e.target.value);
              if (ref) setPartnerBirth(ref.data);
            }}
            className={`px-2 py-1 rounded-lg border ${inputCls}`}
          >
            <option value="">Load Preset...</option>
            {BOOK_REFERENCE_CHARTS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <button
            type="button"
            onClick={() => setEditPartnerOpen((v) => !v)}
            className={`px-2.5 py-1 rounded-lg border font-bold inline-flex items-center gap-1 ${btnSoftCls}`}
          >
            Edit Chart B {editPartnerOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {editPartnerOpen && (
        <div className={`pt-2.5 border-t grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 ${darkMode ? 'border-slate-800' : 'border-slate-200'}`}>
          <label className="space-y-1">
            <span className={`font-bold ${mutedCls}`}>Name &amp; Gender</span>
            <div className="flex gap-1">
              <input value={partnerBirth.name} onChange={(e) => setPartnerBirth({ ...partnerBirth, name: e.target.value })} className={`w-full px-2 py-1.5 rounded-lg border ${inputCls}`} />
              <select value={partnerBirth.gender} onChange={(e) => setPartnerBirth({ ...partnerBirth, gender: e.target.value })} className={`px-2 py-1.5 rounded-lg border ${inputCls}`}>
                <option value="M">M</option>
                <option value="F">F</option>
              </select>
            </div>
          </label>
          <label className="space-y-1">
            <span className={`font-bold ${mutedCls}`}>Date &amp; Time (HH:MM:SS)</span>
            <div className="flex gap-1">
              <input type="date" value={partnerBirth.dob} onChange={(e) => setPartnerBirth({ ...partnerBirth, dob: e.target.value })} className={`w-full px-2 py-1.5 rounded-lg border ${inputCls}`} />
              <input
                value={partnerBirth.tob}
                onChange={(e) => setPartnerBirth({ ...partnerBirth, tob: e.target.value })}
                onBlur={() => { if (isValidTimeStr(partnerBirth.tob)) setPartnerBirth((p) => ({ ...p, tob: normalizeTimeInput(p.tob) })); }}
                className={`w-24 px-2 py-1.5 rounded-lg border font-mono ${partnerTobValid ? inputCls : 'border-rose-500 bg-rose-500/10 text-rose-600'}`}
              />
            </div>
            {!partnerTobValid && <span className="text-[10px] font-bold text-rose-500">Use HH:MM:SS</span>}
          </label>
          <label className="space-y-1">
            <span className={`font-bold ${mutedCls}`}>City Preset</span>
            <select
              value=""
              onChange={(e) => {
                const c = CITY_PRESETS.find((x) => x.name === e.target.value);
                if (c) setPartnerBirth((p) => ({ ...p, place: c.name, lat: c.lat, lon: c.lon, tzName: c.tzName, tzOverride: '' }));
              }}
              className={`w-full px-2 py-1.5 rounded-lg border ${inputCls}`}
            >
              <option value="">Select City...</option>
              {CITY_PRESETS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
          </label>
          <label className="space-y-1">
            <span className={`font-bold ${mutedCls}`}>Lat / Lon &amp; Timezone</span>
            <div className="flex gap-1">
              <input
                type="text"
                inputMode="decimal"
                value={partnerLatRaw}
                onChange={(e) => {
                  const v = e.target.value;
                  setPartnerLatRaw(v);
                  if (v.trim() !== '' && v.trim() !== '-') {
                    const n = Number(v);
                    if (Number.isFinite(n) && n >= -90 && n <= 90) setPartnerBirth({ ...partnerBirth, lat: n });
                  }
                }}
                onBlur={() => setPartnerLatRaw(String(partnerBirth.lat ?? ''))}
                className={`w-1/3 px-1.5 py-1.5 rounded-lg border ${inputCls}`}
                title="Latitude"
              />
              <input
                type="text"
                inputMode="decimal"
                value={partnerLonRaw}
                onChange={(e) => {
                  const v = e.target.value;
                  setPartnerLonRaw(v);
                  if (v.trim() !== '' && v.trim() !== '-') {
                    const n = Number(v);
                    if (Number.isFinite(n) && n >= -180 && n <= 180) setPartnerBirth({ ...partnerBirth, lon: n });
                  }
                }}
                onBlur={() => setPartnerLonRaw(String(partnerBirth.lon ?? ''))}
                className={`w-1/3 px-1.5 py-1.5 rounded-lg border ${inputCls}`}
                title="Longitude"
              />
              <input type="number" step="0.5" placeholder="UTC±h" value={partnerBirth.tzOverride ?? ''} onChange={(e) => setPartnerBirth({ ...partnerBirth, tzOverride: e.target.value })} className={`w-1/3 px-1.5 py-1.5 rounded-lg border font-mono ${inputCls}`} title="Manual UTC Offset (hrs)" />
            </div>
            <select
              value={partnerBirth.tzName || 'Asia/Kolkata'}
              onChange={(e) => setPartnerBirth({ ...partnerBirth, tzName: e.target.value, tzOverride: '' })}
              className={`w-full px-2 py-1 rounded-lg border text-[11px] ${inputCls}`}
            >
              {partnerBirth.tzName && !TIMEZONE_PRESETS.some((t) => t.tz === partnerBirth.tzName) && (
                <option value={partnerBirth.tzName}>{partnerBirth.tzName} (Custom)</option>
              )}
              {TIMEZONE_PRESETS.map((t) => <option key={t.tz} value={t.tz}>{t.label}</option>)}
            </select>
          </label>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4 text-xs">
      {guideMode && <GuideBanner darkMode={darkMode} cardKey={`mth:${mthSub}`} onOpenLearn={onOpenLearn} />}

      <div className="flex flex-wrap gap-1.5 font-bold">
        {[['match', '7-Step Matchmaking'], ['twins', 'Side-by-Side Twins'], ['horary', '1–2193 Horary & Instant Prashna']].map(([id, lbl]) => (
          <button key={id} type="button" onClick={() => setMthSub(id)} className={`px-3 py-1.5 rounded-xl border ${mthSub === id ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}>
            {lbl}
          </button>
        ))}
      </div>

      {(mthSub === 'match' || mthSub === 'twins') && partnerBar}

      {mthSub === 'match' && (
        <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <h3 className="font-extrabold text-sm">7-Step Horoscope Matchmaking (Kalamsa Ch. 10 — {matchRes.passedCount}/7 Pass)</h3>
          <p className={`text-[11px] leading-relaxed ${mutedCls}`}>{explainMatchSummary(matchRes)}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            <div className={`p-3 rounded-xl border ${subCardCls}`}><b>Step 1 — RPs Link 5/7/11 (not 1/6/10):</b> <StatusBadge status={matchRes.step1 ? 'PASS' : 'FAIL'} dark={darkMode} /></div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <b>Step 2 — Asc SSL &amp; 7th Promise:</b>{' '}
              <StatusBadge status={matchRes.aMar.status} dark={darkMode} /> / <StatusBadge status={matchRes.bMar.status} dark={darkMode} />
            </div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <b>Step 3 — 7th SSL ↔ Partner Moon Star:</b> <StatusBadge status={matchRes.step3 ? 'PASS' : 'FAIL'} dark={darkMode} />
              <div className={`text-[10px] mt-1 ${mutedCls}`}>A→B: {matchRes.c7AToMoonB ? '✓' : '✗'} • B→A: {matchRes.c7BToMoonA ? '✓' : '✗'}</div>
            </div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <b>Step 4 — 7th Co-Rulers ↔ Asc + Divorce Guard:</b> <StatusBadge status={matchRes.step4 ? 'PASS' : 'FAIL'} dark={darkMode} />
              <div className={`text-[10px] mt-1 ${mutedCls}`}>Asc A→B:{matchRes.c7ARevealsAscB ? '✓' : '✗'} B→A:{matchRes.c7BRevealsAscA ? '✓' : '✗'} • Div A:{matchRes.aDiv.status}/B:{matchRes.bDiv.status}</div>
            </div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <b>Step 5 — Potency &amp; Progeny (Both 5th Cusp):</b> <StatusBadge status={matchRes.step5 ? 'PASS' : 'FAIL'} dark={darkMode} />
              <div className={`text-[10px] mt-1 ${mutedCls}`}>A:{matchRes.aProg.status} • B:{matchRes.bProg.status}</div>
            </div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <b>Step 6 — Partner Longevity (p.328):</b> <StatusBadge status={matchRes.step6 ? 'PASS' : 'FAIL'} dark={darkMode} />
              <div className={`text-[10px] mt-1 ${mutedCls}`}>
                Own Life A:{matchRes.aLife.status}/B:{matchRes.bLife.status} • 7th Guard A:{matchRes.aPartnerLifeGuard ? '✓' : '✗'}/B:{matchRes.bPartnerLifeGuard ? '✓' : '✗'}
              </div>
            </div>
          </div>
          <div className={`p-3 rounded-xl border space-y-1.5 ${subCardCls}`}>
            <div className="flex items-center justify-between">
              <b>Step 7 — 5-Yr Synchronized Marriage MD–AD–PD Overlaps ({matchRes.overlaps.length} • {matchRes.rpLockedOverlaps || 0} Partner-RP Locked)</b>
              <StatusBadge status={matchRes.step7 ? 'PASS' : 'FAIL'} dark={darkMode} />
            </div>
            {matchRes.overlaps.length > 0 && (
              <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                {matchRes.overlaps.map((o, i) => (
                  <span
                    key={i}
                    title={o.rpDashaLock ? 'BTC Ch. 14 p. 251: Marriage Dasha lords match partner birth Ruling Planets' : 'Overlapping marriage window'}
                    className={`px-2 py-0.5 rounded border ${
                      o.strongRpDashaLock
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-bold'
                        : o.rpDashaLock
                          ? 'bg-cyan-500/10 border-cyan-500/30'
                          : 'bg-indigo-500/10 border-indigo-500/20'
                    }`}
                  >
                    {o.startStr}→{o.endStr} (A:{o.dashaA} | B:{o.dashaB}){o.strongRpDashaLock ? ' ★RP' : o.rpDashaLock ? ' •RP' : ''}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {mthSub === 'twins' && (
        <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
          <h3 className="font-extrabold text-sm">Side-by-Side Twins Verifier (Your True Horoscope Ch. 6)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <b>Twin 1 ({birth.name}):</b> Asc SSL/Suk = <b>{twinsRes.twin1.ascSSL}/{twinsRes.twin1.ascSuk}</b> • 3rd SSL = <b>{twinsRes.twin1.thirdSSL}</b> • Moon StL = <b>{twinsRes.twin1.moonStL}</b>
            </div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <b>Twin 2 ({partnerBirth.name}):</b> Asc SSL/Suk = <b>{twinsRes.twin2.ascSSL}/{twinsRes.twin2.ascSuk}</b> • 11th SSL = <b>{twinsRes.twin2.eleventhSSL}</b> • Moon StL = <b>{twinsRes.twin2.moonStL}</b>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            <div className={`p-2.5 rounded-xl border flex justify-between ${subCardCls}`}><span>Common Moon Star</span><StatusBadge status={twinsRes.commonMoonStar ? 'PASS' : 'FAIL'} dark={darkMode} /></div>
            <div className={`p-2.5 rounded-xl border flex justify-between ${subCardCls}`}><span>Distinct Asc SSL/Suk</span><StatusBadge status={twinsRes.distinctAscSSL || twinsRes.distinctAscSuk ? 'PASS' : 'FAIL'} dark={darkMode} /></div>
            <div className={`p-2.5 rounded-xl border flex justify-between ${subCardCls}`}><span>YTH Ch.6 (E:1→3 &amp; 3↔Mo; Y:11→1 &amp; 11↔Mo)</span><StatusBadge status={twinsRes.siblingCuspLinked ? 'PASS' : 'FAIL'} dark={darkMode} /></div>
            <div className={`p-2.5 rounded-xl border flex justify-between ${subCardCls}`}><span>Diverging Cusps</span><b>{twinsRes.cuspDiffs.length}/12</b></div>
          </div>
        </div>
      )}

      {mthSub === 'horary' && (
        <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <div className="flex flex-wrap items-center gap-2.5">
            {setSelectedEventId && (
              <div className="min-w-[240px] flex-1 max-w-[320px]">
                <EventPicker value={selectedEventId} onChange={setSelectedEventId} darkMode={darkMode} compact />
              </div>
            )}
            <select value={horaryMode} onChange={(e) => setHoraryMode(e.target.value)} className={`px-3 py-1.5 rounded-xl border font-bold ${inputCls}`}>
              <option value="number">1–2193 Sub-Sub Number</option>
              <option value="prashna">Instant Prashna (Now)</option>
            </select>
            {horaryMode === 'number' && (
              <div className="inline-flex items-center gap-1">
                <input
                  type="number"
                  min={1}
                  max={2193}
                  value={horaryDraft}
                  onChange={(e) => {
                    const v = e.target.value;
                    setHoraryDraft(v);
                    if (v.trim() !== '') {
                      const n = Number(v);
                      if (Number.isFinite(n) && n >= 1 && n <= 2193) setHoraryNum(Math.round(n));
                    }
                  }}
                  onBlur={() => {
                    const clamped = clampHoraryNumber(horaryDraft);
                    setHoraryNum(clamped);
                    setHoraryDraft(String(clamped));
                  }}
                  aria-label="Horary Number 1 to 2193"
                  className={`w-24 px-2.5 py-1.5 rounded-xl border font-mono font-bold ${inputCls}`}
                />
                <button
                  type="button"
                  onClick={() => setHoraryNum(Math.floor(Math.random() * 2193) + 1)}
                  title="Pick a random Horary number (1–2193)"
                  className={`p-1.5 rounded-xl border ${btnSoftCls}`}
                >
                  <Shuffle className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {setJudgmentLoc && (
              <div className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                <select
                  value={CITY_PRESETS.some((c) => c.name === horLoc.place) ? horLoc.place : '__BIRTH__'}
                  onChange={(e) => {
                    if (e.target.value === '__BIRTH__') {
                      setJudgmentLoc({ place: birth.place, lat: birth.lat, lon: birth.lon, tzName: birth.tzName, tzOverride: birth.tzOverride });
                      return;
                    }
                    const preset = CITY_PRESETS.find((c) => c.name === e.target.value);
                    if (preset) setJudgmentLoc({ place: preset.name, lat: preset.lat, lon: preset.lon, tzName: preset.tzName, tzOverride: '' });
                  }}
                  className={`px-2 py-1.5 rounded-xl border ${inputCls}`}
                >
                  <option value="__BIRTH__">Match Client Birth Place ({birth.place})</option>
                  {CITY_PRESETS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                </select>
              </div>
            )}
            {setRpNow && (
              <button type="button" onClick={() => setRpNow(new Date())} className={`px-2.5 py-1.5 rounded-xl border font-bold inline-flex items-center gap-1 ${btnSoftCls}`}>
                <RefreshCw className="w-3 h-3" /> Now
              </button>
            )}
          </div>

          <div className={`text-[11px] ${mutedCls}`}>
            Judgment: <b>{horaryData.dStr} {horaryData.tStr}</b> ({horaryData.place}) • Vedic Day Lord: <b>{horaryData.dayLord}</b> • Total Arcs: <b>{HORARY_2193.length}</b>
          </div>

          <div className={`p-2.5 rounded-xl border font-semibold ${subCardCls}`}>{explainHoraryVerdict(horaryData.c11Eval.status, horaryData.priEval.status, selectedEvent.name)}</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <div className="font-bold">Horary Ascendant ({horaryData.hChart.recastMethod || horaryData.hChart.houseSystem})</div>
              <div className="font-mono mt-1">{toSignDMS(horaryData.hChart.cusps[0].deg)} ({horaryData.hChart.cusps[0].rl}-{horaryData.hChart.cusps[0].stl}-{horaryData.hChart.cusps[0].sl}-{horaryData.hChart.cusps[0].ssl})</div>
            </div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <div className="font-bold">11th Cusp Gate (SSL: {horaryData.c11SSL}) • Pri H{selectedEvent.primary} ({horaryData.priSSL})</div>
              <div className="mt-1 flex items-center gap-1.5">
                <StatusBadge status={horaryData.c11Eval.status} dark={darkMode} />
                <StatusBadge status={horaryData.priEval.status} dark={darkMode} />
              </div>
            </div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <div className="font-bold">Child Gender (Kalamsa pp.265–266)</div>
              <div className="mt-1 font-bold text-indigo-500">{horaryData.childGender}</div>
              <div className={`text-[10px] mt-0.5 ${mutedCls}`}>{horaryData.childGenderDetails?.reasoning}</div>
            </div>
          </div>
          <div className={`p-3 rounded-xl border text-[11px] ${subCardCls}`}>
            <b>4-Horizon Timing Shortcut:</b> Within 24h → Move <b>Ascendant</b> • Within 1 Month → Move <b>Moon</b> • Within 1 Year → Move <b>Sun</b> • Beyond 1 Year → Move <b>Jupiter</b>.
          </div>
        </div>
      )}
    </div>
  );
}
