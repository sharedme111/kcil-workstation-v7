import { DEFAULT_DASHA_YEAR_DAYS, PLANET_ORDER, getLongevityHouseSets } from '../ephemeris/constants.js';
import { castChart } from '../ephemeris/cusps.js';
import { addCalendarDays, buildEventCastBirth, formatDateInTimezone } from '../ephemeris/swissWasm.js';
import { analyzeKhullarChart } from './interlinks.js';
import { evalPlanetStrict } from './promise.js';
import { computeDashaAt, enumerateSookshmaWindows, evalSubPeriodLord, evaluateMarkeshCriteria } from './dasha.js';

// Helper (Kalamsa Ch. 13 p. 295 & Ch. 14 pp. 246, 322, 356):
// A transit lord qualifies if it strictly passes OR appears in / signifies relevant cusps (expanded for Ra/Ke)
// without being DENIED or committing purely to negation houses!
function lordSignifiesInTransit(natalChart, natalKc, lord, ev, level = 'star') {
  const strict = evalPlanetStrict(natalChart, natalKc, lord, ev);
  if (strict.pass) return true;
  if (strict.denied) return false;
  const supporting = ev.usesBadhaka ? Array.from(new Set([...ev.supporting, natalChart.badhakaHouse])) : ev.supporting;
  const relPos = new Set([ev.primary, ...supporting]);
  const negSet = new Set((ev.negation || []).filter((h) => !relPos.has(h)));
  for (const x of natalKc.expandNode(lord)) {
    const a = natalKc.analysis[x];
    const comNegOnly = a && a.com.length > 0 && a.com.some((h) => negSet.has(h)) && !a.com.some((h) => relPos.has(h));
    if (comNegOnly) continue;
    const hSet = natalKc.housesOf(x, level);
    for (const h of hSet) if (relPos.has(h)) return true;
    if (level === 'star' && a && a.inv.some((h) => relPos.has(h))) return true;
  }
  return false;
}

function buildZeroLonDeathEv(chart) {
  const lon = getLongevityHouseSets(chart.cusps[0].signIdx);
  return {
    lon,
    marakaBad: new Set([...lon.maraka, chart.badhakaHouse]),
    deathEv: {
      primary: 8,
      supporting: [1, ...lon.maraka, 12],
      negation: lon.life.filter((h) => h !== 8 && h !== 1),
      usesBadhaka: true,
      isDeath: true,
      inauspicious: true,
    },
  };
}

// YTH Ch. 5 p. 257 Cond. 4 & YTH Ch. 4 pp. 120-121 (a)-(b):
// Transit Saturn's Sign Lord must co-rule natal 8th cusp or Badhaka OR sit in the Star of the natal 8th SSL
// (or 8th-house virtual SSL), AND relate to natal 8th SSL, AND be a strong significator of death.
function checkSaturnDeathSign(natalChart, natalKc, saRL, natalDeathEv) {
  const c8 = natalChart.cusps[7];
  const cBad = natalChart.cusps[natalChart.badhakaHouse - 1];
  const c8BadCoRulers = new Set([c8.rl, c8.stl, c8.sl, c8.ssl, cBad.rl, cBad.stl, cBad.sl, cBad.ssl]);
  const saRLCoRules = natalKc.expandNode(saRL).some((r) => c8BadCoRulers.has(r));
  const c8VirtualSsls = new Set([
    ...natalKc.expandNode(c8.ssl),
    ...PLANET_ORDER.filter((p) => natalChart.planets[p].bhava === 8).flatMap((p) => natalKc.expandNode(p)),
  ]);
  const saRLIn8thSslStar = natalKc.expandNode(saRL).some((r) => (
    natalKc.expandNode(natalChart.planets[r].stl).some((s) => c8VirtualSsls.has(s))
  ));
  const saRLRelates8SSL = natalKc.areRelated(saRL, c8.ssl);
  const saRLStrongDeath = evalPlanetStrict(natalChart, natalKc, saRL, natalDeathEv).pass;
  const saRLBasis = saRLCoRules ? 'YTH_CH5_CORULER' : (saRLIn8thSslStar ? 'YTH_CH4_8SSL_STAR' : null);
  return {
    saRL,
    saRLCoRules,
    saRLIn8thSslStar,
    saRLBasis,
    saRLRelates8SSL,
    saRLStrongDeath,
    ok: (saRLCoRules || saRLIn8thSslStar) && saRLRelates8SSL && saRLStrongDeath,
  };
}

export function evalTransitPlanetL11(natalChart, natalKc, trChart, pCode, ev) {
  const tp = trChart.planets[pCode];
  const supporting = ev.usesBadhaka ? Array.from(new Set([...ev.supporting, natalChart.badhakaHouse])) : ev.supporting;
  const relPos = new Set([ev.primary, ...supporting]);
  const negSet = new Set((ev.negation || []).filter((h) => !relPos.has(h)));
  const priSSL = natalChart.cusps[ev.primary - 1].ssl;

  // Key to Learn Lesson 11 pp. 94-95: Reject lords that are strictly denied or commit purely to negation houses.
  const qualifies = (lord, level) => {
    const strict = evalPlanetStrict(natalChart, natalKc, lord, ev);
    if (strict.pass) return true;
    if (strict.denied) return false;
    for (const x of natalKc.expandNode(lord)) {
      const a = natalKc.analysis[x];
      const comNegOnly = a && a.com.length > 0 && a.com.some((h) => negSet.has(h)) && !a.com.some((h) => relPos.has(h));
      if (comNegOnly) continue;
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
    const { deathEv: natalDeathEv } = buildZeroLonDeathEv(natalChart);
    saturnDeathSignOk = checkSaturnDeathSign(natalChart, natalKc, tp.rl, natalDeathEv).ok;
    excitationPass = excitationPass && saturnDeathSignOk;
  }

  return { pCode, tp, rlPass, stlPass, slPass, sslPass, gate3, gatePass, excitationPass, saturnDeathSignOk };
}

function linksZeroLonHouses(chart, kc, planet, deathEv, marakaBadSet) {
  const strict = evalPlanetStrict(chart, kc, planet, deathEv);
  if (strict.pass) return true;
  if (strict.denied) return false;
  return kc.expandNode(planet).some((x) => {
    const a = kc.analysis[x];
    if (!a) return false;
    const all = new Set([...a.inv, ...a.com, ...a.end]);
    return (all.has(1) && all.has(8))
      || ((all.has(1) || all.has(8)) && Array.from(marakaBadSet).some((h) => all.has(h)));
  });
}

// Key to Learn Appendix A pp. 272-275 & YTH Ch. 5 pp. 256-257:
// Death-time chart verifier ONLY — never meant to warn on living/non-death events.
export function evaluateZeroLongevity(natalChart, natalKc, trChart, activeDasha = null) {
  const trKc = analyzeKhullarChart(trChart);
  const eighthSSL = natalChart.cusps[7].ssl;
  const eighthStar = natalChart.planets[eighthSSL].stl;
  const ascSSL = natalChart.cusps[0].ssl;
  const trMoonStL = trChart.planets.Mo.stl;
  const trAsc = trChart.cusps[0];
  const trAscSSL = trAsc.ssl;
  const tr8thSSL = trChart.cusps[7].ssl;

  const { lon: nLon, marakaBad: natalMarakaBad, deathEv: natalDeathEv } = buildZeroLonDeathEv(natalChart);
  const { marakaBad: trMarakaBad, deathEv: trDeathEv } = buildZeroLonDeathEv(trChart);

  // Rule 4 (Key to Learn App. A p. 274): Moon's Star lord on the day of death must be
  // (a) natal 8th SSL, (b) Star lord of natal 8th SSL, or (c) any planet sharing that Star lord.
  const eighthSslSet = new Set(natalKc.expandNode(eighthSSL));
  const eighthStarSet = new Set(
    natalKc.expandNode(eighthSSL).flatMap((x) => natalKc.expandNode(natalChart.planets[x].stl))
  );
  const trMoonStlExp = natalKc.expandNode(trMoonStL);
  const moonRule4A = trMoonStlExp.some((x) => eighthSslSet.has(x));
  const moonRule4B = trMoonStlExp.some((x) => eighthStarSet.has(x));
  const moonRule4C = trMoonStlExp.some((x) => (
    natalKc.expandNode(natalChart.planets[x].stl).some((s) => eighthStarSet.has(s))
  ));
  const moonRule4Type = moonRule4A ? 'a' : (moonRule4B ? 'b' : (moonRule4C ? 'c' : null));
  const moonRule4Match = moonRule4A || moonRule4B || moonRule4C;
  const moonMatch = moonRule4Match;
  // Informational p. 274 Note exception (does not loosen strict moonMatch).
  const moonNoteFallback = !moonRule4Match
    && natalKc.areRelated(eighthSSL, trMoonStL)
    && linksZeroLonHouses(natalChart, natalKc, trMoonStL, natalDeathEv, natalMarakaBad);

  const natalKeyRulers = new Set([
    natalChart.cusps[0].rl, natalChart.cusps[0].stl, natalChart.cusps[0].sl, ascSSL,
    natalChart.cusps[7].rl, natalChart.cusps[7].stl, natalChart.cusps[7].sl, eighthSSL,
  ]);
  const evAscCoRulers = [trAsc.rl, trAsc.stl, trAsc.sl, trAsc.ssl];
  const natalAscOverlap = evAscCoRulers.filter((r) => natalKc.expandNode(r).some((x) => natalKeyRulers.has(x))).length >= 2
    && (natalKc.areRelated(trAscSSL, eighthSSL) || evalPlanetStrict(natalChart, natalKc, trAscSSL, natalDeathEv).pass);

  // Rule 1 (App. A p. 273 & p. 275 CS2/CS3): Death-Time Ascendant co-rulers must link with
  // 1, 8, 2, 7, and Badhaka in BOTH the natal chart and the death-time chart.
  const ascDeathHousesChecked = Array.from(new Set(evAscCoRulers)).map((lord) => ({
    lord,
    natalOk: linksZeroLonHouses(natalChart, natalKc, lord, natalDeathEv, natalMarakaBad),
    trOk: linksZeroLonHouses(trChart, trKc, lord, trDeathEv, trMarakaBad),
  }));
  const ascDeathHousesMatch = ascDeathHousesChecked.length > 0
    && ascDeathHousesChecked.every((x) => x.natalOk && x.trOk);

  // Key to Learn Appendix A p. 272: Both Sub AND Sub-Sub lord of the Ascendant must relate to Moon's Star lord.
  const deathAscMoonMatch = trKc.areRelated(trAsc.sl, trMoonStL) && trKc.areRelated(trAscSSL, trMoonStL);
  const ascMatch = natalAscOverlap && ascDeathHousesMatch && deathAscMoonMatch;

  // Rule 3 (App. A p. 273): SSL of 8th cusp in Death-Time Chart links with Moon's Star lord.
  const death8thMatch = trKc.areRelated(tr8thSSL, trMoonStL);

  // Rule 2 (App. A p. 273 & p. 275 CS3): Active Dasha period lords (MD/AD/PD + SD/PrD) must link with death houses.
  let periodLordsMatch = false;
  let periodLordsChecked = [];
  let sdPrdMatch = false;
  let sdPrdChecked = [];
  let markeshOk = false;
  let markeshDetails = [];
  if (activeDasha) {
    const lords = [activeDasha.MD, activeDasha.AD, activeDasha.PD].filter(Boolean);
    const zlHouses = new Set([1, 8, ...nLon.maraka, natalChart.badhakaHouse]);
    periodLordsChecked = lords.map((l) => {
      const res = evalPlanetStrict(natalChart, natalKc, l, natalDeathEv, { markeshAll3: true });
      const a = natalKc.analysis[l];
      const hits = Array.from(new Set([...(a?.inv || []), ...(a?.com || []), ...(a?.end || [])])).filter((h) => zlHouses.has(h));
      return { lord: l, hits, status: res.status, ok: res.pass };
    });
    periodLordsMatch = periodLordsChecked.length > 0 && periodLordsChecked.every((x) => x.ok);

    // App. A p. 275 (Fig CS3): Both Sookshma (SD) and Prana (PrD) lords at death time link with 1 and 8.
    const microLords = [activeDasha.SD, activeDasha.PrD].filter(Boolean);
    if (microLords.length > 0) {
      sdPrdChecked = microLords.map((l) => {
        const res = evalPlanetStrict(natalChart, natalKc, l, natalDeathEv, { markeshAll3: true });
        const links1And8 = natalKc.expandNode(l).some((x) => {
          const a = natalKc.analysis[x];
          if (!a) return false;
          const all = new Set([...a.inv, ...a.com, ...a.end]);
          return all.has(1) && all.has(8);
        });
        return { lord: l, status: res.status, strictPass: res.pass, links1And8, ok: !res.denied && links1And8 };
      });
      sdPrdMatch = sdPrdChecked.every((x) => x.ok);
    }

    // YTH Ch. 5 p. 256 Cond. 2: Dasa lord justifies Markesh Dasa criteria.
    markeshDetails = lords.map((l) => evaluateMarkeshCriteria(natalChart, natalKc, l, natalDeathEv));
    markeshOk = markeshDetails.length > 0 && Boolean(markeshDetails[0].qualified);
  }

  // YTH Ch. 5 p. 257 Cond. 3: Natal Ascendant SSL involves and commits to 1st & 8th or Badhaka.
  const ascAnalysis = natalKc.analysis[ascSSL];
  const ascBadhaka = natalChart.badhakaHouse;
  const ascDeathSet = new Set([1, 8, ascBadhaka]);
  const ascCommitsDeath = Boolean(ascAnalysis) && (
    (ascAnalysis.inv.includes(1) && ascAnalysis.com.includes(8))
    || (ascAnalysis.inv.includes(8) && ascAnalysis.com.includes(1))
    || (
      (ascAnalysis.inv.includes(ascBadhaka) || ascAnalysis.com.includes(ascBadhaka))
      && ascAnalysis.inv.some((h) => ascDeathSet.has(h))
      && ascAnalysis.com.some((h) => ascDeathSet.has(h))
    )
  );

  // YTH Ch. 5 p. 257 Cond. 4 & Ch. 4 pp. 120-121: Transit Saturn's Sign Lord co-rules natal 8th cusp/Badhaka
  // or sits in the Star of natal 8th SSL (or virtual 8th SSL), relates to natal 8th SSL, and strongly signifies death.
  const saDetail = checkSaturnDeathSign(natalChart, natalKc, trChart.planets.Sa.rl, natalDeathEv);
  const saturnSignOk = saDetail.ok;
  const saturnSignDetail = {
    saRL: saDetail.saRL,
    saRLCoRules: saDetail.saRLCoRules,
    saRLIn8thSslStar: saDetail.saRLIn8thSslStar,
    saRLBasis: saDetail.saRLBasis,
    saRLRelates8SSL: saDetail.saRLRelates8SSL,
    saRLStrongDeath: saDetail.saRLStrongDeath,
  };

  const trMoonLords = Array.from(new Set([trChart.planets.Mo.rl, trChart.planets.Mo.stl, trChart.planets.Mo.sl, trChart.planets.Mo.ssl]));
  const deathChartMoonCoRulersMatch = trMoonLords.filter((l) => (
    evalPlanetStrict(trChart, trKc, l, trDeathEv).pass
  )).length >= 2;

  const hasMicro = Boolean(activeDasha && (activeDasha.SD || activeDasha.PrD));
  const periodGatesOk = activeDasha
    ? (periodLordsMatch && (!hasMicro || sdPrdMatch) && markeshOk)
    : true;
  const fullTriggered = moonMatch
    && ascMatch
    && death8thMatch
    && deathChartMoonCoRulersMatch
    && saturnSignOk
    && ascCommitsDeath
    && periodGatesOk;

  return {
    applicable: true,
    eighthSSL,
    eighthStar,
    tr8thSSL,
    trMoonStL,
    trAscSSL,
    moonMatch,
    moonRule4Match,
    moonRule4Type,
    moonNoteFallback,
    natalAscOverlap,
    ascDeathHousesMatch,
    ascDeathHousesChecked,
    deathAscMoonMatch,
    ascMatch,
    death8thMatch,
    periodLordsMatch,
    periodLordsChecked,
    sdPrdMatch,
    sdPrdChecked,
    deathChartMoonCoRulersMatch,
    saturnSignOk,
    saturnSignDetail,
    markeshOk,
    markeshDetails,
    ascCommitsDeath,
    triggered: fullTriggered,
    fullTriggered,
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
  // Gate Zero Longevity strictly to death-event verification (Key to Learn App. A p. 273).
  const zeroLon = ev.isDeath
    ? evaluateZeroLongevity(natalChart, natalKc, tr, da)
    : {
      applicable: false,
      eighthSSL: natalChart.cusps[7].ssl,
      eighthStar: natalChart.planets[natalChart.cusps[7].ssl].stl,
      tr8thSSL: tr.cusps[7].ssl,
      trMoonStL: tr.planets.Mo.stl,
      trAscSSL: tr.cusps[0].ssl,
      moonMatch: false,
      moonRule4Match: false,
      moonRule4Type: null,
      moonNoteFallback: false,
      natalAscOverlap: false,
      ascDeathHousesMatch: false,
      ascDeathHousesChecked: [],
      deathAscMoonMatch: false,
      ascMatch: false,
      death8thMatch: false,
      periodLordsMatch: false,
      periodLordsChecked: [],
      sdPrdMatch: false,
      sdPrdChecked: [],
      deathChartMoonCoRulersMatch: false,
      saturnSignOk: false,
      saturnSignDetail: null,
      markeshOk: false,
      markeshDetails: [],
      ascCommitsDeath: false,
      triggered: false,
      fullTriggered: false,
    };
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
    maxDays = 450,
    topLimit = 200,
    checkpoints = ['00:00:00', '06:00:00', '12:00:00', '18:00:00'],
  } = opts;
  const loc = eventLoc || birth;
  const tzCtx = { tzName: loc.tzName || 'Asia/Kolkata', tzOverride: eventLoc?.tzOverride ?? (eventLoc ? '' : (birth.tzOverride ?? '')), lon: loc.lon };
  const excP = ev.inauspicious ? 'Sa' : 'Ju';
  const totalWindowDays = Math.max(1, Math.ceil((win.endMs - win.startMs) / 86400000));
  const span = Math.min(maxDays, totalWindowDays);
  const startDateLocal = formatDateInTimezone(new Date(win.startMs), tzCtx.tzName, tzCtx.tzOverride, Number(tzCtx.lon)).dob;

  const sookshmaWindows = enumerateSookshmaWindows(natalChart.utcMs, natalChart.planets.Mo.deg, win, natalChart, natalKc, ev, dashaYearDays, tzCtx);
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
      const { moLock, suLock, priSSL, priStar } = checkLuminaryLocks(natalChart, natalKc, tr, ev);
      if (!moLock || !suLock) continue;

      const excL11 = evalTransitPlanetL11(natalChart, natalKc, tr, excP, ev);
      const adL11 = evalTransitPlanetL11(natalChart, natalKc, tr, da.AD, ev);
      const pdL11 = evalTransitPlanetL11(natalChart, natalKc, tr, da.PD, ev);
      const sdL11 = evalTransitPlanetL11(natalChart, natalKc, tr, da.SD, ev);
      const prdL11 = evalTransitPlanetL11(natalChart, natalKc, tr, da.PrD, ev);
      const sdEval = getSdEval(da.SD);
      const prdEval = getPrdEval(da.PrD);
      const nadiHits = evaluateNadiConjunctions(natalChart, tr);
      const rpMatch = Boolean(rpSet && (rpSet.has(da.SD) || rpSet.has(da.PrD)));
      const moExactPts = tr.planets.Mo.stl === priSSL ? 6 : tr.planets.Mo.stl === priStar ? 3 : 0;
      const suExactPts = (tr.planets.Su.sl === priSSL || tr.planets.Su.stl === priSSL) ? 4 : 0;
      const stWeight = (s) => (s === 'DIRECT' ? 1 : s === 'INDIRECT' ? 0.85 : s === 'OBSTRUCTED' ? 0.7 : s === 'SUPPORT' ? 0.45 : 0);

      let tier = null;
      let tierBase = 0;
      if (excL11.gatePass && excL11.excitationPass && (adL11.gatePass || pdL11.gatePass)) {
        tier = 'STRICT_4/4';
        tierBase = 40;
      } else if (excL11.gate3 && excL11.excitationPass && (adL11.gate3 || pdL11.gate3)) {
        tier = 'CASCADE_3/4';
        tierBase = 28;
      } else if (excL11.rlPass && (adL11.rlPass || pdL11.rlPass)) {
        tier = 'LUMINARY_ALIGNED';
        tierBase = 16;
      }
      if (!tier) continue;

      const dayScore = Math.min(100, tierBase
        + Math.round(stWeight(sdEval.status) * 14)
        + Math.round(stWeight(prdEval.status) * 12)
        + (sdL11.gatePass ? 6 : sdL11.gate3 ? 3 : 0)
        + (prdL11.gatePass ? 5 : prdL11.gate3 ? 3 : 0)
        + ((adL11.gatePass && pdL11.gatePass) ? 6 : (adL11.gatePass || pdL11.gatePass) ? 3 : 0)
        + moExactPts
        + suExactPts
        + Math.min(5, nadiHits.length * 2)
        + (rpMatch ? 2 : 0));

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
    maxSlots = 36,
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

    const stScore = (res) => {
      if (!res?.pass) return 0;
      if (res.status === 'DIRECT') return 1;
      if (res.status === 'INDIRECT') return 0.82;
      if (res.status === 'OBSTRUCTED') return 0.62;
      if (res.status === 'WEAK_PROMISE') return 0.5;
      if (res.status === 'SUPPORT') return 0.4;
      return 0.25;
    };

    const natalSslOk = lordSignifiesInTransit(natalChart, natalKc, asc.ssl, ev, 'ssl');
    const natalSslEval = evalPlanetStrict(natalChart, natalKc, asc.ssl, ev);
    const natalSslStrict = natalSslEval.pass;
    const transitSslOk = lordSignifiesInTransit(tr, trKc, asc.ssl, ev, 'ssl');
    const transitSslEval = evalPlanetStrict(tr, trKc, asc.ssl, ev);
    const transitSslStrict = transitSslEval.pass;
    // Key to Learn App. A p. 272: Both Sub AND Sub-Sub lord of event Ascendant must relate to Moon's Star lord at that moment.
    const moRel = trKc.areRelated(asc.sl, tr.planets.Mo.stl) && trKc.areRelated(asc.ssl, tr.planets.Mo.stl);
    const moExactPts = tr.planets.Mo.stl === asc.ssl ? 7 : tr.planets.Mo.stl === asc.sl ? 4 : 0;
    const suRel = natalKc.areRelated(asc.ssl, tr.planets.Su.sl) || natalKc.areRelated(asc.sl, tr.planets.Su.sl);
    if (!natalSslOk || !moRel) continue;

    const ascCoRulers = [asc.rl, asc.stl, asc.sl, asc.ssl];
    const natalCoCount = ascCoRulers.filter((l, idx) => lordSignifiesInTransit(natalChart, natalKc, l, ev, idx < 2 ? 'star' : idx === 2 ? 'sub' : 'ssl')).length;
    const natalStrictWeight = ascCoRulers.reduce((acc, l) => acc + stScore(evalPlanetStrict(natalChart, natalKc, l, ev)), 0);
    const transitCoCount = ascCoRulers.filter((l, idx) => lordSignifiesInTransit(tr, trKc, l, ev, idx < 2 ? 'star' : idx === 2 ? 'sub' : 'ssl')).length;
    const transitStrictWeight = ascCoRulers.reduce((acc, l) => acc + stScore(evalPlanetStrict(tr, trKc, l, ev)), 0);
    const sdEval = checkSd(da.SD);
    const prdEval = checkPrd(da.PrD);
    const rpMatch = Boolean(rpSet && (rpSet.has(asc.ssl) || rpSet.has(da.PrD)));

    const exactMatch = natalSslStrict && transitSslStrict && moRel && prdEval.pass && natalCoCount >= 3;
    const slotScore = stScore(natalSslEval) * 16
      + stScore(transitSslEval) * 12
      + stScore(prdEval) * 14
      + stScore(sdEval) * 8
      + natalStrictWeight * 5
      + transitStrictWeight * 4
      + moExactPts
      + (suRel ? 4 : 0)
      + (rpMatch ? 3 : 0);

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

  const sorted = [...merged].sort((a, b) => (Number(b.exactMatch) - Number(a.exactMatch))
    || (b.score - a.score)
    || (b.transitCoCount - a.transitCoCount)
    || (b.natalCoCount - a.natalCoCount)
    || (b.durationMin - a.durationMin)
    || (a.startMins - b.startMins));

  // Distribute top slots across 12 two-hour clock buckets so tied midnight slots cannot crowd out daytime windows.
  const perBucketCap = Math.max(2, Math.ceil(maxSlots / 12));
  const bucketCounts = new Map();
  const picked = [];
  const overflow = [];
  for (const row of sorted) {
    const bucket = Math.floor(row.startMins / 120);
    const used = bucketCounts.get(bucket) || 0;
    if (used < perBucketCap && picked.length < maxSlots) {
      bucketCounts.set(bucket, used + 1);
      picked.push(row);
    } else {
      overflow.push(row);
    }
  }
  while (picked.length < maxSlots && overflow.length > 0) {
    picked.push(overflow.shift());
  }
  return picked.sort((a, b) => (Number(b.exactMatch) - Number(a.exactMatch))
    || (b.score - a.score)
    || (b.durationMin - a.durationMin)
    || (a.startMins - b.startMins));
}
