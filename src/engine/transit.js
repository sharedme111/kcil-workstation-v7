import { DEFAULT_DASHA_YEAR_DAYS, PLANET_ORDER } from '../ephemeris/constants.js';
import { castChart } from '../ephemeris/cusps.js';
import { addCalendarDays, buildEventCastBirth, formatDateInTimezone } from '../ephemeris/swissWasm.js';
import { analyzeKhullarChart } from './interlinks.js';
import { evalPlanetStrict } from './promise.js';
import { computeDashaAt, enumerateSookshmaWindows, evalSubPeriodLord } from './dasha.js';

// Helper (Kalamsa Ch. 13 p. 295 & Ch. 14 pp. 246, 322, 356):
// A transit lord qualifies if it strictly passes OR appears in / signifies relevant cusps (expanded for Ra/Ke) without being DENIED!
function lordSignifiesInTransit(natalChart, natalKc, lord, ev, level = 'star') {
  const strict = evalPlanetStrict(natalChart, natalKc, lord, ev);
  if (strict.pass) return true;
  if (strict.denied) return false;
  const supporting = ev.usesBadhaka ? Array.from(new Set([...ev.supporting, natalChart.badhakaHouse])) : ev.supporting;
  const relPos = new Set([ev.primary, ...supporting]);
  for (const x of natalKc.expandNode(lord)) {
    const hSet = natalKc.housesOf(x, level);
    for (const h of hSet) if (relPos.has(h)) return true;
    const a = natalKc.analysis[x];
    if (a && a.inv.some((h) => relPos.has(h))) return true;
  }
  return false;
}

export function evalTransitPlanetL11(natalChart, natalKc, trChart, pCode, ev) {
  const tp = trChart.planets[pCode];
  const supporting = ev.usesBadhaka ? Array.from(new Set([...ev.supporting, natalChart.badhakaHouse])) : ev.supporting;
  const relPos = new Set([ev.primary, ...supporting]);
  const priSSL = natalChart.cusps[ev.primary - 1].ssl;

  const qualifies = (lord, level) => {
    if (evalPlanetStrict(natalChart, natalKc, lord, ev).pass) return true;
    for (const x of natalKc.expandNode(lord)) {
      const hSet = natalKc.housesOf(x, level);
      for (const h of hSet) if (relPos.has(h)) return true;
    }
    return false;
  };

  const rlPass = qualifies(tp.rl, 'star');
  const stlPass = qualifies(tp.stl, 'star');
  const slPass = qualifies(tp.sl, 'sub');
  const sslPass = qualifies(tp.ssl, 'ssl');
  const gate3 = rlPass && stlPass && slPass;
  const gatePass = rlPass && stlPass && slPass && sslPass;

  const excitationLinked = [tp.rl, tp.stl, tp.sl, tp.ssl].some((l) => natalKc.areRelated(l, priSSL));
  let excitationPass = rlPass && excitationLinked;

  let saturnDeathSignOk = true;
  if (ev.isDeath && pCode === 'Sa') {
    const c8 = natalChart.cusps[7];
    const cBad = natalChart.cusps[natalChart.badhakaHouse - 1];
    const deathSignCoRulers = new Set([c8.rl, c8.stl, c8.sl, c8.ssl, cBad.rl, cBad.stl, cBad.sl, cBad.ssl]);
    saturnDeathSignOk = natalKc.expandNode(tp.rl).some(
      (r) => deathSignCoRulers.has(r) || natalKc.areRelated(r, c8.ssl)
    );
    excitationPass = excitationPass && saturnDeathSignOk;
  }

  return { pCode, tp, rlPass, stlPass, slPass, sslPass, gate3, gatePass, excitationPass, saturnDeathSignOk };
}

export function evaluateZeroLongevity(natalChart, natalKc, trChart, activeDasha = null) {
  const trKc = analyzeKhullarChart(trChart);
  const eighthSSL = natalChart.cusps[7].ssl;
  const ascSSL = natalChart.cusps[0].ssl;
  const trMoonStL = trChart.planets.Mo.stl;
  const trAsc = trChart.cusps[0];
  const trAscSSL = trAsc.ssl;
  const tr8thSSL = trChart.cusps[7].ssl;

  const moonMatch = natalKc.areRelated(eighthSSL, trMoonStL);

  const natalKeyRulers = new Set([
    natalChart.cusps[0].rl, natalChart.cusps[0].stl, natalChart.cusps[0].sl, ascSSL,
    natalChart.cusps[7].rl, natalChart.cusps[7].stl, natalChart.cusps[7].sl, eighthSSL,
  ]);
  const evAscCoRulers = [trAsc.rl, trAsc.stl, trAsc.sl, trAsc.ssl];
  const natalAscOverlap = evAscCoRulers.filter((r) => natalKc.expandNode(r).some((x) => natalKeyRulers.has(x))).length >= 2
    || natalKc.areRelated(trAscSSL, eighthSSL)
    || natalKc.areRelated(trAscSSL, ascSSL);
  const deathAscMoonMatch = trKc.areRelated(trAsc.sl, trMoonStL) || trKc.areRelated(trAscSSL, trMoonStL);
  const ascMatch = natalAscOverlap && deathAscMoonMatch;

  const death8thMatch = trKc.areRelated(tr8thSSL, trMoonStL);

  const zlHouses = new Set([1, 8, 2, 7, natalChart.badhakaHouse]);
  let periodLordsMatch = false;
  let periodLordsChecked = [];
  if (activeDasha) {
    const lords = [activeDasha.MD, activeDasha.AD, activeDasha.PD].filter(Boolean);
    periodLordsChecked = lords.map((l) => {
      const a = natalKc.analysis[l];
      const allH = new Set([...(a?.inv || []), ...(a?.com || []), ...(a?.end || [])]);
      const hits = Array.from(allH).filter((h) => zlHouses.has(h));
      return { lord: l, hits, ok: hits.length >= 2 };
    });
    periodLordsMatch = periodLordsChecked.length > 0 && periodLordsChecked.every((x) => x.ok);
  }

  const trZlHouses = new Set([1, 8, 2, 7, trChart.badhakaHouse]);
  const trMoonLords = Array.from(new Set([trChart.planets.Mo.rl, trChart.planets.Mo.stl, trChart.planets.Mo.sl, trChart.planets.Mo.ssl]));
  const deathChartMoonCoRulersMatch = trMoonLords.filter((l) => {
    const a = trKc.analysis[l];
    const allH = new Set([...(a?.inv || []), ...(a?.com || []), ...(a?.end || [])]);
    return Array.from(allH).filter((h) => trZlHouses.has(h)).length >= 2;
  }).length >= 2;

  return {
    eighthSSL,
    tr8thSSL,
    trMoonStL,
    trAscSSL,
    moonMatch,
    natalAscOverlap,
    deathAscMoonMatch,
    ascMatch,
    death8thMatch,
    periodLordsMatch,
    deathChartMoonCoRulersMatch,
    periodLordsChecked,
    triggered: moonMatch,
    fullTriggered: moonMatch && ascMatch && death8thMatch && deathChartMoonCoRulersMatch && (activeDasha ? periodLordsMatch : true),
  };
}

export function evaluateNadiConjunctions(natalChart, trChart) {
  const hits = [];
  for (const tpCode of PLANET_ORDER) {
    const tp = trChart.planets[tpCode];
    for (const npCode of PLANET_ORDER) {
      const np = natalChart.planets[npCode];
      if (tp.rl === np.rl && tp.stl === np.stl && tp.sl === np.sl && tp.ssl === np.ssl) {
        hits.push({
          type: 'transit-natal',
          transitPlanet: tpCode,
          natalPlanet: npCode,
          arc: `${tp.sign.slice(0, 3)} (${tp.rl}-${tp.stl}-${tp.sl}-${tp.ssl})`,
        });
      }
    }
  }
  for (let i = 0; i < PLANET_ORDER.length; i++) {
    for (let j = i + 1; j < PLANET_ORDER.length; j++) {
      const p1 = PLANET_ORDER[i];
      const p2 = PLANET_ORDER[j];
      const t1 = trChart.planets[p1];
      const t2 = trChart.planets[p2];
      if (t1.rl === t2.rl && t1.stl === t2.stl && t1.sl === t2.sl && t1.ssl === t2.ssl) {
        hits.push({
          type: 'transit-transit',
          transitPlanet: p1,
          natalPlanet: p2,
          arc: `${t1.sign.slice(0, 3)} (${t1.rl}-${t1.stl}-${t1.sl}-${t1.ssl})`,
        });
      }
    }
  }
  return hits;
}

export function evaluateNadiLink(natalChart, natalKc, trChart, pCode = 'Ju') {
  const tp = trChart.planets[pCode];
  const sameSslArcHits = evaluateNadiConjunctions(natalChart, trChart);
  return {
    planet: pCode,
    trSignLord: tp.rl,
    trStarLord: tp.stl,
    sameSslArcHits,
    hasSameSslArc: sameSslArcHits.length > 0,
    linksAscSSL: natalKc.areRelated(tp.stl, natalChart.cusps[0].ssl),
    linksMoonStL: natalKc.areRelated(tp.stl, natalChart.planets.Mo.stl),
  };
}

// Book-faithful Luminary Agreement (Kalamsa Ch. 13 p. 295, Ch. 14 pp. 246, 322, 356 & YTH Ch. 5 p. 256):
// Moon Star Lord & Sun Sub (or Star) Lord relate to Primary SSL / its Star Lord AND appear in / signify relevant cusps.
// v8.0 Fix (YTH Ch. 5 p. 256 & Kalamsa Ch. 14 p. 373): ALL death events (incl. h1_suicide / h1_unnatural_death)
// MUST lock Transit Moon Star & Sun Sub/Star against the 8th Cusp SSL (and its Star Lord), NOT 1st Cusp SSL!
export function checkLuminaryLocks(natalChart, natalKc, tr, ev) {
  const targetCusp = ev.isDeath ? 8 : ev.primary;
  const priSSL = natalChart.cusps[targetCusp - 1].ssl;
  const priStar = natalChart.planets[priSSL].stl;
  const moStL = tr.planets.Mo.stl;
  const suSL = tr.planets.Su.sl;
  const suStL = tr.planets.Su.stl;

  const moRel = natalKc.areRelated(moStL, priSSL) || natalKc.areRelated(moStL, priStar);
  const moLock = moRel && lordSignifiesInTransit(natalChart, natalKc, moStL, ev, 'star');

  const suSubRel = natalKc.areRelated(suSL, priSSL) || natalKc.areRelated(suSL, priStar);
  const suStarRel = natalKc.areRelated(suStL, priSSL) || natalKc.areRelated(suStL, priStar);
  const suLock = (suSubRel && lordSignifiesInTransit(natalChart, natalKc, suSL, ev, 'sub'))
    || (suStarRel && lordSignifiesInTransit(natalChart, natalKc, suStL, ev, 'star'));

  return { targetCusp, priSSL, priStar, moLock, suLock };
}

export function evaluateTransitDay(natalChart, natalKc, birth, dateStr, timeStr, ev, opts = {}) {
  const { ayanMode = 'hourly', dashaYearDays = DEFAULT_DASHA_YEAR_DAYS, eventLoc = null } = opts;
  const evBirth = buildEventCastBirth(birth, dateStr, timeStr, eventLoc);
  const tr = castChart(evBirth, { ayanMode, rotateHouse: 1 });
  const da = computeDashaAt(natalChart.utcMs, natalChart.planets.Mo.deg, tr.utcMs, dashaYearDays);
  const excP = ev.inauspicious ? 'Sa' : 'Ju';
  const trRows = Array.from(new Set([da.MD, da.AD, da.PD, da.SD, da.PrD, 'Ju', 'Sa', 'Su', 'Mo']))
    .map((p) => evalTransitPlanetL11(natalChart, natalKc, tr, p, ev));
  const excRow = trRows.find((r) => r.pCode === excP);
  const { priSSL, moLock, suLock } = checkLuminaryLocks(natalChart, natalKc, tr, ev);
  const zeroLon = evaluateZeroLongevity(natalChart, natalKc, tr, da);
  const nadi = evaluateNadiLink(natalChart, natalKc, tr, excP);

  return {
    tr,
    da,
    priSSL,
    excP,
    excitationPass: Boolean(excRow?.excitationPass),
    trRows,
    moLock,
    suLock,
    zeroLongevity: zeroLon.triggered,
    zeroLonDetails: zeroLon,
    nadi,
  };
}

// v8.0 Full-Window Stage 5 Scanner: NO silent 20-day truncation, includes SD/PrD qualification + Nadi + Live RP bonus!
export function sweepStage5And6(natalChart, natalKc, birth, win, ev, opts = {}) {
  if (!win) return { hits: [], lagnaHits: [], sookshmaWindows: [], scannedDays: 0, totalWindowDays: 0, totalQualifyingDays: 0 };
  const {
    ayanMode = 'hourly',
    dashaYearDays = DEFAULT_DASHA_YEAR_DAYS,
    eventLoc = null,
    liveRPs = null,
    useLiveRPs = false,
    maxDays = 365,
    topLimit = 25,
    checkpoints = ['00:00:00', '06:00:00', '12:00:00', '18:00:00'],
  } = opts;
  const loc = eventLoc || birth;
  const excP = ev.inauspicious ? 'Sa' : 'Ju';
  const totalWindowDays = Math.max(1, Math.ceil((win.endMs - win.startMs) / 86400000));
  const span = Math.min(maxDays, totalWindowDays);
  const startDateLocal = formatDateInTimezone(new Date(win.startMs), loc.tzName || 'Asia/Kolkata', eventLoc?.tzOverride ?? '', Number(loc.lon)).dob;

  const sookshmaWindows = enumerateSookshmaWindows(natalChart.utcMs, natalChart.planets.Mo.deg, win, natalChart, natalKc, ev, dashaYearDays);
  const sdEvalCache = {};
  const prdEvalCache = {};
  const getSdEval = (p) => {
    if (!sdEvalCache[p]) sdEvalCache[p] = evalSubPeriodLord(natalChart, natalKc, p, ev, { strictEssential: false, allowSupport: true });
    return sdEvalCache[p];
  };
  const getPrdEval = (p) => {
    if (!prdEvalCache[p]) prdEvalCache[p] = evalSubPeriodLord(natalChart, natalKc, p, ev, { strictEssential: false, allowSupport: true });
    return prdEvalCache[p];
  };
  const rpSet = useLiveRPs && liveRPs ? new Set(liveRPs.qualifiedAllRPs || []) : null;

  const strictHits = [];
  const cascadeHits = [];
  const luminaryHits = [];

  for (let d = 0; d <= span; d++) {
    const dateStr = addCalendarDays(startDateLocal, d);
    let bestStrict = null;
    let bestCascade = null;
    let bestLuminary = null;

    for (const cpTime of checkpoints) {
      const evBirth = buildEventCastBirth(birth, dateStr, cpTime, eventLoc);
      const tr = castChart(evBirth, { ayanMode, rotateHouse: 1 });
      const da = computeDashaAt(natalChart.utcMs, natalChart.planets.Mo.deg, tr.utcMs, dashaYearDays);
      const { moLock, suLock } = checkLuminaryLocks(natalChart, natalKc, tr, ev);
      if (!moLock || !suLock) continue;

      const excL11 = evalTransitPlanetL11(natalChart, natalKc, tr, excP, ev);
      const adL11 = evalTransitPlanetL11(natalChart, natalKc, tr, da.AD, ev);
      const pdL11 = evalTransitPlanetL11(natalChart, natalKc, tr, da.PD, ev);
      const sdL11 = evalTransitPlanetL11(natalChart, natalKc, tr, da.SD, ev);
      const sdEval = getSdEval(da.SD);
      const prdEval = getPrdEval(da.PrD);
      const nadiHits = evaluateNadiConjunctions(natalChart, tr);
      const rpMatch = Boolean(rpSet && (rpSet.has(da.SD) || rpSet.has(da.PrD)));

      let tier = null;
      let tierBase = 0;
      if (excL11.gatePass && excL11.excitationPass && (adL11.gatePass || pdL11.gatePass)) {
        tier = 'STRICT_4/4';
        tierBase = 60;
      } else if (excL11.gate3 && excL11.excitationPass && (adL11.gate3 || pdL11.gate3)) {
        tier = 'CASCADE_3/4';
        tierBase = 44;
      } else if (excL11.rlPass && (adL11.rlPass || pdL11.rlPass)) {
        tier = 'LUMINARY_ALIGNED';
        tierBase = 28;
      }
      if (!tier) continue;

      const dayScore = Math.min(100, tierBase
        + (sdEval.pass ? 18 : 0)
        + (prdEval.pass ? 10 : 0)
        + (sdL11.gate3 ? 6 : 0)
        + (nadiHits.length > 0 ? 4 : 0)
        + (rpMatch ? 4 : 0));

      const row = {
        date: dateStr,
        hitTime: cpTime.slice(0, 5),
        sd: da.SD,
        prd: da.PrD,
        sdStatus: sdEval.status,
        sdPass: sdEval.pass,
        prdStatus: prdEval.status,
        prdPass: prdEval.pass,
        excP,
        exc4: excL11.gatePass,
        excitationPass: excL11.excitationPass,
        dashaPass4: adL11.gatePass && pdL11.gatePass,
        moStL: tr.planets.Mo.stl,
        suSL: tr.planets.Su.sl,
        nadiCount: nadiHits.length,
        rpMatch,
        tier,
        dayScore,
      };

      if (tier === 'STRICT_4/4' && (!bestStrict || row.dayScore > bestStrict.dayScore)) {
        bestStrict = row;
      } else if (tier === 'CASCADE_3/4' && (!bestCascade || row.dayScore > bestCascade.dayScore)) {
        bestCascade = row;
      } else if (tier === 'LUMINARY_ALIGNED' && (!bestLuminary || row.dayScore > bestLuminary.dayScore)) {
        bestLuminary = row;
      }
    }

    if (bestStrict) strictHits.push(bestStrict);
    else if (bestCascade) cascadeHits.push(bestCascade);
    else if (bestLuminary) luminaryHits.push(bestLuminary);
  }

  const allPool = strictHits.length > 0
    ? strictHits
    : cascadeHits.length > 0
      ? cascadeHits
      : luminaryHits;

  const ranked = [...allPool].sort((a, b) => (b.dayScore - a.dayScore) || a.date.localeCompare(b.date));
  const hits = ranked.slice(0, topLimit);
  const sweepDate = hits[0]?.date || win.startStr;
  const lagnaHits = sweepDailyLagna(natalChart, natalKc, birth, sweepDate, ev, opts);
  return {
    hits,
    lagnaHits,
    sookshmaWindows,
    scannedDays: span,
    totalWindowDays,
    totalQualifyingDays: allPool.length,
  };
}

// v8.0 High-Precision Stage 6 Event-Ascendant & Prana Clock Scanner (Default 2-min resolution, configurable 1m/2m/5m/15m)
export function sweepDailyLagna(natalChart, natalKc, birth, sweepDate, ev, opts = {}) {
  const {
    ayanMode = 'hourly',
    dashaYearDays = DEFAULT_DASHA_YEAR_DAYS,
    eventLoc = null,
    liveRPs = null,
    useLiveRPs = false,
    stepMin = 2,
    maxSlots = 18,
  } = opts;
  const step = Math.max(1, Math.min(15, Math.round(Number(stepMin) || 2)));
  const rpSet = useLiveRPs && liveRPs ? new Set(liveRPs.qualifiedAllRPs || []) : null;
  const prdCache = {};
  const sdCache = {};
  const checkPrd = (p) => {
    if (!prdCache[p]) prdCache[p] = evalSubPeriodLord(natalChart, natalKc, p, ev, { strictEssential: false, allowSupport: true });
    return prdCache[p];
  };
  const checkSd = (p) => {
    if (!sdCache[p]) sdCache[p] = evalSubPeriodLord(natalChart, natalKc, p, ev, { strictEssential: false, allowSupport: true });
    return sdCache[p];
  };

  const fmtMin = (m) => {
    const clamped = Math.max(0, Math.min(1439, m));
    return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(2, '0')}:00`;
  };

  const rawPoints = [];
  for (let mins = 0; mins < 1440; mins += step) {
    const tStr = fmtMin(mins);
    const evBirth = buildEventCastBirth(birth, sweepDate, tStr, eventLoc);
    const tr = castChart(evBirth, { ayanMode, rotateHouse: 1 });
    const trKc = analyzeKhullarChart(tr);
    const asc = tr.cusps[0];
    const da = computeDashaAt(natalChart.utcMs, natalChart.planets.Mo.deg, tr.utcMs, dashaYearDays);

    const natalSslOk = lordSignifiesInTransit(natalChart, natalKc, asc.ssl, ev, 'ssl');
    const transitSslOk = lordSignifiesInTransit(tr, trKc, asc.ssl, ev, 'ssl');
    const moRel = natalKc.areRelated(asc.ssl, tr.planets.Mo.stl) || natalKc.areRelated(asc.sl, tr.planets.Mo.stl);
    if (!natalSslOk || !moRel) continue;

    const ascCoRulers = [asc.rl, asc.stl, asc.sl, asc.ssl];
    const natalCoCount = ascCoRulers.filter((l, idx) => lordSignifiesInTransit(natalChart, natalKc, l, ev, idx < 2 ? 'star' : idx === 2 ? 'sub' : 'ssl')).length;
    const transitCoCount = ascCoRulers.filter((l, idx) => lordSignifiesInTransit(tr, trKc, l, ev, idx < 2 ? 'star' : idx === 2 ? 'sub' : 'ssl')).length;
    const sdEval = checkSd(da.SD);
    const prdEval = checkPrd(da.PrD);
    const rpMatch = Boolean(rpSet && (rpSet.has(asc.ssl) || rpSet.has(da.PrD)));

    const exactMatch = natalSslOk && transitSslOk && moRel && prdEval.pass && natalCoCount >= 3;
    const slotScore = (exactMatch ? 40 : 18)
      + (prdEval.pass ? 22 : 0)
      + (sdEval.pass ? 12 : 0)
      + (transitSslOk ? 10 : 0)
      + natalCoCount * 2.5
      + transitCoCount * 1.5
      + (rpMatch ? 6 : 0);

    rawPoints.push({
      mins,
      date: sweepDate,
      time: tStr,
      ascSign: asc.sign,
      sl: asc.sl,
      ssl: asc.ssl,
      sd: da.SD,
      prana: da.PrD,
      sdPass: sdEval.pass,
      pranaPass: prdEval.pass,
      natalCoCount,
      transitCoCount,
      transitOk: transitSslOk,
      rpMatch,
      exactMatch,
      score: Math.round(Math.min(100, slotScore)),
    });
  }

  const merged = [];
  for (const pt of rawPoints) {
    const prev = merged[merged.length - 1];
    if (
      prev
      && pt.mins - prev.endMins <= step
      && prev.ascSign === pt.ascSign
      && prev.sl === pt.sl
      && prev.ssl === pt.ssl
      && prev.prana === pt.prana
    ) {
      prev.endMins = pt.mins;
      prev.endTime = fmtMin(pt.mins + step - 1);
      prev.durationMin = prev.endMins - prev.startMins + step;
      if (pt.score > prev.score) {
        prev.score = pt.score;
        prev.time = pt.time;
      }
      prev.exactMatch = prev.exactMatch || pt.exactMatch;
      prev.transitOk = prev.transitOk || pt.transitOk;
      prev.rpMatch = prev.rpMatch || pt.rpMatch;
    } else {
      merged.push({
        ...pt,
        startMins: pt.mins,
        endMins: pt.mins,
        startTime: pt.time,
        endTime: fmtMin(pt.mins + step - 1),
        durationMin: step,
      });
    }
  }

  return merged
    .sort((a, b) => (Number(b.exactMatch) - Number(a.exactMatch)) || (b.score - a.score) || (a.startMins - b.startMins))
    .slice(0, maxSlots);
}
