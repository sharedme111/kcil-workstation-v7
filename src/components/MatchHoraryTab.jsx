import React, { useMemo } from 'react';
import { MapPin } from 'lucide-react';
import { BOOK_REFERENCE_CHARTS, CITY_PRESETS, DEFAULT_DASHA_YEAR_DAYS, toSignDMS } from '../ephemeris/constants.js';
import { castChart } from '../ephemeris/cusps.js';
import { APPENDIX_B_EVENTS } from '../data/appendixB.js';
import { explainHoraryVerdict, explainMatchSummary } from '../data/guidance.js';
import { analyzeKhullarChart } from '../engine/interlinks.js';
import { HORARY_2193, castHoraryChart, compareTwins, evaluateSevenStepMatch } from '../engine/horaryMatch.js';
import { GuideBanner, StatusBadge, getThemeTokens } from './ui.jsx';

export default function MatchHoraryTab({
  birth, chart, kc, ayanMode, dashaYearDays = DEFAULT_DASHA_YEAR_DAYS, selectedEvent,
  mthSub, setMthSub,
  partnerBirth, setPartnerBirth,
  horaryMode, setHoraryMode, horaryNum, setHoraryNum,
  judgmentLoc, setJudgmentLoc, rpNow,
  guideMode, onOpenLearn, darkMode,
}) {
  const { cardCls, subCardCls, inputCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);
  const horLoc = judgmentLoc || birth;

  const partnerChart = useMemo(() => castChart(partnerBirth, { ayanMode, rotateHouse: 1 }), [partnerBirth, ayanMode]);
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

  const twinsRes = useMemo(() => compareTwins(chart, partnerChart, kc, partnerKc), [chart, partnerChart, kc, partnerKc]);

  const horaryData = useMemo(
    () => castHoraryChart(horLoc, rpNow, horaryMode, horaryNum, selectedEvent, ayanMode, birth.gender || 'M'),
    [horLoc, rpNow, horaryMode, horaryNum, selectedEvent, ayanMode, birth.gender]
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

      {mthSub === 'match' && (
        <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-extrabold text-sm">7-Step Horoscope Matchmaking (Kalamsa Ch. 10 — {matchRes.passedCount}/7 Pass)</h3>
            <select
              value=""
              onChange={(e) => {
                const ref = BOOK_REFERENCE_CHARTS.find((c) => c.id === e.target.value);
                if (ref) setPartnerBirth(ref.data);
              }}
              className={`px-2.5 py-1.5 rounded-lg border ${inputCls}`}
            >
              <option value="">Load Partner Preset ({partnerBirth.name}, {partnerBirth.gender})...</option>
              {BOOK_REFERENCE_CHARTS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          <p className={`text-[11px] leading-relaxed ${mutedCls}`}>{explainMatchSummary(matchRes)}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            <div className={`p-3 rounded-xl border ${subCardCls}`}><b>Step 1 — All 4 RPs Cross-Link:</b> <StatusBadge status={matchRes.step1 ? 'PASS' : 'FAIL'} dark={darkMode} /></div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <b>Step 2 — Individual 7th Promise:</b>{' '}
              <StatusBadge status={matchRes.aMar.status} dark={darkMode} /> / <StatusBadge status={matchRes.bMar.status} dark={darkMode} />
            </div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}><b>Step 3 — Mutual 7th SSL Link (D4):</b> <StatusBadge status={matchRes.step3 ? 'PASS' : 'FAIL'} dark={darkMode} /></div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <b>Step 4 — Divorce Guard (H7):</b> <StatusBadge status={matchRes.step4 ? 'PASS' : 'FAIL'} dark={darkMode} />
              <div className={`text-[10px] mt-1 ${mutedCls}`}>A:{matchRes.aDiv.status} • B:{matchRes.bDiv.status}</div>
            </div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <b>Step 5 — Progeny (D14: A=H{matchRes.progenyCuspA}, B=H{matchRes.progenyCuspB}):</b> <StatusBadge status={matchRes.step5 ? 'PASS' : 'FAIL'} dark={darkMode} />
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
              <b>Step 7 — 5-Yr Synchronized Marriage MD–AD–PD Overlaps ({matchRes.overlaps.length})</b>
              <StatusBadge status={matchRes.step7 ? 'PASS' : 'FAIL'} dark={darkMode} />
            </div>
            {matchRes.overlaps.length > 0 && (
              <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                {matchRes.overlaps.map((o, i) => (
                  <span key={i} className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20">
                    {o.startStr}→{o.endStr} (A:{o.dashaA} | B:{o.dashaB})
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
            <div className={`p-2.5 rounded-xl border flex justify-between ${subCardCls}`}><span>3rd/11th ↔ Co-Twin Asc</span><StatusBadge status={twinsRes.siblingCuspLinked ? 'PASS' : 'FAIL'} dark={darkMode} /></div>
            <div className={`p-2.5 rounded-xl border flex justify-between ${subCardCls}`}><span>Diverging Cusps</span><b>{twinsRes.cuspDiffs.length}/12</b></div>
          </div>
        </div>
      )}

      {mthSub === 'horary' && (
        <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <div className="flex flex-wrap items-center gap-3">
            <select value={horaryMode} onChange={(e) => setHoraryMode(e.target.value)} className={`px-3 py-1.5 rounded-xl border font-bold ${inputCls}`}>
              <option value="number">1–2193 Sub-Sub Number</option>
              <option value="prashna">Instant Prashna (Now)</option>
            </select>
            {horaryMode === 'number' && (
              <input type="number" min={1} max={2193} value={horaryNum} onChange={(e) => setHoraryNum(Number(e.target.value))} className={`w-28 px-3 py-1.5 rounded-xl border font-mono font-bold ${inputCls}`} />
            )}
            {setJudgmentLoc && (
              <div className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                <select
                  value={horLoc.place || ''}
                  onChange={(e) => {
                    const preset = CITY_PRESETS.find((c) => c.name === e.target.value);
                    if (preset) setJudgmentLoc({ place: preset.name, lat: preset.lat, lon: preset.lon, tzName: preset.tzName, tzOverride: '' });
                  }}
                  className={`px-2 py-1.5 rounded-xl border ${inputCls}`}
                >
                  {CITY_PRESETS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                </select>
              </div>
            )}
            <span className={mutedCls}>
              Judgment: <b>{horaryData.dStr} {horaryData.tStr}</b> ({horaryData.place}) • Vedic Day Lord: <b>{horaryData.dayLord}</b> • Total Arcs: <b>{HORARY_2193.length}</b>
            </span>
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
