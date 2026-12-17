import {
  DASHA_SEQ, DASHA_YRS, DEFAULT_DASHA_YEAR_DAYS, PLANET_ORDER, SIGNS,
  getLongevityHouseSets, norm360,
} from '../ephemeris/constants.js';
import { castChart, getBadhakaHouse, getBhavaForDeg, getSubdivisions } from '../ephemeris/cusps.js';
import { formatDateInTimezone, recastPlacidusCuspsFromAsc } from '../ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../data/appendixB.js';
import { analyzeKhullarChart } from './interlinks.js';
import { evalPlanetStrict } from './promise.js';
import { enumerateQualifyingWindows } from './dasha.js';
import { computeVedicDayLord } from './btr.js';

// 1-2193 Sub-Sub Horary Table Builder (2187 arcs + 6 sign-boundary splits = 2193)
export function buildHorary2193Table() {
  const rows = [];
  const nakSpan = 360 / 27;
  let num = 1;
  for (let n = 0; n < 27; n++) {
    const nStart = n * nakSpan;
    const stl = DASHA_SEQ[n % 9];
    const slIdx0 = DASHA_SEQ.indexOf(stl);
    let slStart = nStart;
    for (let i = 0; i < 9; i++) {
      const sl = DASHA_SEQ[(slIdx0 + i) % 9];
      const slW = (nakSpan * DASHA_YRS[sl]) / 120;
      const sslIdx0 = DASHA_SEQ.indexOf(sl);
      let sslStart = slStart;
      for (let j = 0; j < 9; j++) {
        const ssl = DASHA_SEQ[(sslIdx0 + j) % 9];
        const sslW = (slW * DASHA_YRS[ssl]) / 120;
        const sslEnd = sslStart + sslW;
        const s1 = Math.floor((sslStart + 1e-9) / 30);
        const s2 = Math.floor((sslEnd - 1e-9) / 30);
        if (s1 !== s2 && s2 < 12) {
          const boundary = s2 * 30;
          rows.push({ num: num++, deg: (sslStart + boundary) / 2, start: sslStart, end: boundary, signIdx: s1, rl: SIGNS[s1].lord, stl, sl, ssl, split: true });
          rows.push({ num: num++, deg: (boundary + sslEnd) / 2, start: boundary, end: sslEnd, signIdx: s2, rl: SIGNS[s2].lord, stl, sl, ssl, split: true });
        } else {
          rows.push({ num: num++, deg: (sslStart + sslEnd) / 2, start: sslStart, end: sslEnd, signIdx: s1 % 12, rl: SIGNS[s1 % 12].lord, stl, sl, ssl, split: false });
        }
        sslStart = sslEnd;
      }
      slStart += slW;
    }
  }
  return rows;
}

export const HORARY_2193 = buildHorary2193Table();

// Fix #8: Kalamsa Ch. 12 pp. 265-266 Horary Child-Gender Case (a) / Case (b) Evaluation
export function evaluateHoraryChildGender(hChart, querentGender = 'M') {
  const cuspNum = querentGender === 'F' ? 11 : 5;
  const sslP = hChart.cusps[cuspNum - 1].ssl;
  const sslObj = hChart.planets[sslP];
  const stlObj = hChart.planets[sslObj.stl];
  const subObj = hChart.planets[sslObj.sl];
  const ssl2Obj = hChart.planets[sslObj.ssl];
  const moStlObj = hChart.planets[hChart.planets.Mo.stl];

  const sslGender = SIGNS[sslObj.signIdx].gender;   // 'M' | 'F'
  const stlGender = SIGNS[stlObj.signIdx].gender;   // 'M' | 'F'
  const subGender = SIGNS[subObj.signIdx].gender;   // 'M' | 'F'
  const ssl2Gender = SIGNS[ssl2Obj.signIdx].gender; // 'M' | 'F'
  const moGender = SIGNS[moStlObj.signIdx].gender;  // 'M' | 'F'

  // Case (a): SSL sign gender and its Star Lord (and Sub Lord) agree -> Direct determination
  const isCaseA = sslGender === stlGender && sslGender === subGender;
  let finalCode = sslGender;
  let caseType = 'Case (a) — Unanimous Agreement';
  let reasoning = `C${cuspNum} SSL (${sslP} in ${SIGNS[sslObj.signIdx].short}:${sslGender}), Star (${sslObj.stl}:${stlGender}), and Sub (${sslObj.sl}:${subGender}) all agree.`;

  if (!isCaseA) {
    // Case (b): Conflicting genders -> resolve via Sub-Sub Lord (SSL²) & Horary Moon Star Lord tie-breaker
    caseType = 'Case (b) — Conflict Tie-Break (SSL² & Moon StL)';
    const votesM = [sslGender, subGender, ssl2Gender, moGender].filter((g) => g === 'M').length;
    finalCode = votesM >= 2 ? (votesM === 2 ? ssl2Gender : 'M') : 'F';
    reasoning = `C${cuspNum} SSL (${sslP}:${sslGender}) vs Star (${sslObj.stl}:${stlGender}) / Sub (${sslObj.sl}:${subGender}) split → resolved via SSL² (${sslObj.ssl}:${ssl2Gender}) & Moon StL (${hChart.planets.Mo.stl}:${moGender}).`;
  }

  return {
    cuspNum,
    sslPlanet: sslP,
    caseType,
    finalCode,
    label: `${finalCode === 'M' ? 'Male' : 'Female'} (${caseType})`,
    reasoning,
  };
}

// Fix #5 + Fix #8: Cast 1-2193 Sub-Sub Horary at Astrologer's Judgment Location using True Placidus Recasting
export function castHoraryChart(locationCtx, nowDate, horaryMode, horaryNum, selectedEvent, ayanMode = 'hourly', querentGender = 'M') {
  const tzName = locationCtx.tzName || 'Asia/Kolkata';
  const tzOverride = locationCtx.tzOverride ?? '';
  const { dob: dStr, tob: tStr, offsetHours } = formatDateInTimezone(nowDate, tzName, tzOverride);
  const slot = HORARY_2193[Math.max(0, Math.min(HORARY_2193.length - 1, (Number(horaryNum) || 1) - 1))];
  const base = castChart(
    {
      ...locationCtx,
      dob: dStr,
      tob: tStr,
      tzName,
      tzOverride,
    },
    { ayanMode, rotateHouse: 1 }
  );
  const vedicDay = computeVedicDayLord(dStr, tStr, locationCtx.lat, locationCtx.lon, offsetHours);
  let hChart = base;

  if (horaryMode === 'number' && slot) {
    const ascSid = slot.start + 1e-5;
    const ascTrop = norm360(ascSid + base.ayan);
    const recast = recastPlacidusCuspsFromAsc(ascTrop, base.geoLat, base.eps || 23.4376);
    const cuspDegs = recast.cusps.map((cTrop) => norm360(cTrop - base.ayan));
    cuspDegs[0] = ascSid;
    cuspDegs[6] = norm360(ascSid + 180);

    const cusps = cuspDegs.map((deg, idx) => ({ cusp: idx + 1, ...getSubdivisions(deg) }));
    const planets = {};
    PLANET_ORDER.forEach((p) => {
      planets[p] = { ...base.planets[p], bhava: getBhavaForDeg(base.planets[p].deg, cuspDegs) };
    });
    hChart = {
      ...base,
      cusps,
      planets,
      badhakaHouse: getBadhakaHouse(cusps[0].signIdx),
      houseSystem: recast.houseSystem,
      recastMethod: 'True Placidus RAMC Recast',
    };
  }

  const hKc = analyzeKhullarChart(hChart);
  const c11SSL = hChart.cusps[10].ssl;
  const priSSL = hChart.cusps[selectedEvent.primary - 1].ssl;
  const c11Eval = evalPlanetStrict(hChart, hKc, c11SSL, selectedEvent);
  const priEval = evalPlanetStrict(hChart, hKc, priSSL, selectedEvent, { isPrimaryCuspSSL: true });
  const c11LinkedToPri = hKc.areRelated(c11SSL, priSSL);
  const childGenderDetails = evaluateHoraryChildGender(hChart, querentGender);

  return {
    slot,
    dStr,
    tStr,
    tzName,
    place: locationCtx.place || locationCtx.name || 'Judgment Location',
    dayLord: vedicDay.dayLord,
    sunriseStr: vedicDay.sunriseStr,
    hChart,
    hKc,
    c11SSL,
    priSSL,
    c11Eval,
    priEval,
    c11LinkedToPri,
    childGender: childGenderDetails.label,
    childGenderDetails,
  };
}

/**
 * Full Kalamsa Ch. 10 7-Step Horoscope Matchmaking + D14 Fix + p.328 Partner-Short-Life 7th-Cusp Guard:
 * Step 1: Cross-check all 4 RPs (Asc SSL/SL & Moon StL/RL)
 * Step 2: Individual 7th-Cusp Marriage Promise on both charts
 * Step 3: Mutual 7th-Cusp SSL harmony (D4 SSL depth)
 * Step 4: Divorce / Separation Guard (h7_divorce)
 * Step 5 (D14): Progeny Potential — 5th Cusp for Male, 11th Cusp for Female!
 * Step 6: Kalamsa p. 328 Partner-Short-Life Guard (Own 1st Longevity + Partner 7th-SSL Maraka/8th-from-7th check)
 * Step 7: 5-Year Synchronized Marriage MD-AD-PD Overlap Window
 */
export function evaluateSevenStepMatch(chartA, kcA, chartB, kcB, marriageEvent, opts = {}) {
  const {
    genderA = 'M',
    genderB = 'F',
    dashaYearDays = DEFAULT_DASHA_YEAR_DAYS,
    refDate = new Date(),
  } = opts;

  const marEv = marriageEvent || APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
  const divEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_divorce') || {
    id: 'h7_divorce', primary: 7, supporting: [4, 6, 10, 12], negation: [5, 11], inauspicious: true, freq: 'moderate',
  };

  const rpsA = [chartA.cusps[0].ssl, chartA.cusps[0].sl, chartA.planets.Mo.stl, chartA.planets.Mo.rl];
  const rpsB = [chartB.cusps[0].ssl, chartB.cusps[0].sl, chartB.planets.Mo.stl, chartB.planets.Mo.rl];
  const step1 = rpsA.some((pa) => rpsB.some((pb) => kcA.areRelated(pa, pb) || kcB.areRelated(pb, pa)));

  const aMar = evalPlanetStrict(chartA, kcA, chartA.cusps[6].ssl, marEv, { isPrimaryCuspSSL: true });
  const bMar = evalPlanetStrict(chartB, kcB, chartB.cusps[6].ssl, marEv, { isPrimaryCuspSSL: true });
  const step2 = aMar.pass && bMar.pass;

  const step3 = !aMar.denied && !bMar.denied && (
    kcA.areRelated(chartA.cusps[6].ssl, chartB.cusps[6].ssl)
    || kcB.areRelated(chartB.cusps[6].ssl, chartA.cusps[6].ssl)
  );

  const aDiv = evalPlanetStrict(chartA, kcA, chartA.cusps[6].ssl, divEv, { isPrimaryCuspSSL: true });
  const bDiv = evalPlanetStrict(chartB, kcB, chartB.cusps[6].ssl, divEv, { isPrimaryCuspSSL: true });
  const step4 = !(aDiv.pass && bDiv.pass);

  // Step 5 (D14 Fix): Male uses 5th cusp (primary 5 -> [2, 11]), Female uses 11th cusp (primary 11 -> [2, 5])!
  const cuspIdxA = genderA === 'F' ? 10 : 4;
  const cuspIdxB = genderB === 'F' ? 10 : 4;
  const progEvA = genderA === 'F'
    ? { primary: 11, supporting: [2, 5], negation: [4, 10, 12] }
    : { primary: 5, supporting: [2, 11], negation: [4, 10, 12] };
  const progEvB = genderB === 'F'
    ? { primary: 11, supporting: [2, 5], negation: [4, 10, 12] }
    : { primary: 5, supporting: [2, 11], negation: [4, 10, 12] };
  const aProg = evalPlanetStrict(chartA, kcA, chartA.cusps[cuspIdxA].ssl, progEvA, { isPrimaryCuspSSL: true });
  const bProg = evalPlanetStrict(chartB, kcB, chartB.cusps[cuspIdxB].ssl, progEvB, { isPrimaryCuspSSL: true });
  const step5 = !aProg.denied && !bProg.denied && (aProg.pass || bProg.pass);

  // Step 6: Kalamsa p. 328 Partner-Short-Life Guard
  // (a) Own 1st-cusp longevity not denied AND (b) Partner's 7th SSL does not strongly trigger 8th-from-7th (2) / Maraka (8, 6, 12) without 5/7/11
  const lonA = getLongevityHouseSets(chartA.cusps[0].signIdx);
  const lonB = getLongevityHouseSets(chartB.cusps[0].signIdx);
  const lifeEvA = { primary: 1, supporting: lonA.life.filter((h) => h !== 1), negation: lonA.maraka };
  const lifeEvB = { primary: 1, supporting: lonB.life.filter((h) => h !== 1), negation: lonB.maraka };
  const aLife = evalPlanetStrict(chartA, kcA, chartA.cusps[0].ssl, lifeEvA);
  const bLife = evalPlanetStrict(chartB, kcB, chartB.cusps[0].ssl, lifeEvB);

  const partnerShortEv = { primary: 7, supporting: [2, 6, 8, 12], negation: [5, 11], inauspicious: true };
  const aPartnerShort = evalPlanetStrict(chartA, kcA, chartA.cusps[6].ssl, partnerShortEv);
  const bPartnerShort = evalPlanetStrict(chartB, kcB, chartB.cusps[6].ssl, partnerShortEv);
  const aPartnerLifeGuard = !aPartnerShort.pass || aMar.pass;
  const bPartnerLifeGuard = !bPartnerShort.pass || bMar.pass;
  const step6 = !aLife.denied && !bLife.denied && aPartnerLifeGuard && bPartnerLifeGuard;

  // Step 7: 5-Year Synchronized Marriage MD-AD-PD Overlap
  const startStr = refDate.toISOString().slice(0, 10);
  const endDateObj = new Date(refDate.getTime() + 5 * 365.2422 * 86400000);
  const endStr = endDateObj.toISOString().slice(0, 10);
  const wA = enumerateQualifyingWindows(chartA, kcA, marEv, startStr, endStr, dashaYearDays, 60);
  const wB = enumerateQualifyingWindows(chartB, kcB, marEv, startStr, endStr, dashaYearDays, 60);
  const overlaps = [];
  for (const a of wA) {
    for (const b of wB) {
      const s = Math.max(a.startMs, b.startMs);
      const e = Math.min(a.endMs, b.endMs);
      if (e > s) {
        overlaps.push({
          startStr: new Date(s).toISOString().slice(0, 10),
          endStr: new Date(e).toISOString().slice(0, 10),
          dashaA: `${a.md}-${a.ad}-${a.pd}`,
          dashaB: `${b.md}-${b.ad}-${b.pd}`,
        });
      }
    }
  }
  const step7 = overlaps.length > 0;
  const passedCount = [step1, step2, step3, step4, step5, step6, step7].filter(Boolean).length;

  return {
    step1, step2, step3, step4, step5, step6, step7,
    passedCount,
    aMar, bMar, aDiv, bDiv, aProg, bProg, aLife, bLife,
    aPartnerLifeGuard, bPartnerLifeGuard,
    progenyCuspA: cuspIdxA + 1,
    progenyCuspB: cuspIdxB + 1,
    overlaps: overlaps.slice(0, 8),
  };
}

// Side-by-Side Twins Differentiation (Your True Horoscope Ch. 6 — all 4 conditions)
export function compareTwins(chart1, chart2, kc1 = null, kc2 = null) {
  const k1 = kc1 || analyzeKhullarChart(chart1);
  const k2 = kc2 || analyzeKhullarChart(chart2);
  const commonMoonStar = chart1.planets.Mo.stl === chart2.planets.Mo.stl;
  const distinctAscSSL = chart1.cusps[0].ssl !== chart2.cusps[0].ssl;
  const distinctAscSuk = chart1.cusps[0].sukl !== chart2.cusps[0].sukl;
  const siblingCuspLinked = k1.areRelated(chart1.cusps[2].ssl, chart2.cusps[0].ssl)
    || k2.areRelated(chart2.cusps[10].ssl, chart1.cusps[0].ssl);

  const cuspDiffs = [];
  for (let i = 0; i < 12; i++) {
    if (chart1.cusps[i].ssl !== chart2.cusps[i].ssl) {
      cuspDiffs.push({ cusp: i + 1, t1: chart1.cusps[i].ssl, t2: chart2.cusps[i].ssl });
    }
  }

  return {
    commonMoonStar,
    distinctAscSSL,
    distinctAscSuk,
    siblingCuspLinked,
    cuspDiffs,
    twin1: { ascSSL: chart1.cusps[0].ssl, ascSuk: chart1.cusps[0].sukl, thirdSSL: chart1.cusps[2].ssl, moonStL: chart1.planets.Mo.stl },
    twin2: { ascSSL: chart2.cusps[0].ssl, ascSuk: chart2.cusps[0].sukl, eleventhSSL: chart2.cusps[10].ssl, moonStL: chart2.planets.Mo.stl },
  };
}
