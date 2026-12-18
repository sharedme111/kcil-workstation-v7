import React, { useMemo, useState } from 'react';
import { Loader2, MapPin, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { CITY_PRESETS, PLANET_ORDER, toSignDMS } from '../ephemeris/constants.js';

import { explainBtrSummary } from '../data/guidance.js';
import { computeLiveRulingPlanets, computeTattvaAtBirth, evaluateGeneticalConnections, getMoon24hTransitions } from '../engine/btr.js';
import { rankCalibrationRows } from '../engine/uxHelpers.js';
import { EventPicker, GuideBanner, StatusBadge, getThemeTokens } from './ui.jsx';

export default function BtrTab({
  birth, setBirth, chart, kc, ayanMode, btrIntegrity,
  btrSub, setBtrSub,
  judgmentLoc, setJudgmentLoc,
  rpNow, setRpNow,
  calibRows, isSweepingBtr = false, onRunCalibration,
  newEvLabel, setNewEvLabel, newEvDate, setNewEvDate, newEvId, setNewEvId,
  onApplyTime, guideMode, onOpenLearn, darkMode,
}) {
  const { cardCls, subCardCls, inputCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);
  const [sortBestFit, setSortBestFit] = useState(true);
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
        {[['gates', '5-Gate BTR & Live 6-Level RP'], ['calib', '5-Clock Multi-Event Calibration'], ['tattva', 'Moon 24h & Tattva']].map(([id, lbl]) => (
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
                  value={rpLoc.place || ''}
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

      {btrSub === 'calib' && (
        <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-extrabold text-sm">5-Clock Multi-Event Calibration Sweep (±2 min, 15s step)</h3>
              <p className={`text-[11px] ${mutedCls}`}>Scientific Tip: Mark 1 known past event as <b>Holdout (Blind)</b> to verify your rectified birth second out-of-sample.</p>
            </div>
            <div className="flex items-center gap-2">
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
                {isSweepingBtr ? 'Sweeping ±2m...' : 'Run 5-Clock Sweep'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <input value={newEvLabel} onChange={(e) => setNewEvLabel(e.target.value)} placeholder="Event label (e.g. First Job)" className={`px-2.5 py-1.5 rounded-lg border ${inputCls}`} />
            <input type="date" value={newEvDate} onChange={(e) => setNewEvDate(e.target.value)} className={`px-2.5 py-1.5 rounded-lg border ${inputCls}`} />
            <div className="min-w-[230px] flex-1">
              <EventPicker value={newEvId} onChange={setNewEvId} darkMode={darkMode} compact />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!newEvLabel.trim()) return;
                setBirth((b) => ({ ...b, events: [...(b.events || []), { id: String(Date.now()), label: newEvLabel, date: newEvDate, eventId: newEvId, isHoldout: false }] }));
                setNewEvLabel('');
              }}
              className={`px-3 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1 ${btnSoftCls}`}
            >
              <Plus className="w-3.5 h-3.5" /> Add Event
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(birth.events || []).map((ev) => (
              <span key={ev.id} className={`px-2.5 py-1 rounded-lg border inline-flex items-center gap-1.5 ${ev.isHoldout ? 'border-amber-500/60 bg-amber-500/10' : subCardCls}`}>
                <b>{ev.label}</b> ({ev.date})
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
