import { DASHA_SEQ, DASHA_YRS, DEFAULT_DASHA_YEAR_DAYS, PLANET_ORDER, SIGNS, getMsPerYear, norm360 } from '../ephemeris/constants.js';
import { getBadhakaHouse, getBhavaForDeg, getSubdivisions } from '../ephemeris/cusps.js';
import { parseDateTimeUTC } from '../ephemeris/swissWasm.js';
import { analyzeKhullarChart } from './interlinks.js';
import { evalPlanetStrict } from './promise.js';

// Vimshottari Progression of any longitude (13°20' per Nakshatra-lord years, forward)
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

// G3 (P1): Full Recast Progressed Chart (independent forward Ra/Ke + independent Primary Cusp)
export function castProgressedChart(natalChart, birth, targetDate, targetTime = '12:00:00', primaryHouse = 7, yearDays = DEFAULT_DASHA_YEAR_DAYS) {
  const { utcMs } = parseDateTimeUTC(targetDate, targetTime, birth.tzName, birth.tzOverride);
  const ageYears = Math.max(0, (utcMs - natalChart.utcMs) / getMsPerYear(yearDays));
  const progAscDeg = progressLongitude(natalChart.cusps[0].deg, ageYears);
  const indepPrimaryDeg = progressLongitude(natalChart.cusps[primaryHouse - 1].deg, ageYears);

  const ascShift = norm360(progAscDeg - natalChart.cusps[0].deg);
  const pCuspDegs = natalChart.cusps.map((c) => norm360(c.deg + ascShift));
  const cusps = pCuspDegs.map((deg, idx) => ({ cusp: idx + 1, ...getSubdivisions(deg) }));

  const planets = {};
  PLANET_ORDER.forEach((p) => {
    const pDeg = progressLongitude(natalChart.planets[p].deg, ageYears);
    planets[p] = { name: p, ...getSubdivisions(pDeg), bhava: getBhavaForDeg(pDeg, pCuspDegs) };
  });

  const badhakaHouse = getBadhakaHouse(cusps[0].signIdx);
  const progChart = { ...natalChart, cusps, planets, badhakaHouse };
  const progKc = analyzeKhullarChart(progChart);

  return {
    ageYears,
    progAsc: cusps[0],
    indepPrimary: getSubdivisions(indepPrimaryDeg),
    chart: progChart,
    kc: progKc,
  };
}

export function evaluateProgressedLock(natalChart, natalKc, birth, win, ev, yearDays = DEFAULT_DASHA_YEAR_DAYS) {
  if (!win) return null;
  const midDate = new Date((win.startMs + win.endMs) / 2).toISOString().slice(0, 10);
  const pr = castProgressedChart(natalChart, birth, midDate, '12:00:00', ev.primary, yearDays);
  const ascNatalPass = [pr.progAsc.rl, pr.progAsc.stl, pr.progAsc.sl, pr.progAsc.ssl]
    .some((p) => evalPlanetStrict(natalChart, natalKc, p, ev).pass);
  const mdProg = evalPlanetStrict(pr.chart, pr.kc, win.md, ev);
  const adProg = evalPlanetStrict(pr.chart, pr.kc, win.ad, ev);
  const pdProg = evalPlanetStrict(pr.chart, pr.kc, win.pd, ev);
  const indepPriPass = [pr.indepPrimary.stl, pr.indepPrimary.sl, pr.indepPrimary.ssl]
    .some((p) => evalPlanetStrict(natalChart, natalKc, p, ev).pass);

  return {
    midDate,
    pr,
    ascNatalPass,
    mdProg,
    adProg,
    pdProg,
    indepPriPass,
    locked: ascNatalPass && adProg.pass && pdProg.pass && indepPriPass,
  };
}

export function buildMacroEraMap(natalChart, maxAge = 80, step = 10) {
  const eras = [];
  for (let age = 0; age <= maxAge; age += step) {
    const ascDeg = progressLongitude(natalChart.cusps[0].deg, age);
    const sub = getSubdivisions(ascDeg);
    eras.push({ age, sign: SIGNS[sub.signIdx].short, rl: sub.rl, stl: sub.stl, sl: sub.sl, ssl: sub.ssl });
  }
  return eras;
}
