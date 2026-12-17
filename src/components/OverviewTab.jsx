import React, { useMemo } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Search, Shield, XCircle } from 'lucide-react';
import { toSignDMS } from '../ephemeris/constants.js';
import { APPENDIX_B_EVENTS } from '../data/appendixB.js';
import { QUICK_START_STEPS, translatePromise } from '../data/guidance.js';
import { evalPlanetStrict } from '../engine/promise.js';
import { GuideBanner, StatusBadge, getThemeTokens } from './ui.jsx';

const RADAR_IDS = [
  'h7_marriage', 'h10_promotion', 'h6_job', 'h2_wealth',
  'h9_foreign_travel', 'h4_property', 'h5_childbirth', 'h1_disease',
];

export default function OverviewTab({
  chart, kc, btrIntegrity, liveNow, todayStr,
  smartQuery, setSmartQuery, onFindDates, guideMode, darkMode,
}) {
  const { cardCls, subCardCls, inputCls, mutedCls } = getThemeTokens(darkMode);

  const smartMatches = useMemo(() => {
    const q = smartQuery.trim().toLowerCase();
    if (!q) return APPENDIX_B_EVENTS.slice(0, 8);
    return APPENDIX_B_EVENTS.filter((e) => e.name.toLowerCase().includes(q) || `h${e.house}`.includes(q)).slice(0, 12);
  }, [smartQuery]);

  return (
    <div className="space-y-4">
      {guideMode && (
        <GuideBanner darkMode={darkMode} title="4-Step KCIL Quick Start">
          {QUICK_START_STEPS.map((s, i) => `(${i + 1}) ${s}`).join(' ')}
        </GuideBanner>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Plain-English Event Search */}
        <div className={`lg:col-span-7 rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold flex items-center gap-2">
              <Search className="w-4 h-4 text-indigo-500" /> Smart Event Search (66 Selected Queries from Appendix B)
            </h2>
          </div>
          <input
            value={smartQuery}
            onChange={(e) => setSmartQuery(e.target.value)}
            placeholder="Type marriage, job, promotion, foreign travel, property, child, loan, health..."
            className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto">
            {smartMatches.map((ev) => {
              const pEval = evalPlanetStrict(chart, kc, chart.cusps[ev.primary - 1].ssl, ev, { isPrimaryCuspSSL: true });
              return (
                <div key={ev.id} title={translatePromise(pEval.status, ev.name)} className={`p-2.5 rounded-xl border flex flex-col justify-between gap-2 ${subCardCls}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-bold leading-snug">H{ev.house}: {ev.name}</div>
                    <StatusBadge status={pEval.status} dark={darkMode} />
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={mutedCls}>Pri:{ev.primary} | Sup:{ev.supporting.join(',')}</span>
                    <button
                      type="button"
                      onClick={() => onFindDates(ev.id)}
                      className="text-indigo-500 font-bold inline-flex items-center gap-0.5 hover:underline"
                    >
                      Find Dates <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Live Snapshot + BTR Coach */}
        <div className="lg:col-span-5 space-y-4">
          <div className={`rounded-2xl border p-4 space-y-2.5 text-xs ${cardCls}`}>
            <h2 className="text-sm font-extrabold flex items-center gap-2"><Clock className="w-4 h-4 text-indigo-500" /> Right Now Snapshot ({todayStr})</h2>
            <div className={`p-2.5 rounded-xl border font-mono ${subCardCls}`}>
              <div><b>5-Level Dasha:</b> {liveNow.d.MD} – {liveNow.d.AD} – {liveNow.d.PD} – {liveNow.d.SD} – {liveNow.d.PrD}</div>
              <div className={`mt-1 ${mutedCls}`}><b>Progressed Asc Era:</b> {toSignDMS(liveNow.pr.progAsc.deg)} (Sign Lord: {liveNow.pr.progAsc.rl})</div>
              <div className={`mt-1 ${mutedCls}`}><b>House System:</b> {chart.houseSystem} | <b>Badhaka:</b> H{chart.badhakaHouse}</div>
            </div>
          </div>

          <div className={`rounded-2xl border p-4 space-y-2.5 text-xs ${cardCls}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold flex items-center gap-2"><Shield className="w-4 h-4 text-emerald-500" /> BTR Readiness Coach (L13 5 Gates)</h2>
              <span className="font-bold text-indigo-500">{btrIntegrity.score}/5 Passed</span>
            </div>
            {btrIntegrity.isRounded && (
              <div className="p-2 rounded-lg bg-amber-500/15 text-amber-600 font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Birth time ends in rounded 5-min/00s — calibrate in BTR before exact timing.
              </div>
            )}
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {[
                ['G1: Asc → 1/7/10', btrIntegrity.g1],
                ['G2: Asc SSL ↔ Mo StL', btrIntegrity.g2],
                ['G3: SS-Arc Gender', btrIntegrity.g3],
                ['G4: Moon → 1/7/10', btrIntegrity.g4],
                ['G5: Prana → 1/7/10', btrIntegrity.g5],
                ['SSL² Gender Note', btrIntegrity.g3SSL2],
              ].map(([lbl, ok]) => (
                <div key={lbl} className={`px-2 py-1.5 rounded-lg border flex items-center justify-between ${subCardCls}`}>
                  <span>{lbl}</span>
                  {ok ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <XCircle className="w-3.5 h-3.5 text-rose-500" />}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 8-Domain Life Radar */}
      <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
        <h2 className="text-sm font-extrabold">8-Domain Life Radar (Current Bhukti: {liveNow.d.AD} / Antara: {liveNow.d.PD})</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          {RADAR_IDS.map((id) => {
            const ev = APPENDIX_B_EVENTS.find((e) => e.id === id);
            if (!ev) return null;
            const pri = evalPlanetStrict(chart, kc, chart.cusps[ev.primary - 1].ssl, ev, { isPrimaryCuspSSL: true });
            const adActive = evalPlanetStrict(chart, kc, liveNow.d.AD, ev).pass;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onFindDates(id)}
                className={`p-3 rounded-xl border text-left space-y-1.5 hover:border-indigo-500 transition ${subCardCls}`}
              >
                <div className="font-bold truncate">{ev.name}</div>
                <div className="flex items-center justify-between">
                  <StatusBadge status={pri.status} dark={darkMode} />
                  {adActive && <span className="text-[10px] font-bold text-emerald-500">Active AD</span>}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
