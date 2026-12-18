import { beforeAll, describe, expect, it } from 'vitest';
import { BOOK_REFERENCE_CHARTS, SIGNS } from '../src/ephemeris/constants.js';
import { castChart, getBadhakaHouse, getBhavaForDeg, getSubdivisions } from '../src/ephemeris/cusps.js';
import { initSwissEph } from '../src/ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../src/data/appendixB.js';
import { analyzeKhullarChart } from '../src/engine/interlinks.js';
import { evaluateNatalPromise } from '../src/engine/promise.js';
import { computeDashaAt, enumerateSookshmaWindows, evalSubPeriodLord, evaluateDashaTriplet } from '../src/engine/dasha.js';
import { rankEventWindows } from '../src/engine/timingRanker.js';
import { checkLuminaryLocks, sweepDailyLagna, sweepStage5And6 } from '../src/engine/transit.js';
import { computeLiveRulingPlanets } from '../src/engine/btr.js';

const S_SHORT = SIGNS.map((s) => s.short);
const dms = (signShort, d, m, s = 0) => S_SHORT.indexOf(signShort) * 30 + d + m / 60 + s / 3600;

function buildPrintedChart(dob, tob, tzHours, planetsDeg, cuspsDeg, lat = 28.65, lon = 77.22) {
  const [y, mo, d] = dob.split('-').map(Number);
  const [hh, mm, ss] = tob.split(':').map(Number);
  const utcMs = Date.UTC(y, mo - 1, d, hh, mm, ss) - tzHours * 3600000;
  const cusps = cuspsDeg.map((deg, idx) => ({ cusp: idx + 1, ...getSubdivisions(deg) }));
  const planets = {};
  for (const [p, deg] of Object.entries(planetsDeg)) {
    planets[p] = { name: p, ...getSubdivisions(deg), bhava: getBhavaForDeg(deg, cuspsDeg), isRetrograde: false };
  }
  const geoLat = Math.atan(Math.tan((lat * Math.PI) / 180) * 0.99330546) * (180 / Math.PI);
  return {
    engine: 'Printed S.P. Khullar Book Table',
    utcMs,
    cusps,
    planets,
    ayan: 23.2,
    geoLat,
    lon,
    eps: 23.44,
    badhakaHouse: getBadhakaHouse(cusps[0].signIdx),
  };
}

const BOOK3_CH14_BENCHMARKS = [
  {
    id: 'C-B3-02',
    name: 'Delhi 1952 Telecom Officer (Fig 14.1)',
    dob: '1952-05-25', tob: '18:58:26', tz: 5.5,
    planets: {
      Su: dms('Tau', 11, 5, 3), Mo: dms('Gem', 1, 22, 14), Ma: dms('Lib', 9, 37, 14),
      Me: dms('Ari', 24, 55, 7), Ju: dms('Ari', 13, 3, 28), Ve: dms('Tau', 2, 50, 49),
      Sa: dms('Vir', 15, 13, 16), Ra: dms('Aqu', 1, 47, 8), Ke: dms('Leo', 1, 47, 8),
    },
    cusps: [
      dms('Sco', 9, 27, 9), dms('Sag', 9, 52, 55), dms('Cap', 13, 18, 34), dms('Aqu', 17, 44, 33),
      dms('Pis', 19, 19, 24), dms('Ari', 16, 11, 21), dms('Tau', 9, 27, 9), dms('Gem', 9, 52, 55),
      dms('Can', 13, 18, 34), dms('Leo', 17, 44, 33), dms('Vir', 19, 19, 24), dms('Lib', 16, 11, 21),
    ],
    events: [
      { label: '1st Job', date: '1973-09-28', eventId: 'h6_job', dba: 'Ju-Ju-Sa' },
      { label: '2nd Job (Change)', date: '1975-12-29', eventId: 'h6_job_change', dba: 'Ju-Sa-Me' },
      { label: 'Marriage', date: '1979-09-28', eventId: 'h7_marriage', dba: 'Ju-Me-Ju' },
      { label: '1st Promotion', date: '1979-12-29', eventId: 'h10_promotion', dba: 'Ju-Me-Sa' },
      { label: '2nd Child (Son)', date: '1983-01-13', eventId: 'h7_second_child', dba: 'Ju-Ve-Sa' },
      { label: 'Visit Abroad', date: '1995-01-30', eventId: 'h9_foreign_travel', dba: 'Sa-Ke-Ve' },
      { label: '2nd Promotion', date: '1995-11-13', eventId: 'h10_promotion', dba: 'Sa-Ke-Me' },
    ],
  },
  {
    id: 'C-B3-03',
    name: 'Lady 1980 Marriage (Fig 14.2)',
    dob: '1980-04-02', tob: '01:13:00', tz: 5.5,
    planets: {
      Su: dms('Pis', 18, 39, 59), Mo: dms('Lib', 1, 36, 52), Ma: dms('Leo', 2, 25, 50),
      Me: dms('Aqu', 20, 54, 14), Ju: dms('Leo', 7, 35, 44), Ve: dms('Tau', 4, 26, 1),
      Sa: dms('Leo', 28, 38, 33), Ra: dms('Leo', 4, 58, 5), Ke: dms('Aqu', 4, 58, 5),
    },
    cusps: [
      dms('Sag', 15, 56, 41), dms('Cap', 21, 38, 28), dms('Aqu', 29, 3, 46), dms('Ari', 2, 4, 7),
      dms('Ari', 29, 6, 58), dms('Tau', 22, 36, 30), dms('Gem', 15, 56, 41), dms('Can', 21, 38, 28),
      dms('Leo', 29, 3, 46), dms('Lib', 2, 4, 7), dms('Lib', 29, 6, 58), dms('Sco', 22, 36, 30),
    ],
    events: [
      { label: 'Marriage', date: '1998-06-28', eventId: 'h7_marriage', dba: 'Ra-Mo-Ma' },
    ],
  },
  {
    id: 'C-B3-04',
    name: 'Man 1962 Marriage & Divorce 17d Apart (Fig 14.3)',
    dob: '1962-09-14', tob: '23:14:10', tz: 5.5,
    planets: {
      Su: dms('Leo', 28, 6, 18), Mo: dms('Pis', 6, 9, 14), Ma: dms('Gem', 21, 11, 6),
      Me: dms('Vir', 24, 28, 48), Ju: dms('Aqu', 12, 34, 5), Ve: dms('Lib', 13, 42, 34),
      Sa: dms('Cap', 11, 56, 39), Ra: dms('Can', 14, 53, 32), Ke: dms('Cap', 14, 53, 32),
    },
    cusps: [
      dms('Tau', 28, 1, 19), dms('Gem', 21, 14, 22), dms('Can', 14, 42, 16), dms('Leo', 11, 48, 5),
      dms('Vir', 14, 54, 12), dms('Lib', 22, 22, 30), dms('Sco', 28, 1, 19), dms('Sag', 21, 14, 22),
      dms('Cap', 14, 42, 16), dms('Aqu', 11, 48, 5), dms('Pis', 14, 54, 12), dms('Ari', 22, 22, 30),
    ],
    events: [
      { label: 'Marriage', date: '1985-12-05', eventId: 'h7_marriage', dba: 'Me-Mo-Ve', sd: 'Mo' },
      { label: 'Mutual Divorce', date: '1985-12-22', eventId: 'h7_divorce', dba: 'Me-Mo-Ve', sd: 'Ra' },
    ],
  },
  {
    id: 'C-B3-05',
    name: 'Jammu 1958 Ovarian Cancer Op (Fig 14.4)',
    dob: '1958-02-02', tob: '22:01:49', tz: 5.5,
    planets: {
      Su: dms('Cap', 20, 4, 35), Mo: dms('Gem', 27, 38, 45), Ma: dms('Sag', 5, 57, 6),
      Me: dms('Cap', 0, 52, 10), Ju: dms('Lib', 8, 8, 18), Ve: dms('Cap', 12, 12, 49),
      Sa: dms('Sco', 29, 31, 58), Ra: dms('Lib', 11, 56, 22), Ke: dms('Ari', 11, 56, 22),
    },
    cusps: [
      dms('Vir', 11, 9, 44), dms('Lib', 8, 48, 58), dms('Sco', 9, 20, 31), dms('Sag', 11, 29, 40),
      dms('Cap', 13, 38, 34), dms('Aqu', 14, 0, 35), dms('Pis', 11, 9, 44), dms('Ari', 8, 48, 58),
      dms('Tau', 9, 20, 31), dms('Gem', 11, 29, 40), dms('Can', 13, 38, 34), dms('Leo', 14, 0, 35),
    ],
    events: [
      { label: 'Ovarian Cancer Surgery', date: '2003-12-22', eventId: 'h6_disease', dba: 'Ke-Ra-Ra' },
    ],
  },
  {
    id: 'C-B3-06',
    name: 'Lady 1977 1st & 2nd Marriage in Ra-Ra (Fig 14.5)',
    dob: '1977-10-01', tob: '15:48:52', tz: 5.5,
    planets: {
      Su: dms('Vir', 14, 35, 23), Mo: dms('Tau', 1, 20, 53), Ma: dms('Gem', 24, 7, 54),
      Me: dms('Vir', 1, 19, 0), Ju: dms('Gem', 11, 44, 43), Ve: dms('Leo', 17, 12, 5),
      Sa: dms('Leo', 2, 47, 58), Ra: dms('Vir', 21, 42, 29), Ke: dms('Pis', 21, 42, 29),
    },
    cusps: [
      dms('Cap', 28, 34, 56), dms('Pis', 9, 38, 38), dms('Ari', 13, 53, 57), dms('Tau', 10, 53, 27),
      dms('Gem', 4, 29, 41), dms('Gem', 28, 44, 25), dms('Can', 28, 34, 56), dms('Vir', 9, 38, 38),
      dms('Lib', 13, 53, 57), dms('Sco', 10, 53, 27), dms('Sag', 4, 29, 41), dms('Sag', 28, 44, 25),
    ],
    events: [
      { label: '1st Marriage', date: '1998-12-09', eventId: 'h7_marriage', dba: 'Ra-Ra-Ra' },
      { label: '2nd Marriage', date: '2000-07-10', eventId: 'h9_second_marriage', dba: 'Ra-Ra-Ve' },
    ],
  },
  {
    id: 'C-B3-09',
    name: 'Nasik 1995 Brain Tumor Surgery (Fig 14.8)',
    dob: '1995-04-22', tob: '11:27:23', tz: 5.5,
    planets: {
      Su: dms('Ari', 7, 52, 5), Mo: dms('Cap', 9, 17, 17), Ma: dms('Can', 23, 42, 10),
      Me: dms('Ari', 16, 35, 22), Ju: dms('Sco', 20, 56, 20), Ve: dms('Pis', 6, 18, 36),
      Sa: dms('Aqu', 26, 42, 14), Ra: dms('Lib', 11, 49, 50), Ke: dms('Ari', 11, 49, 50),
    },
    cusps: [
      dms('Gem', 25, 58, 1), dms('Can', 20, 49, 0), dms('Leo', 18, 39, 38), dms('Vir', 20, 19, 3),
      dms('Lib', 23, 46, 59), dms('Sco', 25, 59, 24), dms('Sag', 25, 58, 1), dms('Cap', 20, 49, 0),
      dms('Aqu', 18, 39, 38), dms('Pis', 20, 19, 3), dms('Ari', 23, 46, 59), dms('Tau', 25, 59, 24),
    ],
    events: [
      { label: 'Brain Tumor Surgery', date: '2006-10-17', eventId: 'h6_disease', dba: 'Ma-Ra-Ve' },
    ],
  },
];

describe('v8.0 Exact Timing Engine, Multi-Clock Ranker, Sookshma/Prana & 28/28 Book Case Parity', () => {
  beforeAll(async () => {
    await initSwissEph();
  });

  it('achieves 14/14 (100%) Stage 1 Promise & 14/14 (100%) Stage 3 Dasha across all 6 additional Book 3 Ch. 14 cases (completing 28/28 parity!)', () => {
    const passing = new Set(['DIRECT', 'INDIRECT', 'OBSTRUCTED', 'WEAK_PROMISE']);
    let checked = 0;

    for (const bm of BOOK3_CH14_BENCHMARKS) {
      const ch = buildPrintedChart(bm.dob, bm.tob, bm.tz, bm.planets, bm.cusps);
      const kc = analyzeKhullarChart(ch);
      for (const item of bm.events) {
        checked += 1;
        const ev = APPENDIX_B_EVENTS.find((e) => e.id === item.eventId);
        expect(ev, `Missing event ${item.eventId}`).toBeDefined();

        const pr = evaluateNatalPromise(ch, kc, ev);
        expect(passing.has(pr.overall), `${bm.id} ${item.label} Stage 1 failed: ${pr.overall}`).toBe(true);

        const [y, mo, d] = item.date.split('-').map(Number);
        const evMs = Date.UTC(y, mo - 1, d, 12, 0, 0) - bm.tz * 3600000;
        const da = computeDashaAt(ch.utcMs, ch.planets.Mo.deg, evMs);
        expect(`${da.MD}-${da.AD}-${da.PD}`).toBe(item.dba);

        const tri = evaluateDashaTriplet(ch, kc, da.MD, da.AD, da.PD, ev);
        expect(tri.seqPass, `${bm.id} ${item.label} Stage 3 failed: ${tri.mStatus}/${tri.aStatus}/${tri.pStatus}`).toBe(true);
      }
    }
    expect(checked).toBe(14);
  });

  it('C-B3-04: Sookshma (SD) narrowing separates Marriage (Mo SD) vs Divorce (Ra SD) 17 days apart inside identical Me-Mo-Ve Antara', () => {
    const bm = BOOK3_CH14_BENCHMARKS.find((b) => b.id === 'C-B3-04');
    const ch = buildPrintedChart(bm.dob, bm.tob, bm.tz, bm.planets, bm.cusps);
    const kc = analyzeKhullarChart(ch);
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
    const divEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_divorce');

    const marMs = Date.UTC(1985, 11, 5, 17, 10, 0); // 22:40 IST
    const divMs = Date.UTC(1985, 11, 22, 6, 30, 0); // 12:00 IST
    const daMar = computeDashaAt(ch.utcMs, ch.planets.Mo.deg, marMs);
    const daDiv = computeDashaAt(ch.utcMs, ch.planets.Mo.deg, divMs);

    expect(`${daMar.MD}-${daMar.AD}-${daMar.PD}`).toBe('Me-Mo-Ve');
    expect(`${daDiv.MD}-${daDiv.AD}-${daDiv.PD}`).toBe('Me-Mo-Ve');
    expect(daMar.SD).toBe('Mo');
    expect(daDiv.SD).toBe('Ra');

    expect(evalSubPeriodLord(ch, kc, daMar.SD, marEv).pass).toBe(true);
    expect(evalSubPeriodLord(ch, kc, daDiv.SD, divEv).pass).toBe(true);

    const fakeWin = { md: 'Me', ad: 'Mo', pd: 'Ve', startMs: daMar.pdRange[0], endMs: daMar.pdRange[1] };
    const sdsMar = enumerateSookshmaWindows(ch.utcMs, ch.planets.Mo.deg, fakeWin, ch, kc, marEv);
    expect(sdsMar.length).toBe(9);
    expect(sdsMar.find((s) => s.sd === 'Mo').pass).toBe(true);
  });

  it('T-14 Fix: checkLuminaryLocks uses 8th Cusp SSL (targetCusp=8) for h1_suicide death events', () => {
    const jackie = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'jackie').data;
    const ch = castChart(jackie, { ayanMode: 'hourly', useSwiss: true });
    const kc = analyzeKhullarChart(ch);
    const suiEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h1_suicide');
    const lum = checkLuminaryLocks(ch, kc, ch, suiEv);
    expect(lum.targetCusp).toBe(8);
    expect(lum.priSSL).toBe(ch.cusps[7].ssl);
  });

  it('Multi-Clock Convergence Ranker scores windows (0-100), surfaces Top 3, and supports optional L14 Live RPs', () => {
    const jackie = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'jackie').data;
    const ch = castChart(jackie, { ayanMode: 'hourly', useSwiss: true });
    const kc = analyzeKhullarChart(ch);
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');

    const res = rankEventWindows(ch, kc, jackie, marEv, '1952-01-01', '1955-01-01', { ayanMode: 'hourly' });
    expect(res.windows.length).toBeGreaterThanOrEqual(1);
    expect(res.topWindows.length).toBeLessThanOrEqual(3);
    expect(res.windows[0].convergenceScore).toBeGreaterThanOrEqual(res.windows[res.windows.length - 1].convergenceScore);
    expect(res.windows.some((w) => w.md === 'Ve' && w.ad === 'Me' && w.pd === 'Sa')).toBe(true);

    // Optional L14 Live RPs + restored YTH Ch. 3 p. 90 ampmBand
    const rp = computeLiveRulingPlanets(jackie, new Date('2011-07-13T02:20:53Z'), 'hourly');
    expect(rp.ampmBand).toMatch(/(00:00 to 08:00|08:00 to 16:00|16:00 to 24:00)/);
    const resRp = rankEventWindows(ch, kc, jackie, marEv, '1952-01-01', '1955-01-01', { ayanMode: 'hourly', liveRPs: rp, useLiveRPs: true });
    expect(resRp.useLiveRPs).toBe(true);
    expect(resRp.windows.length).toBe(res.windows.length);
  });

  it('Stage 5 full-window scan (no 20-day cutoff) & Stage 6 2-minute bounded Lagna windows work cleanly', () => {
    const jackie = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'jackie').data;
    const ch = castChart(jackie, { ayanMode: 'hourly', useSwiss: true });
    const kc = analyzeKhullarChart(ch);
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');

    const rankRes = rankEventWindows(ch, kc, jackie, marEv, '1953-01-01', '1954-01-01', { ayanMode: 'hourly' });
    const sepWin = rankRes.windows.find((w) => w.md === 'Ve' && w.ad === 'Me' && w.pd === 'Sa');
    expect(sepWin).toBeDefined();

    const s56 = sweepStage5And6(ch, kc, jackie, sepWin, marEv, { ayanMode: 'hourly', stepMin: 5 });
    expect(s56.sookshmaWindows.length).toBeGreaterThanOrEqual(1);
    expect(typeof s56.totalQualifyingDays).toBe('number');

    const lagna = sweepDailyLagna(ch, kc, jackie, '1953-09-12', marEv, { ayanMode: 'hourly', stepMin: 2 });
    expect(lagna.length).toBeGreaterThanOrEqual(1);
    expect(lagna[0].startTime).toMatch(/^\d{2}:\d{2}:00$/);
    expect(lagna[0].endTime).toMatch(/^\d{2}:\d{2}:00$/);
    expect(typeof lagna[0].pranaPass).toBe('boolean');
  });
});
