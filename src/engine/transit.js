import { DEFAULT_DASHA_YEAR_DAYS } from '../ephemeris/constants.js';
import { castChart } from '../ephemeris/cusps.js';
import { analyzeKhullarChart } from './interlinks.js';
import { evalPlanetStrict } from './promise.js';
import { computeDashaAt } from './dasha.js';

// D5 + G2 (P1): Strict Lesson 11 Transit AND-Cascade (Sign -> Star -> Sub -> SSL)
export function evalTransitPlanetL11(natalChart, natalKc, trChart, pCode, ev) {
  const tp = trChart.planets[pCode];
  const supporting = ev.usesBadhaka ? Array.from(new Set([...ev.supporting, natalChart.badhakaHouse])) : ev.supporting;
  const relPos = new Set([ev.primary, ...supporting]);

  const qualifies = (lord, level) => {
    if (evalPlanetStrict(natalChart, natalKc, lord, ev).pass) return true;
    const hSet = natalKc.housesOf(lord, level);
    for (const h of hSet) if (relPos.has(h)) return true;
    return false;
  };

  const rlPass = qualifies(tp.rl, 'star');
  const stlPass = qualifies(tp.stl, 'star');
  const slPass = qualifies(tp.sl, 'sub');
  const sslPass = qualifies(tp.ssl, 'ssl');
  const gatePass = rlPass && stlPass && slPass && sslPass;
  const gate3 = rlPass && stlPass && slPass;
  return { pCode, tp, rlPass, stlPass, slPass, sslPass, gate3, gatePass };
}

export function evaluateZeroLongevity(natalChart, natalKc, trChart) {
  const eighthSSL = natalChart.cusps[7].ssl;
  return {
    eighthSSL,
    trMoonStL: trChart.planets.Mo.stl,
    triggered: natalKc.areRelated(eighthSSL, trChart.planets.Mo.stl),
  };
}

export function evaluateNadiLink(natalChart, natalKc, trChart, pCode = 'Ju') {
  const tp = trChart.planets[pCode];
  return {
    planet: pCode,
    trSignLord: tp.rl,
    trStarLord: tp.stl,
    linksAscSSL: natalKc.areRelated(tp.stl, natalChart.cusps[0].ssl),
    linksMoonStL: natalKc.areRelated(tp.stl, natalChart.planets.Mo.stl),
  };
}

export function evaluateTransitDay(natalChart, natalKc, birth, dateStr, timeStr, ev, opts = {}) {
  const { ayanMode = 'hourly', dashaYearDays = DEFAULT_DASHA_YEAR_DAYS } = opts;
  const tr = castChart({ ...birth, dob: dateStr, tob: timeStr }, { ayanMode, rotateHouse: 1 });
  const da = computeDashaAt(natalChart.utcMs, natalChart.planets.Mo.deg, tr.utcMs, dashaYearDays);
  const priSSL = natalChart.cusps[ev.primary - 1].ssl;
  const excP = ev.inauspicious ? 'Sa' : 'Ju';
  const trRows = Array.from(new Set([da.MD, da.AD, da.PD, da.SD, da.PrD, 'Ju', 'Sa', 'Su', 'Mo']))
    .map((p) => evalTransitPlanetL11(natalChart, natalKc, tr, p, ev));
  const moLock = natalKc.areRelated(tr.planets.Mo.stl, priSSL) && evalPlanetStrict(natalChart, natalKc, tr.planets.Mo.stl, ev).pass;
  const suLock = natalKc.areRelated(tr.planets.Su.sl, priSSL) && evalPlanetStrict(natalChart, natalKc, tr.planets.Su.sl, ev).pass;
  const zeroLongevity = evaluateZeroLongevity(natalChart, natalKc, tr).triggered;
  const nadi = evaluateNadiLink(natalChart, natalKc, tr, excP);

  return { tr, da, priSSL, excP, trRows, moLock, suLock, zeroLongevity, nadi };
}

export function sweepStage5And6(natalChart, natalKc, birth, win, ev, opts = {}) {
  if (!win) return { hits: [], lagnaHits: [] };
  const { ayanMode = 'hourly', dashaYearDays = DEFAULT_DASHA_YEAR_DAYS } = opts;
  const priSSL = natalChart.cusps[ev.primary - 1].ssl;
  const priStar = natalChart.planets[priSSL].stl;
  const excP = ev.inauspicious ? 'Sa' : 'Ju';
  const span = Math.min(90, Math.max(1, Math.ceil((win.endMs - win.startMs) / 86400000)));
  const hits = [];

  for (let d = 0; d <= span; d++) {
    const ms = win.startMs + d * 86400000;
    const dateStr = new Date(ms).toISOString().slice(0, 10);
    const da = computeDashaAt(natalChart.utcMs, natalChart.planets.Mo.deg, ms, dashaYearDays);
    const tr = castChart({ ...birth, dob: dateStr, tob: '12:00:00' }, { ayanMode, rotateHouse: 1 });
    const excL11 = evalTransitPlanetL11(natalChart, natalKc, tr, excP, ev);
    const adL11 = evalTransitPlanetL11(natalChart, natalKc, tr, da.AD, ev);
    const pdL11 = evalTransitPlanetL11(natalChart, natalKc, tr, da.PD, ev);
    const moLock = (natalKc.areRelated(tr.planets.Mo.stl, priSSL) || natalKc.areRelated(tr.planets.Mo.stl, priStar))
      && evalPlanetStrict(natalChart, natalKc, tr.planets.Mo.stl, ev).pass;
    const suLock = (natalKc.areRelated(tr.planets.Su.sl, priSSL) || natalKc.areRelated(tr.planets.Su.sl, priStar))
      && evalPlanetStrict(natalChart, natalKc, tr.planets.Su.sl, ev).pass;
    if (excL11.gate3 && (adL11.gate3 || pdL11.gate3) && moLock && suLock) {
      hits.push({ date: dateStr, sd: da.SD, prd: da.PrD, excP, exc4: excL11.gatePass, moStL: tr.planets.Mo.stl, suSL: tr.planets.Su.sl });
      if (hits.length >= 15) break;
    }
  }

  const sweepDate = hits[0]?.date || win.startStr;
  const lagnaHits = sweepDailyLagna(natalChart, natalKc, birth, sweepDate, ev, opts);
  return { hits, lagnaHits };
}

export function sweepDailyLagna(natalChart, natalKc, birth, sweepDate, ev, opts = {}) {
  const { ayanMode = 'hourly', dashaYearDays = DEFAULT_DASHA_YEAR_DAYS } = opts;
  const lagnaHits = [];
  for (let mins = 0; mins < 1440; mins += 15) {
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mm = String(mins % 60).padStart(2, '0');
    const tStr = `${hh}:${mm}:00`;
    const tr = castChart({ ...birth, dob: sweepDate, tob: tStr }, { ayanMode, rotateHouse: 1 });
    const asc = tr.cusps[0];
    const da = computeDashaAt(natalChart.utcMs, natalChart.planets.Mo.deg, tr.utcMs, dashaYearDays);
    const natalOk = evalPlanetStrict(natalChart, natalKc, asc.ssl, ev).pass;
    const moRel = natalKc.areRelated(asc.ssl, tr.planets.Mo.stl);
    if (natalOk && moRel) {
      lagnaHits.push({ date: sweepDate, time: tStr, ascSign: asc.sign, ssl: asc.ssl, prana: da.PrD });
    }
  }
  return lagnaHits.slice(0, 16);
}
