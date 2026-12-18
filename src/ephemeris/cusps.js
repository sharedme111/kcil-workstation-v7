import {
  BADHAKA, DASHA_SEQ, DASHA_YRS, DEG, NAKSHATRAS, PLANET_ORDER, RAD, SIGNS, norm360, toDMS,
} from './constants.js';
import {
  computeEphemerisSync, computeKhullarAyanamsa, parseDateTimeUTC,
} from './swissWasm.js';

export function getSubdivisions(deg) {
  const d = norm360(deg);
  const signIdx = Math.floor(d / 30);
  const rl = SIGNS[signIdx].lord;
  const nakSpan = 360 / 27;
  const nakIdx = Math.floor(d / nakSpan);
  const stl = DASHA_SEQ[nakIdx % 9];

  const drill = (startLord, posInSpan, span) => {
    const startIdx = DASHA_SEQ.indexOf(startLord);
    let acc = 0;
    for (let i = 0; i < 9; i++) {
      const lord = DASHA_SEQ[(startIdx + i) % 9];
      const w = (span * DASHA_YRS[lord]) / 120;
      if (posInSpan < acc + w || i === 8) {
        return {
          lord,
          offset: posInSpan - acc,
          width: w,
          pct: Math.min(100, Math.max(0, ((posInSpan - acc) / w) * 100)),
        };
      }
      acc += w;
    }
    return { lord: startLord, offset: 0, width: span, pct: 0 };
  };

  const slD = drill(stl, d - nakIdx * nakSpan, nakSpan);
  const sslD = drill(slD.lord, slD.offset, slD.width);
  const sukD = drill(sslD.lord, sslD.offset, sslD.width);
  const praD = drill(sukD.lord, sukD.offset, sukD.width);

  const pada = Math.min(4, Math.max(1, Math.floor((d - nakIdx * nakSpan) / (nakSpan / 4)) + 1));
  const navamsa = getNavamsaSign(d);

  return {
    deg: d,
    signIdx,
    sign: SIGNS[signIdx].name,
    nakIdx,
    nak: NAKSHATRAS[nakIdx],
    pada,
    navamsa,
    rl,
    stl,
    sl: slD.lord,
    ssl: sslD.lord,
    sukl: sukD.lord,
    pral: praD.lord,
    ssArcPct: Number(sslD.pct.toFixed(2)),
    sukArcPct: Number(sukD.pct.toFixed(2)),
    praArcPct: Number(praD.pct.toFixed(2)),
  };
}

export function getBhavaForDeg(deg, cuspDegs) {
  const d = norm360(deg);
  for (let i = 0; i < 12; i++) {
    const c1 = cuspDegs[i];
    const c2 = cuspDegs[(i + 1) % 12];
    if (c1 < c2) {
      if (d >= c1 && d < c2) return i + 1;
    } else if (d >= c1 || d < c2) {
      return i + 1;
    }
  }
  return 1;
}

export function getBadhakaHouse(ascSignIdx) {
  const mod = SIGNS[ascSignIdx].modality;
  return BADHAKA[mod] || 11;
}

// v7.9.2 BTC-26 (True Astrology: Basic & Traditional Concepts Ch. 18 pp. 287-299):
// True Navamsa = 3°20' Nakshatra Quarter (Sign, Lord, Pada 1-4, and exact Navamsa longitude (deg * 9) % 360)
export function getNavamsaSign(deg) {
  const d = norm360(deg);
  const navSpan = 30 / 9; // 3°20'
  const navGlobalIdx = Math.floor(d / navSpan);
  const signIdx = navGlobalIdx % 12;
  const pada = (navGlobalIdx % 4) + 1;
  const navDeg = norm360(d * 9);
  const navDegInSign = Number((navDeg % 30).toFixed(4));
  return {
    signIdx,
    sign: SIGNS[signIdx].name,
    short: SIGNS[signIdx].short,
    lord: SIGNS[signIdx].lord,
    pada,
    navDeg,
    navDegInSign,
  };
}

export function castChart(birth, opts = {}) {
  const {
    ayanMode = 'hourly',
    rotateHouse = 1,
    manualOverrides = null,
    useSwiss = true,
  } = opts;
  const { utcMs, utcDate, jd, offset } = parseDateTimeUTC(birth.dob, birth.tob, birth.tzName, birth.tzOverride, Number(birth.lon));
  const ayan = computeKhullarAyanamsa(utcDate, ayanMode, birth.dob);
  const geoLat = Math.atan(Math.tan(Number(birth.lat) * DEG) * 0.99330546) * RAD;
  const ephem = computeEphemerisSync(jd, geoLat, Number(birth.lon), useSwiss);

  let rawCuspDegs = ephem.cuspsTrop.map((c) => norm360(c - ayan));
  const rawPlanDegs = {};
  PLANET_ORDER.forEach((p) => {
    rawPlanDegs[p] = norm360(ephem.planetsTrop[p] - ayan);
  });

  let manualApplied = false;
  if (manualOverrides) {
    if (manualOverrides.cusps) {
      for (let i = 0; i < 12; i++) {
        if (manualOverrides.cusps[i] !== undefined && manualOverrides.cusps[i] !== '') {
          rawCuspDegs[i] = norm360(Number(manualOverrides.cusps[i]));
          manualApplied = true;
        }
      }
    }
    if (manualOverrides.planets) {
      PLANET_ORDER.forEach((p) => {
        if (manualOverrides.planets[p] !== undefined && manualOverrides.planets[p] !== '') {
          rawPlanDegs[p] = norm360(Number(manualOverrides.planets[p]));
          manualApplied = true;
        }
      });
    }
  }

  const rot = ((Number(rotateHouse) || 1) - 1) % 12;
  const cuspDegs = Array.from({ length: 12 }, (_, i) => rawCuspDegs[(i + rot) % 12]);
  const cusps = cuspDegs.map((deg, idx) => ({ cusp: idx + 1, ...getSubdivisions(deg) }));
  const planets = {};
  PLANET_ORDER.forEach((p) => {
    const sub = getSubdivisions(rawPlanDegs[p]);
    const spd = ephem.speeds?.[p] ?? 0;
    planets[p] = {
      name: p,
      ...sub,
      bhava: getBhavaForDeg(rawPlanDegs[p], cuspDegs),
      navamsa: getNavamsaSign(rawPlanDegs[p]),
      speed: Number(spd.toFixed(5)),
      // v7.7 BUG-06 Fix: True Lunar Nodes move direct (~5-7 days every ~6 months); use exact speed < 0 for all 9 planets!
      isRetrograde: spd < 0,
    };
  });

  const badhakaHouse = getBadhakaHouse(cusps[0].signIdx);
  const birthYear = utcDate.getUTCFullYear();
  const outOfSwiephRange = birthYear < 1800 || birthYear > 2400;

  return {
    engine: manualApplied ? `${ephem.engine} + Manual Override` : ephem.engine,
    usingSwiss: ephem.usingSwiss,
    usedMoshier: Boolean(ephem.usedMoshier),
    outOfSwiephRange,
    jd,
    utcDate,
    utcMs,
    offsetHrs: offset,
    ayan,
    ayanDMS: toDMS(ayan),
    ayanMode,
    geoLat,
    eps: ephem.eps,
    abovePolar: ephem.abovePolar,
    houseSystem: ephem.houseSystem,
    badhakaHouse,
    rotateHouse: rot + 1,
    cusps,
    planets,
  };
}
