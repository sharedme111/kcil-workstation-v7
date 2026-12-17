import { beforeAll, describe, expect, it } from 'vitest';
import {
  BOOK_REFERENCE_CHARTS, DEFAULT_DASHA_YEAR_DAYS, KTAS_DASHA_YEAR_DAYS, PLANET_ORDER, TATTVA_TABLE,
} from '../src/ephemeris/constants.js';
import { castChart } from '../src/ephemeris/cusps.js';
import { computePlacidusCusps, computeSunriseLocalMinutes, initSwissEph } from '../src/ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../src/data/appendixB.js';
import { analyzeKhullarChart, housesOf } from '../src/engine/interlinks.js';
import { evalIdentityStrict, evalPlanetStrict, evaluateNatalPromise } from '../src/engine/promise.js';
import { computeDashaAt } from '../src/engine/dasha.js';
import { castProgressedChart, evaluateProgressedLock } from '../src/engine/progression.js';
import { evalTransitPlanetL11, evaluateNadiConjunctions } from '../src/engine/transit.js';
import { computeTattvaAtBirth, evaluateBtrGates, runMultiEventCalibrationSweep } from '../src/engine/btr.js';
import { castHoraryChart, evaluateSevenStepMatch } from '../src/engine/horaryMatch.js';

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

describe('Phase 1 + Mismatch-Patch Strict Book Rules', () => {
  beforeAll(async () => {
    await initSwissEph();
  });

  it('D1: PS-gated Residential Position (Sub/SSL get Bhava ONLY if PS; fallback to StL Bhava if 0 cusps)', () => {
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
    expect(housesOf(kc, 'Ve', 'star').has(8)).toBe(true);
    expect(housesOf(kc, 'Ve', 'sub').has(8)).toBe(false);
    expect(housesOf(kc, 'Ve', 'sub').has(2)).toBe(true);
  });

  it('D2 & D3 (Fix #1): Separates Adverse End-Result SSL (OBSTRUCTED / D2 Fail) from Commitment Denial (DENIED)', () => {
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
    // Case A (D2): Star Mo -> 7, Sub Ju -> 11 (positive Inv & Com!), SSL Ve -> 4 (adverse end)
    // Natal: OBSTRUCTED (occurs with troubled end, NOT lifelong DENIED); Strict Dasha: FAIL (D2 essential fails)
    const c = makeSyntheticChart({
      Su: { rl: 'Su', stl: 'Mo', sl: 'Ju', ssl: 'Ve', bhava: 1 },
      Ma: { rl: 'Ma', stl: 'Ve', sl: 'Ve', ssl: 'Ve', bhava: 4 }, // Pure adverse Commitment -> D3 DENIED
      Mo: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo', bhava: 7 },
      Ju: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju', bhava: 11 },
      Ve: { rl: 'Ve', stl: 'Ve', sl: 'Ve', ssl: 'Ve', bhava: 4 },
    }, {
      4: { rl: 'Ve', stl: 'Ve', sl: 'Ve', ssl: 'Ve' },
      7: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      11: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju' },
    });
    const kc = analyzeKhullarChart(c);
    const natalRes = evalIdentityStrict(c, kc, 'Su', marEv);
    expect(natalRes.status).toBe('OBSTRUCTED');
    expect(natalRes.essential).toBe(false);
    const dashaRes = evalIdentityStrict(c, kc, 'Su', marEv, { strictDashaEssential: true });
    expect(dashaRes.status).toBe('FAIL');

    // Case B (D3): Commitment itself hits ONLY adverse cusp 4 with zero 5/7/11 -> DENIED
    const deniedRes = evalIdentityStrict(c, kc, 'Ma', marEv);
    expect(deniedRes.status).toBe('DENIED');
    expect(deniedRes.notes.some((n) => n.includes('D3 Linkage Denial'))).toBe(true);
  });

  it('D4: Full L13 Relationship Depth includes SSL cross-links', () => {
    const c = makeSyntheticChart({
      Su: { rl: 'Su', stl: 'Ma', sl: 'Ju', ssl: 'Me', bhava: 1 },
      Mo: { rl: 'Mo', stl: 'Ve', sl: 'Sa', ssl: 'Sa', bhava: 2 },
      Me: { rl: 'Me', stl: 'Me', sl: 'Me', ssl: 'Mo', bhava: 3 },
    }, {});
    const kc = analyzeKhullarChart(c);
    expect(kc.areRelated('Su', 'Me')).toBe(true);
    expect(kc.areRelated('Me', 'Mo')).toBe(true);
  });

  it('G1 & D8: Non-merged 3-planet Rahu/Ketu detects CONTRADICTORY_NODE and aligns with rep when opts.alignWithRep set', () => {
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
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
    expect(evalPlanetStrict(c, kc, 'Ra', marEv).status).toBe('CONTRADICTORY_NODE');
    const aligned = evalPlanetStrict(c, kc, 'Ra', marEv, { alignWithRep: 'Mo' });
    expect(aligned.alignedRep).toBe('Mo');
    expect(aligned.pass).toBe(true);
  });

  it('D7: Bracketed cusps are evaluated alongside Primary cusp in evaluateNatalPromise', () => {
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const natal = castChart(dishant, { ayanMode: 'hourly' });
    const kc = analyzeKhullarChart(natal);
    const higherEdu = APPENDIX_B_EVENTS.find((e) => e.id === 'h9_higher_edu');
    const pr = evaluateNatalPromise(natal, kc, higherEdu);
    expect(pr.bracketedEval).toHaveLength(1);
    expect(pr.bracketedEval[0].cusp).toBe(4);
  });

  it('Placidus fallback matches exact KTAS Cusp 2 & Cusp 3 within < 0.2" (no -6.4° nocturnal sign bug)', () => {
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const natalSw = castChart(dishant, { ayanMode: 'hourly', useSwiss: true });
    const pFb = computePlacidusCusps(natalSw.jd, natalSw.geoLat, dishant.lon);
    for (let i = 0; i < 12; i++) {
      const fbSid = ((pFb.cusps[i] - natalSw.ayan) % 360 + 360) % 360;
      const diffArcsec = Math.abs((((fbSid - natalSw.cusps[i].deg + 180) % 360) + 360) % 360 - 180) * 3600;
      expect(diffArcsec).toBeLessThan(0.2);
    }
  });

  it('D5 + G2 + Kalamsa Ch.13 Nadi: Lesson 11 AND-Cascade, Excitation & same-SSL-arc Nadi check', () => {
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const natal = castChart(dishant, { ayanMode: 'hourly' });
    const kc = analyzeKhullarChart(natal);
    const tr = castChart({ ...dishant, dob: '2023-09-17', tob: '12:00:00' }, { ayanMode: 'hourly' });
    const ev = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_engagement');
    const row = evalTransitPlanetL11(natal, kc, tr, 'Ju', ev);
    expect(row.gatePass).toBe(row.rlPass && row.stlPass && row.slPass && row.sslPass);
    expect(typeof row.excitationPass).toBe('boolean');
    const selfHits = evaluateNadiConjunctions(natal, natal);
    expect(selfHits.length).toBeGreaterThanOrEqual(9);
  });

  it('G3: Progressed Chart uses True Placidus RAMC Recast (not linear shift) and evaluates mdProg in lock', () => {
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const natal = castChart(dishant, { ayanMode: 'hourly' });
    const kc = analyzeKhullarChart(natal);
    const prog = castProgressedChart(natal, dishant, '2023-09-17', '12:00:00', 7);
    expect(prog.chart.recastMethod).toBe('True Placidus RAMC Recast');
    const natalSpan12 = ((natal.cusps[1].deg - natal.cusps[0].deg) + 360) % 360;
    const progSpan12 = ((prog.chart.cusps[1].deg - prog.chart.cusps[0].deg) + 360) % 360;
    expect(Math.abs(progSpan12 - natalSpan12)).toBeGreaterThan(0.1);

    const win = { md: 'Ve', ad: 'Ju', pd: 'Ra', startMs: Date.UTC(2023, 8, 1), endMs: Date.UTC(2023, 9, 1) };
    const lock = evaluateProgressedLock(natal, kc, dishant, win, APPENDIX_B_EVENTS.find((e) => e.id === 'h7_engagement'));
    expect(typeof lock.mdProgOk).toBe('boolean');
  });

  it('D10: Dasha year length distinguishes 365.2422d (Book default) vs 365.25d (KTAS)', () => {
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const natal = castChart(dishant, { ayanMode: 'hourly' });
    const targetMs = Date.UTC(2024, 1, 15);
    const dBook = computeDashaAt(natal.utcMs, natal.planets.Mo.deg, targetMs, DEFAULT_DASHA_YEAR_DAYS);
    const dKtas = computeDashaAt(natal.utcMs, natal.planets.Mo.deg, targetMs, KTAS_DASHA_YEAR_DAYS);
    expect(dBook.adRange[0]).not.toBe(dKtas.adRange[0]);
  });

  it('D11: Tattva uses YTH Ch.2 sexes (Earth=M, Air=F, Akash=M) and computes daily sunrise accurately', () => {
    const byKey = Object.fromEntries(TATTVA_TABLE.map((t) => [t.key, t]));
    expect(byKey.Akash.genderBias).toBe('M');
    expect(byKey.Vayu.genderBias).toBe('F');
    expect(byKey.Prithvi.genderBias).toBe('M');
    expect(byKey.Prithvi.durationMin).toBe(6);
    expect(byKey.Jal.durationMin).toBe(12);
    expect(byKey.Agni.durationMin).toBe(18);
    expect(byKey.Vayu.durationMin).toBe(24);
    expect(byKey.Akash.durationMin).toBe(30);

    const sr = computeSunriseLocalMinutes('1999-12-18', 22.81731, 70.8377, 5.5);
    expect(sr).toBeGreaterThan(438);
    expect(sr).toBeLessThan(443);

    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const tat = computeTattvaAtBirth(dishant.tob, dishant);
    expect(tat.sunriseStr.startsWith('07:2')).toBe(true);
    expect(tat.weekdayStart).toBe('Vayu');
  });

  it('D14 + Horary True Placidus: Female matchmaking uses 11th cusp for progeny & Horary recasts true Placidus', () => {
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const jackie = BOOK_REFERENCE_CHARTS[1].data;
    const cA = castChart(dishant, { ayanMode: 'hourly' });
    const cB = castChart(jackie, { ayanMode: 'hourly' });
    const kA = analyzeKhullarChart(cA);
    const kB = analyzeKhullarChart(cB);
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');

    const m = evaluateSevenStepMatch(cA, kA, cB, kB, marEv, { genderA: 'M', genderB: 'F' });
    // v7.6 R-27 Fix: Kalamsa p. 229 & p. 238 judge potency/progeny from 5th cusp on BOTH partners
    expect(m.progenyCuspA).toBe(5);
    expect(m.progenyCuspB).toBe(5);
    expect(Array.isArray(m.overlaps)).toBe(true);

    const hor = castHoraryChart(dishant, new Date('2026-01-01T12:00:00Z'), 'number', 108, marEv);
    expect(hor.hChart.recastMethod).toBe('True Placidus RAMC Recast');
  });

  it('D12 + G4: All 5 Lesson 13 BTR Gates and 5-Clock Multi-Event Sweep', () => {
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const natal = castChart(dishant, { ayanMode: 'hourly' });
    const kc = analyzeKhullarChart(natal);
    const btr = evaluateBtrGates(natal, kc, dishant.gender, dishant.tob);
    expect(btr.score).toBeGreaterThanOrEqual(4);
    expect(btr.g2 && btr.g3 && btr.g5).toBe(true);

    const sweep = runMultiEventCalibrationSweep(dishant, { rangeSec: 30, stepSec: 15 });
    expect(sweep).toHaveLength(5);
    expect(sweep[2].delta).toBe(0);
    expect(sweep[2].btrScore).toBe(btr.score);
  });
});
