import { DEFAULT_DASHA_YEAR_DAYS, KTAS_DASHA_YEAR_DAYS } from '../ephemeris/constants.js';
import { castChart } from '../ephemeris/cusps.js';
import { buildEventCastBirth } from '../ephemeris/swissWasm.js';
import { enumerateQualifyingWindows } from './dasha.js';
import { evaluateProgressedLock, evaluateStage2ErasInRange } from './progression.js';
import { evaluateNatalPromise } from './promise.js';
import { checkLuminaryLocks, evalTransitPlanetL11 } from './transit.js';

/**
 * v8.0 Multi-Clock Convergence Ranker:
 * Unifies all 4 S.P. Khullar Timing Clocks + optional Lesson 14 Live Ruling Planets into a single
 * ranked list of bounded event windows (0-100 Convergence Score) so the user immediately sees
 * the Top 3 highest-probability windows instead of an unranked chronological list.
 */
export function rankEventWindows(natalChart, natalKc, birth, ev, startDate, endDate, opts = {}) {
  const {
    ayanMode = 'hourly',
    dashaYearDays = DEFAULT_DASHA_YEAR_DAYS,
    progYearDays = KTAS_DASHA_YEAR_DAYS,
    eventLoc = null,
    liveRPs = null,
    useLiveRPs = false,
    maxWindows = 200,
    maxScored = 200,
  } = opts;

  const promise = evaluateNatalPromise(natalChart, natalKc, ev);
  const stage1Denied = promise.overall === 'DENIED';
  const eras = evaluateStage2ErasInRange(natalChart, natalKc, startDate, endDate, ev, progYearDays);
  const rawWindows = enumerateQualifyingWindows(natalChart, natalKc, ev, startDate, endDate, dashaYearDays, maxWindows, birth);

  const rpDirectSet = useLiveRPs && liveRPs ? new Set(liveRPs.rpAscRanked || []) : null;
  const rpAllSet = useLiveRPs && liveRPs ? new Set(liveRPs.qualifiedAllRPs || []) : null;
  const excP = ev.inauspicious ? 'Sa' : 'Ju';

  const statusPts = (st) => {
    if (st === 'DIRECT') return 10;
    if (st === 'INDIRECT') return 8.5;
    if (st === 'CO_RULER_PASS') return 8;
    if (st === 'OBSTRUCTED') return 6.5;
    if (st === 'SUPPORT') return 5;
    return 0;
  };

  const toScore = rawWindows.slice(0, maxScored);
  const ranked = toScore.map((w) => {
    const midMs = (w.startMs + w.endMs) / 2;
    const midYear = new Date(midMs).getUTCFullYear();
    const midDate = new Date(midMs).toISOString().slice(0, 10);

    const eraMatch = eras.find((e) => midYear >= e.startYear && midYear <= e.endYear) || eras[0] || null;
    const eraPts = eraMatch ? (eraMatch.rlPass ? 15 : eraMatch.pass ? 10 : 0) : 0;

    const dashaRaw = statusPts(w.mStatus) * 0.8 + statusPts(w.aStatus) * 1.1 + statusPts(w.pStatus) * 1.1;
    const dashaPts = Math.min(30, Math.round(dashaRaw * 0.72 + (w.coveragePct || 50) * 0.08));

    const s4 = evaluateProgressedLock(natalChart, natalKc, birth, w, ev, progYearDays, eventLoc);
    let progPts = 0;
    if (s4) {
      if (s4.ascNatalPass) progPts += 8;
      if (s4.mdProgOk) progPts += 4;
      if (s4.adProg?.pass) progPts += 7;
      if (s4.pdProg?.pass) progPts += 6;
      if (s4.indepPriPass) progPts += 5;
    }

    const evBirth = buildEventCastBirth(birth, midDate, '12:00:00', eventLoc);
    const trMid = castChart(evBirth, { ayanMode, rotateHouse: 1 });
    const excMid = evalTransitPlanetL11(natalChart, natalKc, trMid, excP, ev);
    const adMid = evalTransitPlanetL11(natalChart, natalKc, trMid, w.ad, ev);
    const pdMid = evalTransitPlanetL11(natalChart, natalKc, trMid, w.pd, ev);
    const lumMid = checkLuminaryLocks(natalChart, natalKc, trMid, ev);
    let trPts = 0;
    if (excMid.gatePass && excMid.excitationPass) trPts += 7;
    else if (excMid.gate3 && excMid.excitationPass) trPts += 5;
    else if (excMid.rlPass) trPts += 2;
    if (adMid.gate3 || pdMid.gate3) trPts += 5;
    else if (adMid.rlPass || pdMid.rlPass) trPts += 2;
    if (lumMid.moLock && lumMid.suLock) trPts += 3;
    else if (lumMid.moLock || lumMid.suLock) trPts += 1.5;
    trPts = Math.min(15, trPts);

    let rpPts = 0;
    let rpMatchCount = 0;
    if (rpAllSet) {
      for (const lord of [w.md, w.ad, w.pd]) {
        if (rpDirectSet?.has(lord)) {
          rpPts += 3.5;
          rpMatchCount += 1;
        } else if (rpAllSet.has(lord)) {
          rpPts += 2;
          rpMatchCount += 1;
        }
      }
      rpPts = Math.min(10, Math.round(rpPts));
    }

    const maxRaw = rpAllSet ? 100 : 90;
    const rawTotal = eraPts + dashaPts + progPts + trPts + rpPts;
    const convergenceScore = Math.min(100, Math.round((rawTotal / maxRaw) * 100));
    const convergenceTier = convergenceScore >= 80
      ? 'PEAK'
      : convergenceScore >= 65
        ? 'STRONG'
        : convergenceScore >= 48
          ? 'GOOD'
          : 'MODERATE';

    return {
      ...w,
      midDate,
      eraPass: Boolean(eraMatch?.pass),
      eraSign: eraMatch?.sign || '',
      progLocked: Boolean(s4?.locked),
      progAscPass: Boolean(s4?.ascNatalPass),
      progAdPass: Boolean(s4?.adProg?.pass),
      progPdPass: Boolean(s4?.pdProg?.pass),
      stage4: s4,
      transitPulse: trPts,
      rpMatchCount,
      rpConfirmed: rpMatchCount >= 2,
      breakdown: { eraPts, dashaPts, progPts, trPts, rpPts },
      convergenceScore,
      convergenceTier,
    };
  });

  const sortedByRank = [...ranked].sort(
    (a, b) => (b.convergenceScore - a.convergenceScore)
      || (Number(b.progLocked) - Number(a.progLocked))
      || (a.startMs - b.startMs)
  );

  return {
    windows: sortedByRank,
    chronological: ranked,
    topWindows: sortedByRank.slice(0, 3),
    eras,
    totalQualifying: rawWindows.length,
    truncated: rawWindows.length > maxScored,
    useLiveRPs: Boolean(rpAllSet),
    stage1Denied,
    promiseStatus: promise.overall,
  };
}
