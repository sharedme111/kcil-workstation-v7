import SwissEph from 'swisseph-wasm';
import { DEG, RAD, POLAR_CIRCLE_DEG, norm360 } from './constants.js';

let sweInstance = null;
let sweInitPromise = null;
let sweReady = false;
let sweError = null;
let sweVersion = null;

/**
 * Initialize swisseph-wasm@^1.1.0 singleton (safe in both Node/Vitest and Browser).
 * Resets sweInitPromise on failure so transient fetch/WASM init errors can be retried cleanly.
 */
export async function initSwissEph() {
  if (sweReady && sweInstance) return sweInstance;
  if (sweInitPromise) return sweInitPromise;
  sweInitPromise = (async () => {
    try {
      const swe = new SwissEph();
      await swe.initSwissEph();
      sweInstance = swe;
      sweReady = true;
      sweError = null;
      try {
        sweVersion = typeof swe.version === 'function' ? String(swe.version()) : '1.1.0';
      } catch {
        sweVersion = '1.1.0';
      }
      return swe;
    } catch (err) {
      sweError = err?.message || String(err);
      sweReady = false;
      sweInstance = null;
      sweInitPromise = null;
      return null;
    }
  })();
  return sweInitPromise;
}

export function retrySwissEph() {
  sweInitPromise = null;
  sweError = null;
  return initSwissEph();
}

export function closeSwissEph() {
  if (sweInstance && typeof sweInstance.close === 'function') {
    try { sweInstance.close(); } catch { /* noop */ }
  }
  sweInstance = null;
  sweInitPromise = null;
  sweReady = false;
  sweVersion = null;
}

export function isSwissEphReady() {
  return sweReady && Boolean(sweInstance);
}

export function getSwissStatus() {
  return { ready: sweReady, error: sweError, version: sweVersion || '1.1.0', packageVersion: '1.1.0' };
}

export function calc_ut(jdUT, planetId, flags) {
  if (!isSwissEphReady()) throw new Error('swisseph-wasm not initialized');
  return sweInstance.calc_ut(jdUT, planetId, flags);
}

export function houses(jdUT, lat, lon, hsys = 'P') {
  if (!isSwissEphReady()) throw new Error('swisseph-wasm not initialized');
  return sweInstance.houses(jdUT, lat, lon, hsys);
}

// Espenak & Meeus Delta T polynomial (seconds) for 1860-2150
export function computeDeltaT(year) {
  if (year >= 2005 && year < 2050) {
    const t = year - 2000;
    return 62.92 + 0.32217 * t + 0.005589 * t * t;
  }
  if (year >= 2050 && year <= 2150) {
    const u = (year - 1820) / 100;
    return -20 + 32 * u * u - 0.5628 * (2150 - year);
  }
  if (year >= 1986 && year < 2005) {
    const t = year - 2000;
    return 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t ** 3 + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5;
  }
  if (year >= 1961 && year < 1986) {
    const t = year - 1975;
    return 45.45 + 1.067 * t - (t * t) / 260 - (t ** 3) / 718;
  }
  if (year >= 1941 && year < 1961) {
    const t = year - 1950;
    return 29.07 + 0.407 * t - (t * t) / 233 + (t ** 3) / 2547;
  }
  if (year >= 1920 && year < 1941) {
    const t = year - 1920;
    return 21.20 + 0.84493 * t - 0.076100 * t * t + 0.0020936 * t ** 3;
  }
  if (year >= 1900 && year < 1920) {
    const t = year - 1900;
    return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t ** 3 - 0.000197 * t ** 4;
  }
  const t = year - 1860;
  return 7.62 + 0.5737 * t - 0.251754 * t * t + 0.01680668 * t ** 3 - 0.0004473624 * t ** 4 + (t ** 5) / 233174;
}

export function resolveTzOffsetHours(dob, tob, tzName, tzOverride, lon = null) {
  if (tzOverride !== '' && tzOverride !== null && tzOverride !== undefined && !Number.isNaN(Number(tzOverride))) {
    return Number(tzOverride);
  }
  // v7.7 BUG-01 Fix: Explicit Local Mean Time (LMT = lon / 15) for pre-standardization historical births
  if (tzName === 'LMT' && lon !== null && lon !== undefined && !Number.isNaN(Number(lon))) {
    return Number(lon) / 15;
  }
  if (tzName === 'Asia/Kolkata' && dob >= '1942-09-01' && dob <= '1945-10-15') {
    return 6.5;
  }
  try {
    const [y, m, d] = dob.split('-').map(Number);
    const [hh, mm, ss] = (tob || '12:00:00').split(':').map((v) => parseInt(v, 10) || 0);
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: tzName || 'Asia/Kolkata',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    });
    const probeOffset = (ms) => {
      const dt = new Date(ms);
      const parts = Object.fromEntries(fmt.formatToParts(dt).map((p) => [p.type, p.value]));
      const asLocalUtc = Date.UTC(
        Number(parts.year), Number(parts.month) - 1, Number(parts.day),
        Number(parts.hour) === 24 ? 0 : Number(parts.hour), Number(parts.minute), Number(parts.second)
      );
      return (asLocalUtc - ms) / 3600000;
    };
    // v7.9 BUG-14 Fix: 2-pass fixed-point probe eliminates ±1h errors near spring/autumn DST switchovers
    const localAsUtc = Date.UTC(y, m - 1, d, hh, mm, ss);
    const off1 = probeOffset(localAsUtc);
    const off2 = probeOffset(localAsUtc - off1 * 3600000);
    return off2;
  } catch {
    return 5.5;
  }
}


// Fix #5: Format any Date object cleanly into local YYYY-MM-DD and HH:MM:SS for a target timezone
// (NEVER mix toISOString() UTC date with toTimeString() browser clock!)
export function formatDateInTimezone(dateObj = new Date(), tzName = 'Asia/Kolkata', tzOverride = '', lon = null) {
  const dt = dateObj instanceof Date ? dateObj : new Date(dateObj);
  const effectiveOverride = (tzOverride !== '' && tzOverride !== null && tzOverride !== undefined && !Number.isNaN(Number(tzOverride)))
    ? Number(tzOverride)
    : (tzName === 'LMT' && lon !== null && lon !== undefined && !Number.isNaN(Number(lon)) ? Number(lon) / 15 : null);
  if (effectiveOverride !== null) {
    const offHrs = effectiveOverride;
    const shifted = new Date(dt.getTime() + offHrs * 3600000);
    return {
      dob: shifted.toISOString().slice(0, 10),
      tob: shifted.toISOString().slice(11, 19),
      offsetHours: offHrs,
      weekday: shifted.getUTCDay(),
    };
  }
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: tzName || 'Asia/Kolkata',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hour12: false,
    });
    const parts = Object.fromEntries(fmt.formatToParts(dt).map((p) => [p.type, p.value]));
    const hh = parts.hour === '24' ? '00' : parts.hour;
    const dob = `${parts.year}-${parts.month}-${parts.day}`;
    const tob = `${hh}:${parts.minute}:${parts.second}`;
    const asLocalUtcMs = Date.UTC(
      Number(parts.year), Number(parts.month) - 1, Number(parts.day),
      Number(hh), Number(parts.minute), Number(parts.second)
    );
    const offsetHours = Number(((asLocalUtcMs - dt.getTime()) / 3600000).toFixed(4));
    const weekday = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day))).getUTCDay();
    return { dob, tob, offsetHours, weekday };
  } catch {
    const shifted = new Date(dt.getTime() + 5.5 * 3600000);
    return {
      dob: shifted.toISOString().slice(0, 10),
      tob: shifted.toISOString().slice(11, 19),
      offsetHours: 5.5,
      weekday: shifted.getUTCDay(),
    };
  }
}

export function parseDateTimeUTC(dob, tob, tzName, tzOverride, lon = null) {
  const [y, m, d] = dob.split('-').map(Number);
  const [hh, mm, ss] = (tob || '12:00:00').split(':').map((v) => parseInt(v, 10) || 0);
  const offset = resolveTzOffsetHours(dob, tob, tzName, tzOverride, lon);
  const utcMs = Date.UTC(y, m - 1, d, hh, mm, ss) - offset * 3600000;
  const utcDate = new Date(utcMs);
  const jd = utcMs / 86400000 + 2440587.5;
  return { utcMs, utcDate, jd, offset };
}

// v7.11 UX Edge Case #5: Detect non-existent spring-forward DST gap or fall-back ambiguous local time
export function detectDstAmbiguity(dob, tob, tzName, tzOverride, lon = null) {
  if (!dob || !tob || !tzName || tzName === 'UTC' || tzName === 'LMT') return { hasIssue: false, type: null };
  if (tzOverride !== '' && tzOverride !== null && tzOverride !== undefined && !Number.isNaN(Number(tzOverride))) {
    return { hasIssue: false, type: null };
  }
  try {
    const { utcDate, offset } = parseDateTimeUTC(dob, tob, tzName, '', lon);
    const roundTrip = formatDateInTimezone(utcDate, tzName, '', lon);
    const typedHM = tob.slice(0, 5);
    const rtHM = roundTrip.tob.slice(0, 5);
    if (roundTrip.dob !== dob || rtHM !== typedHM) {
      return {
        hasIssue: true,
        type: 'dst_gap',
        message: `${dob} ${typedHM} falls in a spring-forward DST gap for ${tzName} (browser resolved ${roundTrip.dob} ${rtHM}). Set a manual UTC±h offset if needed.`,
        resolvedOffset: offset,
      };
    }
    const earlierOff = resolveTzOffsetHours(dob, shiftTimeStr(tob, -3600), tzName, '', lon);
    const laterOff = resolveTzOffsetHours(dob, shiftTimeStr(tob, 3600), tzName, '', lon);
    if (earlierOff > laterOff && Math.abs(earlierOff - laterOff) >= 0.5) {
      return {
        hasIssue: true,
        type: 'dst_fold',
        message: `${dob} ${typedHM} is near a fall-back DST overlap in ${tzName} (UTC${earlierOff >= 0 ? '+' : ''}${earlierOff} vs UTC${laterOff >= 0 ? '+' : ''}${laterOff}). Confirm UTC±h offset if needed.`,
        resolvedOffset: offset,
      };
    }
    return { hasIssue: false, type: null, resolvedOffset: offset };
  } catch {
    return { hasIssue: false, type: null };
  }
}

export function shiftTimeStr(tob, deltaSec) {
  const [h, m, s] = (tob || '12:00:00').split(':').map((v) => parseInt(v, 10) || 0);
  let tot = ((h * 3600 + m * 60 + s + deltaSec) % 86400 + 86400) % 86400;
  const nh = Math.floor(tot / 3600);
  tot %= 3600;
  const nm = Math.floor(tot / 60);
  const ns = tot % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}:${String(ns).padStart(2, '0')}`;
}

// v7.9 BUG-03 Fix: Calendar-aware date+time shifter so crossing 00:00:00 carries ±1 day cleanly
export function shiftDateTime(dob, tob, deltaSec) {
  const [y, m, d] = (dob || '2000-01-01').split('-').map(Number);
  const [h, min, s] = (tob || '12:00:00').split(':').map((v) => parseInt(v, 10) || 0);
  const shifted = new Date(Date.UTC(y, m - 1, d, h, min, s) + deltaSec * 1000);
  return {
    dob: shifted.toISOString().slice(0, 10),
    tob: shifted.toISOString().slice(11, 19),
  };
}

// v7.9 AI-02 Fix: Calendar-date stepper immune to 23h/25h DST day-length shifts
export function addCalendarDays(dateStr, deltaDays) {
  const [y, m, d] = (dateStr || '2000-01-01').split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

// v7.9 BUG-04 Fix: Build event/transit cast profile honoring eventLoc and clearing stale seasonal birth.tzOverride
export function buildEventCastBirth(birth, dateStr, timeStr = '12:00:00', eventLoc = null) {
  const loc = eventLoc || birth;
  const tzName = loc.tzName || birth.tzName || 'Asia/Kolkata';
  let tzOverride = '';
  if (eventLoc && eventLoc.tzOverride !== undefined && eventLoc.tzOverride !== '') {
    tzOverride = eventLoc.tzOverride;
  } else if (!eventLoc && (tzName === 'UTC' || tzName === 'LMT' || !tzName || dateStr === birth.dob)) {
    tzOverride = birth.tzOverride ?? '';
  }
  return {
    ...birth,
    place: loc.place || loc.name || birth.place,
    lat: loc.lat !== undefined ? loc.lat : birth.lat,
    lon: loc.lon !== undefined ? loc.lon : birth.lon,
    tzName,
    tzOverride,
    dob: dateStr,
    tob: timeStr,
  };
}

// v7.7 BUG-07 Fix: In 'daily' mode, honor optional localDob (YYYY-MM-DD) so night births don't shift ±1 day across UTC midnight
export function computeKhullarAyanamsa(utcDate, mode = 'hourly', localDob = null) {
  if (mode === 'daily' && typeof localDob === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(localDob)) {
    const [yr, mn, dy] = localDob.split('-').map(Number);
    const dayPart = ((mn - 1) * 30 + dy) / 365;
    return (50.2388475 / 3600) * ((yr - 292) + (261 / 365) + dayPart);
  }
  const yr = utcDate.getUTCFullYear();
  const mn = utcDate.getUTCMonth() + 1;
  const dy = utcDate.getUTCDate();
  const hrFrac = (utcDate.getUTCHours() + utcDate.getUTCMinutes() / 60 + utcDate.getUTCSeconds() / 3600) / 24;
  const dayPart = mode === 'hourly' ? ((mn - 1) * 30 + dy + hrFrac) / 365 : ((mn - 1) * 30 + dy) / 365;
  return (50.2388475 / 3600) * ((yr - 292) + (261 / 365) + dayPart);
}

// v7.9.2 BTC-08 Fix: Supports both 'upper_limb' (default — matches Kalamsa software headers within 1-6s)
// and 'disc_center' (SE_BIT_DISC_CENTER / 90.567° per True Astrology: Basic & Traditional Concepts Ch. 4 pp. 64, 71)
export function computeSunriseLocalMinutes(dob, lat, lon, tzOffsetHours, sunriseMode = 'upper_limb') {
  if (!dob || lat === undefined || lon === undefined) return 360;
  const [y, m, d] = dob.split('-').map(Number);
  const useDiscCenter = sunriseMode === 'disc_center';
  if (isSwissEphReady() && typeof sweInstance?.rise_trans === 'function') {
    try {
      const midnightUtcMs = Date.UTC(y, m - 1, d, 0, 0, 0) - Number(tzOffsetHours) * 3600000;
      const jdMidnight = midnightUtcMs / 86400000 + 2440587.5;
      const calcRise = (sweInstance.SE_CALC_RISE ?? 1) | (useDiscCenter ? (sweInstance.SE_BIT_DISC_CENTER ?? 256) : 0);
      const res = sweInstance.rise_trans(jdMidnight, sweInstance.SE_SUN, '', sweInstance.SEFLG_SWIEPH, calcRise, [Number(lon), Number(lat), 0], 1013.25, 15);
      const jdRise = typeof res === 'number' ? res : (Array.isArray(res) ? res[0] : res?.transitTime);
      if (typeof jdRise === 'number' && jdRise > jdMidnight && jdRise < jdMidnight + 1.0) {
        return (jdRise - jdMidnight) * 1440.0;
      }
    } catch {
      // Fall through cleanly to leap-year NOAA calculation
    }
  }
  const isLeap = (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
  const startOfYr = Date.UTC(y, 0, 1);
  const curDay = Date.UTC(y, m - 1, d);
  const doy = Math.floor((curDay - startOfYr) / 86400000) + 1;
  const gamma = (2 * Math.PI / (isLeap ? 366.0 : 365.0)) * (doy - 1);
  const eqtime = 229.18 * (
    0.000075
    + 0.001868 * Math.cos(gamma)
    - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma)
    - 0.040849 * Math.sin(2 * gamma)
  );
  const decl = 0.006918
    - 0.399912 * Math.cos(gamma)
    + 0.070257 * Math.sin(gamma)
    - 0.006758 * Math.cos(2 * gamma)
    + 0.000907 * Math.sin(2 * gamma)
    - 0.002697 * Math.cos(3 * gamma)
    + 0.00148 * Math.sin(3 * gamma);
  const latR = Number(lat) * DEG;
  const zenithDeg = useDiscCenter ? 90.567 : 90.833;
  const cosHa = Math.max(-0.9999, Math.min(0.9999,
    (Math.cos(zenithDeg * DEG) / (Math.cos(latR) * Math.cos(decl))) - Math.tan(latR) * Math.tan(decl)
  ));
  const ha = Math.acos(cosHa) * RAD;
  return 720.0 - 4.0 * (Number(lon) + ha) - eqtime + Number(tzOffsetHours) * 60.0;
}

// Meeus Ch. 47 Full 60-Term Lunar Longitude & Distance + 60-Term Latitude Tables
const MEEUS_LR = [
  [0,0,1,0,6288774,-20905355],[2,0,-1,0,1274027,-3699111],[2,0,0,0,658314,-2955968],[0,0,2,0,213618,-569925],
  [0,1,0,0,-185116,48888],[0,0,0,2,-114332,-3149],[2,0,-2,0,58793,246158],[2,-1,-1,0,57066,-152138],
  [2,0,1,0,53322,-170733],[2,-1,0,0,45758,-204586],[0,1,-1,0,-40923,-129620],[1,0,0,0,-34720,108743],
  [0,1,1,0,-30383,104755],[2,0,0,-2,15327,10321],[0,0,1,2,-12528,0],[0,0,1,-2,10980,79661],
  [4,0,-1,0,10675,-34782],[0,0,3,0,10034,-23210],[4,0,-2,0,8548,-21636],[2,1,-1,0,-7888,24208],
  [2,1,0,0,-6766,30824],[1,0,-1,0,-5163,-8379],[1,1,0,0,4987,-16675],[2,-1,1,0,4036,-12831],
  [2,0,2,0,3994,-10445],[4,0,0,0,3861,-11650],[2,0,-3,0,3665,14403],[0,1,-2,0,-2689,-7003],
  [2,0,-1,2,-2602,0],[2,-1,-2,0,2390,10056],[1,0,1,0,-2348,6322],[2,-2,0,0,2236,-9884],
  [0,1,2,0,-2120,5751],[0,2,0,0,-2069,0],[2,-2,-1,0,2048,-4950],[2,0,1,-2,-1773,4130],
  [2,0,0,2,-1595,0],[4,-1,-1,0,1215,-3958],[0,0,2,2,-1110,0],[3,0,-1,0,-892,3258],
  [2,1,1,0,-810,2616],[4,-1,-2,0,759,-1897],[0,2,-1,0,-713,-2117],[2,2,-1,0,-700,2354],
  [2,1,-2,0,691,0],[2,-1,0,-2,596,0],[4,0,1,0,549,-1423],[0,0,4,0,537,-1117],
  [4,-1,0,0,520,-1571],[1,0,-2,0,-487,-1739],[2,1,0,-2,-399,0],[0,0,2,-2,-381,-4421],
  [1,1,1,0,351,0],[3,0,-2,0,-340,0],[4,0,-3,0,330,0],[2,-1,2,0,327,0],
  [0,2,1,0,-323,1165],[1,1,-1,0,299,0],[2,0,3,0,294,0],[2,0,-1,-2,0,8752],
];

const MEEUS_B = [
  [0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],[2,0,-1,1,55413],
  [2,0,-1,-1,46271],[2,0,0,1,32573],[0,0,2,1,17198],[2,0,1,-1,9266],[0,0,2,-1,8822],
  [2,-1,0,-1,8216],[2,0,-2,-1,4324],[2,0,1,1,4200],[2,1,0,-1,-3359],[2,-1,-1,1,2463],
  [2,-1,0,1,2211],[2,-1,-1,-1,2065],[0,1,-1,-1,-1870],[4,0,-1,-1,1828],[0,1,0,1,-1794],
  [0,0,0,3,-1749],[0,1,-1,1,-1565],[1,0,0,1,-1491],[0,1,1,1,-1475],[0,1,1,-1,-1410],
  [0,1,0,-1,-1344],[1,0,0,-1,-1335],[0,0,3,1,1107],[4,0,0,-1,1021],[4,0,-1,1,833],
  [0,0,1,-3,777],[4,0,-2,1,671],[2,0,0,-3,607],[2,0,2,-1,596],[2,-1,1,-1,491],
  [2,0,-2,1,-451],[0,0,3,-1,439],[2,0,2,1,422],[2,0,-3,-1,421],[2,1,-1,1,-366],
  [2,1,0,1,-351],[4,0,0,1,331],[2,-1,1,1,315],[2,-2,0,-1,302],[0,0,1,3,-283],
  [2,1,1,-1,-229],[1,1,0,-1,223],[1,1,0,1,223],[0,1,-2,-1,-220],[2,1,-1,-1,-220],
  [1,0,1,1,-185],[2,-1,-2,-1,181],[0,1,2,1,-177],[4,0,-2,-1,176],[4,-1,-1,-1,166],
  [1,0,1,-1,-164],[4,0,1,-1,132],[1,0,-1,-1,-119],[4,-1,0,-1,115],[2,-2,0,1,107],
];

export function meeusMoonSpherical(jdTT) {
  const T = (jdTT - 2451545.0) / 36525.0;
  const T2 = T * T, T3 = T2 * T, T4 = T3 * T;
  const Lp = norm360(218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000);
  const D = norm360(297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000);
  const M = norm360(357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000);
  const Mp = norm360(134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000);
  const F = norm360(93.2720950 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000);
  const A1 = norm360(119.75 + 131.849 * T);
  const A2 = norm360(53.09 + 479264.290 * T);
  const A3 = norm360(313.45 + 481266.484 * T);
  const E = 1 - 0.002516 * T - 0.0000074 * T2;

  let sumL = 0, sumR = 0;
  for (let i = 0; i < MEEUS_LR.length; i++) {
    const [d, m, mp, f, sl, sr] = MEEUS_LR[i];
    const arg = (d * D + m * M + mp * Mp + f * F) * DEG;
    const eFac = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1;
    if (sl) sumL += sl * eFac * Math.sin(arg);
    if (sr) sumR += sr * eFac * Math.cos(arg);
  }
  sumL += 3958 * Math.sin(A1 * DEG) + 1962 * Math.sin((Lp - F) * DEG) + 318 * Math.sin(A2 * DEG);

  let sumB = 0;
  for (let i = 0; i < MEEUS_B.length; i++) {
    const [d, m, mp, f, sb] = MEEUS_B[i];
    const arg = (d * D + m * M + mp * Mp + f * F) * DEG;
    const eFac = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1;
    sumB += sb * eFac * Math.sin(arg);
  }
  sumB += -2235 * Math.sin(Lp * DEG) + 382 * Math.sin(A3 * DEG) + 175 * Math.sin((A1 - F) * DEG)
    + 175 * Math.sin((A1 + F) * DEG) + 127 * Math.sin((Lp - Mp) * DEG) - 115 * Math.sin((Lp + Mp) * DEG);

  return { lon: norm360(Lp + sumL / 1000000), lat: sumB / 1000000, distKm: 385000.56 + sumR / 1000 };
}

export function nutationAndObliquity(jdTT) {
  const T = (jdTT - 2451545.0) / 36525.0;
  const om = norm360(125.04452 - 1934.136261 * T + 0.0020708 * T * T) * DEG;
  const L = norm360(280.4665 + 36000.7698 * T) * DEG;
  const Lp = norm360(218.3165 + 481267.8813 * T) * DEG;
  const dPsi = (-17.20 * Math.sin(om) - 1.32 * Math.sin(2 * L) - 0.23 * Math.sin(2 * Lp) + 0.21 * Math.sin(2 * om)) / 3600;
  const dEps = (9.20 * Math.cos(om) + 0.57 * Math.cos(2 * L) + 0.10 * Math.cos(2 * Lp) - 0.09 * Math.cos(2 * om)) / 3600;
  const eps0 = 23.43929111 - (46.8150 * T + 0.00059 * T * T - 0.001813 * T * T * T) / 3600;
  return { dPsi, dEps, eps: eps0 + dEps };
}

function solveKepler(Mrad, e) {
  let E = Mrad + e * Math.sin(Mrad);
  for (let i = 0; i < 7; i++) {
    E -= (E - e * Math.sin(E) - Mrad) / (1 - e * Math.cos(E));
  }
  return E;
}

export function analyticalPlanetsTrop(jdUT) {
  const approxYr = 2000 + (jdUT - 2451545.0) / 365.25;
  const jdTT = jdUT + computeDeltaT(approxYr) / 86400.0;
  const T = (jdTT - 2451545.0) / 36525.0;
  const { dPsi } = nutationAndObliquity(jdTT);

  const L0 = norm360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const Ms = norm360(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Ms * DEG)
    + (0.019993 - 0.000101 * T) * Math.sin(2 * Ms * DEG)
    + 0.000289 * Math.sin(3 * Ms * DEG);
  const sunLon = norm360(L0 + C + dPsi - 0.00569);
  // v7.7 BUG-02 Fix: Precess consistently between J2000 JPL Standish Table 1 orbital elements and equinox of date
  const precDeg = 1.396971278 * T + 0.0003086 * T * T;
  const eE = 0.016708634 - 0.000042037 * T;
  const R_sun = (1.000001018 * (1 - eE * eE)) / (1 + eE * Math.cos((Ms + C) * DEG));
  const earthLonJ2000 = (L0 + C - precDeg) * DEG;
  const xE = -R_sun * Math.cos(earthLonJ2000);
  const yE = -R_sun * Math.sin(earthLonJ2000);

  const m0 = meeusMoonSpherical(jdTT);
  const moonLon = norm360(m0.lon + dPsi);
  const dt = 0.001;
  const toVec = (s) => {
    const l = s.lon * DEG, b = s.lat * DEG;
    return [s.distKm * Math.cos(b) * Math.cos(l), s.distKm * Math.cos(b) * Math.sin(l), s.distKm * Math.sin(b)];
  };
  const r0 = toVec(m0);
  const rP = toVec(meeusMoonSpherical(jdTT + dt));
  const rM = toVec(meeusMoonSpherical(jdTT - dt));
  const v0 = [(rP[0] - rM[0]) / (2 * dt), (rP[1] - rM[1]) / (2 * dt), (rP[2] - rM[2]) / (2 * dt)];
  const hx = r0[1] * v0[2] - r0[2] * v0[1];
  const hy = r0[2] * v0[0] - r0[0] * v0[2];
  const rahuLon = norm360(Math.atan2(hx, -hy) * RAD + dPsi);
  const ketuLon = norm360(rahuLon + 180);

  // JPL Standish Table 1 (1800-2050 AD) J2000 Keplerian elements — cuts 1879-1961 fallback drift by 30x-60x!
  const elems = {
    Me: [0.38709927, 0.20563593 + 0.00001906 * T, 7.00497902 - 0.00594749 * T, 252.25032350 + 149472.67411175 * T, 77.45779628 + 0.16047689 * T, 48.33076593 - 0.12534081 * T],
    Ve: [0.72333566, 0.00677672 - 0.00004107 * T, 3.39467605 - 0.00078890 * T, 181.97909950 + 58517.81538729 * T, 131.60246718 + 0.00268329 * T, 76.67984255 - 0.27769418 * T],
    Ma: [1.52371034, 0.09339410 + 0.00007882 * T, 1.84969142 - 0.00813131 * T, -4.55343205 + 19140.30268499 * T, -23.94362959 + 0.44441088 * T, 49.55953891 - 0.29257343 * T],
    Ju: [5.20288700, 0.04838624 - 0.00013253 * T, 1.30439695 - 0.00183714 * T, 34.39644051 + 3034.74612775 * T, 14.72847983 + 0.21252668 * T, 100.47390909 + 0.20469106 * T],
    Sa: [9.53667594, 0.05386179 - 0.00050991 * T, 2.48599187 + 0.00193609 * T, 49.95424423 + 1222.49362201 * T, 92.59887831 - 0.41897216 * T, 113.66242448 - 0.28867794 * T],
  };

  const out = { Su: sunLon, Mo: moonLon, Ra: rahuLon, Ke: ketuLon };

  for (const [code, [a, e, inc, L, wBar, om]] of Object.entries(elems)) {
    const M = norm360(L - wBar) * DEG;
    const E = solveKepler(M, e);
    const xv = a * (Math.cos(E) - e);
    const yv = a * Math.sqrt(1 - e * e) * Math.sin(E);
    const v = Math.atan2(yv, xv);
    const r = Math.hypot(xv, yv);
    const w = (wBar - om) * DEG;
    const omR = om * DEG;
    const iR = inc * DEG;
    const xh = r * (Math.cos(omR) * Math.cos(v + w) - Math.sin(omR) * Math.sin(v + w) * Math.cos(iR));
    const yh = r * (Math.sin(omR) * Math.cos(v + w) + Math.cos(omR) * Math.sin(v + w) * Math.cos(iR));
    out[code] = norm360(Math.atan2(yh - yE, xh - xE) * RAD + precDeg + dPsi);
  }
  return out;
}

// Exact Placidus Cusp Solver from RAMC + v7.6 R-01 Polich-Page Topocentric Fallback above Polar Circle (66°33'39")
export function computePlacidusFromRAMC(ramcDeg, geoLat, epsDeg) {
  const abovePolar = Math.abs(geoLat) > POLAR_CIRCLE_DEG;
  const ramcR = ramcDeg * DEG;
  const epsR = epsDeg * DEG;
  const latR = geoLat * DEG;

  const mc = norm360(Math.atan2(Math.sin(ramcR), Math.cos(ramcR) * Math.cos(epsR)) * RAD);
  const asc = norm360(Math.atan2(Math.cos(ramcR), -(Math.sin(ramcR) * Math.cos(epsR) + Math.tan(latR) * Math.sin(epsR))) * RAD);

  // R-01 (Kalamsa Ch. 3 pp. 31-32): Above Polar Circle, compute true Polich-Page Topocentric houses
  if (abovePolar) {
    const topoCusp = (oaDeg, tanFactor) => {
      const oaR = norm360(oaDeg) * DEG;
      const tanPhi = tanFactor * Math.tan(latR);
      return norm360(Math.atan2(Math.cos(oaR), -(Math.sin(oaR) * Math.cos(epsR) + tanPhi * Math.sin(epsR))) * RAD);
    };
    const c11 = topoCusp(ramcDeg + 30, 1 / 3);
    const c12 = topoCusp(ramcDeg + 60, 2 / 3);
    const c2 = topoCusp(ramcDeg + 120, 2 / 3);
    const c3 = topoCusp(ramcDeg + 150, 1 / 3);
    return {
      abovePolar,
      houseSystem: 'Topocentric (Polar Fallback — Polich-Page)',
      cusps: [
        asc, c2, c3, norm360(mc + 180), norm360(c11 + 180), norm360(c12 + 180),
        norm360(asc + 180), norm360(c2 + 180), norm360(c3 + 180), mc, c11, c12,
      ],
    };
  }

  const solveCusp = (offsetDeg, factor, isDiurnal) => {
    let ra = norm360(ramcDeg + offsetDeg);
    for (let i = 0; i < 30; i++) {
      const lam = norm360(Math.atan2(Math.sin(ra * DEG), Math.cos(ra * DEG) * Math.cos(epsR)) * RAD);
      const dec = Math.asin(Math.max(-0.999999, Math.min(0.999999, Math.sin(epsR) * Math.sin(lam * DEG))));
      const ad = Math.asin(Math.max(-0.999999, Math.min(0.999999, Math.tan(latR) * Math.tan(dec)))) * RAD;
      const raNew = isDiurnal
        ? norm360(ramcDeg + factor * (90 + ad))
        : norm360(ramcDeg + 180 - factor * (90 - ad));
      if (Math.abs(((raNew - ra + 180) % 360) - 180) < 1e-8) {
        ra = raNew;
        break;
      }
      ra = raNew;
    }
    return norm360(Math.atan2(Math.sin(ra * DEG), Math.cos(ra * DEG) * Math.cos(epsR)) * RAD);
  };

  const c11 = solveCusp(30, 1 / 3, true);
  const c12 = solveCusp(60, 2 / 3, true);
  const c2 = solveCusp(120, 2 / 3, false);
  const c3 = solveCusp(150, 1 / 3, false);

  return {
    abovePolar,
    houseSystem: 'Placidus',
    cusps: [
      asc, c2, c3, norm360(mc + 180), norm360(c11 + 180), norm360(c12 + 180),
      norm360(asc + 180), norm360(c2 + 180), norm360(c3 + 180), mc, c11, c12,
    ],
  };
}

// Recover exact RAMC corresponding to any desired Tropical Ascendant (used for true Placidus recasting in Progression & 1-2193 Horary!)
export function solveRAMCForTropicalAsc(targetAscTrop, geoLat, epsDeg = 23.4376) {
  const abovePolar = Math.abs(geoLat) > POLAR_CIRCLE_DEG;
  const effLat = abovePolar ? Math.sign(geoLat) * 65.5 : geoLat;
  const epsR = epsDeg * DEG;
  const latR = effLat * DEG;
  const ascOf = (ramcDeg) => {
    const r = ramcDeg * DEG;
    return norm360(Math.atan2(Math.cos(r), -(Math.sin(r) * Math.cos(epsR) + Math.tan(latR) * Math.sin(epsR))) * RAD);
  };

  let bestRamc = 0;
  let bestErr = 999;
  for (let d = 0; d < 360; d += 1) {
    const err = Math.abs((((ascOf(d) - targetAscTrop + 180) % 360) + 360) % 360 - 180);
    if (err < bestErr) {
      bestErr = err;
      bestRamc = d;
    }
  }
  let lo = bestRamc - 1.5;
  let hi = bestRamc + 1.5;
  const signedDiff = (a, b) => (((a - b + 540) % 360) - 180);
  for (let i = 0; i < 42; i++) {
    const mid = (lo + hi) / 2;
    if (signedDiff(ascOf(lo), targetAscTrop) * signedDiff(ascOf(mid), targetAscTrop) <= 0) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return norm360((lo + hi) / 2);
}

export function recastPlacidusCuspsFromAsc(targetAscTrop, geoLat, epsDeg = 23.4376) {
  const ramcDeg = solveRAMCForTropicalAsc(targetAscTrop, geoLat, epsDeg);
  return computePlacidusFromRAMC(ramcDeg, geoLat, epsDeg);
}

export function computePlacidusCusps(jdUT, geoLat, lon) {
  const approxYr = 2000 + (jdUT - 2451545.0) / 365.25;
  const jdTT = jdUT + computeDeltaT(approxYr) / 86400.0;
  const T = (jdUT - 2451545.0) / 36525.0;
  const { dPsi, eps } = nutationAndObliquity(jdTT);
  const gmst = norm360(280.46061837 + 360.98564736629 * (jdUT - 2451545.0) + 0.000387933 * T * T - (T * T * T) / 38710000);
  const ramcDeg = norm360(gmst + dPsi * Math.cos(eps * DEG) + lon);
  return { ...computePlacidusFromRAMC(ramcDeg, geoLat, eps), eps };
}

/**
 * Compute tropical planets & Placidus cusps synchronously:
 * uses swisseph-wasm when initialized, otherwise falls back to Meeus 60-term + 3D Osculating Node.
 */
export function computeEphemerisSync(jdUT, geoLat, lon, useSwiss = true) {
  const abovePolar = Math.abs(geoLat) > POLAR_CIRCLE_DEG;
  const approxYr = 2000 + (jdUT - 2451545.0) / 365.25;
  const { eps } = nutationAndObliquity(jdUT + computeDeltaT(approxYr) / 86400.0);

  if (useSwiss && isSwissEphReady()) {
    try {
      const swe = sweInstance;
      const flags = swe.SEFLG_SWIEPH | swe.SEFLG_SPEED;
      const map = {
        Su: swe.SE_SUN,
        Mo: swe.SE_MOON,
        Ma: swe.SE_MARS,
        Me: swe.SE_MERCURY,
        Ju: swe.SE_JUPITER,
        Ve: swe.SE_VENUS,
        Sa: swe.SE_SATURN,
        Ra: swe.SE_TRUE_NODE,
      };
      const planetsTrop = {};
      const speeds = {};
      let usedMoshier = approxYr < 1800 || approxYr > 2400;
      for (const [k, id] of Object.entries(map)) {
        const res = swe.calc_ut(jdUT, id, flags);
        planetsTrop[k] = norm360(res[0]);
        speeds[k] = typeof res[3] === 'number' ? res[3] : 0;
        const rFlag = typeof res?.rflag === 'number' ? res.rflag : (typeof res?.flag === 'number' ? res.flag : null);
        if (rFlag !== null && swe.SEFLG_MOSEPH && (rFlag & swe.SEFLG_MOSEPH)) {
          usedMoshier = true;
        }
      }
      // v7.9 BUG-05 Fix: Float64Array has no .rflag — detect silent Moshier fallback by comparing SWIEPH vs MOSEPH Moon
      if (!usedMoshier && swe.SEFLG_MOSEPH) {
        try {
          const moMoshier = swe.calc_ut(jdUT, swe.SE_MOON, swe.SEFLG_MOSEPH);
          if (moMoshier && Math.abs(norm360(moMoshier[0]) - planetsTrop.Mo) < 1e-12) {
            usedMoshier = true;
          }
        } catch { /* ignore */ }
      }
      planetsTrop.Ke = norm360(planetsTrop.Ra + 180);
      speeds.Ke = speeds.Ra;

      // Fix #6: Kalamsa Ch. 3 — Above Polar Circle (66°33'39") use true Polich-Page Topocentric ('T') with exact geoLat!
      const hsys = abovePolar ? 'T' : 'P';
      const hRes = swe.houses(jdUT, geoLat, lon, hsys);
      const cuspOffset = hRes?.cusps?.length === 12 ? 0 : 1;
      const cuspsTrop = Array.from({ length: 12 }, (_, i) => norm360(hRes.cusps[i + cuspOffset]));
      return {
        engine: usedMoshier ? 'SwissEph WASM (Moshier)' : 'SwissEph WASM (SWIEPH)',
        usingSwiss: true,
        usedMoshier,
        abovePolar,
        eps,
        houseSystem: abovePolar ? 'Topocentric (Polar — SwissEph T)' : 'Placidus',
        planetsTrop,
        speeds,
        cuspsTrop,
      };
    } catch {
      // Fallback transparently below
    }
  }

  const planetsTrop = analyticalPlanetsTrop(jdUT);
  const dtStep = 0.02;
  const pNext = analyticalPlanetsTrop(jdUT + dtStep);
  const speeds = {};
  for (const k of Object.keys(planetsTrop)) {
    const diff = (((pNext[k] - planetsTrop[k] + 540) % 360) - 180);
    speeds[k] = diff / dtStep;
  }
  const pCusps = computePlacidusCusps(jdUT, geoLat, lon);
  return {
    engine: 'Meeus 60-Term Analytical (Fallback)',
    usingSwiss: false,
    abovePolar: pCusps.abovePolar,
    eps: pCusps.eps,
    houseSystem: pCusps.houseSystem,
    planetsTrop,
    speeds,
    cuspsTrop: pCusps.cusps,
  };
}

export async function computeEphemerisAsync(jdUT, geoLat, lon) {
  await initSwissEph();
  return computeEphemerisSync(jdUT, geoLat, lon, true);
}
