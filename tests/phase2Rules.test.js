import { beforeAll, describe, expect, it } from 'vitest';
import { BOOK_REFERENCE_CHARTS, PLANET_ORDER } from '../src/ephemeris/constants.js';
import { castChart } from '../src/ephemeris/cusps.js';
import { initSwissEph } from '../src/ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../src/data/appendixB.js';
import {
  CAUSE_OF_DEATH_BY_PLANET, DISEASE_MODIFIER_BY_PLANET,
  PLACE_OF_DEATH_BY_HOUSE, SERVICE_MATTER_SPECS,
} from '../src/data/domainTables.js';
import { analyzeKhullarChart } from '../src/engine/interlinks.js';
import {
  buildGoldenRule6Matrix, evaluateDiseaseDiagnostics, evaluateLongevityAndDeath,
  evaluateRaidRuleD15, evaluateServiceMatters, houseDistance, relativeHouseFrom,
} from '../src/engine/domains.js';
import { computeLiveRulingPlanets } from '../src/engine/btr.js';
import { evaluateZeroLongevity } from '../src/engine/transit.js';
import { computeDashaAt } from '../src/engine/dasha.js';

function makeSyntheticChart(planetSpec, cuspSpec, badhakaHouse = 11) {
  const planets = {};
  PLANET_ORDER.forEach((p, idx) => {
    const spec = planetSpec[p] || { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su', bhava: (idx % 12) + 1, deg: idx * 30 + 5, isRetrograde: false };
    planets[p] = { name: p, signIdx: 0, isRetrograde: false, ...spec };
  });
  const cusps = Array.from({ length: 12 }, (_, i) => {
    const spec = cuspSpec[i + 1] || { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su', deg: i * 30 };
    return { cusp: i + 1, signIdx: i, ...spec };
  });
  return { engine: 'Synthetic', badhakaHouse, utcMs: Date.UTC(2000, 0, 1), cusps, planets };
}

describe('Phase 2 Strict Book Coverage (115 App.B Queries, Rule 6 Matrix, Death/Disease/Service, D13, D15, 3-Gate Zero-Longevity)', () => {
  beforeAll(async () => {
    await initSwissEph();
  });

  it('expands Appendix B catalog to 115 unique queries with D6 fixes verified', () => {
    expect(APPENDIX_B_EVENTS.length).toBe(115);
    const ids = new Set(APPENDIX_B_EVENTS.map((e) => e.id));
    expect(ids.size).toBe(115);

    const svcBiz = APPENDIX_B_EVENTS.find((e) => e.id === 'h10_service_biz');
    expect(svcBiz.primary).toBe(10);
    expect(svcBiz.supporting).toEqual([6, 7]);

    const divorce = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_divorce');
    expect(divorce.supporting).toEqual([4, 6, 10, 12]);

    // Verify new Phase 2 queries exist
    for (const reqId of [
      'h1_imprisonment', 'h1_absconding', 'h1_name_fame', 'h2_invest_gain',
      'h3_export_biz', 'h5_research', 'h6_suspension', 'h6_reinstatement',
      'h6_disease_unknown', 'h8_criminality', 'h9_politics', 'h10_retire_voluntary',
    ]) {
      expect(ids.has(reqId)).toBe(true);
    }
  });

  it('Golden Rule 6 Dynamic 12×12 Matrix computes relative 1/3/5/9/11 vs 4/7/8/12 accurately', () => {
    expect(relativeHouseFrom(7, 1)).toBe(7);
    expect(relativeHouseFrom(7, 5)).toBe(11); // 5th from 7th = 11th (Favourable)
    expect(relativeHouseFrom(7, 12)).toBe(6); // 12th from 7th = 6th (Unfavourable)
    expect(houseDistance(7, 6)).toBe(12);

    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const chart = castChart(dishant, { ayanMode: 'hourly' });
    const kc = analyzeKhullarChart(chart);
    const matrix = buildGoldenRule6Matrix(chart, kc);
    expect(matrix).toHaveLength(12);
    expect(matrix[6].favHouses).toEqual([7, 9, 11, 3, 5]);
    expect(matrix[6].advHouses).toEqual([10, 1, 2, 6]);
    expect(matrix[6].cells).toHaveLength(12);
  });

  it('Kalamsa Ch. 3 & 6: 3-Tier Longevity Classifier, Infant Mortality & Cause/Place of Death Tables', () => {
    expect(Object.keys(CAUSE_OF_DEATH_BY_PLANET)).toHaveLength(9);
    expect(Object.keys(PLACE_OF_DEATH_BY_HOUSE)).toHaveLength(12);

    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const chart = castChart(dishant, { ayanMode: 'hourly' });
    const kc = analyzeKhullarChart(chart);
    const lon = evaluateLongevityAndDeath(chart, kc);
    expect(['LONG (70+ yrs)', 'LONG-MEDIUM (60–75+ yrs)', 'MEDIUM (36–70 yrs)', 'SHORT (<36 yrs)']).toContain(lon.tier);
    expect(lon.causeModes.length).toBeGreaterThanOrEqual(1);
    expect(lon.placeHints.length).toBeGreaterThanOrEqual(1);
    expect(typeof lon.infantMortalityRisk).toBe('boolean');
  });

  it('Kalamsa Ch. 9: Disease Modifiers detect Blood Disease (5/11→6,8) & Cancer (Asc→6+8+12 + Ra/Ju)', () => {
    expect(DISEASE_MODIFIER_BY_PLANET.Sa.tag).toBe('CHRONIC');
    expect(DISEASE_MODIFIER_BY_PLANET.Ma.tag).toBe('ACUTE / SURGERY');
    expect(DISEASE_MODIFIER_BY_PLANET.Me.tag).toBe('COMPLICATED');
    expect(DISEASE_MODIFIER_BY_PLANET.Ra.tag).toBe('UNDIAGNOSED');

    // Synthetic chart triggering both Blood Disease (5th SSL Ve -> 6 & 8) and Cancer (Asc SSL Ra -> 6, 8, 12)
    const c = makeSyntheticChart({
      Ra: { rl: 'Ju', stl: 'Sa', sl: 'Ma', ssl: 'Me', bhava: 1 },
      Ju: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju', bhava: 8 },
      Sa: { rl: 'Sa', stl: 'Sa', sl: 'Sa', ssl: 'Sa', bhava: 6 },
      Ma: { rl: 'Ma', stl: 'Ma', sl: 'Ma', ssl: 'Ma', bhava: 8 },
      Me: { rl: 'Me', stl: 'Me', sl: 'Me', ssl: 'Me', bhava: 12 },
      Ve: { rl: 'Ve', stl: 'Sa', sl: 'Ma', ssl: 'Ma', bhava: 6 },
    }, {
      1: { rl: 'Ra', stl: 'Ra', sl: 'Ra', ssl: 'Ra' },
      5: { rl: 'Ve', stl: 'Ve', sl: 'Ve', ssl: 'Ve' },
      6: { rl: 'Sa', stl: 'Sa', sl: 'Sa', ssl: 'Sa' },
      8: { rl: 'Ma', stl: 'Ma', sl: 'Ma', ssl: 'Ma' },
      12: { rl: 'Me', stl: 'Me', sl: 'Me', ssl: 'Me' },
    });
    const kc = analyzeKhullarChart(c);
    const diag = evaluateDiseaseDiagnostics(c, kc);
    expect(diag.bloodDiseaseFlag).toBe(true);
    expect(diag.cancerFlag).toBe(true);
  });

  it('Kalamsa Ch. 11: Service-Matter Engine evaluates all 9 scenarios', () => {
    expect(SERVICE_MATTER_SPECS).toHaveLength(9);
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const chart = castChart(dishant, { ayanMode: 'hourly' });
    const kc = analyzeKhullarChart(chart);
    const rows = evaluateServiceMatters(chart, kc);
    expect(rows).toHaveLength(9);
    rows.forEach((r) => {
      expect(typeof r.status).toBe('string');
      expect(typeof r.cuspSSL).toBe('string');
    });
  });

  it('D15: Raid Rule checks Asc-SSL & 12th-SSL (star→12, sub→8) + 10th-SSL (star→12) — NOT 7th cusp', () => {
    const c = makeSyntheticChart({
      Su: { rl: 'Su', stl: 'Ma', sl: 'Sa', ssl: 'Sa', bhava: 1 },
      Ma: { rl: 'Ma', stl: 'Ma', sl: 'Ma', ssl: 'Ma', bhava: 12 },
      Sa: { rl: 'Sa', stl: 'Sa', sl: 'Sa', ssl: 'Sa', bhava: 8 },
      Ju: { rl: 'Ju', stl: 'Ma', sl: 'Ju', ssl: 'Ju', bhava: 10 },
    }, {
      1: { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su' },
      10: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju' },
      12: { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su' },
      8: { rl: 'Sa', stl: 'Sa', sl: 'Sa', ssl: 'Sa' },
    });
    const kc = analyzeKhullarChart(c);
    const raid = evaluateRaidRuleD15(c, kc);
    expect(raid.ascCheck.hit).toBe(true);
    expect(raid.c12Check.hit).toBe(true);
    expect(raid.c10Star12).toBe(true);
    expect(raid.verdict).toBe('DENIED'); // High raid risk alert
  });

  it('D13: Live Ruling Planets compute SSSS->RL ranking, Indirect RP qualification & Retrograde cautions', () => {
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const rp = computeLiveRulingPlanets(dishant, new Date('2026-12-17T12:00:00Z'), 'hourly');
    expect(rp.rankedRPs.length).toBeGreaterThanOrEqual(3);
    expect(Array.isArray(rp.indirectQualified)).toBe(true);
    expect(Array.isArray(rp.retrogradeDirectRPs)).toBe(true);
    expect(rp.qualifiedAllRPs.length).toBeGreaterThanOrEqual(rp.rankedRPs.length);
  });

  it('App.A Full 3-Gate Zero-Longevity evaluates Moon Star, Event Ascendant & Active Period Lords', () => {
    const senna = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'senna').data;
    const natal = castChart(senna, { ayanMode: 'hourly' });
    const kc = analyzeKhullarChart(natal);
    const tr = castChart({ ...senna, dob: '1994-05-01', tob: '14:17:00' }, { ayanMode: 'hourly' });
    const da = computeDashaAt(natal.utcMs, natal.planets.Mo.deg, tr.utcMs);
    const zl = evaluateZeroLongevity(natal, kc, tr, da);
    expect(typeof zl.moonMatch).toBe('boolean');
    expect(typeof zl.ascMatch).toBe('boolean');
    expect(typeof zl.periodLordsMatch).toBe('boolean');
    expect(zl.periodLordsChecked).toHaveLength(3);
  });
});
