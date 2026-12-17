import { DEFAULT_DASHA_YEAR_DAYS, SIGNS, TATTVA_TABLE } from '../ephemeris/constants.js';
import { castChart } from '../ephemeris/cusps.js';
import { parseDateTimeUTC, shiftTimeStr } from '../ephemeris/swissWasm.js';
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

// G4 (P1): 5-Clock Multi-Event Calibration Sweep
export function runMultiEventCalibrationSweep(birth, opts = {}) {
  const { ayanMode = 'hourly', dashaYearDays = DEFAULT_DASHA_YEAR_DAYS, rangeSec = 120, stepSec = 15 } = opts;
  const evs = birth.events || [];
  const rows = [];

  for (let delta = -rangeSec; delta <= rangeSec; delta += stepSec) {
    const candTob = shiftTimeStr(birth.tob, delta);
    const cChart = castChart({ ...birth, tob: candTob }, { ayanMode, rotateHouse: 1 });
    const cKc = analyzeKhullarChart(cChart);
    const asc = cChart.cusps[0];
    const btr = evaluateBtrGates(cChart, cKc, birth.gender, candTob, dashaYearDays);

    const evRes = evs.map((ce) => {
      const evObj = APPENDIX_B_EVENTS.find((e) => e.id === ce.eventId) || APPENDIX_B_EVENTS[0];
      const priOk = evalPlanetStrict(cChart, cKc, cChart.cusps[evObj.primary - 1].ssl, evObj, { isPrimaryCuspSSL: true }).pass;
      const { utcMs } = parseDateTimeUTC(ce.date, '12:00:00', birth.tzName, birth.tzOverride);
      const da = computeDashaAt(cChart.utcMs, cChart.planets.Mo.deg, utcMs, dashaYearDays);
      const dashaOk = evalPlanetStrict(cChart, cKc, da.AD, evObj).pass && evalPlanetStrict(cChart, cKc, da.PD, evObj).pass;
      const pr = castProgressedChart(cChart, { ...birth, tob: candTob }, ce.date, '12:00:00', evObj.primary, dashaYearDays);
      const progOk = evalPlanetStrict(pr.chart, pr.kc, da.AD, evObj).pass || evalPlanetStrict(pr.chart, pr.kc, da.PD, evObj).pass;
      const tr = castChart({ ...birth, dob: ce.date, tob: '12:00:00' }, { ayanMode, rotateHouse: 1 });
      const trOk = evalTransitPlanetL11(cChart, cKc, tr, evObj.inauspicious ? 'Sa' : 'Ju', evObj).gate3;
      return priOk && dashaOk && progOk && trOk;
    });

    rows.push({ delta, tob: candTob, ascSSL: asc.ssl, arc: asc.ssArcPct, btrScore: btr.score, evRes });
  }
  return rows;
}

export function computeLiveRulingPlanets(birth, nowDate = new Date(), ayanMode = 'hourly') {
  const dStr = nowDate.toISOString().slice(0, 10);
  const tStr = nowDate.toTimeString().slice(0, 8);
  const rpChart = castChart({ ...birth, dob: dStr, tob: tStr }, { ayanMode, rotateHouse: 1 });
  const dayLords = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'];
  return {
    dStr,
    tStr,
    dayLord: dayLords[nowDate.getDay()],
    asc: rpChart.cusps[0],
    moon: rpChart.planets.Mo,
    sun: rpChart.planets.Su,
  };
}

export function getMoon24hTransitions(birth, ayanMode = 'hourly') {
  return [0, 3, 6, 9, 12, 15, 18, 21].map((hr) => {
    const t = `${String(hr).padStart(2, '0')}:00:00`;
    const c = castChart({ ...birth, tob: t }, { ayanMode, rotateHouse: 1 });
    return { time: t, moon: c.planets.Mo };
  });
}

export function computeTattvaAtBirth(tob = '12:00:00') {
  const [h, m, s] = (tob || '12:00:00').split(':').map((v) => parseInt(v, 10) || 0);
  // Approximate sunrise offset at 06:00 local time over 90-minute Pancha-Tattva cycle
  const minsSinceSunrise = (((h * 60 + m + s / 60) - 360) % 90 + 90) % 90;
  let acc = 0;
  for (const t of TATTVA_TABLE) {
    if (minsSinceSunrise < acc + t.durationMin) {
      return { ...t, offsetMin: Number((minsSinceSunrise - acc).toFixed(1)) };
    }
    acc += t.durationMin;
  }
  return { ...TATTVA_TABLE[0], offsetMin: 0 };
}
