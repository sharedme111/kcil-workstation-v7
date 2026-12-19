import {
  DASHA_SEQ, DASHA_YRS, DEFAULT_DASHA_YEAR_DAYS, PLANET_ORDER, SIGNS,
  getLongevityHouseSets, norm360,
} from '../ephemeris/constants.js';
import { castChart, getBadhakaHouse, getBhavaForDeg, getSubdivisions } from '../ephemeris/cusps.js';
import { formatDateInTimezone, recastPlacidusCuspsFromAsc } from '../ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../data/appendixB.js';
import { analyzeKhullarChart } from './interlinks.js';
import { evalPlanetStrict, evaluateNatalPromise } from './promise.js';
import { enumerateQualifyingWindows } from './dasha.js';
import { computeVedicDayLord, evaluateGenderGate } from './btr.js';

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

// v7.9 BUG-10 Fix: Expand Ra/Ke on ssl2 via analyzeKhullarChart().expandNode() so Node SSL² evaluates represented planets
export function evaluateHoraryChildGender(hChart, querentGender = 'M', hKc = null) {
  const kc = hKc || analyzeKhullarChart(hChart);
  const c5 = hChart.cusps[4];
  const c11 = hChart.cusps[10];
  const isMaleArc = (cusp) => {
    const signIsMale = SIGNS[cusp.signIdx].gender === 'M';
    return signIsMale ? cusp.ssArcPct < 50 : cusp.ssArcPct >= 50;
  };
  const isSsl2Male = (cusp) => {
    const ssl2 = hChart.planets[cusp.ssl].ssl;
    return kc.expandNode(ssl2).some((p) => SIGNS[hChart.planets[p].signIdx].gender === 'M');
  };

  const c5ArcMale = isMaleArc(c5);
  const c11ArcMale = isMaleArc(c11);
  const c5Ssl2Male = isSsl2Male(c5);
  const c11Ssl2Male = isSsl2Male(c11);

  const allPlanetsMale = PLANET_ORDER.every((p) => SIGNS[hChart.planets[p].signIdx].gender === 'M');
  const allPlanetsFemale = PLANET_ORDER.every((p) => SIGNS[hChart.planets[p].signIdx].gender === 'F');
  const isCaseA = allPlanetsMale || allPlanetsFemale;

  const anyPlanetHasMaleSSL = PLANET_ORDER.some((p) => {
    const pSsl = hChart.planets[p].ssl;
    return kc.expandNode(pSsl).some((id) => SIGNS[hChart.planets[id].signIdx].gender === 'M');
  });

  let malePromised = false;
  let caseType = '';
  let reasoning = '';

  if (isCaseA) {
    caseType = allPlanetsMale ? 'Case (a-i) — All Planets in Male Signs' : 'Case (a-ii) — All Planets in Female Signs';
    malePromised = c5ArcMale && c11ArcMale;
    reasoning = `${caseType}: SS Arcs decide → H5 (${SIGNS[c5.signIdx].short} ${c5.ssArcPct}% → ${c5ArcMale ? 'M' : 'F'}) & H11 (${SIGNS[c11.signIdx].short} ${c11.ssArcPct}% → ${c11ArcMale ? 'M' : 'F'}).`;
  } else {
    caseType = 'Case (b) — Mixed Planetary Signs';
    if (!anyPlanetHasMaleSSL) {
      malePromised = false;
      reasoning = 'Case (b) Special Denial (Kalamsa p. 266): No planet sits in an SSL whose lord occupies a Male sign → Male child denied regardless of SS Arcs.';
    } else {
      malePromised = c5Ssl2Male && c11Ssl2Male && c5ArcMale && c11ArcMale;
      reasoning = `H5 SSL² (${hChart.planets[c5.ssl].ssl}:${c5Ssl2Male ? 'M' : 'F'}, Arc ${c5.ssArcPct}%:${c5ArcMale ? 'M' : 'F'}) & H11 SSL² (${hChart.planets[c11.ssl].ssl}:${c11Ssl2Male ? 'M' : 'F'}, Arc ${c11.ssArcPct}%:${c11ArcMale ? 'M' : 'F'}).`;
    }
  }

  const cuspNum = querentGender === 'F' ? 11 : 5;
  const sslPlanet = hChart.cusps[cuspNum - 1].ssl;
  const finalCode = malePromised ? 'M' : 'F';

  return {
    cuspNum,
    sslPlanet,
    c5ArcMale,
    c11ArcMale,
    c5Ssl2Male,
    c11Ssl2Male,
    anyPlanetHasMaleSSL,
    caseType,
    malePromised,
    finalCode,
    label: `${malePromised ? 'Male Promised' : 'Female / Male Not Promised'} (${caseType})`,
    reasoning,
  };
}

export function castHoraryChart(locationCtx, nowDate, horaryMode, horaryNum, selectedEvent, ayanMode = 'hourly', querentGender = 'M') {
  const tzName = locationCtx.tzName || 'Asia/Kolkata';
  const tzOverride = locationCtx.tzOverride ?? '';
  // v7.9 BUG-06 Fix: Pass lon so LMT works cleanly in Horary
  const { dob: dStr, tob: tStr, offsetHours } = formatDateInTimezone(nowDate, tzName, tzOverride, Number(locationCtx.lon));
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
    const ascSid = slot.deg;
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
  const c11Eval = evalPlanetStrict(hChart, hKc, c11SSL, selectedEvent, { isPrimaryCuspSSL: true });
  const priEval = evalPlanetStrict(hChart, hKc, priSSL, selectedEvent, { isPrimaryCuspSSL: true });
  const c11LinkedToPri = hKc.areRelated(c11SSL, priSSL);
  const childGenderDetails = evaluateHoraryChildGender(hChart, querentGender, hKc);

  return {
    slot,
    dStr,
    tStr,
    tzName,
    place: locationCtx.place || locationCtx.name || 'Judgment Location',
    dayLord: vedicDay.dayLord,
    sunriseStr: vedicDay.sunriseStr,
    horarySourceNote: '1-2193 Sub-Sub Horary is from S.P. Khullar companion Horary volume; Child Gender follows Kalamsa Ch. 12 pp. 265-266.',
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

export function evaluateSevenStepMatch(chartA, kcA, chartB, kcB, marriageEvent, opts = {}) {
  const {
    dashaYearDays = DEFAULT_DASHA_YEAR_DAYS,
    refDate = new Date(),
  } = opts;

  const marEv = marriageEvent || APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
  const divEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_divorce') || {
    id: 'h7_divorce', primary: 7, supporting: [4, 6, 10, 12], negation: [5, 11], inauspicious: true, freq: 'moderate',
  };

  // Kalamsa Ch. 10 p. 228: Include ALL 4 co-rulers (rl, stl, sl, ssl) of BOTH Ascendant and Moon.
  const rpsA = Array.from(new Set([
    chartA.cusps[0].rl, chartA.cusps[0].stl, chartA.cusps[0].sl, chartA.cusps[0].ssl,
    chartA.planets.Mo.rl, chartA.planets.Mo.stl, chartA.planets.Mo.sl, chartA.planets.Mo.ssl,
  ]));
  const rpsB = Array.from(new Set([
    chartB.cusps[0].rl, chartB.cusps[0].stl, chartB.cusps[0].sl, chartB.cusps[0].ssl,
    chartB.planets.Mo.rl, chartB.planets.Mo.stl, chartB.planets.Mo.sl, chartB.planets.Mo.ssl,
  ]));
  const rpLinks5711In = (rps, targetKc) => {
    let posHits = 0;
    let blockOnly = 0;
    for (const p of rps) {
      const a = targetKc.analysis[p];
      const allH = new Set([...a.inv, ...a.com]);
      const hasPos = allH.has(5) || allH.has(7) || allH.has(11);
      const hasBlock = (allH.has(1) || allH.has(6) || allH.has(10)) && !hasPos;
      if (hasPos) posHits += 1;
      if (hasBlock) blockOnly += 1;
    }
    return posHits >= 2 && posHits > blockOnly;
  };
  const step1 = rpLinks5711In(rpsA, kcB) && rpLinks5711In(rpsB, kcA);

  const aMar = evalPlanetStrict(chartA, kcA, chartA.cusps[6].ssl, marEv, { isPrimaryCuspSSL: true });
  const bMar = evalPlanetStrict(chartB, kcB, chartB.cusps[6].ssl, marEv, { isPrimaryCuspSSL: true });
  const ascAInB = evalPlanetStrict(chartB, kcB, chartA.cusps[0].ssl, marEv);
  const ascBInA = evalPlanetStrict(chartA, kcA, chartB.cusps[0].ssl, marEv);
  const step2 = aMar.pass && bMar.pass && !ascAInB.denied && !ascBInA.denied;

  const c7AToMoonB = kcA.areRelated(chartA.cusps[6].ssl, chartB.planets.Mo.stl);
  const c7BToMoonA = kcB.areRelated(chartB.cusps[6].ssl, chartA.planets.Mo.stl);
  const step3 = c7AToMoonB && c7BToMoonA;

  const c7CoA = [chartA.cusps[6].rl, chartA.cusps[6].stl, chartA.cusps[6].sl, chartA.cusps[6].ssl];
  const ascCoB = [chartB.cusps[0].rl, chartB.cusps[0].stl, chartB.cusps[0].sl, chartB.cusps[0].ssl];
  const c7CoB = [chartB.cusps[6].rl, chartB.cusps[6].stl, chartB.cusps[6].sl, chartB.cusps[6].ssl];
  const ascCoA = [chartA.cusps[0].rl, chartA.cusps[0].stl, chartA.cusps[0].sl, chartA.cusps[0].ssl];
  const c7ARevealsAscB = ascCoB.filter((p) => c7CoA.some((r) => kcA.areRelated(p, r))).length >= 2;
  const c7BRevealsAscA = ascCoA.filter((p) => c7CoB.some((r) => kcB.areRelated(p, r))).length >= 2;

  const aDivProm = evaluateNatalPromise(chartA, kcA, divEv);
  const bDivProm = evaluateNatalPromise(chartB, kcB, divEv);
  const aDiv = aDivProm.priEval;
  const bDiv = bDivProm.priEval;
  const divorceSafe = !(aDivProm.ascEval.pass && aDivProm.priEval.pass) && !(bDivProm.ascEval.pass && bDivProm.priEval.pass);
  const step4 = c7ARevealsAscB && c7BRevealsAscA && divorceSafe;

  const progEv = { primary: 5, supporting: [2, 11], negation: [4, 10, 12] };
  const aProg = evalPlanetStrict(chartA, kcA, chartA.cusps[4].ssl, progEv, { isPrimaryCuspSSL: true });
  const bProg = evalPlanetStrict(chartB, kcB, chartB.cusps[4].ssl, progEv, { isPrimaryCuspSSL: true });
  const step5 = aProg.pass && bProg.pass;

  const lonA = getLongevityHouseSets(chartA.cusps[0].signIdx);
  const lonB = getLongevityHouseSets(chartB.cusps[0].signIdx);
  const lifeEvA = { primary: 1, supporting: lonA.life.filter((h) => h !== 1), negation: lonA.maraka };
  const lifeEvB = { primary: 1, supporting: lonB.life.filter((h) => h !== 1), negation: lonB.maraka };
  const aLife = evalPlanetStrict(chartA, kcA, chartA.cusps[0].ssl, lifeEvA, { isPrimaryCuspSSL: true });
  const bLife = evalPlanetStrict(chartB, kcB, chartB.cusps[0].ssl, lifeEvB, { isPrimaryCuspSSL: true });

  const pLonA = getLongevityHouseSets(chartA.cusps[6].signIdx);
  const pMarakaFromA = pLonA.maraka.map((h) => ((6 + h - 1) % 12) + 1);
  const pLonB = getLongevityHouseSets(chartB.cusps[6].signIdx);
  const pMarakaFromB = pLonB.maraka.map((h) => ((6 + h - 1) % 12) + 1);

  const aPartnerShort = evalPlanetStrict(chartA, kcA, chartA.cusps[6].ssl, {
    primary: 7, supporting: Array.from(new Set([2, 6, ...pMarakaFromA])), negation: [5, 11], inauspicious: true,
  }, { isPrimaryCuspSSL: true });
  const bPartnerShort = evalPlanetStrict(chartB, kcB, chartB.cusps[6].ssl, {
    primary: 7, supporting: Array.from(new Set([2, 6, ...pMarakaFromB])), negation: [5, 11], inauspicious: true,
  }, { isPrimaryCuspSSL: true });

  const aPartnerLifeGuard = !(aPartnerShort.pass && chartB.cusps[0].ssl === chartA.cusps[6].ssl);
  const bPartnerLifeGuard = !(bPartnerShort.pass && chartA.cusps[0].ssl === chartB.cusps[6].ssl);
  const step6 = !aLife.denied && !bLife.denied && aPartnerLifeGuard && bPartnerLifeGuard;

  const startStr = refDate.toISOString().slice(0, 10);
  const endDateObj = new Date(refDate.getTime() + 5 * 365.2422 * 86400000);
  const endStr = endDateObj.toISOString().slice(0, 10);
  const wA = enumerateQualifyingWindows(chartA, kcA, marEv, startStr, endStr, dashaYearDays, 60);
  const wB = enumerateQualifyingWindows(chartB, kcB, marEv, startStr, endStr, dashaYearDays, 60);
  // v7.9.2 BTC-22 Fix (True Astrology: Basic & Traditional Concepts Ch. 14 p. 251):
  // Verify marriage-window Dasha lords of Native A match Birth RPs of Native B (and vice-versa) and prioritize RP-locked overlaps!
  const rpSetA = new Set(rpsA);
  const rpSetB = new Set(rpsB);
  const overlaps = [];
  for (const a of wA) {
    for (const b of wB) {
      const s = Math.max(a.startMs, b.startMs);
      const e = Math.min(a.endMs, b.endMs);
      if (e > s) {
        const aMatchesB = [a.md, a.ad, a.pd].filter((p) => rpSetB.has(p));
        const bMatchesA = [b.md, b.ad, b.pd].filter((p) => rpSetA.has(p));
        const rpDashaLock = aMatchesB.length >= 1 && bMatchesA.length >= 1;
        const strongRpDashaLock = aMatchesB.length >= 2 && bMatchesA.length >= 2;
        overlaps.push({
          startStr: new Date(s).toISOString().slice(0, 10),
          endStr: new Date(e).toISOString().slice(0, 10),
          dashaA: `${a.md}-${a.ad}-${a.pd}`,
          dashaB: `${b.md}-${b.ad}-${b.pd}`,
          rpDashaLock,
          strongRpDashaLock,
          rpLockScore: aMatchesB.length + bMatchesA.length,
        });
      }
    }
  }
  overlaps.sort((x, y) => (Number(y.strongRpDashaLock) - Number(x.strongRpDashaLock))
    || (Number(y.rpDashaLock) - Number(x.rpDashaLock))
    || (y.rpLockScore - x.rpLockScore));
  const rpLockedOverlaps = overlaps.filter((o) => o.rpDashaLock).length;
  const step7 = overlaps.length > 0;
  const passedCount = [step1, step2, step3, step4, step5, step6, step7].filter(Boolean).length;

  return {
    step1, step2, step3, step4, step5, step6, step7,
    passedCount,
    aMar, bMar, aDiv, bDiv, aProg, bProg, aLife, bLife,
    c7AToMoonB, c7BToMoonA, c7ARevealsAscB, c7BRevealsAscA, divorceSafe,
    aPartnerLifeGuard, bPartnerLifeGuard,
    progenyCuspA: 5,
    progenyCuspB: 5,
    rpLockedOverlaps,
    overlaps: overlaps.slice(0, 8),
  };
}

export function compareTwins(chart1, chart2, kc1 = null, kc2 = null, gender1 = 'M', gender2 = 'M') {
  const k1 = kc1 || analyzeKhullarChart(chart1);
  const k2 = kc2 || analyzeKhullarChart(chart2);

  const commonMoonStar = chart1.planets.Mo.stl === chart2.planets.Mo.stl;
  const moonStL = chart1.planets.Mo.stl;
  const elderAscLinksMoon = k1.areRelated(chart1.cusps[0].ssl, moonStL, { ascIsMoonAutoPass: true });
  const youngerAscLinksMoon = k2.areRelated(chart2.cusps[0].ssl, chart2.planets.Mo.stl, { ascIsMoonAutoPass: true });

  const distinctAscSSL = chart1.cusps[0].ssl !== chart2.cusps[0].ssl;
  const distinctAscSuk = chart1.cusps[0].sukl !== chart2.cusps[0].sukl;
  const elderGenderOk = evaluateGenderGate(chart1, k1, gender1).pass;
  const youngerGenderOk = evaluateGenderGate(chart2, k2, gender2).pass;

  const elderAscAll = new Set([...k1.analysis[chart1.cusps[0].ssl].inv, ...k1.analysis[chart1.cusps[0].ssl].com, ...k1.analysis[chart1.cusps[0].ssl].end]);
  const elderAscLinks3 = elderAscAll.has(3);
  const elder3LinksMoon = k1.areRelated(chart1.cusps[2].ssl, moonStL);

  const younger11All = new Set([...k2.analysis[chart2.cusps[10].ssl].inv, ...k2.analysis[chart2.cusps[10].ssl].com, ...k2.analysis[chart2.cusps[10].ssl].end]);
  const younger11Links1 = younger11All.has(1);
  const younger11LinksMoon = k2.areRelated(chart2.cusps[10].ssl, chart2.planets.Mo.stl);

  const siblingCuspLinked = elderAscLinks3 && elder3LinksMoon && younger11Links1 && younger11LinksMoon;
  const allTwinsConditionsPass = commonMoonStar && elderAscLinksMoon && youngerAscLinksMoon
    && (distinctAscSSL || distinctAscSuk) && siblingCuspLinked && elderGenderOk && youngerGenderOk;

  const cuspDiffs = [];
  for (let i = 0; i < 12; i++) {
    if (chart1.cusps[i].ssl !== chart2.cusps[i].ssl) {
      cuspDiffs.push({ cusp: i + 1, t1: chart1.cusps[i].ssl, t2: chart2.cusps[i].ssl });
    }
  }

  return {
    commonMoonStar,
    elderAscLinksMoon,
    youngerAscLinksMoon,
    distinctAscSSL,
    distinctAscSuk,
    elderGenderOk,
    youngerGenderOk,
    elderAscLinks3,
    elder3LinksMoon,
    younger11Links1,
    younger11LinksMoon,
    siblingCuspLinked,
    allTwinsConditionsPass,
    cuspDiffs,
    twin1: { ascSSL: chart1.cusps[0].ssl, ascSuk: chart1.cusps[0].sukl, thirdSSL: chart1.cusps[2].ssl, moonStL: chart1.planets.Mo.stl },
    twin2: { ascSSL: chart2.cusps[0].ssl, ascSuk: chart2.cusps[0].sukl, eleventhSSL: chart2.cusps[10].ssl, moonStL: chart2.planets.Mo.stl },
  };
}
