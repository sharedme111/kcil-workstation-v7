import { DEFAULT_DASHA_YEAR_DAYS, SIGNS, TATTVA_TABLE, WEEKDAY_START_TATTVA } from '../ephemeris/constants.js';
import { castChart } from '../ephemeris/cusps.js';
import {
  computeSunriseLocalMinutes, formatDateInTimezone, parseDateTimeUTC, resolveTzOffsetHours, shiftTimeStr,
} from '../ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../data/appendixB.js';
import { analyzeKhullarChart } from './interlinks.js';
import { evalPlanetStrict } from './promise.js';
import { computeDashaAt } from './dasha.js';
import { castProgressedChart } from './progression.js';
import { evalTransitPlanetL11 } from './transit.js';

// D12 (P1): All 5 Mandatory Lesson 13 BTR Gates
export function evaluateBtrGates(chart, kc, gender = 'M', tob = '12:00:00', dashaYearDays = DEFAULT_DASHA_YEAR_DAYS) {
  const asc = chart.cusps[0];
  const mo = chart.planets.Mo;
  const sig1710 = (p) => {
    const s = new Set([...kc.analysis[p].inv, ...kc.analysis[p].com]);
    return [1, 7, 10].some((h) => s.has(h));
  };

  const g1 = [asc.rl, asc.stl, asc.sl, asc.ssl].filter(sig1710).length >= 2;
  const g2 = kc.areRelated(asc.ssl, mo.stl);
  const isMale = gender === 'M';
  const maleSign = SIGNS[asc.signIdx].gender === 'M';
  const g3 = isMale ? (maleSign === (asc.ssArcPct < 50)) : (maleSign !== (asc.ssArcPct < 50));
  const ssl2 = chart.planets[asc.ssl].ssl;
  const g3SSL2 = (SIGNS[chart.planets[ssl2].signIdx].gender === 'M') === isMale;
  const g4 = [mo.rl, mo.stl, mo.sl, mo.ssl].filter(sig1710).length >= 2;
  const bd = computeDashaAt(chart.utcMs, mo.deg, chart.utcMs, dashaYearDays);
  const prH = new Set([...kc.analysis[bd.PrD].inv, ...kc.analysis[bd.PrD].com]);
  const g5 = [1, 7, 10].filter((h) => prH.has(h)).length >= 2;
  const score = [g1, g2, g3, g4, g5].filter(Boolean).length;
  const [, mm, ss] = (tob || '00:00:00').split(':').map((v) => parseInt(v, 10) || 0);
  const isRounded = ss === 0 && mm % 5 === 0;

  return { g1, g2, g3, g3SSL2, g4, g5, score, birthPrana: bd.PrD, ssl2, isRounded };
}

// Helper: Evaluate a single life event across all 4 timing clocks on a candidate rectified chart
function checkEventOnCandidate(cChart, cKc, birth, candTob, ce, ayanMode, dashaYearDays) {
  const evObj = APPENDIX_B_EVENTS.find((e) => e.id === ce.eventId) || APPENDIX_B_EVENTS[0];
  const priOk = evalPlanetStrict(cChart, cKc, cChart.cusps[evObj.primary - 1].ssl, evObj, { isPrimaryCuspSSL: true }).pass;
  const { utcMs } = parseDateTimeUTC(ce.date, '12:00:00', birth.tzName, birth.tzOverride);
  const da = computeDashaAt(cChart.utcMs, cChart.planets.Mo.deg, utcMs, dashaYearDays);
  const dashaOk = evalPlanetStrict(cChart, cKc, da.AD, evObj, { strictDashaEssential: true }).pass
    && evalPlanetStrict(cChart, cKc, da.PD, evObj, { strictDashaEssential: true }).pass;
  const pr = castProgressedChart(cChart, { ...birth, tob: candTob }, ce.date, '12:00:00', evObj.primary, dashaYearDays);
  const progOk = evalPlanetStrict(pr.chart, pr.kc, da.AD, evObj).pass && evalPlanetStrict(pr.chart, pr.kc, da.PD, evObj).pass;
  const tr = castChart({ ...birth, dob: ce.date, tob: '12:00:00' }, { ayanMode, rotateHouse: 1 });
  const trRow = evalTransitPlanetL11(cChart, cKc, tr, evObj.inauspicious ? 'Sa' : 'Ju', evObj);
  const trOk = trRow.gatePass || (trRow.gate3 && trRow.excitationPass);
  return priOk && dashaOk && progOk && trOk;
}

// G4 (P1) + Safeguard #2: 5-Clock Multi-Event Calibration Sweep with Blind Holdout Validation
export function runMultiEventCalibrationSweep(birth, opts = {}) {
  const { ayanMode = 'hourly', dashaYearDays = DEFAULT_DASHA_YEAR_DAYS, rangeSec = 120, stepSec = 15 } = opts;
  const evs = birth.events || [];
  const trainEvs = evs.filter((e) => !e.isHoldout);
  const holdoutEvs = evs.filter((e) => e.isHoldout);
  const rows = [];

  for (let delta = -rangeSec; delta <= rangeSec; delta += stepSec) {
    const candTob = shiftTimeStr(birth.tob, delta);
    const cChart = castChart({ ...birth, tob: candTob }, { ayanMode, rotateHouse: 1 });
    const cKc = analyzeKhullarChart(cChart);
    const asc = cChart.cusps[0];
    const btr = evaluateBtrGates(cChart, cKc, birth.gender, candTob, dashaYearDays);

    const evRes = evs.map((ce) => checkEventOnCandidate(cChart, cKc, birth, candTob, ce, ayanMode, dashaYearDays));
    const trainPassed = evs.reduce((acc, ce, idx) => acc + (!ce.isHoldout && evRes[idx] ? 1 : 0), 0);
    const holdoutPassed = evs.reduce((acc, ce, idx) => acc + (ce.isHoldout && evRes[idx] ? 1 : 0), 0);

    rows.push({
      delta,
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

// Fix #5: Sunrise-to-Sunrise Vedic Day Lord Helper (rolls over at local sunrise, NOT midnight!)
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

// Fix #5 + D13 (P2): 6-Level Live Ruling Planets at Astrologer's Judgment Location
// - Uses formatDateInTimezone() (eliminates UTC-date / local-clock mixing!)
// - Computes Day Lord strictly sunrise-to-sunrise (NOT midnight!)
// - Includes YTH Ch. 3 AM/PM Band, Ranked RPs (SSSS->RL), D13 Indirect RPs & Retrograde RP Cautions
export function computeLiveRulingPlanets(locationCtx, nowDate = new Date(), ayanMode = 'hourly') {
  const tzName = locationCtx.tzName || 'Asia/Kolkata';
  const tzOverride = locationCtx.tzOverride ?? '';
  const { dob: dStr, tob: tStr, offsetHours } = formatDateInTimezone(nowDate, tzName, tzOverride);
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

  // YTH Ch. 3 AM/PM Band: modality of sign holding Star Lord of SSL of RP(Asc)
  const sslStl = rpChart.planets[asc.ssl].stl;
  const ampmModality = SIGNS[rpChart.planets[sslStl].signIdx].modality;
  const ampmBand = ampmModality === 'Movable'
    ? 'Movable (Early / First Band)'
    : ampmModality === 'Fixed'
      ? 'Fixed (Middle / Steady Band)'
      : 'Common (Late / Dual Band)';

  // Direct RPs ranked SSSS -> RL (strongest to weakest per YTH Ch. 3 & 5)
  const rankedRPs = Array.from(new Set([
    asc.pral, asc.sukl, asc.ssl, asc.sl, asc.stl, asc.rl,
    moon.ssl, moon.sl, moon.stl, moon.rl,
    sun.ssl, dayLord,
  ]));
  const directSet = new Set(rankedRPs);

  // D13: Indirect RP Qualification — planet qualifies if sitting in Star/Sub/SSL of a direct RP (and nodes via RL/StL reps)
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

  // D13: Retrograde RP Caution (exclude Ra/Ke; flag true planets with speed < 0)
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
    asc,
    moon,
    sun,
    ampmModality,
    ampmBand,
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

// D11 Fix: Daily Sunrise-Based Tattva with Weekday Start & Corrected YTH Ch. 2 Sex Labels
export function computeTattvaAtBirth(tob = '12:00:00', birth = null) {
  const [h, m, s] = (tob || '12:00:00').split(':').map((v) => parseInt(v, 10) || 0);
  const birthMins = h * 60 + m + s / 60;

  let sunriseMins = 360;
  let weekday = 0;
  if (birth && birth.dob) {
    const tzOffset = resolveTzOffsetHours(birth.dob, tob, birth.tzName, birth.tzOverride);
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
  let chosen = TATTVA_TABLE[startIdx];
  for (let i = 0; i < TATTVA_TABLE.length; i++) {
    const t = TATTVA_TABLE[(startIdx + i) % TATTVA_TABLE.length];
    if (cyclePos < acc + t.durationMin || i === TATTVA_TABLE.length - 1) {
      chosen = t;
      break;
    }
    acc += t.durationMin;
  }

  const srH = String(Math.floor(sunriseMins / 60) % 24).padStart(2, '0');
  const srM = String(Math.floor(sunriseMins % 60)).padStart(2, '0');

  return {
    ...chosen,
    weekdayStart: startKey,
    sunriseStr: `${srH}:${srM}`,
    minsSinceSunrise: Number(minsSinceSunrise.toFixed(1)),
    offsetMin: Number((cyclePos - acc).toFixed(1)),
    note: 'Simplified Nadi estimate using computed daily sunrise, weekday start & YTH Ch. 2 sexes (Earth=M, Air=F, Akash=M).',
  };
}
