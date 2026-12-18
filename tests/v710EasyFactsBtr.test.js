import { beforeAll, describe, expect, it } from 'vitest';
import { BOOK_REFERENCE_CHARTS } from '../src/ephemeris/constants.js';
import { castChart } from '../src/ephemeris/cusps.js';
import { initSwissEph, isSwissEphReady } from '../src/ephemeris/swissWasm.js';
import { analyzeKhullarChart } from '../src/engine/interlinks.js';
import {
  computeMoonStarFromDob, evaluateCuspGenderArc, evaluateEasyFactsOnChart,
  evaluateGeneticalConnections, runEasyFactsBtrSweep,
} from '../src/engine/btr.js';

describe('v7.10 Quick Easy-Facts & Sibling BTR Suite', () => {
  beforeAll(async () => {
    await initSwissEph();
  });

  it('computes Moon Star Lord(s) from a relative DOB alone without needing birth time', () => {
    expect(isSwissEphReady()).toBe(true);
    // King Edward VII's father (1819-08-26) -> Moon Star Rahu (B1 L13 p. 137)
    const father = computeMoonStarFromDob('1819-08-26', 'hourly');
    expect(father).not.toBeNull();
    expect(father.possibleStars).toContain('Ra');
    expect(father.moonNak.length).toBeGreaterThan(2);

    // Invalid DOB returns null cleanly
    expect(computeMoonStarFromDob('')).toBeNull();
    expect(computeMoonStarFromDob('not-a-date')).toBeNull();
  });

  it('evaluates Cusp 3 / 11 / 5 SS-Arc Gender Half per Key to Learn L13 p. 133', () => {
    const jackie = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'jackie').data;
    const c = castChart(jackie, { ayanMode: 'hourly', useSwiss: true });
    // Cusp 3 is Sagittarius (Male sign, Arc ~13.66% < 50% -> Male)
    const g3M = evaluateCuspGenderArc(c, 3, 'M');
    const g3F = evaluateCuspGenderArc(c, 3, 'F');
    expect(g3M.pass).toBe(!g3F.pass);
    expect(g3M.cusp).toBe(3);

    // Cusp 5 is Pisces (Female sign, Arc ~10.43% < 50% -> Female -> 1st child Caroline!)
    const g5F = evaluateCuspGenderArc(c, 5, 'F');
    expect(g5F.pass).toBe(true);
  });

  it('supports dual-star boundary-day arrays in evaluateGeneticalConnections()', () => {
    const jackie = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'jackie').data;
    const c = castChart(jackie, { ayanMode: 'hourly', useSwiss: true });
    const kc = analyzeKhullarChart(c);
    // Jackie 1st Husband = Ve, 1st Child = Mo (pass dual-star array simulating boundary day)
    const res = evaluateGeneticalConnections(c, kc, {
      spouse: ['Su', 'Ve'],
      child1: ['Mo'],
    });
    expect(res.totalCount).toBe(2);
    expect(res.allPass).toBe(true);
  });

  it('runs Easy-Facts & Sibling BTR sweep (±5m) cleanly and ranks best-fit candidates', () => {
    const jackie = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'jackie').data;
    const c = castChart(jackie, { ayanMode: 'hourly', useSwiss: true });
    const kc = analyzeKhullarChart(c);

    const easyFacts = {
      youngerStatus: 'has',
      youngerGender: 'F',
      elderStatus: 'none',
      married: 'yes',
      hasChild: 'yes',
      firstChildGender: 'F',
      relativeStars: { spouse: 'Ve', child1: 'Mo' },
    };
    const singleEval = evaluateEasyFactsOnChart(c, kc, easyFacts);
    expect(singleEval.totalCount).toBe(8);
    expect(singleEval.genPassed).toBe(2);

    const rows = runEasyFactsBtrSweep(jackie, easyFacts, { rangeMin: 5, stepSec: 60 });
    expect(rows.length).toBe(11);
    expect(rows[0].isBestFit).toBe(true);
    expect(rows[0].composite).toBeGreaterThanOrEqual(rows[rows.length - 1].composite);
  });
});
