import { DASHA_SEQ, DASHA_YRS, KTAS_DASHA_YEAR_DAYS, PLANET_ORDER, SIGNS, getLongevityHouseSets, getMsPerYear, norm360 } from '../ephemeris/constants.js';
import { getBadhakaHouse, getBhavaForDeg, getSubdivisions } from '../ephemeris/cusps.js';
import { buildEventCastBirth, parseDateTimeUTC, recastPlacidusCuspsFromAsc } from '../ephemeris/swissWasm.js';
import { analyzeKhullarChart } from './interlinks.js';
import { evalPlanetStrict } from './promise.js';
import { evaluateDashaTriplet } from './dasha.js';

export function progressLongitude(deg, ageYears) {
  let d = norm360(deg);
  let rem = Math.max(0, ageYears);
  const nakSpan = 360 / 27;
  let guard = 0;
  while (rem > 1e-9 && guard++ < 200) {
    const nakIdx = Math.floor(d / nakSpan);
    const lord = DASHA_SEQ[nakIdx % 9];
    const yrs = DASHA_YRS[lord];
    const degLeft = (nakIdx + 1) * nakSpan - d;
    const yrsToEnd = (degLeft / nakSpan) * yrs;
    if (rem < yrsToEnd) {
      d = norm360(d + (rem / yrs) * nakSpan);
      rem = 0;
    } else {
      d = norm360((nakIdx + 1) * nakSpan + 1e-9);
      rem -= yrsToEnd;
    }
  }
  return d;
}

// v7.9 BUG-04, BUG-09 & AI-04 Fix: DST-safe event timestamp, True Astrology v4.3 365.25d progression default, & pre-birth guard
export function castProgressedChart(natalChart, birth, targetDate, targetTime = '12:00:00', primaryHouse = 7, yearDays = KTAS_DASHA_YEAR_DAYS, eventLoc = null) {
  const evBirth = buildEventCastBirth(birth, targetDate, targetTime, eventLoc);
  const { utcMs } = parseDateTimeUTC(evBirth.dob, evBirth.tob, evBirth.tzName, evBirth.tzOverride, Number(evBirth.lon));
  const invalidPreBirth = utcMs < natalChart.utcMs;
  const ageYears = Math.max(0, (utcMs - natalChart.utcMs) / getMsPerYear(yearDays));
  const progAscDeg = progressLongitude(natalChart.cusps[0].deg, ageYears);
  const indepPrimaryDeg = progressLongitude(natalChart.cusps[primaryHouse - 1].deg, ageYears);

  const progAscTrop = norm360(progAscDeg + natalChart.ayan);
  const recast = recastPlacidusCuspsFromAsc(progAscTrop, natalChart.geoLat, natalChart.eps || 23.4376);
  const pCuspDegs = recast.cusps.map((cTrop) => norm360(cTrop - natalChart.ayan));
  pCuspDegs[0] = progAscDeg;
  pCuspDegs[6] = norm360(progAscDeg + 180);

  const cusps = pCuspDegs.map((deg, idx) => ({ cusp: idx + 1, ...getSubdivisions(deg) }));

  const planets = {};
  PLANET_ORDER.forEach((p) => {
    const pDeg = progressLongitude(natalChart.planets[p].deg, ageYears);
    planets[p] = { name: p, ...getSubdivisions(pDeg), bhava: getBhavaForDeg(pDeg, pCuspDegs) };
  });

  const badhakaHouse = getBadhakaHouse(cusps[0].signIdx);
  const progChart = {
    ...natalChart,
    cusps,
    planets,
    badhakaHouse,
    houseSystem: recast.houseSystem,
    recastMethod: 'True Placidus RAMC Recast',
  };
  const progKc = analyzeKhullarChart(progChart);

  return {
    ageYears,
    invalidPreBirth,
    yearDays,
    progAsc: cusps[0],
    indepPrimary: getSubdivisions(indepPrimaryDeg),
    chart: progChart,
    kc: progKc,
  };
}

// v7.9 BUG-08 Fix: Uses shared evaluateDashaTriplet so Stage 4 Progressed Lock matches Stage 3 Co-Ruler & L12 Node rules!
export function evaluateProgressedLock(natalChart, natalKc, birth, win, ev, yearDays = KTAS_DASHA_YEAR_DAYS, eventLoc = null) {
  if (!win) return null;
  const midDate = new Date((win.startMs + win.endMs) / 2).toISOString().slice(0, 10);
  const pr = castProgressedChart(natalChart, birth, midDate, '12:00:00', ev.primary, yearDays, eventLoc);
  const ascCoRulerPassCount = [pr.progAsc.rl, pr.progAsc.stl, pr.progAsc.sl, pr.progAsc.ssl]
    .filter((p) => evalPlanetStrict(natalChart, natalKc, p, ev).pass).length;
  const ascStrictPass = evalPlanetStrict(natalChart, natalKc, pr.progAsc.rl, ev).pass
    || evalPlanetStrict(natalChart, natalKc, pr.progAsc.ssl, ev).pass;
  const ascNatalPass = ascStrictPass || ascCoRulerPassCount >= 2;

  const progTri = evaluateDashaTriplet(pr.chart, pr.kc, win.md, win.ad, win.pd, ev);
  const mdProg = progTri.mE;
  const adProg = progTri.aE;
  const pdProg = progTri.pE;
  const indepPriPass = [pr.indepPrimary.rl, pr.indepPrimary.stl, pr.indepPrimary.sl, pr.indepPrimary.ssl]
    .some((p) => evalPlanetStrict(natalChart, natalKc, p, ev).pass);

  const mdProgOk = ev.freq === 'rare' ? mdProg.pass : !mdProg.denied;

  return {
    midDate,
    pr,
    ascNatalPass,
    ascStrictPass,
    ascCoRulerPassCount,
    mdProg,
    adProg,
    pdProg,
    mdProgOk,
    indepPriPass,
    locked: ascNatalPass && mdProgOk && adProg.pass && progTri.pdEffectivePass && indepPriPass,
  };
}

export function buildMacroEraMap(natalChart, maxAge = 80, step = 10, natalKc = null) {
  const eras = [];
  const lonSets = getLongevityHouseSets(natalChart.cusps[0].signIdx);
  const deathEv = {
    primary: 8,
    supporting: [...lonSets.maraka, 12],
    negation: lonSets.life.filter((h) => h !== 8),
    usesBadhaka: false,
  };

  for (let age = 0; age <= maxAge; age += step) {
    const ascDeg = progressLongitude(natalChart.cusps[0].deg, age);
    const sub = getSubdivisions(ascDeg);
    let deathEraWarning = false;
    if (natalKc) {
      const a = natalKc.analysis[sub.rl];
      const allH = new Set([...a.inv, ...a.com, ...a.end]);
      const links8and12 = allH.has(8) && allH.has(12);
      deathEraWarning = links8and12 && evalPlanetStrict(natalChart, natalKc, sub.rl, deathEv).pass;
    }
    eras.push({
      age,
      sign: SIGNS[sub.signIdx].short,
      rl: sub.rl,
      stl: sub.stl,
      sl: sub.sl,
      ssl: sub.ssl,
      deathEraWarning,
    });
  }
  return eras;
}

// v8.0 Fix: Unify Stage 2 Progression Year with Stage 4 True Astrology v4.3 365.25d default
export function evaluateStage2ErasInRange(natalChart, natalKc, startDate, endDate, ev, yearDays = KTAS_DASHA_YEAR_DAYS) {
  const msPerYr = getMsPerYear(yearDays);
  const sMs = Date.parse(`${startDate}T00:00:00Z`);
  const eMs = Date.parse(`${endDate}T23:59:59Z`);
  if (Number.isNaN(sMs) || Number.isNaN(eMs) || eMs < sMs) return [];

  const startAge = Math.max(0, (sMs - natalChart.utcMs) / msPerYr);
  const endAge = Math.max(startAge, (eMs - natalChart.utcMs) / msPerYr);
  const stepYears = Math.min(0.5, Math.max(0.1, (endAge - startAge) / 24));
  const eras = [];
  let prevSign = -1;
  let cur = null;

  for (let age = startAge; age <= endAge + 1e-6; age += stepYears) {
    const clampedAge = Math.min(age, endAge);
    const ascDeg = progressLongitude(natalChart.cusps[0].deg, clampedAge);
    const sub = getSubdivisions(ascDeg);
    const curYear = new Date(natalChart.utcMs + clampedAge * msPerYr).getUTCFullYear();

    if (sub.signIdx !== prevSign) {
      if (cur) {
        cur.endAge = Number(clampedAge.toFixed(1));
        cur.endYear = curYear;
        eras.push(cur);
      }
      const rlEval = evalPlanetStrict(natalChart, natalKc, sub.rl, ev);
      const sslEval = evalPlanetStrict(natalChart, natalKc, sub.ssl, ev);
      const snapshotDate = new Date(natalChart.utcMs + clampedAge * msPerYr).toISOString().slice(0, 10);
      cur = {
        signIdx: sub.signIdx,
        sign: SIGNS[sub.signIdx].name,
        short: SIGNS[sub.signIdx].short,
        rl: sub.rl,
        stl: sub.stl,
        ssl: sub.ssl,
        snapshotDate,
        startAge: Number(clampedAge.toFixed(1)),
        endAge: Number(endAge.toFixed(1)),
        startYear: curYear,
        endYear: new Date(eMs).getUTCFullYear(),
        // Sign Lord (rl) governs the entire macro Sign Era; entry SSL is an instantaneous snapshot only.
        status: rlEval.status,
        rlPass: rlEval.pass,
        sslPass: sslEval.pass,
        pass: rlEval.pass,
      };
      prevSign = sub.signIdx;
    }
    if (clampedAge >= endAge) break;
  }
  if (cur) eras.push(cur);
  return eras;
}
