import { beforeAll, describe, expect, it } from 'vitest';
import { BOOK_REFERENCE_CHARTS, PLANET_ORDER } from '../src/ephemeris/constants.js';
import { castChart } from '../src/ephemeris/cusps.js';
import { initSwissEph, isSwissEphReady } from '../src/ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../src/data/appendixB.js';
import { STATUS_GUIDE } from '../src/data/guidance.js';
import { analyzeKhullarChart } from '../src/engine/interlinks.js';
import { evaluateNatalPromise } from '../src/engine/promise.js';
import { enumerateQualifyingWindows, evalPeriodLordKhullar } from '../src/engine/dasha.js';
import { evaluateTransitDay, sweepStage5And6 } from '../src/engine/transit.js';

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

describe('v7.8 S.P. Khullar Book-Faithful Prediction & Clarity Calibration', () => {
  beforeAll(async () => {
    await initSwissEph();
  });

  it('provides Strength Spectrum (0-100%) + Kalamsa Ch. 14 p. 308 Sub-Lord Stability Check on every Natal Promise', () => {
    expect(isSwissEphReady()).toBe(true);
    const jackie = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'jackie').data;
    const natal = castChart(jackie, { ayanMode: 'hourly', useSwiss: true });
    const kc = analyzeKhullarChart(natal);
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
    const pr = evaluateNatalPromise(natal, kc, marEv);

    expect(pr.strength).toBeDefined();
    expect(pr.strength.score).toBeGreaterThanOrEqual(50);
    expect(pr.strength.label.length).toBeGreaterThan(5);
    expect(pr.subLordCheck).toBeDefined();
    expect(pr.subLordCheck.ascSL).toBe(natal.cusps[0].sl);
    expect(pr.subLordCheck.priSL).toBe(natal.cusps[6].sl);
  });

  it('YTH Ch. 5 p. 255 Co-Ruler Qualification: Primary cusp co-ruler signifying supporting cusps passes as CO_RULER_PASS', () => {
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
    const c = makeSyntheticChart({
      Ve: { rl: 'Ve', stl: 'Ju', sl: 'Ju', ssl: 'Ju', bhava: 11 },
      Ju: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju', bhava: 11 },
      Ma: { rl: 'Ma', stl: 'Ve', sl: 'Ju', ssl: 'Ju', bhava: 5 },
    }, {
      5: { rl: 'Ma', stl: 'Ma', sl: 'Ma', ssl: 'Ma' },
      7: { rl: 'Ve', stl: 'Ma', sl: 'Ma', ssl: 'Ma' },
      11: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju' },
    });
    const kc = analyzeKhullarChart(c);
    const res = evalPeriodLordKhullar(c, kc, 'Ve', marEv, { strictDashaEssential: true });
    expect(res.pass).toBe(true);
    expect(res.status).toBe('CO_RULER_PASS');
    expect(STATUS_GUIDE.CO_RULER_PASS).toBeDefined();
    expect(STATUS_GUIDE.SUPPORT).toBeDefined();
  });

  it('Joint-Period Dasha Windows include Jacqueline Kennedy 1953 Marriage (Ve-Me-Sa) & Karolbagh Delhi 1971 Marriage (Ra-Ma-Ra) with coverage metrics', () => {
    const jackie = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'jackie').data;
    const cJ = castChart(jackie, { ayanMode: 'hourly', useSwiss: true });
    const kcJ = analyzeKhullarChart(cJ);
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
    const winsJ = enumerateQualifyingWindows(cJ, kcJ, marEv, '1953-01-01', '1954-01-01');
    const hit1953 = winsJ.find((w) => w.startStr <= '1953-09-12' && w.endStr >= '1953-09-12');
    expect(hit1953).toBeDefined();
    expect(hit1953.md).toBe('Ve');
    expect(hit1953.ad).toBe('Me');
    expect(hit1953.pd).toBe('Sa');
    expect(hit1953.coveragePct).toBeGreaterThanOrEqual(67);

    const delhi = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'delhi_native').data;
    const cD = castChart(delhi, { ayanMode: 'hourly', useSwiss: true });
    const kcD = analyzeKhullarChart(cD);
    const winsD = enumerateQualifyingWindows(cD, kcD, marEv, '1971-01-01', '1972-01-01');
    const hit1971 = winsD.find((w) => w.startStr <= '1971-05-23' && w.endStr >= '1971-05-23');
    expect(hit1971).toBeDefined();
    expect(hit1971.md).toBe('Ra');
    expect(hit1971.ad).toBe('Ma');
  });

  it('Book-Faithful Luminary Transit Locks & 3-Tier Stage 5 Scan confirm Jackie 1953-09-12 & Dishant 2023 Engagement without false-zero blanks', () => {
    const jackie = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'jackie').data;
    const cJ = castChart(jackie, { ayanMode: 'hourly', useSwiss: true });
    const kcJ = analyzeKhullarChart(cJ);
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
    const tr = evaluateTransitDay(cJ, kcJ, jackie, '1953-09-12', '12:00:00', marEv, { ayanMode: 'hourly' });
    expect(tr.moLock).toBe(true);
    expect(tr.suLock).toBe(true);

    const dishant = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'dishant').data;
    const cDi = castChart(dishant, { ayanMode: 'hourly', useSwiss: true });
    const kcDi = analyzeKhullarChart(cDi);
    const engEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_engagement');
    const win = { md: 'Ve', ad: 'Ju', pd: 'Ra', startMs: Date.UTC(2023, 7, 15), endMs: Date.UTC(2023, 9, 15), startStr: '2023-08-15' };
    const sweep = sweepStage5And6(cDi, kcDi, dishant, win, engEv, { ayanMode: 'hourly' });
    expect(sweep.hits.length).toBeGreaterThanOrEqual(1);
  });
});
