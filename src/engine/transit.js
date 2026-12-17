import { DEFAULT_DASHA_YEAR_DAYS, PLANET_ORDER } from '../ephemeris/constants.js';
import { castChart } from '../ephemeris/cusps.js';
import { formatDateInTimezone } from '../ephemeris/swissWasm.js';
import { analyzeKhullarChart } from './interlinks.js';
import { evalPlanetStrict } from './promise.js';
import { computeDashaAt } from './dasha.js';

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

export function evaluateTransitDay(natalChart, natalKc, birth, dateStr, timeStr, ev, opts = {}) {
  const { ayanMode = 'hourly', dashaYearDays = DEFAULT_DASHA_YEAR_DAYS } = opts;
  const tr = castChart({ ...birth, dob: dateStr, tob: timeStr }, { ayanMode, rotateHouse: 1 });
  const da = computeDashaAt(natalChart.utcMs, natalChart.planets.Mo.deg, tr.utcMs, dashaYearDays);
  const priSSL = natalChart.cusps[ev.primary - 1].ssl;
  const excP = ev.inauspicious ? 'Sa' : 'Ju';
  const trRows = Array.from(new Set([da.MD, da.AD, da.PD, da.SD, da.PrD, 'Ju', 'Sa', 'Su', 'Mo']))
    .map((p) => evalTransitPlanetL11(natalChart, natalKc, tr, p, ev));
  const excRow = trRows.find((r) => r.pCode === excP);
  const moLock = natalKc.areRelated(tr.planets.Mo.stl, priSSL) && evalPlanetStrict(natalChart, natalKc, tr.planets.Mo.stl, ev).pass;
  const suLock = natalKc.areRelated(tr.planets.Su.sl, priSSL) && evalPlanetStrict(natalChart, natalKc, tr.planets.Su.sl, ev).pass;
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

export function sweepStage5And6(natalChart, natalKc, birth, win, ev, opts = {}) {
  if (!win) return { hits: [], lagnaHits: [], scannedDays: 0, totalWindowDays: 0 };
  const {
    ayanMode = 'hourly',
    dashaYearDays = DEFAULT_DASHA_YEAR_DAYS,
    maxDays = 365,
    checkpoints = ['00:00:00', '06:00:00', '12:00:00', '18:00:00'],
  } = opts;
  const priSSL = natalChart.cusps[ev.primary - 1].ssl;
  const priStar = natalChart.planets[priSSL].stl;
  const excP = ev.inauspicious ? 'Sa' : 'Ju';
  const totalWindowDays = Math.max(1, Math.ceil((win.endMs - win.startMs) / 86400000));
  const span = Math.min(maxDays, totalWindowDays);
  const strictHits = [];
  const relaxedHits = [];

  for (let d = 0; d <= span; d++) {
    const dayBaseMs = win.startMs + d * 86400000;
    const { dob: dateStr } = formatDateInTimezone(new Date(dayBaseMs), birth.tzName || 'Asia/Kolkata', birth.tzOverride);
    let bestStrict = null;
    let bestRelaxed = null;

    for (const cpTime of checkpoints) {
      const tr = castChart({ ...birth, dob: dateStr, tob: cpTime }, { ayanMode, rotateHouse: 1 });
      const da = computeDashaAt(natalChart.utcMs, natalChart.planets.Mo.deg, tr.utcMs, dashaYearDays);
      const excL11 = evalTransitPlanetL11(natalChart, natalKc, tr, excP, ev);
      if (!excL11.gate3 || !excL11.excitationPass) continue;

      const moLock = (natalKc.areRelated(tr.planets.Mo.stl, priSSL) || natalKc.areRelated(tr.planets.Mo.stl, priStar))
        && evalPlanetStrict(natalChart, natalKc, tr.planets.Mo.stl, ev).pass;
      if (!moLock) continue;

      const suLock = (natalKc.areRelated(tr.planets.Su.sl, priSSL) || natalKc.areRelated(tr.planets.Su.sl, priStar))
        && evalPlanetStrict(natalChart, natalKc, tr.planets.Su.sl, ev).pass;
      if (!suLock) continue;

      const adL11 = evalTransitPlanetL11(natalChart, natalKc, tr, da.AD, ev);
      const pdL11 = evalTransitPlanetL11(natalChart, natalKc, tr, da.PD, ev);

      const row = {
        date: dateStr,
        hitTime: cpTime.slice(0, 5),
        sd: da.SD,
        prd: da.PrD,
        excP,
        exc4: excL11.gatePass,
        excitationPass: excL11.excitationPass,
        dashaPass4: adL11.gatePass && pdL11.gatePass,
        moStL: tr.planets.Mo.stl,
        suSL: tr.planets.Su.sl,
      };

      if (excL11.gatePass && (adL11.gatePass || pdL11.gatePass)) {
        bestStrict = { ...row, tier: 'STRICT_4/4' };
        break;
      } else if (!bestRelaxed && (adL11.gate3 || pdL11.gate3)) {
        bestRelaxed = { ...row, tier: 'CASCADE_3/4' };
      }
    }

    if (bestStrict) {
      strictHits.push(bestStrict);
      if (strictHits.length >= 20) break;
    } else if (bestRelaxed && relaxedHits.length < 20) {
      relaxedHits.push(bestRelaxed);
    }
  }

  const hits = strictHits.length > 0 ? strictHits : relaxedHits.slice(0, 20);
  const sweepDate = hits[0]?.date || win.startStr;
  const lagnaHits = sweepDailyLagna(natalChart, natalKc, birth, sweepDate, ev, opts);
  return { hits, lagnaHits, scannedDays: span, totalWindowDays };
}

export function sweepDailyLagna(natalChart, natalKc, birth, sweepDate, ev, opts = {}) {
  const { ayanMode = 'hourly', dashaYearDays = DEFAULT_DASHA_YEAR_DAYS } = opts;
  const lagnaHits = [];
  for (let mins = 0; mins < 1440; mins += 15) {
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mm = String(mins % 60).padStart(2, '0');
    const tStr = `${hh}:${mm}:00`;
    const tr = castChart({ ...birth, dob: sweepDate, tob: tStr }, { ayanMode, rotateHouse: 1 });
    const trKc = analyzeKhullarChart(tr);
    const asc = tr.cusps[0];
    const da = computeDashaAt(natalChart.utcMs, natalChart.planets.Mo.deg, tr.utcMs, dashaYearDays);
    const natalOk = evalPlanetStrict(natalChart, natalKc, asc.ssl, ev).pass;
    const transitOk = evalPlanetStrict(tr, trKc, asc.ssl, ev).pass;
    const moRel = natalKc.areRelated(asc.ssl, tr.planets.Mo.stl);
    if (natalOk && moRel) {
      lagnaHits.push({
        date: sweepDate,
        time: tStr,
        ascSign: asc.sign,
        ssl: asc.ssl,
        prana: da.PrD,
        transitOk,
        exactMatch: natalOk && transitOk && moRel,
      });
    }
  }
  return lagnaHits.sort((a, b) => Number(b.exactMatch) - Number(a.exactMatch)).slice(0, 16);
}
