import { beforeAll, describe, expect, it } from 'vitest';
import { SIGNS } from '../src/ephemeris/constants.js';
import { getBadhakaHouse, getBhavaForDeg, getSubdivisions } from '../src/ephemeris/cusps.js';
import { initSwissEph } from '../src/ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../src/data/appendixB.js';
import { analyzeKhullarChart } from '../src/engine/interlinks.js';
import { evaluateNatalPromise } from '../src/engine/promise.js';
import { computeDashaAt, evaluateDashaTriplet } from '../src/engine/dasha.js';

const S_SHORT = SIGNS.map((s) => s.short);
const dms = (signShort, d, m, s = 0) => S_SHORT.indexOf(signShort) * 30 + d + m / 60 + s / 3600;

function buildPrintedBookChart(dob, tob, tzHours, planetsDeg, cuspsDeg) {
  const [y, mo, d] = dob.split('-').map(Number);
  const [hh, mm, ss] = tob.split(':').map(Number);
  const utcMs = Date.UTC(y, mo - 1, d, hh, mm, ss) - tzHours * 3600000;
  const cusps = cuspsDeg.map((deg, idx) => ({ cusp: idx + 1, ...getSubdivisions(deg) }));
  const planets = {};
  for (const [p, deg] of Object.entries(planetsDeg)) {
    planets[p] = { name: p, ...getSubdivisions(deg), bhava: getBhavaForDeg(deg, cuspsDeg), isRetrograde: false };
  }
  return {
    engine: 'Printed S.P. Khullar Book Table',
    utcMs,
    cusps,
    planets,
    badhakaHouse: getBadhakaHouse(cusps[0].signIdx),
  };
}

const AUDITED_SP_BENCHMARKS = [
  {
    id: 'GC-B2-15',
    name: 'Jacqueline Kennedy (B2 Fig 5.3)',
    dob: '1929-07-28',
    tob: '14:28:02',
    tz: -4,
    planets: {
      Su: dms('Can', 12, 17, 54), Mo: dms('Ari', 2, 43, 34), Ma: dms('Leo', 21, 57, 55),
      Me: dms('Can', 9, 32, 21), Ju: dms('Tau', 16, 42, 40), Ve: dms('Tau', 28, 54, 33),
      Sa: dms('Sag', 1, 47, 37), Ra: dms('Ari', 24, 54, 49), Ke: dms('Lib', 24, 54, 49),
    },
    cusps: [
      dms('Lib', 24, 48, 13), dms('Sco', 24, 36, 13), dms('Sag', 29, 15, 48), dms('Aqu', 5, 31, 33),
      dms('Pis', 7, 40, 10), dms('Ari', 3, 39, 12), dms('Ari', 24, 48, 13), dms('Tau', 24, 36, 13),
      dms('Gem', 29, 15, 48), dms('Leo', 5, 31, 33), dms('Vir', 7, 40, 10), dms('Lib', 3, 39, 12),
    ],
    events: [
      { label: '1st Marriage', date: '1953-09-12', eventId: 'h7_marriage' },
      { label: '1st Child (Caroline)', date: '1957-11-27', eventId: 'h5_childbirth' },
    ],
  },
  {
    id: 'GC-B2-16',
    name: 'Karolbagh Delhi (B2 Fig 5.9)',
    dob: '1949-02-26',
    tob: '12:15:34',
    tz: 5.5,
    planets: {
      Su: dms('Aqu', 14, 13, 12), Mo: dms('Cap', 26, 47, 32), Ma: dms('Aqu', 18, 20, 22),
      Me: dms('Cap', 17, 18, 43), Ju: dms('Sag', 29, 39, 14), Ve: dms('Aqu', 1, 43, 30),
      Sa: dms('Leo', 9, 17, 44), Ra: dms('Ari', 3, 38, 49), Ke: dms('Lib', 3, 38, 49),
    },
    cusps: [
      dms('Tau', 25, 31, 13), dms('Gem', 19, 0, 27), dms('Can', 12, 25, 41), dms('Leo', 9, 14, 53),
      dms('Vir', 12, 1, 14), dms('Lib', 19, 30, 13), dms('Sco', 25, 31, 13), dms('Sag', 19, 0, 27),
      dms('Cap', 12, 25, 41), dms('Aqu', 9, 14, 53), dms('Pis', 12, 1, 14), dms('Ari', 19, 30, 13),
    ],
    events: [
      { label: 'Marriage', date: '1971-05-23', eventId: 'h7_marriage' },
      { label: '1st Child', date: '1974-06-07', eventId: 'h5_childbirth' },
      { label: 'Foreign Journey', date: '2011-04-01', eventId: 'h9_foreign_travel' },
    ],
  },
  {
    id: 'GC-B2-17',
    name: 'Amarjain Hospital (B2 Fig 5.17)',
    dob: '1973-12-25',
    tob: '08:48:02',
    tz: 5.5,
    planets: {
      Su: dms('Sag', 9, 42, 17), Mo: dms('Sag', 15, 10, 51), Ma: dms('Ari', 6, 45, 27),
      Me: dms('Sag', 1, 4, 3), Ju: dms('Cap', 19, 27, 16), Ve: dms('Cap', 16, 16, 38),
      Sa: dms('Gem', 7, 37, 4), Ra: dms('Sag', 5, 7, 32), Ke: dms('Gem', 5, 7, 32),
    },
    cusps: [
      dms('Cap', 2, 11, 56), dms('Aqu', 9, 56, 0), dms('Pis', 16, 52, 40), dms('Ari', 17, 46, 41),
      dms('Tau', 13, 22, 23), dms('Gem', 6, 53, 31), dms('Can', 2, 11, 56), dms('Leo', 9, 56, 0),
      dms('Vir', 16, 52, 40), dms('Lib', 17, 46, 41), dms('Sco', 13, 22, 23), dms('Sag', 6, 53, 31),
    ],
    events: [
      { label: '1st Job', date: '1997-06-01', eventId: 'h6_job' },
      { label: 'Wedding', date: '1999-11-19', eventId: 'h7_marriage' },
      { label: 'Foreign Travel', date: '2010-05-15', eventId: 'h9_foreign_travel' },
    ],
  },
  {
    id: 'GC-B2-21b',
    name: 'Bath Younger Twin (B2 Fig 6.15)',
    dob: '1869-03-28',
    tob: '08:00:21',
    tz: 0,
    planets: {
      Su: dms('Pis', 15, 40, 22), Mo: dms('Vir', 21, 50, 3), Ma: dms('Can', 23, 16, 57),
      Me: dms('Aqu', 19, 57, 34), Ju: dms('Ari', 0, 27, 56), Ve: dms('Pis', 4, 45, 44),
      Sa: dms('Sco', 25, 8, 47), Ra: dms('Can', 23, 32, 36), Ke: dms('Cap', 23, 32, 36),
    },
    cusps: [
      dms('Tau', 11, 54, 28), dms('Gem', 3, 33, 20), dms('Gem', 20, 52, 49), dms('Can', 9, 14, 31),
      dms('Leo', 3, 40, 3), dms('Vir', 13, 55, 31), dms('Sco', 11, 54, 28), dms('Sag', 3, 33, 20.2),
      dms('Sag', 20, 52, 49), dms('Cap', 9, 14, 31), dms('Aqu', 3, 40, 3), dms('Pis', 13, 55, 31),
    ],
    events: [
      { label: 'Fatal Horse Accident', date: '1889-05-01', eventId: 'h8_death_acc' },
    ],
  },
  {
    id: 'GC-B3-10',
    name: 'Jalandhar 1941 (B3 Fig 13.1)',
    dob: '1941-03-21',
    tob: '22:53:50',
    tz: 5.5,
    planets: {
      Su: dms('Pis', 7, 41, 8), Mo: dms('Sag', 27, 38, 4), Ma: dms('Sag', 28, 50, 44),
      Me: dms('Aqu', 10, 15, 48), Ju: dms('Ari', 22, 5, 22), Ve: dms('Pis', 0, 22, 45),
      Sa: dms('Ari', 19, 7, 44), Ra: dms('Vir', 8, 48, 31), Ke: dms('Pis', 8, 48, 31),
    },
    cusps: [
      dms('Sco', 2, 35, 5), dms('Sag', 2, 39, 58), dms('Cap', 5, 54, 34), dms('Aqu', 10, 26, 49),
      dms('Pis', 12, 22, 48), dms('Ari', 9, 29, 52), dms('Tau', 2, 35, 5), dms('Gem', 2, 39, 58),
      dms('Can', 5, 54, 34), dms('Leo', 10, 26, 49), dms('Vir', 12, 22, 48), dms('Lib', 9, 29, 52),
    ],
    events: [
      { label: 'Marriage', date: '1971-10-24', eventId: 'h7_marriage' },
    ],
  },
  {
    id: 'GC-B3-16',
    name: 'Trivandrum 1963 Suicide (B3 Fig 14.6)',
    dob: '1963-01-28',
    tob: '05:54:07',
    tz: 5.5,
    planets: {
      Su: dms('Cap', 14, 1, 43), Mo: dms('Aqu', 16, 5, 54), Ma: dms('Can', 24, 34, 40),
      Me: dms('Sag', 28, 29, 53), Ju: dms('Aqu', 21, 3, 30), Ve: dms('Sco', 27, 15, 5),
      Sa: dms('Cap', 19, 43, 32), Ra: dms('Can', 6, 20, 10), Ke: dms('Cap', 6, 20, 10),
    },
    cusps: [
      dms('Cap', 1, 1, 51), dms('Aqu', 2, 42, 38), dms('Pis', 6, 12, 23), dms('Ari', 8, 25, 6),
      dms('Tau', 7, 21, 20), dms('Gem', 4, 1, 43), dms('Can', 1, 1, 51), dms('Leo', 2, 42, 38),
      dms('Vir', 6, 12, 23), dms('Lib', 8, 25, 6), dms('Sco', 7, 21, 20), dms('Sag', 4, 1, 43),
    ],
    events: [
      { label: 'Suicide Death', date: '2006-11-20', eventId: 'h1_suicide' },
    ],
  },
  {
    id: 'GC-B3-17',
    name: 'Ayrton Senna (B3 Fig 14.7)',
    dob: '1960-03-21',
    tob: '02:35:22',
    tz: -3,
    planets: {
      Su: dms('Pis', 7, 19, 32), Mo: dms('Sag', 19, 55, 21), Ma: dms('Cap', 27, 26, 12),
      Me: dms('Aqu', 19, 17, 19), Ju: dms('Sag', 8, 57, 18), Ve: dms('Aqu', 13, 3, 30),
      Sa: dms('Sag', 24, 1, 9), Ra: dms('Vir', 1, 20, 52), Ke: dms('Pis', 1, 20, 52),
    },
    cusps: [
      dms('Cap', 18, 0, 16), dms('Aqu', 13, 33, 46), dms('Pis', 12, 49, 35), dms('Ari', 15, 3, 2),
      dms('Tau', 17, 37, 19), dms('Gem', 18, 39, 24), dms('Can', 18, 0, 16), dms('Leo', 13, 33, 46),
      dms('Vir', 12, 49, 35), dms('Lib', 15, 3, 2), dms('Sco', 17, 37, 19), dms('Sag', 18, 39, 24),
    ],
    events: [
      { label: 'Fatal Imola Crash', date: '1994-05-01', eventId: 'h8_death_acc' },
    ],
  },
  {
    id: 'GC-B3-19',
    name: 'Bucharest 1951 (B3 Fig 14.9)',
    dob: '1951-05-05',
    tob: '21:51:55',
    tz: 2,
    planets: {
      Su: dms('Ari', 21, 20, 12), Mo: dms('Ari', 18, 39, 19), Ma: dms('Ari', 25, 29, 52),
      Me: dms('Ari', 5, 27, 26), Ju: dms('Pis', 9, 55, 38), Ve: dms('Gem', 0, 48, 45),
      Sa: dms('Vir', 2, 49, 41), Ra: dms('Aqu', 24, 22, 25), Ke: dms('Leo', 24, 22, 25),
    },
    cusps: [
      dms('Sco', 21, 16, 15), dms('Sag', 26, 43, 45), dms('Aqu', 8, 6, 30), dms('Pis', 14, 24, 19),
      dms('Ari', 11, 41, 3), dms('Tau', 2, 50, 39), dms('Tau', 21, 16, 15), dms('Gem', 26, 43, 45),
      dms('Leo', 8, 6, 30), dms('Vir', 14, 24, 19), dms('Lib', 11, 41, 3), dms('Sco', 2, 50, 39),
    ],
    events: [
      { label: '2nd Marriage', date: '1992-07-31', eventId: 'h9_second_marriage' },
    ],
  },
  {
    id: 'GC-B3-20',
    name: 'General 1949 Surgery (B3 Fig 14.10)',
    dob: '1949-11-15',
    tob: '14:11:28',
    tz: -5,
    planets: {
      Su: dms('Lib', 29, 57, 11), Mo: dms('Leo', 27, 36, 43), Ma: dms('Leo', 17, 44, 4),
      Me: dms('Lib', 26, 23, 14), Ju: dms('Cap', 4, 13, 25), Ve: dms('Sag', 17, 2, 32),
      Sa: dms('Leo', 24, 33, 19), Ra: dms('Pis', 22, 59, 30), Ke: dms('Vir', 22, 59, 30),
    },
    cusps: [
      dms('Pis', 6, 29, 59), dms('Ari', 18, 49, 57), dms('Tau', 15, 30, 24), dms('Gem', 6, 40, 26),
      dms('Gem', 27, 48, 40), dms('Can', 24, 22, 22), dms('Vir', 6, 29, 59), dms('Lib', 18, 49, 57),
      dms('Sco', 15, 30, 24), dms('Sag', 6, 40, 26), dms('Sag', 27, 48, 40), dms('Cap', 24, 22, 22),
    ],
    events: [
      { label: 'Uterine Cancer Surgery', date: '1990-03-08', eventId: 'h6_disease' },
    ],
  },
];

describe('v7.9.3 S.P. Khullar Book Spreadsheet Benchmark (9 Charts, 14 Timed Events — 100% Stage 1 & Stage 3 Gate)', () => {
  beforeAll(async () => {
    await initSwissEph();
  });

  it('passes Stage 1 Natal Promise AND Stage 3 MD-AD-PD Timing on all 14 real events across 9 rectified S.P. Khullar book charts', () => {
    const passingPromises = new Set(['DIRECT', 'INDIRECT', 'OBSTRUCTED', 'WEAK_PROMISE']);
    let checked = 0;

    for (const bm of AUDITED_SP_BENCHMARKS) {
      const chart = buildPrintedBookChart(bm.dob, bm.tob, bm.tz, bm.planets, bm.cusps);
      const kc = analyzeKhullarChart(chart);

      for (const item of bm.events) {
        checked += 1;
        const ev = APPENDIX_B_EVENTS.find((e) => e.id === item.eventId);
        expect(ev, `Missing event ${item.eventId}`).toBeDefined();

        const promise = evaluateNatalPromise(chart, kc, ev);
        expect(
          passingPromises.has(promise.overall),
          `${bm.id} (${bm.name}) ${item.label} Stage 1 Promise failed: ${promise.overall}`
        ).toBe(true);

        const [y, mo, d] = item.date.split('-').map(Number);
        const evMs = Date.UTC(y, mo - 1, d, 12, 0, 0) - bm.tz * 3600000;
        const da = computeDashaAt(chart.utcMs, chart.planets.Mo.deg, evMs);
        const tri = evaluateDashaTriplet(chart, kc, da.MD, da.AD, da.PD, ev);
        expect(
          tri.seqPass,
          `${bm.id} (${bm.name}) ${item.label} (${item.date}, ${da.MD}-${da.AD}-${da.PD}) Stage 3 failed: ${tri.mStatus}/${tri.aStatus}/${tri.pStatus}`
        ).toBe(true);
      }
    }

    expect(checked).toBe(14);
  });
});
