import { DASHA_SEQ, DASHA_YRS, PLANET_ORDER, SIGNS, norm360 } from '../ephemeris/constants.js';
import { castChart, getBhavaForDeg, getSubdivisions } from '../ephemeris/cusps.js';
import { analyzeKhullarChart } from './interlinks.js';
import { evalPlanetStrict } from './promise.js';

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

export function castHoraryChart(birth, nowDate, horaryMode, horaryNum, selectedEvent, ayanMode = 'hourly') {
  const dStr = nowDate.toISOString().slice(0, 10);
  const tStr = nowDate.toTimeString().slice(0, 8);
  const slot = HORARY_2193[Math.max(0, Math.min(HORARY_2193.length - 1, (Number(horaryNum) || 1) - 1))];
  const base = castChart({ ...birth, dob: dStr, tob: tStr }, { ayanMode, rotateHouse: 1 });
  let hChart = base;

  if (horaryMode === 'number' && slot) {
    const shift = norm360(slot.deg - base.cusps[0].deg);
    const cusps = base.cusps.map((c, idx) => ({ cusp: idx + 1, ...getSubdivisions(norm360(c.deg + shift)) }));
    const cuspDegs = cusps.map((c) => c.deg);
    const planets = {};
    PLANET_ORDER.forEach((p) => {
      planets[p] = { ...base.planets[p], bhava: getBhavaForDeg(base.planets[p].deg, cuspDegs) };
    });
    hChart = { ...base, cusps, planets };
  }

  const hKc = analyzeKhullarChart(hChart);
  const c11SSL = hChart.cusps[10].ssl;
  const c11Eval = evalPlanetStrict(hChart, hKc, c11SSL, selectedEvent);
  const c5SSL = hChart.cusps[4].ssl;
  const childGender = SIGNS[hChart.planets[c5SSL].signIdx].gender === 'M' ? 'Male (Odd Sign)' : 'Female (Even Sign)';

  return { slot, hChart, hKc, c11SSL, c11Eval, childGender };
}

export function evaluateSevenStepMatch(chartA, kcA, chartB, kcB, marriageEvent) {
  const aMar = evalPlanetStrict(chartA, kcA, chartA.cusps[6].ssl, marriageEvent, { isPrimaryCuspSSL: true });
  const bMar = evalPlanetStrict(chartB, kcB, chartB.cusps[6].ssl, marriageEvent, { isPrimaryCuspSSL: true });
  const step1 = kcA.areRelated(chartA.cusps[0].ssl, chartB.planets.Mo.stl)
    || kcB.areRelated(chartB.cusps[0].ssl, chartA.planets.Mo.stl);
  const step2 = aMar.pass && bMar.pass;
  const step3 = !aMar.denied && !bMar.denied;
  const step4 = kcA.areRelated(chartA.planets.Ve.ssl, chartB.planets.Mo.stl);
  const step5 = kcA.analysis[chartA.cusps[4].ssl].com.includes(5) || kcB.analysis[chartB.cusps[4].ssl].com.includes(5);
  const step6 = kcA.analysis[chartA.cusps[10].ssl].com.includes(11) || kcB.analysis[chartB.cusps[10].ssl].com.includes(11);
  const step7 = step1 && step2 && step3;
  return { step1, step2, step3, step4, step5, step6, step7, aMar, bMar };
}

export function compareTwins(chart1, chart2) {
  return {
    distinctAscSSL: chart1.cusps[0].ssl !== chart2.cusps[0].ssl,
    twin1: { ascSSL: chart1.cusps[0].ssl, thirdSSL: chart1.cusps[2].ssl, moonStL: chart1.planets.Mo.stl },
    twin2: { ascSSL: chart2.cusps[0].ssl, eleventhSSL: chart2.cusps[10].ssl, moonStL: chart2.planets.Mo.stl },
  };
}
