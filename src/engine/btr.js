import {
  DEFAULT_DASHA_YEAR_DAYS, PLANET_ORDER, SIGNS, TATTVA_TABLE, WEEKDAY_START_TATTVA,
} from '../ephemeris/constants.js';
import { castChart } from '../ephemeris/cusps.js';
import {
  buildEventCastBirth, computeSunriseLocalMinutes, formatDateInTimezone,
  parseDateTimeUTC, resolveTzOffsetHours, shiftDateTime,
} from '../ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../data/appendixB.js';
import { analyzeKhullarChart } from './interlinks.js';
import { evalPlanetStrict } from './promise.js';
import { computeDashaAt, evaluateDashaTriplet } from './dasha.js';
import { castProgressedChart } from './progression.js';
import { evalTransitPlanetL11 } from './transit.js';

export function evaluateGenderGate(chart, kc, gender = 'M') {
  const asc = chart.cusps[0];
  const isMale = gender === 'M';
  const maleSign = SIGNS[asc.signIdx].gender === 'M';
  const arcHalfOk = isMale ? (maleSign === (asc.ssArcPct < 50)) : (maleSign !== (asc.ssArcPct < 50));

  const ssl2 = chart.planets[asc.ssl].ssl;
  const ssl2Expanded = kc.expandNode(ssl2);
  const ssl2GenderOk = ssl2Expanded.some((p) => (SIGNS[chart.planets[p].signIdx].gender === 'M') === isMale);

  const allPlanetsInNativeGenderSSL = PLANET_ORDER.every((p) => {
    const pSsl = chart.planets[p].ssl;
    return (SIGNS[chart.planets[pSsl].signIdx].gender === 'M') === isMale;
  });
  const ascSslP = chart.planets[asc.ssl];
  const ascSslChainSameGender = [ascSslP.stl, ascSslP.sl, ascSslP.ssl].every(
    (p) => (SIGNS[chart.planets[p].signIdx].gender === 'M') === isMale
  );

  const exceptionApplied = !arcHalfOk && (allPlanetsInNativeGenderSSL || ascSslChainSameGender);
  const pass = arcHalfOk || exceptionApplied;

  return {
    pass,
    arcHalfOk,
    ssl2,
    ssl2GenderOk,
    exceptionApplied,
  };
}

export function evaluateBtrGates(chart, kc, gender = 'M', tob = '12:00:00', dashaYearDays = DEFAULT_DASHA_YEAR_DAYS) {
  const asc = chart.cusps[0];
  const mo = chart.planets.Mo;
  const su = chart.planets.Su;

  const sig1710 = (p) => kc.expandNode(p).some((id) => {
    const a = kc.analysis[id];
    const s = new Set([...a.inv, ...a.com, ...(a.cuspsDirect || [])]);
    return [1, 7, 10].some((h) => s.has(h));
  });

  // v7.9 BUG-01 Fix (YTH Ch. 5 p. 262): Co-rulers need NOT link 1, 7, and 10 simultaneously (1&7 or 7&10 suffices; fixes Bath Twins!)
  const ascLinksCount = [asc.rl, asc.stl, asc.sl, asc.ssl].filter(sig1710).length;
  const ascSslA = kc.analysis[asc.ssl];
  const ascSslLinks10 = ascSslA.inv.includes(10)
    || ((ascSslA.inv.includes(1) || ascSslA.inv.includes(7)) && ascSslA.com.includes(10))
    || (ascSslA.hasPS && ascSslA.cuspsDirect.includes(10));
  const g1 = ascLinksCount >= 2 && sig1710(asc.ssl);

  const ascVirtuals = kc.getVirtualSSLs ? kc.getVirtualSSLs(1) : [];
  const g2Direct = kc.areRelated(asc.ssl, mo.stl, { ascIsMoonAutoPass: true });
  const g2Virtual = ascVirtuals.some((vp) => kc.areRelated(vp, mo.stl));
  const g2 = g2Direct || g2Virtual;

  const genderEval = evaluateGenderGate(chart, kc, gender);
  const g3 = genderEval.pass;
  const g3SSL2 = genderEval.ssl2GenderOk;

  const moLords = [mo.rl, mo.stl, mo.sl, mo.ssl, mo.sukl, mo.pral].filter(Boolean);
  const suLords = [su.rl, su.stl, su.sl, su.ssl].filter(Boolean);
  const g4Moon = moLords.filter(sig1710).length >= 2;
  const g4Sun = suLords.filter(sig1710).length >= 2;
  const g4 = g4Moon && g4Sun;

  const bd = computeDashaAt(chart.utcMs, mo.deg, chart.utcMs, dashaYearDays);
  const prA = kc.analysis[bd.PrD];
  // v7.7 BUG-07 Fix: Include End-Result SSL houses (prA.end) in Birth Prana 1/7/10 check (matches Kalamsa Fig 14.7 Ayrton Senna!)
  const prH = new Set([...prA.inv, ...prA.com, ...prA.end]);
  const prDirectCusps = new Set(prA.cuspsDirect || []);
  const g5 = [1, 7, 10].filter((h) => prH.has(h)).length >= 2
    || [1, 7, 10].some((h) => prDirectCusps.has(h));

  const score = [g1, g2, g3, g4, g5].filter(Boolean).length;
  const [, mm, ss] = (tob || '00:00:00').split(':').map((v) => parseInt(v, 10) || 0);
  const isRounded = ss === 0 && mm % 5 === 0;

  return {
    g1, g1AscSslLinks10: ascSslLinks10,
    g2, g2Direct, g2Virtual,
    g3, g3SSL2, g3ArcHalfOk: genderEval.arcHalfOk, g3Exception: genderEval.exceptionApplied,
    g4, g4Moon, g4Sun,
    g5,
    score,
    birthPrana: bd.PrD,
    ssl2: genderEval.ssl2,
    isRounded,
  };
}

export function evaluateGeneticalConnections(chart, kc, relativeMoonStars = {}) {
  const RELATIVE_CUSP_MAP = [
    { key: 'youngerSibling', label: 'Immediate Younger Co-born', cusp: 3 },
    { key: 'mother', label: 'Mother', cusp: 4 },
    { key: 'child1', label: 'First Child', cusp: 5 },
    { key: 'spouse', label: 'First Marriage Partner', cusp: 7 },
    { key: 'child2', label: 'Second Child', cusp: 7 },
    { key: 'father', label: 'Father', cusp: 9 },
    { key: 'child3', label: 'Third Child', cusp: 9 },
    { key: 'elderSibling', label: 'Immediate Elder Co-born', cusp: 11 },
  ];

  const rows = [];
  for (const spec of RELATIVE_CUSP_MAP) {
    const moonStL = relativeMoonStars[spec.key];
    if (!moonStL) continue;
    const cuspSSL = chart.cusps[spec.cusp - 1].ssl;
    const virtualSSLs = kc.getVirtualSSLs ? kc.getVirtualSSLs(spec.cusp) : [];
    const directMatch = kc.areRelated(cuspSSL, moonStL);
    const virtualMatch = virtualSSLs.some((vp) => kc.areRelated(vp, moonStL));
    rows.push({
      ...spec,
      moonStL,
      cuspSSL,
      virtualSSLs,
      directMatch,
      virtualMatch,
      pass: directMatch || virtualMatch,
    });
  }
  const passedCount = rows.filter((r) => r.pass).length;
  return { rows, passedCount, totalCount: rows.length, allPass: rows.length > 0 && passedCount === rows.length };
}

// v7.9 BUG-04 & BUG-08 Fix: Use buildEventCastBirth (DST/location-safe) & shared evaluateDashaTriplet (Co-Ruler + L12 Consonance)
function checkEventOnCandidate(cChart, cKc, birth, candDob, candTob, ce, ayanMode, dashaYearDays) {
  const evObj = APPENDIX_B_EVENTS.find((e) => e.id === ce.eventId) || APPENDIX_B_EVENTS[0];
  const priOk = evalPlanetStrict(cChart, cKc, cChart.cusps[evObj.primary - 1].ssl, evObj, { isPrimaryCuspSSL: true }).pass;
  const evTime = ce.time || '12:00:00';
  const evBirth = buildEventCastBirth(birth, ce.date, evTime, ce.eventLoc || null);
  const { utcMs } = parseDateTimeUTC(evBirth.dob, evBirth.tob, evBirth.tzName, evBirth.tzOverride, Number(evBirth.lon));
  const da = computeDashaAt(cChart.utcMs, cChart.planets.Mo.deg, utcMs, dashaYearDays);

  const dashaTri = evaluateDashaTriplet(cChart, cKc, da.MD, da.AD, da.PD, evObj);
  const dashaOk = dashaTri.seqPass;

  const pr = castProgressedChart(cChart, { ...birth, dob: candDob, tob: candTob }, ce.date, evTime, evObj.primary, dashaYearDays, ce.eventLoc || null);
  const progAscOk = [pr.progAsc.rl, pr.progAsc.stl, pr.progAsc.sl, pr.progAsc.ssl]
    .some((p) => evalPlanetStrict(cChart, cKc, p, evObj).pass);
  const progTri = evaluateDashaTriplet(pr.chart, pr.kc, da.MD, da.AD, da.PD, evObj);
  const progOk = progAscOk && progTri.aE.pass && progTri.pdEffectivePass;

  const tr = castChart(evBirth, { ayanMode, rotateHouse: 1 });
  const trRow = evalTransitPlanetL11(cChart, cKc, tr, evObj.inauspicious ? 'Sa' : 'Ju', evObj);
  const trOk = trRow.gatePass || (trRow.gate3 && trRow.excitationPass);
  return priOk && dashaOk && progOk && trOk;
}

// v7.9 BUG-03 Fix: Use calendar-aware shiftDateTime so midnight-adjacent sweeps never wrap +24h on the same date!
export function runMultiEventCalibrationSweep(birth, opts = {}) {
  const { ayanMode = 'hourly', dashaYearDays = DEFAULT_DASHA_YEAR_DAYS, rangeSec = 120, stepSec = 15 } = opts;
  const evs = birth.events || [];
  const trainEvs = evs.filter((e) => !e.isHoldout);
  const holdoutEvs = evs.filter((e) => e.isHoldout);
  const rows = [];

  for (let delta = -rangeSec; delta <= rangeSec; delta += stepSec) {
    const { dob: candDob, tob: candTob } = shiftDateTime(birth.dob, birth.tob, delta);
    const cChart = castChart({ ...birth, dob: candDob, tob: candTob }, { ayanMode, rotateHouse: 1 });
    const cKc = analyzeKhullarChart(cChart);
    const asc = cChart.cusps[0];
    const btr = evaluateBtrGates(cChart, cKc, birth.gender, candTob, dashaYearDays);

    const evRes = evs.map((ce) => checkEventOnCandidate(cChart, cKc, birth, candDob, candTob, ce, ayanMode, dashaYearDays));
    const trainPassed = evs.reduce((acc, ce, idx) => acc + (!ce.isHoldout && evRes[idx] ? 1 : 0), 0);
    const holdoutPassed = evs.reduce((acc, ce, idx) => acc + (ce.isHoldout && evRes[idx] ? 1 : 0), 0);

    rows.push({
      delta,
      dob: candDob,
      tob: candTob,
      ascSSL: asc.ssl,
      arc: asc.ssArcPct,
      btrScore: btr.score,
      evRes,
      trainPassed,
      trainTotal: trainEvs.length,
      holdoutPassed,
      holdoutTotal: holdoutEvs.length,
    });
  }
  return rows;
}

export function computeVedicDayLord(dob, tob, lat, lon, tzOffsetHours) {
  const dayLords = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'];
  const [y, mo, d] = dob.split('-').map(Number);
  const [hh, mm, ss] = (tob || '12:00:00').split(':').map((v) => parseInt(v, 10) || 0);
  const localMins = hh * 60 + mm + ss / 60;
  const sunriseMins = computeSunriseLocalMinutes(dob, lat, lon, tzOffsetHours);
  let weekday = new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
  const beforeSunrise = localMins < sunriseMins;
  if (beforeSunrise) weekday = (weekday + 6) % 7;
  const srH = String(Math.floor(sunriseMins / 60) % 24).padStart(2, '0');
  const srM = String(Math.floor(sunriseMins % 60)).padStart(2, '0');
  return {
    dayLord: dayLords[weekday],
    weekday,
    sunriseStr: `${srH}:${srM}`,
    beforeSunrise,
  };
}

export function computeLiveRulingPlanets(locationCtx, nowDate = new Date(), ayanMode = 'hourly') {
  const tzName = locationCtx.tzName || 'Asia/Kolkata';
  const tzOverride = locationCtx.tzOverride ?? '';
  // v7.9 BUG-06 Fix: Pass longitude into formatDateInTimezone so LMT works in Live RPs!
  const { dob: dStr, tob: tStr, offsetHours } = formatDateInTimezone(nowDate, tzName, tzOverride, Number(locationCtx.lon));
  const rpChart = castChart(
    {
      ...locationCtx,
      dob: dStr,
      tob: tStr,
      tzName,
      tzOverride,
    },
    { ayanMode, rotateHouse: 1 }
  );
  const { dayLord, sunriseStr, beforeSunrise } = computeVedicDayLord(
    dStr, tStr, locationCtx.lat, locationCtx.lon, offsetHours
  );

  const asc = rpChart.cusps[0];
  const moon = rpChart.planets.Mo;
  const sun = rpChart.planets.Su;

  // v7.9 BUG-06 Fix: Removed unverified Movable/Fixed/Common AM/PM band claim (not present in B1–B3)

  const rpAscSeries = [asc.pral, asc.sukl, asc.ssl, asc.sl, asc.stl, asc.rl];
  const rpMoonSeries = [moon.pral, moon.sukl, moon.ssl, moon.sl, moon.stl, moon.rl];
  const rpAscRanked = Array.from(new Set(rpAscSeries));
  const rpMoonRanked = Array.from(new Set(rpMoonSeries));

  const rankedRPs = Array.from(new Set([...rpAscRanked, ...rpMoonRanked]));
  const directSet = new Set(rankedRPs);

  const indirectQualified = [];
  const allPlanets = Object.keys(rpChart.planets);
  for (const p of allPlanets) {
    if (directSet.has(p)) continue;
    const pd = rpChart.planets[p];
    const reasons = [];
    if (directSet.has(pd.stl)) reasons.push(`in RP Star (${pd.stl})`);
    if (directSet.has(pd.sl)) reasons.push(`in RP Sub (${pd.sl})`);
    if (directSet.has(pd.ssl)) reasons.push(`in RP SSL (${pd.ssl})`);
    if ((p === 'Ra' || p === 'Ke') && (directSet.has(pd.rl) || directSet.has(pd.stl))) {
      reasons.push(`Node rep (${pd.rl}/${pd.stl})`);
    }
    if (reasons.length > 0) {
      indirectQualified.push({ planet: p, reasons });
    }
  }

  const trueRetroPlanets = new Set(
    allPlanets.filter((p) => p !== 'Ra' && p !== 'Ke' && rpChart.planets[p]?.isRetrograde)
  );
  const retrogradeDirectRPs = rankedRPs.filter((p) => trueRetroPlanets.has(p));
  const inRetroStarOrSubRPs = rankedRPs.filter((p) => {
    const pd = rpChart.planets[p];
    return pd && (trueRetroPlanets.has(pd.stl) || trueRetroPlanets.has(pd.sl));
  });

  const qualifiedAllRPs = Array.from(new Set([...rankedRPs, ...indirectQualified.map((x) => x.planet)]));

  return {
    dStr,
    tStr,
    tzName,
    place: locationCtx.place || locationCtx.name || 'Judgment Location',
    sunriseStr,
    beforeSunrise,
    dayLord,
    dayLordNote: 'Traditional 1st-School reference only (excluded from Khullar 2nd-School RPs per YTH p. 64)',
    asc,
    moon,
    sun,
    ampmBand: null,
    rpAscSeries,
    rpMoonSeries,
    rpAscRanked,
    rpMoonRanked,
    rankedRPs,
    indirectQualified,
    qualifiedAllRPs,
    retrogradeDirectRPs,
    inRetroStarOrSubRPs,
  };
}

export function getMoon24hTransitions(birth, ayanMode = 'hourly') {
  return [0, 3, 6, 9, 12, 15, 18, 21].map((hr) => {
    const t = `${String(hr).padStart(2, '0')}:00:00`;
    const c = castChart({ ...birth, tob: t }, { ayanMode, rotateHouse: 1 });
    return { time: t, moon: c.planets.Mo };
  });
}

export function computeTattvaAtBirth(tob = '12:00:00', birth = null) {
  const [h, m, s] = (tob || '12:00:00').split(':').map((v) => parseInt(v, 10) || 0);
  const birthMins = h * 60 + m + s / 60;

  let sunriseMins = 360;
  let weekday = 0;
  if (birth && birth.dob) {
    const tzOffset = resolveTzOffsetHours(birth.dob, tob, birth.tzName, birth.tzOverride, Number(birth.lon));
    sunriseMins = computeSunriseLocalMinutes(birth.dob, birth.lat, birth.lon, tzOffset);
    const [y, mo, d] = birth.dob.split('-').map(Number);
    weekday = new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
    if (birthMins < sunriseMins) weekday = (weekday + 6) % 7;
  }

  let minsSinceSunrise = birthMins - sunriseMins;
  if (minsSinceSunrise < 0) minsSinceSunrise += 1440;

  const startKey = WEEKDAY_START_TATTVA[weekday] || 'Agni';
  const startIdx = Math.max(0, TATTVA_TABLE.findIndex((t) => t.key === startKey));
  const cyclePos = minsSinceSunrise % 90;

  let acc = 0;
  let chosenIdx = startIdx;
  for (let i = 0; i < TATTVA_TABLE.length; i++) {
    const idx = (startIdx + i) % TATTVA_TABLE.length;
    const t = TATTVA_TABLE[idx];
    if (cyclePos < acc + t.durationMin || i === TATTVA_TABLE.length - 1) {
      chosenIdx = idx;
      break;
    }
    acc += t.durationMin;
  }
  const chosen = TATTVA_TABLE[chosenIdx];
  const offsetInTattva = cyclePos - acc;

  let subAcc = 0;
  let antara = chosen;
  for (let j = 0; j < TATTVA_TABLE.length; j++) {
    const subT = TATTVA_TABLE[(chosenIdx + j) % TATTVA_TABLE.length];
    const subDur = (chosen.durationMin * subT.durationMin) / 90;
    if (offsetInTattva < subAcc + subDur || j === TATTVA_TABLE.length - 1) {
      antara = { ...subT, subDurationMin: Number(subDur.toFixed(2)) };
      break;
    }
    subAcc += subDur;
  }

  let derivedMins = (birthMins + (360 - sunriseMins)) % 1440;
  if (derivedMins < 0) derivedMins += 1440;
  const dH = String(Math.floor(derivedMins / 60)).padStart(2, '0');
  const dM = String(Math.floor(derivedMins % 60)).padStart(2, '0');
  const dS = String(Math.round((derivedMins % 1) * 60) % 60).padStart(2, '0');

  const srH = String(Math.floor(sunriseMins / 60) % 24).padStart(2, '0');
  const srM = String(Math.floor(sunriseMins % 60)).padStart(2, '0');

  return {
    ...chosen,
    antaraTattva: antara,
    weekdayStart: startKey,
    sunriseStr: `${srH}:${srM}`,
    derivedTimeStr: `${dH}:${dM}:${dS}`,
    minsSinceSunrise: Number(minsSinceSunrise.toFixed(1)),
    offsetMin: Number(offsetInTattva.toFixed(2)),
    note: 'Exact YTH Ch. 2 p. 22 Tattva & Antara-Tattva (Earth 6m M, Water 12m F, Fire 18m M, Air 24m F, Akash 30m M). Note: Khullar critiques Tattva on p. 31 as approximate only.',
  };
}
