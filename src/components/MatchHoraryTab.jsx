import React, { useMemo } from 'react';
import { BOOK_REFERENCE_CHARTS, toSignDMS } from '../ephemeris/constants.js';
import { castChart } from '../ephemeris/cusps.js';
import { APPENDIX_B_EVENTS } from '../data/appendixB.js';
import { GUIDE_BANNERS } from '../data/guidance.js';
import { analyzeKhullarChart } from '../engine/interlinks.js';
import { HORARY_2193, castHoraryChart, compareTwins, evaluateSevenStepMatch } from '../engine/horaryMatch.js';
import { GuideBanner, StatusBadge, getThemeTokens } from './ui.jsx';

export default function MatchHoraryTab({
  birth, chart, kc, ayanMode, selectedEvent,
  mthSub, setMthSub,
  partnerBirth, setPartnerBirth,
  horaryMode, setHoraryMode, horaryNum, setHoraryNum, rpNow,
  guideMode, darkMode,
}) {
  const { cardCls, subCardCls, inputCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);

  const partnerChart = useMemo(() => castChart(partnerBirth, { ayanMode, rotateHouse: 1 }), [partnerBirth, ayanMode]);
  const partnerKc = useMemo(() => analyzeKhullarChart(partnerChart), [partnerChart]);

  const matchRes = useMemo(() => {
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage') || selectedEvent;
    return evaluateSevenStepMatch(chart, kc, partnerChart, partnerKc, marEv);
  }, [chart, kc, partnerChart, partnerKc, selectedEvent]);

  const twinsRes = useMemo(() => compareTwins(chart, partnerChart), [chart, partnerChart]);

  const horaryData = useMemo(
    () => castHoraryChart(birth, rpNow, horaryMode, horaryNum, selectedEvent, ayanMode),
    [birth, rpNow, horaryMode, horaryNum, selectedEvent, ayanMode]
  );

  return (
    <div className="space-y-4 text-xs">
      {guideMode && <GuideBanner darkMode={darkMode} title="Match, Twins & Horary">{GUIDE_BANNERS.mth}</GuideBanner>}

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
            <h3 className="font-extrabold text-sm">7-Step Horoscope Matchmaking (Kalamsa Ch. 10)</h3>
            <select
              value=""
              onChange={(e) => {
                const ref = BOOK_REFERENCE_CHARTS.find((c) => c.id === e.target.value);
                if (ref) setPartnerBirth(ref.data);
              }}
              className={`px-2.5 py-1.5 rounded-lg border ${inputCls}`}
            >
              <option value="">Load Partner Preset ({partnerBirth.name})...</option>
              {BOOK_REFERENCE_CHARTS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className={`p-3 rounded-xl border ${subCardCls}`}><b>Step 1 — RP / Asc↔Moon Link:</b> <StatusBadge status={matchRes.step1 ? 'PASS' : 'FAIL'} dark={darkMode} /></div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}><b>Step 2 — {birth.name} 7th Promise:</b> <StatusBadge status={matchRes.aMar.status} dark={darkMode} /></div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}><b>Step 2 — {partnerBirth.name} 7th Promise:</b> <StatusBadge status={matchRes.bMar.status} dark={darkMode} /></div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}><b>Step 4 — Venus SSL ↔ Moon StL:</b> <StatusBadge status={matchRes.step4 ? 'PASS' : 'FAIL'} dark={darkMode} /></div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}><b>Step 5 — Progeny (5th Sub):</b> <StatusBadge status={matchRes.step5 ? 'PASS' : 'FAIL'} dark={darkMode} /></div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}><b>Step 7 — Overall Compatibility:</b> <StatusBadge status={matchRes.step7 ? 'PASS' : 'FAIL'} dark={darkMode} /></div>
          </div>
        </div>
      )}

      {mthSub === 'twins' && (
        <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
          <h3 className="font-extrabold text-sm">Side-by-Side Twins Verifier (Your True Horoscope Ch. 6)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <b>Twin 1 ({birth.name}):</b> Asc SSL = <b>{twinsRes.twin1.ascSSL}</b> • 3rd SSL = <b>{twinsRes.twin1.thirdSSL}</b> • Moon StL = <b>{twinsRes.twin1.moonStL}</b>
            </div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <b>Twin 2 ({partnerBirth.name}):</b> Asc SSL = <b>{twinsRes.twin2.ascSSL}</b> • 11th SSL = <b>{twinsRes.twin2.eleventhSSL}</b> • Moon StL = <b>{twinsRes.twin2.moonStL}</b>
            </div>
          </div>
          <div className={`p-2.5 rounded-xl border ${subCardCls}`}>
            <b>Distinct Ascendant SSLs:</b> <StatusBadge status={twinsRes.distinctAscSSL ? 'PASS' : 'FAIL'} dark={darkMode} />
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
            <span className={mutedCls}>Total Arcs Built: <b>{HORARY_2193.length}</b> (2187 + 6 sign splits)</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <div className="font-bold">Horary Ascendant</div>
              <div className="font-mono mt-1">{toSignDMS(horaryData.hChart.cusps[0].deg)} ({horaryData.hChart.cusps[0].rl}-{horaryData.hChart.cusps[0].stl}-{horaryData.hChart.cusps[0].sl}-{horaryData.hChart.cusps[0].ssl})</div>
            </div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <div className="font-bold">11th Cusp Fulfillment Gate (SSL: {horaryData.c11SSL})</div>
              <div className="mt-1"><StatusBadge status={horaryData.c11Eval.status} dark={darkMode} /></div>
            </div>
            <div className={`p-3 rounded-xl border ${subCardCls}`}>
              <div className="font-bold">Child Gender Check (5th SSL)</div>
              <div className="mt-1 font-bold text-indigo-500">{horaryData.childGender}</div>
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
