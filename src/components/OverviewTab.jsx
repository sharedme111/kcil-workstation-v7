import React, { useMemo } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Flame, Search, Shield, Sparkles, X, XCircle } from 'lucide-react';
import { toSignDMS } from '../ephemeris/constants.js';
import { APPENDIX_B_EVENTS, APPENDIX_B_META } from '../data/appendixB.js';
import { explainBtrSummary, translatePromise } from '../data/guidance.js';
import { computeActiveRightNowThemes, evalPlanetStrict } from '../engine/promise.js';
import { QUICK_SEARCH_CHIPS, filterSmartEvents } from '../engine/uxHelpers.js';
import { GuideBanner, InfoTip, StatusBadge, getThemeTokens } from './ui.jsx';

const RADAR_IDS = [
  'h7_marriage', 'h10_promotion', 'h6_job', 'h2_wealth',
  'h9_foreign_travel', 'h4_property', 'h5_childbirth', 'h1_disease',
];

export default function OverviewTab({
  birth, chart, kc, btrIntegrity, liveNow, todayStr,
  practitionerMode = false,
  smartQuery, setSmartQuery, onFindDates, onOpenBtr, onOpenHorary, guideMode, onOpenLearn, darkMode,
}) {
  const { cardCls, subCardCls, inputCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);

  // UX Fix #8: Show 8 popular everyday goals when search is empty (never raw H1 Disease/Death!)
  const smartMatches = useMemo(() => filterSmartEvents(smartQuery, 12), [smartQuery]);

  const activeThemes = useMemo(
    () => computeActiveRightNowThemes(chart, kc, liveNow.d, { includeSensitive: practitionerMode, limit: 6 }),
    [chart, kc, liveNow.d, practitionerMode]
  );

  return (
    <div className="space-y-4">
      {guideMode && (
        <GuideBanner darkMode={darkMode} cardKey="overview" onOpenLearn={onOpenLearn} />
      )}

      {/* Reverse Dasha Consultation Card ("What Is Active Right Now?") */}
      <div className={`rounded-2xl border p-4 space-y-3 text-xs ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-500" /> What Is Active Right Now? ({liveNow.d.MD} – {liveNow.d.AD} – {liveNow.d.PD})
            </h2>
            <p className={`text-[11px] mt-0.5 ${mutedCls}`}>
              Automatic reverse scan across all 125 S.P. Khullar topics promised natally and activated by your running Mahadasha, Bhukti &amp; Antara.
            </p>
          </div>
          <span className="font-mono text-[11px] px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-500 font-bold">
            {activeThemes.totalOpportunities} Opportunities • {activeThemes.totalCautions} Cautions
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className={`p-3 rounded-xl border space-y-2 ${subCardCls}`}>
            <div className="font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" /> Top Active Opportunities (Click to Time Dates)
            </div>
            {activeThemes.opportunities.length === 0 ? (
              <div className={mutedCls}>No strong auspicious events simultaneously pass Natal Promise + current AD &amp; PD.</div>
            ) : (
              <div className="space-y-1.5">
                {activeThemes.opportunities.map((item) => (
                  <button
                    key={item.ev.id}
                    type="button"
                    onClick={() => onFindDates(item.ev.id)}
                    className={`w-full p-2 rounded-lg border text-left flex items-center justify-between gap-2 hover:border-emerald-500 transition ${cardCls}`}
                  >
                    <div>
                      <div className="font-bold">H{item.ev.house}: {item.ev.name}</div>
                      <div className={`text-[10px] ${mutedCls}`}>{item.strengthLabel} ({item.strengthScore}%) • AD:{item.adStatus} • PD:{item.pdStatus}</div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className={`p-3 rounded-xl border space-y-2 ${subCardCls}`}>
            <div className="font-extrabold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" /> Active Areas Needing Care / Caution
            </div>
            {activeThemes.cautions.length === 0 ? (
              <div className={mutedCls}>No major inauspicious themes simultaneously activated in current AD &amp; PD.</div>
            ) : (
              <div className="space-y-1.5">
                {activeThemes.cautions.map((item) => (
                  <button
                    key={item.ev.id}
                    type="button"
                    onClick={() => onFindDates(item.ev.id)}
                    className={`w-full p-2 rounded-lg border text-left flex items-center justify-between gap-2 hover:border-amber-500 transition ${cardCls}`}
                  >
                    <div>
                      <div className="font-bold">H{item.ev.house}: {item.ev.name}</div>
                      <div className={`text-[10px] ${mutedCls}`}>{item.strengthLabel} ({item.strengthScore}%) • AD:{item.adStatus} • PD:{item.pdStatus}</div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Plain-English Event Search */}
        <div className={`lg:col-span-7 rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <div className="flex items-center justify-between flex-wrap gap-1">
            <h2 className="text-sm font-extrabold flex items-center gap-2">
              <Search className="w-4 h-4 text-indigo-500" /> Smart Event Search ({APPENDIX_B_META.title})
            </h2>
            <span className={`text-[11px] ${mutedCls}`}>{smartQuery ? `${smartMatches.length} matches` : 'Popular life goals'}</span>
          </div>

          <div className="relative">
            <input
              value={smartQuery}
              onChange={(e) => setSmartQuery(e.target.value)}
              placeholder="Search any of 125 topics: marriage, job, promotion, foreign, house, loan, child, transfer..."
              className={`w-full px-3 pr-8 py-2 rounded-xl border text-xs ${inputCls}`}
            />
            {smartQuery && (
              <button
                type="button"
                onClick={() => setSmartQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* One-click topic filter chips */}
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {QUICK_SEARCH_CHIPS.map((ch) => {
              const active = smartQuery.trim().toLowerCase() === ch.query;
              return (
                <button
                  key={ch.label}
                  type="button"
                  onClick={() => setSmartQuery(active ? '' : ch.query)}
                  className={`px-2.5 py-0.5 rounded-full border font-semibold transition ${
                    active ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls
                  }`}
                >
                  {ch.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto">
            {smartMatches.length === 0 ? (
              <div className={`col-span-2 p-4 rounded-xl border text-center text-xs ${subCardCls}`}>
                No topics matched "{smartQuery}". Try a broader word like "marriage", "job", "house", or "H10".
              </div>
            ) : smartMatches.map((ev) => {
              const pEval = evalPlanetStrict(chart, kc, chart.cusps[ev.primary - 1].ssl, ev, { isPrimaryCuspSSL: true });
              const plainText = translatePromise(pEval.status, ev.name);
              return (
                <div key={ev.id} title={plainText} className={`p-2.5 rounded-xl border flex flex-col justify-between gap-1.5 ${subCardCls}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-bold leading-snug">H{ev.house}: {ev.name}</div>
                    <StatusBadge status={pEval.status} dark={darkMode} />
                  </div>
                  {guideMode && (
                    <div className={`text-[10.5px] leading-snug line-clamp-2 ${mutedCls}`}>{plainText}</div>
                  )}
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={mutedCls}>Pri:H{ev.primary} | Sup:[{ev.supporting.join(',')}]</span>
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
            <div className={`p-2.5 rounded-xl border font-mono space-y-1 ${subCardCls}`}>
              <div>
                <InfoTip label="5-Level Dasha:" tip="MD (years) – AD (months) – PD (weeks) – SD (days) – PrD (hours) running right now." className="font-bold" />{' '}
                {liveNow.d.MD} – {liveNow.d.AD} – {liveNow.d.PD} – {liveNow.d.SD} – {liveNow.d.PrD}
              </div>
              <div className={mutedCls}>
                <InfoTip label="Progressed Asc Era:" tip="Your Ascendant slowly progresses forward across your life at Vimshottari speed." className="font-bold" />{' '}
                {toSignDMS(liveNow.pr.progAsc.deg)} (Sign Lord: {liveNow.pr.progAsc.rl})
              </div>
              <div className={mutedCls}>
                <b>House System:</b> {chart.houseSystem} |{' '}
                <InfoTip label={`Badhaka: H${chart.badhakaHouse}`} tip="Obstructing house determined by Ascendant modality (Movable=H11, Fixed=H9, Common=H7)." className="font-bold" />
              </div>
            </div>
          </div>

          <div className={`rounded-2xl border p-4 space-y-2.5 text-xs ${cardCls}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold flex items-center gap-2"><Shield className="w-4 h-4 text-emerald-500" /> BTR Readiness Coach (L13 5 Gates)</h2>
              <span className="font-bold text-indigo-500">{btrIntegrity.score}/5 Passed</span>
            </div>
            <p className={`text-[11px] leading-relaxed ${mutedCls}`}>{explainBtrSummary(btrIntegrity, birth?.tob)}</p>
            {btrIntegrity.isRounded && (
              <div className="p-2 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-300 font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Birth time ends in rounded 5-min/00s — calibrate in Rectification (BTR) before exact timing.
              </div>
            )}
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {[
                ['Gate 1: Asc → 1/7/10', btrIntegrity.g1, 'Ascendant co-rulers link to 1/7/10 and Asc SSL connects to House 10 (Key to Learn L13).'],
                ['Gate 2: Asc SSL ↔ Moon Star', btrIntegrity.g2, 'Ascendant SSL (or 1st Bhava Virtual SSL) relates to Birth Moon Star Lord.'],
                ['Gate 3: Gender (SS-Arc)', btrIntegrity.g3, 'Birth gender matches Odd/Even Ascendant sign & 50% SS-Arc half (or all-same-gender SSL exception).'],
                ['Gate 4: Moon & Sun → 1/7/10', btrIntegrity.g4, 'Moon & Sun co-rulers link to houses 1, 7, or 10 (Your True Horoscope Ch. 5).'],
                ['Gate 5: Birth Prana → 1/7/10', btrIntegrity.g5, 'Birth Prana Dasha lord links to at least two of houses 1, 7, and 10 (or appears directly in them).'],
                ['SSL² Gender Note', btrIntegrity.g3SSL2, 'Supporting check: sign gender of the SSL of the Ascendant SSL.'],
              ].map(([lbl, ok, tip]) => (
                <div key={lbl} title={tip} className={`px-2 py-1.5 rounded-lg border flex items-center justify-between cursor-help ${subCardCls}`}>
                  <span>{lbl}</span>
                  {ok ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <XCircle className="w-3.5 h-3.5 text-rose-500" />}
                </div>
              ))}
            </div>
            {(onOpenBtr || onOpenHorary) && (
              <div className="flex flex-wrap gap-2 pt-1">
                {onOpenBtr && (
                  <button type="button" onClick={onOpenBtr} className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                    Calibrate in BTR
                  </button>
                )}
                {onOpenHorary && (
                  <button type="button" onClick={onOpenHorary} className={`px-2.5 py-1 rounded-lg border font-bold ${btnSoftCls}`}>
                    No Exact Time? Use Horary
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 8-Domain Life Radar */}
      <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
        <div className="flex items-center justify-between flex-wrap gap-1">
          <h2 className="text-sm font-extrabold">8-Domain Life Radar (Current Bhukti: {liveNow.d.AD} / Antara: {liveNow.d.PD})</h2>
          <span className={`text-[11px] ${mutedCls}`}>Click any card to open its 6-Stage Exact Date Finder</span>
        </div>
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
                title={translatePromise(pri.status, ev.name)}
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
