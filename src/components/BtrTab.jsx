import React, { useMemo, useState } from 'react';
import { ArrowRight, Loader2, MapPin, Plus, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { CITY_PRESETS, PLANET_ORDER, toSignDMS } from '../ephemeris/constants.js';

import { explainBtrSummary } from '../data/guidance.js';
import {
  computeLiveRulingPlanets, computeMoonStarFromDob, computeTattvaAtBirth,
  evaluateEasyFactsOnChart, evaluateGeneticalConnections, getMoon24hTransitions, runEasyFactsBtrSweep,
} from '../engine/btr.js';
import { rankCalibrationRows } from '../engine/uxHelpers.js';
import { EventPicker, GuideBanner, StatusBadge, getThemeTokens } from './ui.jsx';

export default function BtrTab({
  birth, setBirth, chart, kc, ayanMode, dashaYearDays = 365.2422, btrIntegrity, simpleMode = false,
  btrSub, setBtrSub,
  judgmentLoc, setJudgmentLoc,
  rpNow, setRpNow,
  calibRows, isSweepingBtr = false, onRunCalibration,
  calibPreset = 'coarse', setCalibPreset,
  newEvLabel, setNewEvLabel, newEvDate, setNewEvDate, newEvId, setNewEvId,
  onApplyTime, guideMode, onOpenLearn, darkMode,
}) {
  const { cardCls, subCardCls, inputCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);
  const [sortBestFit, setSortBestFit] = useState(true);
  const [newEvTime, setNewEvTime] = useState('');
  const [newEvCity, setNewEvCity] = useState('__BIRTH__');
  // v7.10 Quick Easy-Facts & Sibling BTR state
  const [easyFacts, setEasyFacts] = useState({
    youngerStatus: 'any',
    youngerGender: '',
    elderStatus: 'any',
    elderGender: '',
    careerType: 'any',
    married: 'any',
    divorced: 'any',
    hasChild: 'any',
    firstChildGender: '',
    higherEdu: 'any',
    foreignTravel: 'any',
    surgery: 'any',
    ownProperty: 'any',
    relativeDobs: { father: '', mother: '', youngerSibling: '', elderSibling: '', spouse: '', child1: '' },
  });
  const [easyRangeMin, setEasyRangeMin] = useState(15);
  const [easyStepSec, setEasyStepSec] = useState(30);
  const [easyRows, setEasyRows] = useState([]);
  const [isSweepingEasy, setIsSweepingEasy] = useState(false);
  const [easySortBest, setEasySortBest] = useState(true);

  const easyDobStars = useMemo(() => {
    const out = {};
    for (const [k, dobVal] of Object.entries(easyFacts.relativeDobs || {})) {
      if (dobVal) out[k] = computeMoonStarFromDob(dobVal, ayanMode, birth);
    }
    return out;
  }, [easyFacts.relativeDobs, ayanMode, birth]);

  const currentEasyEval = useMemo(() => {
    if (!chart || !kc) return { checks: [], passedCount: 0, totalCount: 0, genPassed: 0, genTotal: 0 };
    const precomputedRelStars = {};
    for (const [k, info] of Object.entries(easyDobStars)) {
      if (info) precomputedRelStars[k] = info.possibleStars;
    }
    return evaluateEasyFactsOnChart(chart, kc, easyFacts, { ayanMode, precomputedRelStars, tzCtx: birth });
  }, [chart, kc, easyFacts, ayanMode, easyDobStars, birth]);

  const displayedEasyRows = useMemo(() => {
    if (easySortBest) return easyRows.slice(0, 24);
    return [...easyRows].sort((a, b) => a.delta - b.delta);
  }, [easyRows, easySortBest]);

  const handleRunEasySweep = () => {
    if (isSweepingEasy) return;
    setIsSweepingEasy(true);
    setTimeout(() => {
      try {
        const res = runEasyFactsBtrSweep(birth, easyFacts, {
          ayanMode,
          dashaYearDays,
          rangeMin: easyRangeMin,
          stepSec: easyStepSec,
        });
        setEasyRows(res);
      } finally {
        setIsSweepingEasy(false);
      }
    }, 20);
  };
  const [relStars, setRelStars] = useState({ father: '', mother: '', youngerSibling: '', elderSibling: '', spouse: '', child1: '', child2: '', child3: '' });
  const geneticalRes = useMemo(
    () => (chart && kc ? evaluateGeneticalConnections(chart, kc, relStars) : { rows: [], passedCount: 0, totalCount: 0, allPass: false }),
    [chart, kc, relStars]
  );
  const rpLoc = judgmentLoc || birth;
  const liveRP = useMemo(() => computeLiveRulingPlanets(rpLoc, rpNow, ayanMode), [rpLoc, rpNow, ayanMode]);
  const moon24 = useMemo(() => getMoon24hTransitions(birth, ayanMode), [birth, ayanMode]);
  const tattva = useMemo(() => computeTattvaAtBirth(birth.tob, birth), [birth]);
  const rankedCalibRows = useMemo(() => rankCalibrationRows(calibRows), [calibRows]);
  const displayedCalibRows = useMemo(() => {
    if (sortBestFit) return rankedCalibRows;
    const bestSet = new Set(rankedCalibRows.filter((r) => r.isBestFit).map((r) => r.tob));
    return calibRows.map((r) => ({ ...r, isBestFit: bestSet.has(r.tob) }));
  }, [calibRows, rankedCalibRows, sortBestFit]);

  const toggleHoldout = (evId) => {
    setBirth((b) => ({
      ...b,
      events: (b.events || []).map((x) => (x.id === evId ? { ...x, isHoldout: !x.isHoldout } : x)),
    }));
  };

  return (
    <div className="space-y-4 text-xs">
      {guideMode && <GuideBanner darkMode={darkMode} cardKey={`btr:${btrSub}`} onOpenLearn={onOpenLearn} />}

      <div className="flex flex-wrap gap-1.5 font-bold">
        {(simpleMode
          ? [['easy', 'Narrow Time via Family & Life Facts'], ['calib', 'Pinpoint Exact Second (Past Dates)'], ['gates', 'Birth-Time Checks & Live RPs'], ['tattva', 'Birth-Day Moon Table']]
          : [['gates', '5-Gate BTR & Live 6-Level RP'], ['easy', 'Quick Easy-Facts & Sibling BTR'], ['calib', '5-Clock Multi-Event Calibration'], ['tattva', 'Moon 24h & Tattva']]
        ).map(([id, lbl]) => (
          <button key={id} type="button" onClick={() => setBtrSub(id)} className={`px-3 py-1.5 rounded-xl border ${btrSub === id ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}>
            {lbl}
          </button>
        ))}
      </div>

      {btrSub === 'gates' && (
        <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
            <h3 className="font-extrabold text-sm">All 5 Mandatory Lesson 13 BTR Gates ({btrIntegrity.score}/5)</h3>
            <p className="text-[11px] opacity-80">{explainBtrSummary(btrIntegrity, birth.tob)}</p>
            {[
              ['Gate 1: Asc Co-Rulers link to 1/7/10', btrIntegrity.g1],
              ['Gate 2: Asc SSL related (incl. SSL) to Birth Moon StL', btrIntegrity.g2],
              ['Gate 3: Gender via Asc SS-Arc Half', btrIntegrity.g3],
              ['Gate 4: Moon Co-Rulers link to 1/7/10', btrIntegrity.g4],
              [`Gate 5: Birth Prana (${btrIntegrity.birthPrana}) → ≥2 of 1/7/10`, btrIntegrity.g5],
            ].map(([lbl, ok]) => (
              <div key={lbl} className={`p-2.5 rounded-xl border flex justify-between items-center ${subCardCls}`}>
                <span>{lbl}</span>
                <StatusBadge status={ok ? 'PASS' : 'FAIL'} dark={darkMode} />
              </div>
            ))}
          </div>

          <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-extrabold text-sm">Live 6-Level Ruling Planets ({liveRP.dStr} {liveRP.tStr})</h3>
              <button type="button" onClick={() => setRpNow(new Date())} className={`px-2.5 py-1 rounded-lg border inline-flex items-center gap-1 font-bold ${btnSoftCls}`}>
                <RefreshCw className="w-3 h-3" /> Now
              </button>
            </div>

            {/* Fix #5: Separate Astrologer Judgment Location Selector (never mixes with client birth place!) */}
            {setJudgmentLoc && (
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className={`inline-flex items-center gap-1 font-bold ${mutedCls}`}><MapPin className="w-3 h-3 text-indigo-500" /> Judgment City:</span>
                <select
                  value={CITY_PRESETS.some((c) => c.name === rpLoc.place) ? rpLoc.place : '__BIRTH__'}
                  onChange={(e) => {
                    if (e.target.value === '__BIRTH__') {
                      setJudgmentLoc({ place: birth.place, lat: birth.lat, lon: birth.lon, tzName: birth.tzName, tzOverride: birth.tzOverride });
                      return;
                    }
                    const preset = CITY_PRESETS.find((c) => c.name === e.target.value);
                    if (preset) setJudgmentLoc({ place: preset.name, lat: preset.lat, lon: preset.lon, tzName: preset.tzName, tzOverride: '' });
                  }}
                  className={`px-2 py-1 rounded-lg border ${inputCls}`}
                >
                  <option value="__BIRTH__">Match Client Birth Place ({birth.place})</option>
                  {CITY_PRESETS.map((c) => <option key={c.name} value={c.name}>{c.name} ({c.tzName})</option>)}
                </select>
              </div>
            )}

            <div className={`p-3 rounded-xl border font-mono space-y-1.5 ${subCardCls}`}>
              <div><b>Judgment Place:</b> {liveRP.place} ({liveRP.tzName})</div>
              <div>
                <b>Vedic Day Lord (Sunrise {liveRP.sunriseStr}):</b> {liveRP.dayLord}
                {liveRP.beforeSunrise && <span className="ml-1 text-[10px] text-amber-500">(Pre-Sunrise Prev Day)</span>}
              </div>
              <div><b>RP Asc:</b> {liveRP.asc.rl} – {liveRP.asc.stl} – {liveRP.asc.sl} – <b>{liveRP.asc.ssl}</b> – {liveRP.asc.sukl} – {liveRP.asc.pral}</div>
              <div><b>RP Moon:</b> {liveRP.moon.rl} – {liveRP.moon.stl} – {liveRP.moon.sl} – <b>{liveRP.moon.ssl}</b> – {liveRP.moon.sukl} – {liveRP.moon.pral}</div>
              <div><b>RP Sun:</b> {liveRP.sun.rl} – {liveRP.sun.stl} – {liveRP.sun.sl} – <b>{liveRP.sun.ssl}</b> – {liveRP.sun.sukl} – {liveRP.sun.pral}</div>
              <div><b>RP(Asc) Ranked SSSS→RL (Planets/Dasha):</b> {(liveRP.rpAscRanked || []).join(', ')}</div>
              <div><b>RP(Moon) Ranked SSSS→RL (Asc/Cusps):</b> {(liveRP.rpMoonRanked || []).join(', ')}</div>
              {liveRP.ampmBand && (
                <div><b>AM/PM Time-of-Day Band (YTH Ch. 3 p. 90):</b> <span className="text-indigo-500 font-bold">{liveRP.ampmBand}</span></div>
              )}
              <div className="text-[10px] opacity-75">{liveRP.dayLordNote}</div>
              <div><b>Indirect RPs (L14):</b> {liveRP.indirectQualified?.length ? liveRP.indirectQualified.map((x) => `${x.planet} (${x.reasons[0]})`).join(' • ') : 'None'}</div>
              {liveRP.retrogradeDirectRPs?.length > 0 && (
                <div className="text-amber-500 text-[10px]">K.P. 1st-School Retrograde Note (ignored by Khullar, YTH pp.44–45): {liveRP.retrogradeDirectRPs.join(', ')}</div>
              )}
            </div>
          </div>
        </div>

        {/* v7.7 Stage 2: Genetical Connections Verifier (Key to Learn L13 pp. 120-122; YTH Ch. 4-5) */}
        {chart && kc && (
          <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-extrabold text-sm">Genetical Connections Verifier (Cusps 3, 4, 5, 7, 9, 11 + Virtual SSLs)</h3>
                <p className={`text-[11px] ${mutedCls}`}>Enter birth Moon Star Lords of family members to cross-verify your rectified cusps (Key to Learn L13 / YTH Ch. 5).</p>
              </div>
              {geneticalRes.totalCount > 0 && (
                <StatusBadge status={geneticalRes.allPass ? 'PASS' : 'OBSTRUCTED'} dark={darkMode} />
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                ['father', 'Father (H9)'],
                ['mother', 'Mother (H4)'],
                ['youngerSibling', 'Younger Sib (H3)'],
                ['elderSibling', 'Elder Sib (H11)'],
                ['spouse', '1st Spouse (H7)'],
                ['child1', '1st Child (H5)'],
                ['child2', '2nd Child (H7)'],
                ['child3', '3rd Child (H9)'],
              ].map(([key, lbl]) => (
                <label key={key} className="space-y-1">
                  <span className={`text-[10px] font-bold ${mutedCls}`}>{lbl}</span>
                  <select
                    value={relStars[key] || ''}
                    onChange={(e) => setRelStars((s) => ({ ...s, [key]: e.target.value }))}
                    className={`w-full px-2 py-1 rounded-lg border font-mono text-[11px] ${inputCls}`}
                  >
                    <option value="">— Select Moon Star —</option>
                    {PLANET_ORDER.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </label>
              ))}
            </div>
            {geneticalRes.rows.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {geneticalRes.rows.map((r) => (
                  <div key={r.key} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${subCardCls}`}>
                    <div className="text-[11px]">
                      <b>{r.label} (H{r.cusp})</b>: Star <b>{r.moonStL}</b> ↔ SSL <b>{r.cuspSSL}</b>
                      {r.virtualMatch && !r.directMatch && <span className="ml-1 text-[10px] text-emerald-500 font-bold">(via Virtual SSL: {r.virtualSSLs.join(',')})</span>}
                    </div>
                    <StatusBadge status={r.pass ? 'PASS' : 'FAIL'} dark={darkMode} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        </div>
      )}

      {btrSub === 'easy' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Card 1: Siblings & Gender Arcs (Key to Learn L13 p. 133) */}
            <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
              <div>
                <h3 className="font-extrabold text-sm flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-500" /> 1. Siblings &amp; Gender Arcs (Cusps 3, 11 &amp; 5)
                </h3>
                <p className={`text-[11px] ${mutedCls}`}>Elder/younger order and brother/sister SS-Arc halves cut ~50–80% of wrong times without any dates (exact total count is intentionally omitted).</p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="space-y-1">
                  <span className={`text-[10px] font-bold ${mutedCls}`}>Younger Sibling (H3)</span>
                  <select
                    value={easyFacts.youngerStatus}
                    onChange={(e) => setEasyFacts((f) => ({ ...f, youngerStatus: e.target.value, youngerGender: e.target.value === 'none' ? '' : f.youngerGender }))}
                    className={`w-full px-2 py-1.5 rounded-lg border ${inputCls}`}
                  >
                    <option value="any">— Skip —</option>
                    <option value="has">Has Younger Sibling</option>
                    <option value="none">No Younger (Youngest)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className={`text-[10px] font-bold ${mutedCls}`}>Immediate Younger Gender</span>
                  <select
                    value={easyFacts.youngerGender}
                    disabled={easyFacts.youngerStatus === 'none'}
                    onChange={(e) => setEasyFacts((f) => ({ ...f, youngerGender: e.target.value }))}
                    className={`w-full px-2 py-1.5 rounded-lg border disabled:opacity-40 ${inputCls}`}
                  >
                    <option value="">— Any —</option>
                    <option value="M">Younger Brother (M)</option>
                    <option value="F">Younger Sister (F)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className={`text-[10px] font-bold ${mutedCls}`}>Elder Sibling (H11)</span>
                  <select
                    value={easyFacts.elderStatus}
                    onChange={(e) => setEasyFacts((f) => ({ ...f, elderStatus: e.target.value, elderGender: e.target.value === 'none' ? '' : f.elderGender }))}
                    className={`w-full px-2 py-1.5 rounded-lg border ${inputCls}`}
                  >
                    <option value="any">— Skip —</option>
                    <option value="has">Has Elder Sibling</option>
                    <option value="none">No Elder (Eldest)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className={`text-[10px] font-bold ${mutedCls}`}>Immediate Elder Gender</span>
                  <select
                    value={easyFacts.elderGender}
                    disabled={easyFacts.elderStatus === 'none'}
                    onChange={(e) => setEasyFacts((f) => ({ ...f, elderGender: e.target.value }))}
                    className={`w-full px-2 py-1.5 rounded-lg border disabled:opacity-40 ${inputCls}`}
                  >
                    <option value="">— Any —</option>
                    <option value="M">Elder Brother (M)</option>
                    <option value="F">Elder Sister (F)</option>
                  </select>
                </label>
                <label className="space-y-1 col-span-2 sm:col-span-1">
                  <span className={`text-[10px] font-bold ${mutedCls}`}>1st Child Gender (H5 Arc)</span>
                  <select
                    value={easyFacts.firstChildGender}
                    disabled={easyFacts.hasChild === 'no'}
                    onChange={(e) => setEasyFacts((f) => ({ ...f, firstChildGender: e.target.value }))}
                    className={`w-full px-2 py-1.5 rounded-lg border disabled:opacity-40 ${inputCls}`}
                  >
                    <option value="">— Skip —</option>
                    <option value="M">1st Child Son (M)</option>
                    <option value="F">1st Child Daughter (F)</option>
                  </select>
                </label>
                <label className="space-y-1 col-span-2 sm:col-span-1">
                  <span className={`text-[10px] font-bold ${mutedCls}`}>Career Type (H6 vs H7)</span>
                  <select
                    value={easyFacts.careerType}
                    onChange={(e) => setEasyFacts((f) => ({ ...f, careerType: e.target.value }))}
                    className={`w-full px-2 py-1.5 rounded-lg border ${inputCls}`}
                  >
                    <option value="any">— Skip —</option>
                    <option value="service">Salaried Job / Service (H6/10)</option>
                    <option value="business">Independent Business (H7/10)</option>
                    <option value="none">Non-Working</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Card 2: Easy Yes/No Life Facts */}
            <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
              <div>
                <h3 className="font-extrabold text-sm">2. Simple Yes / No Life Facts (No Dates Needed)</h3>
                <p className={`text-[11px] ${mutedCls}`}>Tick only clear, certain milestones from the client’s life so candidate cusps must promise them.</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  ['married', 'Married (H7)'],
                  ['divorced', 'Divorced (H7)'],
                  ['hasChild', 'Has Children (H5)'],
                  ['higherEdu', 'Higher Degree (H9)'],
                  ['foreignTravel', 'Foreign Travel (H9/12)'],
                  ['surgery', 'Major Surgery (H8)'],
                  ['ownProperty', 'Own House (H4)'],
                ].map(([key, lbl]) => (
                  <label key={key} className="space-y-1">
                    <span className={`text-[10px] font-bold ${mutedCls}`}>{lbl}</span>
                    <select
                      value={easyFacts[key]}
                      onChange={(e) => setEasyFacts((f) => ({ ...f, [key]: e.target.value }))}
                      className={`w-full px-2 py-1.5 rounded-lg border ${inputCls}`}
                    >
                      <option value="any">— Skip —</option>
                      <option value="yes">Yes</option>
                      <option value="no">No</option>
                    </select>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Card 3: Family Birth Dates (Auto Moon Star — Highest BTR Power!) */}
          <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div>
              <h3 className="font-extrabold text-sm">3. Family Birth Dates — Auto Moon Star (Highest BTR Power, No Birth Time Needed!)</h3>
              <p className={`text-[11px] ${mutedCls}`}>Enter any 2–3 family members’ birth dates. The app auto-calculates their Moon Star Lord (handling Nakshatra boundary days) and matches Cusps 3, 4, 5, 7, 9, 11 + Virtual SSLs.</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {[
                ['father', 'Father DOB (H9)'],
                ['mother', 'Mother DOB (H4)'],
                ['youngerSibling', 'Younger Sib (H3)'],
                ['elderSibling', 'Elder Sib (H11)'],
                ['spouse', 'Spouse DOB (H7)'],
                ['child1', '1st Child (H5)'],
              ].map(([key, lbl]) => {
                const info = easyDobStars[key];
                return (
                  <label key={key} className="space-y-1">
                    <span className={`text-[10px] font-bold ${mutedCls}`}>{lbl}</span>
                    <input
                      type="date"
                      value={easyFacts.relativeDobs[key] || ''}
                      onChange={(e) => setEasyFacts((f) => ({ ...f, relativeDobs: { ...f.relativeDobs, [key]: e.target.value } }))}
                      className={`w-full px-2 py-1 rounded-lg border text-[11px] ${inputCls}`}
                    />
                    {info && (
                      <div className="text-[10px] font-mono text-indigo-500 font-bold">
                        Star: {info.possibleStars.join('/')} {info.spansTwoStars ? '(2-star day)' : `(${info.moonNak})`}
                      </div>
                    )}
                  </label>
                );
              })}
            </div>
          </div>

          {/* Card 4: Live Current-Chart Score + Wide Sweep Runner */}
          <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-extrabold text-sm">
                  Current Chart Fit ({birth.dob} {birth.tob}): {btrIntegrity.score}/5 BTR Gates • {currentEasyEval.passedCount}/{currentEasyEval.totalCount} Easy Facts
                </h3>
                <p className={`text-[11px] ${mutedCls}`}>Sweep a wider window (±5m / ±15m / ±30m) to lock the right cusp SSLs, apply the winner, then refine the exact second in 5-Clock Calibration.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={easyRangeMin}
                  onChange={(e) => {
                    const m = Number(e.target.value);
                    setEasyRangeMin(m);
                    setEasyStepSec(m <= 5 ? 15 : m <= 15 ? 30 : 45);
                  }}
                  className={`px-2 py-1.5 rounded-xl border font-bold ${inputCls}`}
                >
                  <option value={5}>Range: ±5 min (15s step)</option>
                  <option value={15}>Range: ±15 min (30s step)</option>
                  <option value={30}>Range: ±30 min (45s step)</option>
                </select>
                {easyRows.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setEasySortBest((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-xl border font-bold ${btnSoftCls}`}
                  >
                    Sort: {easySortBest ? 'Top 24 Best Fit' : 'Time Order'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={isSweepingEasy}
                  onClick={handleRunEasySweep}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5"
                >
                  {isSweepingEasy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {isSweepingEasy ? 'Sweeping...' : `Run Easy-Facts Sweep (±${easyRangeMin}m)`}
                </button>
              </div>
            </div>

            {currentEasyEval.checks.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {currentEasyEval.checks.map((ck) => (
                  <div key={ck.key} className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${subCardCls}`}>
                    <div>
                      <div className="font-bold text-[11px]">{ck.label}</div>
                      <div className={`text-[10px] font-mono ${mutedCls}`}>{ck.detail}</div>
                    </div>
                    <StatusBadge status={ck.pass ? 'PASS' : 'FAIL'} dark={darkMode} />
                  </div>
                ))}
              </div>
            )}

            {easyRows.length > 0 && (
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-left font-mono text-[11px] border-collapse">
                  <thead>
                    <tr className={`border-b ${darkMode ? 'border-slate-700' : 'border-slate-200'}`}>
                      <th className="py-1.5">Candidate Time</th><th>Delta</th><th>Asc SSL (Arc%)</th><th>H3/H11 SSL</th><th>L13 BTR</th><th>Easy Facts</th><th>Family DOBs</th><th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedEasyRows.map((r) => (
                      <tr key={`${r.dob}-${r.tob}`} className={`border-b ${r.isBestFit ? 'bg-emerald-500/10' : ''} ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                        <td className="py-1 font-bold">
                          {r.dob !== birth.dob && <span className="mr-1 text-[10px] text-amber-500">{r.dob}</span>}
                          {r.tob}
                          {r.isBestFit && <span className="ml-1.5 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-sans">BEST</span>}
                        </td>
                        <td>{r.delta > 0 ? `+${Math.round(r.delta / 60 * 10) / 10}m` : `${Math.round(r.delta / 60 * 10) / 10}m`}</td>
                        <td className="text-indigo-500 font-bold">{r.ascSSL} ({r.arc}%)</td>
                        <td>{r.c3SSL} / {r.c11SSL}</td>
                        <td>{r.btrScore}/5</td>
                        <td><b>{r.easyPassed}/{r.easyTotal}</b></td>
                        <td>{r.genTotal > 0 ? `${r.genPassed}/${r.genTotal}` : '—'}</td>
                        <td className="space-x-2">
                          <button type="button" onClick={() => onApplyTime(r.tob, r.dob)} className="text-indigo-500 font-bold hover:underline">Apply</button>
                          <button
                            type="button"
                            onClick={() => { onApplyTime(r.tob, r.dob); setBtrSub('calib'); }}
                            title="Apply this time and jump to 5-Clock ±2m Calibration to lock the exact second"
                            className="text-emerald-600 font-bold hover:underline inline-flex items-center gap-0.5"
                          >
                            Fine-Tune <ArrowRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {btrSub === 'calib' && (
        <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-extrabold text-sm">5-Clock Multi-Event Calibration Sweep (3-Tier up to 1s Prana)</h3>
              <p className={`text-[11px] ${mutedCls}`}>Tip: Run <b>±2m (15s)</b> first, Apply the top row, then switch to <b>±15s (1s Prana)</b> with exact Event Time/City. Mark 1 event as <b>Holdout</b>.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {setCalibPreset && (
                <select
                  aria-label="Calibration Precision Tier"
                  value={calibPreset}
                  onChange={(e) => setCalibPreset(e.target.value)}
                  className={`px-2 py-1.5 rounded-xl border font-bold ${inputCls}`}
                >
                  <option value="coarse">±2 min (15s step)</option>
                  <option value="medium">±60 sec (5s step)</option>
                  <option value="fine">±15 sec (1s Prana)</option>
                </select>
              )}
              {calibRows.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSortBestFit((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-xl border font-bold ${btnSoftCls}`}
                >
                  Sort: {sortBestFit ? 'Best Fit' : 'Time Order'}
                </button>
              )}
              <button
                type="button"
                disabled={isSweepingBtr}
                onClick={onRunCalibration}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5"
              >
                {isSweepingBtr && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isSweepingBtr ? 'Sweeping...' : 'Run 5-Clock Sweep'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <input value={newEvLabel} onChange={(e) => setNewEvLabel(e.target.value)} placeholder="Event label (e.g. First Job)" className={`px-2.5 py-1.5 rounded-lg border ${inputCls}`} />
            <input type="date" value={newEvDate} onChange={(e) => setNewEvDate(e.target.value)} className={`px-2.5 py-1.5 rounded-lg border ${inputCls}`} />
            <input value={newEvTime} onChange={(e) => setNewEvTime(e.target.value)} placeholder="Time HH:MM:SS (opt)" className={`w-36 px-2.5 py-1.5 rounded-lg border font-mono ${inputCls}`} />
            <select value={newEvCity} onChange={(e) => setNewEvCity(e.target.value)} className={`px-2 py-1.5 rounded-lg border ${inputCls}`}>
              <option value="__BIRTH__">Event City: Birth ({birth.place})</option>
              {CITY_PRESETS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
            <div className="min-w-[210px] flex-1">
              <EventPicker value={newEvId} onChange={setNewEvId} darkMode={darkMode} compact />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!newEvLabel.trim()) return;
                const preset = newEvCity !== '__BIRTH__' ? CITY_PRESETS.find((c) => c.name === newEvCity) : null;
                const eventLoc = preset ? { place: preset.name, lat: preset.lat, lon: preset.lon, tzName: preset.tzName, tzOverride: '' } : null;
                setBirth((b) => ({
                  ...b,
                  events: [...(b.events || []), {
                    id: String(Date.now()),
                    label: newEvLabel,
                    date: newEvDate,
                    time: newEvTime.trim() || undefined,
                    eventLoc: eventLoc || undefined,
                    eventId: newEvId,
                    isHoldout: false,
                  }],
                }));
                setNewEvLabel('');
                setNewEvTime('');
              }}
              className={`px-3 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1 ${btnSoftCls}`}
            >
              <Plus className="w-3.5 h-3.5" /> Add Event
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(birth.events || []).map((ev) => (
              <span key={ev.id} className={`px-2.5 py-1 rounded-lg border inline-flex items-center gap-1.5 ${ev.isHoldout ? 'border-amber-500/60 bg-amber-500/10' : subCardCls}`}>
                <b>{ev.label}</b> ({ev.date}{ev.time ? ` ${ev.time}` : ''}{ev.eventLoc?.place ? ` • ${ev.eventLoc.place}` : ''})
                <button
                  type="button"
                  onClick={() => toggleHoldout(ev.id)}
                  title="Toggle between Training event and Blind Holdout validation event"
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${ev.isHoldout ? 'bg-amber-600 text-white border-amber-600' : btnSoftCls}`}
                >
                  {ev.isHoldout ? 'Holdout' : 'Train'}
                </button>
                <button type="button" onClick={() => setBirth((b) => ({ ...b, events: (b.events || []).filter((x) => x.id !== ev.id) }))}><Trash2 className="w-3 h-3 text-rose-500" /></button>
              </span>
            ))}
          </div>

          {calibRows.length > 0 && (
            <div className="overflow-x-auto max-h-72">
              <table className="w-full text-left font-mono text-[11px] border-collapse">
                <thead>
                  <tr className={`border-b ${darkMode ? 'border-slate-700' : 'border-slate-200'}`}>
                    <th className="py-1.5">Time</th><th>Delta</th><th>Asc SSL</th><th>Arc%</th><th>L13 BTR</th><th>Train</th><th>Holdout (Blind)</th><th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedCalibRows.map((r) => (
                    <tr key={`${r.dob || birth.dob}-${r.tob}`} className={`border-b ${r.isBestFit ? 'bg-emerald-500/10' : ''} ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                      <td className="py-1 font-bold">
                        {r.dob && r.dob !== birth.dob && <span className="mr-1 text-[10px] text-amber-500">{r.dob}</span>}
                        {r.tob}
                        {r.isBestFit && <span className="ml-1.5 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-sans">BEST</span>}
                      </td>
                      <td>{r.delta > 0 ? `+${r.delta}s` : `${r.delta}s`}</td>
                      <td className="text-indigo-500 font-bold">{r.ascSSL}</td>
                      <td>{r.arc}%</td>
                      <td>{r.btrScore}/5</td>
                      <td>{r.trainPassed ?? r.evRes.filter(Boolean).length}/{r.trainTotal ?? r.evRes.length}</td>
                      <td>{r.holdoutTotal > 0 ? `${r.holdoutPassed}/${r.holdoutTotal}` : '—'}</td>
                      <td>
                        <button type="button" onClick={() => onApplyTime(r.tob, r.dob)} className="text-indigo-500 font-bold hover:underline">Apply</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {btrSub === 'tattva' && (
        <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-extrabold text-sm">Moon 24-Hr Star/Sub Transitions ({birth.dob})</h3>
            <span className="px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-500 font-bold">
              Sunrise {tattva.sunriseStr} • Derived: {tattva.derivedTimeStr} • Start: {tattva.weekdayStart} • Tattva: {tattva.name} / Antara: {tattva.antaraTattva?.name} (YTH p.22 Sex: {tattva.genderBias}/{tattva.antaraTattva?.genderBias}, Pl: {tattva.planet})
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px]">
            {moon24.map(({ time, moon }) => (
              <div key={time} className={`p-2 rounded-xl border ${subCardCls}`}>
                <div className="font-bold">{time}</div>
                <div>{toSignDMS(moon.deg)}</div>
                <div className="text-indigo-500">{moon.rl}-{moon.stl}-{moon.sl}-{moon.ssl}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
