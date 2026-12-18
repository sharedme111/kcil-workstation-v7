import { beforeAll, describe, expect, it } from 'vitest';
import {
  BOOK_REFERENCE_CHARTS, PLANET_ORDER, TATTVA_TABLE, toDMS, toSignDMS,
} from '../src/ephemeris/constants.js';
import { castChart } from '../src/ephemeris/cusps.js';
import { computePlacidusFromRAMC, initSwissEph } from '../src/ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../src/data/appendixB.js';
import { BODY_PART_BY_HOUSE, PLACE_OF_DEATH_BY_HOUSE, SERVICE_MATTER_SPECS } from '../src/data/domainTables.js';
import { analyzeKhullarChart } from '../src/engine/interlinks.js';
import { evalIdentityStrict, evalPlanetStrict, evaluateNatalPromise } from '../src/engine/promise.js';
import { evaluateMarkeshCriteria } from '../src/engine/dasha.js';
import { evalTransitPlanetL11, evaluateNadiConjunctions, evaluateZeroLongevity } from '../src/engine/transit.js';
import {
  buildGoldenRule6Matrix, evaluateDiseaseDiagnostics, evaluateLongevityAndDeath, evaluateRaidRuleD15,
} from '../src/engine/domains.js';
import {
  computeLiveRulingPlanets, computeTattvaAtBirth, evaluateGenderGate, evaluateGeneticalConnections,
} from '../src/engine/btr.js';
import { compareTwins, evaluateHoraryChildGender, evaluateSevenStepMatch } from '../src/engine/horaryMatch.js';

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

describe('v7.6 Full 3-Book Audit Fixes (R-01 through R-41 & AI-01 through AI-10)', () => {
  beforeAll(async () => {
    await initSwissEph();
  });

  it('R-01 & AI-06: Polich-Page Topocentric Polar Fallback above 66°33′39″ & clean toDMS/toSignDMS carry', () => {
    const polar = computePlacidusFromRAMC(120, 69.0, 23.4376);
    expect(polar.abovePolar).toBe(true);
    expect(polar.houseSystem).toContain('Topocentric');
    expect(polar.cusps).toHaveLength(12);
    expect(toDMS(12 + 59 / 60 + 59.8 / 3600)).toBe('13°00′00″');
    expect(toSignDMS(29 + 59 / 60 + 59.8 / 3600)).toBe('Tau 00°00′00″');
  });

  it('R-08 C5-Forward PS: Me in Ke star (Ke reps Ju) & Ju in Me star grants Me PS (Key to Learn Fig 6.1 p. 211)', () => {
    const c = makeSyntheticChart({
      Me: { rl: 'Ju', stl: 'Ke', sl: 'Sa', ssl: 'Ju', bhava: 5 },
      Ju: { rl: 'Ju', stl: 'Me', sl: 'Ke', ssl: 'Su', bhava: 8 },
      Ke: { rl: 'Ju', stl: 'Ve', sl: 'Ma', ssl: 'Ve', bhava: 5 },
    }, {});
    const kc = analyzeKhullarChart(c);
    expect(kc.analysis.Me.hasPS).toBe(true);
    expect(kc.analysis.Me.psReasons.some((r) => r.includes('C5'))).toBe(true);
  });

  it('R-11 & R-12: Ra/Ke Bhava Placement Proxy & node-expanded analysis[p].inv/com/end', () => {
    const c = makeSyntheticChart({
      Me: { rl: 'Sa', stl: 'Ra', sl: 'Ju', ssl: 'Ra', bhava: 3 },
      Ra: { rl: 'Me', stl: 'Su', sl: 'Ve', ssl: 'Ra', bhava: 10 },
      Ke: { rl: 'Ju', stl: 'Sa', sl: 'Ve', ssl: 'Ma', bhava: 7 },
      Su: { rl: 'Ju', stl: 'Sa', sl: 'Ke', ssl: 'Ra', bhava: 4 },
      Sa: { rl: 'Ma', stl: 'Ve', sl: 'Ra', ssl: 'Me', bhava: 6 },
    }, {
      7: { rl: 'Ve', stl: 'Su', sl: 'Ju', ssl: 'Mo' },
      12: { rl: 'Ve', stl: 'Ke', sl: 'Ke', ssl: 'Ke' },
    });
    const kc = analyzeKhullarChart(c);
    // R-12: Ke (repping Ju & Sa) in Bhava 7 puts Sa in Bhava 7, without copying Ke's Cusp 12
    expect(kc.bhavaOcc.Sa.has(7)).toBe(true);
    expect(kc.cuspAppears.Sa.has(12)).toBe(false);
    // R-11: Me in Ra star expands Ra -> Su, so kc.analysis.Me.inv includes Sun's Cusp 7!
    expect(kc.analysis.Me.inv).toContain(7);
  });

  it('R-16 Strict Bunching: PS planet in own Sub (Mars in Sun Star, Mars Sub) keeps Mars Sub intact', () => {
    const c = makeSyntheticChart({
      Ma: { rl: 'Ju', stl: 'Su', sl: 'Ma', ssl: 'Me', bhava: 2 },
      Su: { rl: 'Ju', stl: 'Sa', sl: 'Ke', ssl: 'Ra', bhava: 4 },
      Me: { rl: 'Sa', stl: 'Ra', sl: 'Ju', ssl: 'Ra', bhava: 3 },
    }, {});
    const kc = analyzeKhullarChart(c);
    expect(kc.analysis.Ma.hasPS).toBe(true);
    expect(kc.analysis.Ma.isBunched).toBe(false);
    expect(kc.analysis.Ma.effectiveSub).toBe('Ma');
  });

  it('R-13 & R-14: Node-as-Node Precedence (WEAK_PROMISE) on Cusp SSL & Relative Favourable Sub (1/3/5/9/11)', () => {
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
    // R-13: Ketu itself promises 7->11 (DIRECT), while its RL Ve denies (4) -> WEAK_PROMISE (pass: true)
    const c1 = makeSyntheticChart({
      Ke: { rl: 'Ve', stl: 'Mo', sl: 'Ju', ssl: 'Ju', bhava: 4 },
      Mo: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo', bhava: 7 },
      Ju: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju', bhava: 11 },
      Ve: { rl: 'Ve', stl: 'Ve', sl: 'Ve', ssl: 'Ve', bhava: 4 },
    }, {
      4: { rl: 'Ve', stl: 'Ve', sl: 'Ve', ssl: 'Ve' },
      7: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Ke' },
      11: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju' },
    });
    const kc1 = analyzeKhullarChart(c1);
    const res1 = evalPlanetStrict(c1, kc1, 'Ke', marEv, { isPrimaryCuspSSL: true });
    expect(res1.status).toBe('WEAK_PROMISE');
    expect(res1.pass).toBe(true);

    // R-14: Planet involving 7 with Sub in 3 & 9 (9th & 3rd from 7 = favourable non-negating) passes DIRECT
    const c2 = makeSyntheticChart({
      Su: { rl: 'Su', stl: 'Mo', sl: 'Me', ssl: 'Mo', bhava: 1 },
      Mo: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo', bhava: 7 },
      Me: { rl: 'Me', stl: 'Me', sl: 'Me', ssl: 'Me', bhava: 9 },
    }, {
      7: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      9: { rl: 'Me', stl: 'Me', sl: 'Me', ssl: 'Me' },
    });
    const kc2 = analyzeKhullarChart(c2);
    expect(evalIdentityStrict(c2, kc2, 'Su', marEv).status).toBe('DIRECT');
  });

  it('R-21 Markesh 4-Criteria: Rejects planet that does not co-rule 1/8/Badhaka or relate to 8th SSL', () => {
    const c = makeSyntheticChart({
      Su: { rl: 'Su', stl: 'Ve', sl: 'Ve', ssl: 'Ve', bhava: 3 },
      Ve: { rl: 'Ve', stl: 'Ve', sl: 'Ve', ssl: 'Ve', bhava: 2 },
      Sa: { rl: 'Sa', stl: 'Sa', sl: 'Sa', ssl: 'Sa', bhava: 8 },
    }, {
      1: { rl: 'Sa', stl: 'Sa', sl: 'Sa', ssl: 'Sa', signIdx: 0 },
      2: { rl: 'Ve', stl: 'Ve', sl: 'Ve', ssl: 'Ve' },
      8: { rl: 'Sa', stl: 'Sa', sl: 'Sa', ssl: 'Sa' },
      11: { rl: 'Sa', stl: 'Sa', sl: 'Sa', ssl: 'Sa' },
    }, 11);
    const kc = analyzeKhullarChart(c);
    const mk = evaluateMarkeshCriteria(c, kc, 'Su');
    expect(mk.isCoRulerOrOccupant).toBe(false);
    expect(mk.qualified).toBe(false);
  });

  it('R-25 Exact Kalamsa pp. 265-266 Horary Child Gender (5th & 11th SSL² + SS Arcs under Case a/b)', () => {
    // All planets in Male signs (signIdx=0), H5 & H11 in Male signs with SS Arc > 50% (Female halves) -> Male NOT promised
    const c = makeSyntheticChart({}, {
      5: { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su', signIdx: 0, ssArcPct: 75 },
      11: { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su', signIdx: 0, ssArcPct: 75 },
    });
    const res = evaluateHoraryChildGender(c, 'M');
    expect(res.caseType).toContain('Case (a-i)');
    expect(res.malePromised).toBe(false);
  });

  it('R-28 & R-41 Exact Transfer Tables A/B/C, Raid Row 2 (1->12), & Corrected Appendix B Primary Cusps', () => {
    expect(SERVICE_MATTER_SPECS.find((s) => s.id === 'svc_transfer_a').name).toContain('Promotion');
    expect(SERVICE_MATTER_SPECS.find((s) => s.id === 'svc_transfer_b').name).toContain('Routine');
    expect(SERVICE_MATTER_SPECS.find((s) => s.id === 'svc_transfer_c').name).toContain('Punishment');
    expect(APPENDIX_B_EVENTS.find((e) => e.id === 'h12_loan_repay').primary).toBe(12);
    expect(APPENDIX_B_EVENTS.find((e) => e.id === 'h4_mother_health').supporting).toEqual([9, 11, 3]);
    expect(APPENDIX_B_EVENTS.find((e) => e.id === 'h10_suspension').primary).toBe(10);
    expect(APPENDIX_B_EVENTS.find((e) => e.id === 'h6_secret_partner').primary).toBe(6);
    expect(BODY_PART_BY_HOUSE[7]).toContain('Uterus');
    expect(PLACE_OF_DEATH_BY_HOUSE[5]).toContain('ceremony');

    // Raid Row 2 (YTH p. 143): Asc SSL Star -> 1, Sub -> 12 + 10th SSL Star -> 12 -> HIGH_RISK
    const cRaid = makeSyntheticChart({
      Su: { rl: 'Su', stl: 'Su', sl: 'Me', ssl: 'Me', bhava: 1 },
      Me: { rl: 'Me', stl: 'Me', sl: 'Me', ssl: 'Me', bhava: 12 },
      Ju: { rl: 'Ju', stl: 'Me', sl: 'Ju', ssl: 'Ju', bhava: 10 },
    }, {
      1: { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su' },
      10: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju' },
      12: { rl: 'Me', stl: 'Me', sl: 'Me', ssl: 'Su' },
    });
    const kcRaid = analyzeKhullarChart(cRaid);
    const r = evaluateRaidRuleD15(cRaid, kcRaid);
    expect(r.ascCheck.row2).toBe(true);
    expect(r.verdict).toBe('HIGH_RISK');
  });

  it('R-35 Exact Tattva Table (YTH Ch. 2 p. 22) + Antara-Tattva & Derived Time', () => {
    expect(TATTVA_TABLE.map((t) => [t.key, t.durationMin, t.genderBias])).toEqual([
      ['Prithvi', 6, 'M'], ['Jal', 12, 'F'], ['Agni', 18, 'M'], ['Vayu', 24, 'F'], ['Akash', 30, 'M'],
    ]);
    const t = computeTattvaAtBirth('20:50:00', { dob: '1972-09-07', lat: 31.3167, lon: 75.5833, tzName: 'Asia/Kolkata', tzOverride: '5.5' });
    expect(t.key).toBe('Vayu');
    expect(t.genderBias).toBe('F');
    expect(t.antaraTattva).toBeDefined();
    expect(t.derivedTimeStr).toMatch(/^\d{2}:\d{2}:\d{2}$/);
  });

  it('R-37, R-39, R-40: Separate 6-Level RP(Asc)/RP(Moon), All-Male Gender Exception, Genetical Connections & 4-Condition Twins', () => {
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const rp = computeLiveRulingPlanets(dishant, new Date('2026-12-17T12:00:00Z'), 'hourly');
    expect(rp.rpAscSeries).toHaveLength(6);
    expect(rp.rpMoonSeries).toHaveLength(6);
    // v7.9 BUG-06 Fix: Unverified ampmBand removed (not in B1–B3); verify 2nd-School RP(Asc)/RP(Moon) & Day Lord note
    expect(rp.ampmBand).toBeNull();
    expect(rp.dayLordNote).toContain('excluded');

    // R-39 Exception (Key to Learn Fig CS6 p. 189): Male born in Female Asc Sign (Virgo, signIdx=5) with SS Arc 3.23% (1st half),
    // yet all planets sit in Male signs -> exceptionApplied === true -> pass === true!
    const cMaleEx = makeSyntheticChart({}, {
      1: { rl: 'Me', stl: 'Mo', sl: 'Ju', ssl: 'Ra', signIdx: 5, ssArcPct: 3.23 },
    });
    const kcMaleEx = analyzeKhullarChart(cMaleEx);
    const gEx = evaluateGenderGate(cMaleEx, kcMaleEx, 'M');
    expect(gEx.arcHalfOk).toBe(false);
    expect(gEx.exceptionApplied).toBe(true);
    expect(gEx.pass).toBe(true);

    // R-40 Genetical Connections & Twins
    const natal = castChart(dishant, { ayanMode: 'hourly' });
    const kc = analyzeKhullarChart(natal);
    const gen = evaluateGeneticalConnections(natal, kc, { father: natal.cusps[8].ssl, mother: natal.cusps[3].ssl });
    expect(gen.allPass).toBe(true);

    const tw = compareTwins(natal, natal, kc, kc, 'M', 'M');
    expect(typeof tw.elderAscLinks3).toBe('boolean');
    expect(typeof tw.elder3LinksMoon).toBe('boolean');
    expect(typeof tw.younger11Links1).toBe('boolean');
    expect(typeof tw.younger11LinksMoon).toBe('boolean');
  });

  it('AI-01, AI-09, R-19, R-22, R-33: Book Presets Corrected, Ascendant Exempt from Rule 6, 3-Cusp Longevity & 4-Gate Zero Longevity', () => {
    const twin2 = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'madurai_twin2').data;
    expect(twin2.dob).toBe('1978-04-30');
    expect(twin2.tob).toBe('11:02:07');

    const jackie = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'jackie').data;
    expect(jackie.tob).toBe('14:28:02');

    const natal = castChart(jackie, { ayanMode: 'hourly' });
    const kc = analyzeKhullarChart(natal);
    const m = buildGoldenRule6Matrix(natal, kc);
    expect(m[0].verdict).toBe('ASCENDANT');

    const lon = evaluateLongevityAndDeath(natal, kc);
    expect(lon.c3SSL).toBeDefined();
    expect(['LONG (>66 yrs)', 'MEDIUM (33–66 yrs)', 'SHORT (≤33 yrs)']).toContain(lon.tier);

    const zl = evaluateZeroLongevity(natal, kc, natal);
    expect(typeof zl.death8thMatch).toBe('boolean');
    expect(typeof zl.deathChartMoonCoRulersMatch).toBe('boolean');

    const nadi = evaluateNadiConjunctions(natal, natal);
    expect(nadi.some((h) => h.type === 'transit-natal')).toBe(true);
  });
});
