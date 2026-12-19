import { beforeAll, describe, expect, it } from 'vitest';
import {
  BOOK_REFERENCE_CHARTS, KTAS_DASHA_YEAR_DAYS, PLANET_ORDER, toSignDMS,
} from '../src/ephemeris/constants.js';
import { castChart } from '../src/ephemeris/cusps.js';
import {
  addCalendarDays, buildEventCastBirth, computeSunriseLocalMinutes,
  initSwissEph, isSwissEphReady, resolveTzOffsetHours, shiftDateTime,
} from '../src/ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../src/data/appendixB.js';
import { analyzeKhullarChart } from '../src/engine/interlinks.js';
import { evaluateDashaTriplet } from '../src/engine/dasha.js';
import { castProgressedChart, evaluateProgressedLock, progressLongitude } from '../src/engine/progression.js';
import { evaluateTransitDay } from '../src/engine/transit.js';
import { evaluateLongevityAndDeath } from '../src/engine/domains.js';
import {
  computeLiveRulingPlanets, evaluateBtrGates, runMultiEventCalibrationSweep,
} from '../src/engine/btr.js';
import { castHoraryChart, evaluateHoraryChildGender } from '../src/engine/horaryMatch.js';
import { getDateRangePreset, isValidDateStr, normalizeDateInput } from '../src/engine/uxHelpers.js';

function makeSyntheticChart(planetSpec, cuspSpec, badhakaHouse = 11) {
  const planets = {};
  PLANET_ORDER.forEach((p, idx) => {
    const spec = planetSpec[p] || { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su', bhava: (idx % 12) + 1, deg: idx * 30 + 5, signIdx: 0 };
    planets[p] = { name: p, signIdx: 0, isRetrograde: false, ...spec };
  });
  const cusps = Array.from({ length: 12 }, (_, i) => {
    const spec = cuspSpec[i + 1] || { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su', deg: i * 30, ssArcPct: 25 };
    return { cusp: i + 1, signIdx: i, ssArcPct: 25, ...spec };
  });
  return { engine: 'Synthetic', badhakaHouse, utcMs: Date.UTC(2000, 0, 1), cusps, planets };
}

describe('v7.9 Adversarial Audit Hardening (BUG-01..BUG-14) & Golden Corpus Parity Suite', () => {
  beforeAll(async () => {
    await initSwissEph();
  });

  it('BUG-01 & BUG-02: Bath Elder & Younger Twins (GC-B2-21a/b, B2 Fig 6.14/6.15) pass Gate 1 & separate Surviving vs Unnatural Death', () => {
    expect(isSwissEphReady()).toBe(true);
    const bathElder = {
      name: 'Bath Elder Twin', gender: 'F', dob: '1869-03-28', tob: '06:23:56',
      place: 'Bath, UK', lat: 51 + 23 / 60 + 5 / 3600, lon: -(2 + 22 / 60), tzName: 'UTC', tzOverride: '0',
    };
    const bathYounger = { ...bathElder, name: 'Bath Younger Twin', tob: '08:00:21' };

    const cE = castChart(bathElder, { ayanMode: 'hourly', useSwiss: true });
    const kcE = analyzeKhullarChart(cE);
    const btrE = evaluateBtrGates(cE, kcE, 'F', bathElder.tob);
    const lonE = evaluateLongevityAndDeath(cE, kcE);

    const cY = castChart(bathYounger, { ayanMode: 'hourly', useSwiss: true });
    const kcY = analyzeKhullarChart(cY);
    const btrY = evaluateBtrGates(cY, kcY, 'F', bathYounger.tob);
    const lonY = evaluateLongevityAndDeath(cY, kcY);

    expect(cE.ayanDMS).toBe('22°01′15″');
    expect(toSignDMS(cE.cusps[0].deg)).toMatch(/^Pis 29°32′0[1-4]″$/);
    expect(toSignDMS(cY.cusps[0].deg)).toMatch(/^Tau 11°54′2[6-9]″$/);
    expect(btrE.g1).toBe(true); // BUG-01 fixed!
    expect(btrY.g1).toBe(true); // BUG-01 fixed!
    // Per YTH Ch. 6 p. 395: Bath Elder Twin literally DOES promise unnatural death (unnaturalDeathFlag: true)
    // and survived due to non-short life + Markesh; c8CommitsFatal separates fatal commitment (Elder=false, Younger=true).
    expect(lonE.unnaturalDeathFlag).toBe(true);
    expect(lonE.c8CommitsFatal).toBe(false);
    expect(lonY.unnaturalDeathFlag).toBe(true);
    expect(lonY.c8CommitsFatal).toBe(true);
  });

  it('BUG-02 & BUG-09 & AI-04: Jackie Kennedy (GC-B2-15, Fig 5.3 -> 5.5) natural death = false, 1953 Prog <2″ at 365.25d default & Pre-Birth guard', () => {
    const jackie = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'jackie').data;
    const cJ = castChart(jackie, { ayanMode: 'hourly', useSwiss: true });
    const kcJ = analyzeKhullarChart(cJ);
    const lonJ = evaluateLongevityAndDeath(cJ, kcJ);

    expect(cJ.ayanDMS).toBe('22°51′46″');
    // Under literal YTH p. 395 / Kalamsa p. 50 3-rule check, Jackie's C8 SSL (Ju) triggers unnaturalDeathFlag,
    // while c8CommitsFatal stays false (distinguishing her natural lymphoma death from fatal commitment).
    expect(lonJ.unnaturalDeathFlag).toBe(true);
    expect(lonJ.c8CommitsFatal).toBe(false);

    // Default castProgressedChart uses 365.25d True Astrology v4.3 parity
    const prog1953 = castProgressedChart(cJ, jackie, '1953-09-12', '12:00:00', 7);
    expect(prog1953.yearDays).toBe(KTAS_DASHA_YEAR_DAYS);
    expect(prog1953.invalidPreBirth).toBe(false);
    // Exact progression math from Book 2 Fig 5.3 printed natal Sun (Can 12°17'54") -> Fig 5.5 Leo 01°42'56" (<2" error!)
    const targetProgSu = 120 + 1 + 42 / 60 + 56 / 3600;
    const bookFormulaProgSu = progressLongitude(90 + 12 + 17 / 60 + 54 / 3600, prog1953.ageYears);
    expect(Math.abs(bookFormulaProgSu - targetProgSu) * 3600).toBeLessThan(2);
    // End-to-end SwissEph apparent Sun includes 1929 nutation (-11.36" * 19/7 = ~31.7") while preserving exact Su-Ke-Ve-Ra SSL
    const suErrSec = Math.abs(prog1953.chart.planets.Su.deg - targetProgSu) * 3600;
    expect(suErrSec).toBeLessThan(40);
    const pSu = prog1953.chart.planets.Su;
    expect([pSu.rl, pSu.stl, pSu.sl, pSu.ssl]).toEqual(['Su', 'Ke', 'Ve', 'Ra']);

    // AI-04 Pre-Birth date guard
    const preBirth = castProgressedChart(cJ, jackie, '1920-01-01', '12:00:00', 7);
    expect(preBirth.invalidPreBirth).toBe(true);
    expect(preBirth.ageYears).toBe(0);
  });

  it('BUG-03: Midnight-crossing shiftDateTime & BTR sweep roll calendar date cleanly (±1 day carry)', () => {
    expect(shiftDateTime('2008-01-01', '00:01:00', -120)).toEqual({ dob: '2007-12-31', tob: '23:59:00' });
    expect(shiftDateTime('2007-12-31', '23:59:30', 60)).toEqual({ dob: '2008-01-01', tob: '00:00:30' });

    const midnightBaby = {
      name: 'Midnight Edge', gender: 'M', dob: '2008-01-01', tob: '00:00:30',
      place: 'Akron, OH', lat: 41.0861, lon: -81.5278, tzName: 'America/New_York', tzOverride: '-5', events: [],
    };
    const sweep = runMultiEventCalibrationSweep(midnightBaby, { rangeSec: 60, stepSec: 60 });
    expect(sweep[0].dob).toBe('2007-12-31');
    expect(sweep[0].tob).toBe('23:59:30');
    expect(sweep[1].dob).toBe('2008-01-01');
    expect(sweep[1].tob).toBe('00:00:30');
  });

  it('BUG-04 & BUG-14 & AI-02: Cross-season DST reset, explicit eventLoc, 2-pass DST probe & calendar day stepping', () => {
    const jackie = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'jackie').data; // summer EDT tzOverride='-4'
    // Winter event (1963-11-22 Dallas) must NOT inherit summer '-4' override!
    const dallasLoc = { place: 'Dallas, TX', lat: 32.7767, lon: -96.797, tzName: 'America/Chicago', tzOverride: '-6' };
    const evSameCityWinter = buildEventCastBirth(jackie, '1963-11-22', '12:30:00');
    expect(evSameCityWinter.tzOverride).toBe(''); // Cleared so IANA resolves EST (-5)!
    const evDallas = buildEventCastBirth(jackie, '1963-11-22', '12:30:00', dallasLoc);
    expect(evDallas.lat).toBe(32.7767);
    expect(evDallas.tzOverride).toBe('-6');

    const cJ = castChart(jackie, { ayanMode: 'hourly', useSwiss: true });
    const kcJ = analyzeKhullarChart(cJ);
    const deathEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h8_unnatural_death');
    const trDallas = evaluateTransitDay(cJ, kcJ, jackie, '1963-11-22', '12:30:00', deathEv, { eventLoc: dallasLoc });
    expect(trDallas.tr.offsetHrs).toBe(-6);

    // BUG-14: 2-pass DST probe on US spring-forward day (2024-03-10 03:30 EDT = -4, whereas 01:30 EST = -5)
    expect(resolveTzOffsetHours('2024-03-10', '01:30:00', 'America/New_York', '')).toBe(-5);
    expect(resolveTzOffsetHours('2024-03-10', '03:30:00', 'America/New_York', '')).toBe(-4);

    // AI-02: Calendar-date stepping across leap day & DST
    expect(addCalendarDays('2024-02-28', 2)).toBe('2024-03-01');
    expect(addCalendarDays('2024-03-09', 2)).toBe('2024-03-11');
  });

  it('BUG-05, BUG-06, BUG-07: Real Moshier flag, LMT Live RP & Horary, and non-node C5 PS parity (B2 Fig 5.1 Berhampur & Fig 5.9 Karolbagh)', () => {
    // BUG-07: B2 Fig 5.1 (Berhampur) -> Ra PS must be FALSE (not self-granted via C5r)
    const berhampur = {
      name: 'Berhampur Fig 5.1', gender: 'M', dob: '1973-07-23', tob: '12:22:34',
      place: 'Berhampur', lat: 19 + 18 / 60 + 31 / 3600, lon: 84 + 48 / 60 + 31 / 3600, tzName: 'Asia/Kolkata', tzOverride: '5.5',
    };
    const cB = castChart(berhampur, { ayanMode: 'hourly', useSwiss: true });
    const kcB = analyzeKhullarChart(cB);
    expect(cB.ayanDMS).toBe('23°28′35″');
    expect(kcB.analysis.Ra.hasPS).toBe(false);
    expect(typeof cB.usedMoshier).toBe('boolean');
    // Out-of-range 1750 chart triggers Moshier/range guard
    const cAncient = castChart({ ...berhampur, dob: '1750-01-01' }, { ayanMode: 'hourly', useSwiss: true });
    expect(cAncient.outOfSwiephRange).toBe(true);
    expect(cAncient.usedMoshier).toBe(true);

    // BUG-07: B2 Fig 5.9 (Karolbagh Delhi) -> Ke PS must be FALSE
    const delhi = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'delhi_native').data;
    const cD = castChart(delhi, { ayanMode: 'hourly', useSwiss: true });
    const kcD = analyzeKhullarChart(cD);
    expect(kcD.analysis.Ke.hasPS).toBe(false);

    // BUG-06: LMT Live RPs & Horary pass lon properly instead of defaulting to IST (+5.5)
    const ulmLmt = { place: 'Ulm', lat: 48.4, lon: 9.983333, tzName: 'LMT', tzOverride: '' };
    const rpLmt = computeLiveRulingPlanets(ulmLmt, new Date('2026-06-01T12:00:00Z'), 'hourly');
    expect(rpLmt.tStr.startsWith('12:39') || rpLmt.tStr.startsWith('12:40')).toBe(true);
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
    const horLmt = castHoraryChart(ulmLmt, new Date('2026-06-01T12:00:00Z'), 'number', 108, marEv);
    expect(horLmt.tStr.startsWith('12:39') || horLmt.tStr.startsWith('12:40')).toBe(true);
  });

  it('BUG-08, BUG-10, BUG-11, BUG-12: Unified evaluateDashaTriplet, Horary Node ssl2 expansion, B1 L9 Suicide Cond (c), & Trivandrum Suicide Fig 14.6', () => {
    // BUG-10: Horary Child Gender expands Ra/Ke on ssl2
    // H5 & H11 SSL = Su; Su.ssl = Ra (Ra in Female Taurus signIdx=1, but Ra represents Ma in Male Aries signIdx=0!)
    const cHor = makeSyntheticChart({
      Su: { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Ra', signIdx: 0, bhava: 1 },
      Ra: { rl: 'Ma', stl: 'Ma', sl: 'Ma', ssl: 'Ma', signIdx: 1, bhava: 2 },
      Ma: { rl: 'Ma', stl: 'Ma', sl: 'Ma', ssl: 'Ma', signIdx: 0, bhava: 1 },
    }, {
      5: { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su', signIdx: 0, ssArcPct: 25 },
      11: { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su', signIdx: 0, ssArcPct: 25 },
    });
    const cg = evaluateHoraryChildGender(cHor, 'M');
    expect(cg.c5Ssl2Male).toBe(true);
    expect(cg.c11Ssl2Male).toBe(true);
    expect(cg.malePromised).toBe(true);

    // BUG-11: B3 Fig 14.6 Trivandrum Suicide -> suicidePromise = true & unnaturalDeathFlag = true
    const triv = {
      name: 'Trivandrum Fig 14.6', gender: 'M', dob: '1963-01-28', tob: '05:54:07',
      place: 'Trivandrum', lat: 8 + 31 / 60, lon: 77.0, tzName: 'Asia/Kolkata', tzOverride: '5.5',
    };
    const cTriv = castChart(triv, { ayanMode: 'hourly', useSwiss: true });
    const kcTriv = analyzeKhullarChart(cTriv);
    const lonTriv = evaluateLongevityAndDeath(cTriv, kcTriv);
    expect(toSignDMS(cTriv.cusps[0].deg)).toBe('Cap 01°01′51″');
    expect(lonTriv.suicidePromise).toBe(true);
    expect(lonTriv.unnaturalDeathFlag).toBe(true);

    // BUG-11 Cond (c) synthetic check: inv hits 1, com hits BOTH 2 & 7 (without 8 in inv/com), end hits 2 -> suicidePromise = true!
    const cCondC = makeSyntheticChart({
      Su: { rl: 'Su', stl: 'Su', sl: 'Mo', ssl: 'Mo', bhava: 1 },
      Mo: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo', bhava: 2 },
    }, {
      1: { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su', signIdx: 0 },
      2: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo', signIdx: 1 },
      7: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo', signIdx: 6 },
      8: { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su', signIdx: 7 },
    }, 11);
    const kcCondC = analyzeKhullarChart(cCondC);
    expect(evaluateLongevityAndDeath(cCondC, kcCondC).suicidePromise).toBe(true);

    // BUG-08: evaluateDashaTriplet + evaluateProgressedLock consistency
    const jackie = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'jackie').data;
    const cJ = castChart(jackie, { ayanMode: 'hourly', useSwiss: true });
    const kcJ = analyzeKhullarChart(cJ);
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
    const tri = evaluateDashaTriplet(cJ, kcJ, 'Ve', 'Me', 'Sa', marEv);
    expect(tri.seqPass).toBe(true);
    const lock = evaluateProgressedLock(cJ, kcJ, jackie, { md: 'Ve', ad: 'Me', pd: 'Sa', startMs: Date.UTC(1953, 7, 1), endMs: Date.UTC(1953, 9, 1) }, marEv);
    expect(typeof lock.locked).toBe('boolean');

    // BUG-12: Sunrise accuracy check on B3 Fig 13.1 (1941-03-21 Jalandhar ~06:31)
    const sr = computeSunriseLocalMinutes('1941-03-21', 31.3, 75.6, 5.5);
    expect(sr).toBeGreaterThan(388);
    expect(sr).toBeLessThan(394);

    // v7.9.1 V-02 & V-10: Date validation & leap-day range clamping
    expect(isValidDateStr('2028-02-29')).toBe(true);
    expect(isValidDateStr('2029-02-29')).toBe(false);
    expect(isValidDateStr('')).toBe(false);
    expect(normalizeDateInput('', '2026-01-01')).toBe('2026-01-01');
    expect(getDateRangePreset('2028-02-29', 3)).toEqual({ start: '2028-02-29', end: '2031-02-28' });
  });
});
