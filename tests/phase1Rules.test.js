import { beforeAll, describe, expect, it } from 'vitest';
import { BOOK_REFERENCE_CHARTS, DEFAULT_DASHA_YEAR_DAYS, KTAS_DASHA_YEAR_DAYS, PLANET_ORDER } from '../src/ephemeris/constants.js';
import { castChart } from '../src/ephemeris/cusps.js';
import { initSwissEph } from '../src/ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../src/data/appendixB.js';
import { analyzeKhullarChart, housesOf } from '../src/engine/interlinks.js';
import { evalIdentityStrict, evalPlanetStrict } from '../src/engine/promise.js';
import { computeDashaAt } from '../src/engine/dasha.js';
import { castProgressedChart } from '../src/engine/progression.js';
import { evalTransitPlanetL11 } from '../src/engine/transit.js';
import { evaluateBtrGates, runMultiEventCalibrationSweep } from '../src/engine/btr.js';

function makeSyntheticChart(planetSpec, cuspSpec) {
  const planets = {};
  PLANET_ORDER.forEach((p, idx) => {
    const spec = planetSpec[p] || { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su', bhava: (idx % 12) + 1, deg: idx * 30 + 5 };
    planets[p] = { name: p, signIdx: 0, ...spec };
  });
  const cusps = Array.from({ length: 12 }, (_, i) => {
    const spec = cuspSpec[i + 1] || { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su', deg: i * 30 };
    return { cusp: i + 1, signIdx: i, ...spec };
  });
  return { engine: 'Synthetic', badhakaHouse: 11, utcMs: Date.UTC(2000, 0, 1), cusps, planets };
}

describe('Phase 1 Strict Book Rules (D1, D2, D3, D4, G1, D5+G2, G3, D9, D10, D12+G4)', () => {
  beforeAll(async () => {
    await initSwissEph();
  });

  it('D1: PS-gated Residential Position (Sub/SSL get Bhava ONLY if PS; fallback to StL Bhava if 0 cusps)', () => {
    // Make Ve have NO PS (another planet Ju is in Ve star, Ve is in Su star, Su not in Ve star) and Ve in 0 cusps, Bhava 8; Ve's star Su is in Bhava 2
    const c = makeSyntheticChart({
      Su: { rl: 'Su', stl: 'Mo', sl: 'Mo', ssl: 'Mo', bhava: 2 },
      Mo: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo', bhava: 1 },
      Ma: { rl: 'Ma', stl: 'Mo', sl: 'Mo', ssl: 'Mo', bhava: 3 },
      Me: { rl: 'Me', stl: 'Mo', sl: 'Mo', ssl: 'Mo', bhava: 4 },
      Ju: { rl: 'Ju', stl: 'Ve', sl: 'Mo', ssl: 'Mo', bhava: 5 },
      Ve: { rl: 'Ve', stl: 'Su', sl: 'Mo', ssl: 'Mo', bhava: 8 },
      Sa: { rl: 'Sa', stl: 'Mo', sl: 'Mo', ssl: 'Mo', bhava: 6 },
      Ra: { rl: 'Ra', stl: 'Mo', sl: 'Mo', ssl: 'Mo', bhava: 9 },
      Ke: { rl: 'Ke', stl: 'Mo', sl: 'Mo', ssl: 'Mo', bhava: 10 },
    }, {
      1: { rl: 'Su', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      2: { rl: 'Su', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      3: { rl: 'Su', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      4: { rl: 'Su', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      5: { rl: 'Su', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      6: { rl: 'Su', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      7: { rl: 'Su', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      8: { rl: 'Su', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      9: { rl: 'Su', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      10: { rl: 'Su', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      11: { rl: 'Su', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      12: { rl: 'Su', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
    });
    const kc = analyzeKhullarChart(c);
    expect(kc.analysis.Ve.hasPS).toBe(false);
    // At Star level, Ve gives its occupied Bhava 8
    expect(housesOf(kc, 'Ve', 'star').has(8)).toBe(true);
    // At Sub level, Ve lacks PS and appears in 0 cusps -> does NOT give Bhava 8, falls back to Star Lord Su's Bhava 2
    expect(housesOf(kc, 'Ve', 'sub').has(8)).toBe(false);
    expect(housesOf(kc, 'Ve', 'sub').has(2)).toBe(true);
  });

  it('D2 & D3: Essential SSL condition and Linkage-Based Denial', () => {
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage'); // Primary 7, Sup [5,11], Neg [4,6,10,12]
    // Planet Su: Star Mo -> 7, Sub Ju -> 11, SSL Ve -> only 4 (pure negative) => DENIED by D3 & fails D2 Essential SSL
    const c = makeSyntheticChart({
      Su: { rl: 'Su', stl: 'Mo', sl: 'Ju', ssl: 'Ve', bhava: 1 },
      Mo: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo', bhava: 7 },
      Ju: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju', bhava: 11 },
      Ve: { rl: 'Ve', stl: 'Ve', sl: 'Ve', ssl: 'Ve', bhava: 4 },
    }, {
      4: { rl: 'Ve', stl: 'Ve', sl: 'Ve', ssl: 'Ve' },
      7: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      11: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju' },
    });
    const kc = analyzeKhullarChart(c);
    const res = evalIdentityStrict(c, kc, 'Su', marEv);
    expect(res.status).toBe('DENIED');
    expect(res.notes.some((n) => n.includes('D3 Linkage Denial'))).toBe(true);
  });

  it('D4: Full L13 Relationship Depth includes SSL cross-links', () => {
    const c = makeSyntheticChart({
      Su: { rl: 'Su', stl: 'Ma', sl: 'Ju', ssl: 'Me', bhava: 1 },
      Mo: { rl: 'Mo', stl: 'Ve', sl: 'Sa', ssl: 'Sa', bhava: 2 },
      Me: { rl: 'Me', stl: 'Me', sl: 'Me', ssl: 'Mo', bhava: 3 },
    }, {});
    const kc = analyzeKhullarChart(c);
    // Su's SSL is Me, Me's SSL is Mo => Su-Me related via SSL, Me-Mo related via SSL
    expect(kc.areRelated('Su', 'Me')).toBe(true);
    expect(kc.areRelated('Me', 'Mo')).toBe(true);
  });

  it('G1: Non-merged 3-planet Rahu/Ketu detects CONTRADICTORY_NODE when branches split', () => {
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
    // Rahu in Mo sign (promises 7,11,5), Ju star (promises 4,6 denial)
    const c = makeSyntheticChart({
      Ra: { rl: 'Mo', stl: 'Ju', sl: 'Ju', ssl: 'Ju', bhava: 1 },
      Mo: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo', bhava: 7 },
      Ju: { rl: 'Ju', stl: 'Ve', sl: 'Ve', ssl: 'Ve', bhava: 4 },
      Ve: { rl: 'Ve', stl: 'Ve', sl: 'Ve', ssl: 'Ve', bhava: 6 },
    }, {
      5: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      7: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      11: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      4: { rl: 'Ju', stl: 'Ve', sl: 'Ve', ssl: 'Ve' },
      6: { rl: 'Ve', stl: 'Ve', sl: 'Ve', ssl: 'Ve' },
    });
    const kc = analyzeKhullarChart(c);
    const res = evalPlanetStrict(c, kc, 'Ra', marEv);
    expect(res.status).toBe('CONTRADICTORY_NODE');
  });

  it('D5 + G2: Lesson 11 Transit AND-Cascade requires Sign AND Star AND Sub AND SSL', () => {
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const natal = castChart(dishant, { ayanMode: 'hourly' });
    const kc = analyzeKhullarChart(natal);
    const tr = castChart({ ...dishant, dob: '2023-09-17', tob: '12:00:00' }, { ayanMode: 'hourly' });
    const ev = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_engagement');
    const row = evalTransitPlanetL11(natal, kc, tr, 'Ju', ev);
    expect(row.gatePass).toBe(row.rlPass && row.stlPass && row.slPass && row.sslPass);
  });

  it('G3 & D9 & D10: Progressed Chart, Same-Planet Repetition, and 365.2422d vs 365.25d Dasha', () => {
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const natal = castChart(dishant, { ayanMode: 'hourly' });
    const kc = analyzeKhullarChart(natal);
    const targetMs = Date.UTC(2024, 1, 15);
    const dBook = computeDashaAt(natal.utcMs, natal.planets.Mo.deg, targetMs, DEFAULT_DASHA_YEAR_DAYS);
    const dKtas = computeDashaAt(natal.utcMs, natal.planets.Mo.deg, targetMs, KTAS_DASHA_YEAR_DAYS);
    // Ranges differ slightly due to 365.2422 vs 365.25 year length
    expect(dBook.adRange[0]).not.toBe(dKtas.adRange[0]);

    // D9 repetition check
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
    const pNormal = evalPlanetStrict(natal, kc, 'Ju', marEv, { requireAllRelevant: false });
    const pRep = evalPlanetStrict(natal, kc, 'Ju', marEv, { requireAllRelevant: true });
    expect(typeof pNormal.status).toBe('string');
    expect(typeof pRep.status).toBe('string');

    // G3 Progressed Chart
    const prog = castProgressedChart(natal, dishant, '2023-09-17', '12:00:00', 7);
    expect(prog.kc.analysis.Ra.identities.length).toBeGreaterThanOrEqual(1);
  });

  it('D12 + G4: All 5 Lesson 13 BTR Gates and 5-Clock Multi-Event Sweep', () => {
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const natal = castChart(dishant, { ayanMode: 'hourly' });
    const kc = analyzeKhullarChart(natal);
    const btr = evaluateBtrGates(natal, kc, dishant.gender, dishant.tob);
    expect(btr.score).toBe(5);
    expect(btr.g1 && btr.g2 && btr.g3 && btr.g4 && btr.g5).toBe(true);

    const sweep = runMultiEventCalibrationSweep(dishant, { rangeSec: 30, stepSec: 15 });
    expect(sweep).toHaveLength(5); // -30, -15, 0, +15, +30
    expect(sweep[2].delta).toBe(0);
    expect(sweep[2].btrScore).toBe(5);
  });
});
