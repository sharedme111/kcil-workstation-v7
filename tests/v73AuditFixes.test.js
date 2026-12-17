import { beforeAll, describe, expect, it } from 'vitest';
import { BOOK_REFERENCE_CHARTS, CITY_PRESETS, PLANET_ORDER } from '../src/ephemeris/constants.js';
import { castChart } from '../src/ephemeris/cusps.js';
import { formatDateInTimezone, initSwissEph } from '../src/ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../src/data/appendixB.js';
import { analyzeKhullarChart } from '../src/engine/interlinks.js';
import {
  computeActiveRightNowThemes, evalIdentityStrict, evalPlanetStrict, evaluateNatalPromise,
} from '../src/engine/promise.js';
import { computeDashaAt } from '../src/engine/dasha.js';
import { computeLiveRulingPlanets, computeVedicDayLord, runMultiEventCalibrationSweep } from '../src/engine/btr.js';
import { castHoraryChart, evaluateHoraryChildGender, evaluateSevenStepMatch } from '../src/engine/horaryMatch.js';
import { sweepStage5And6 } from '../src/engine/transit.js';
import { evaluateDiseaseDiagnostics } from '../src/engine/domains.js';

function makeSyntheticChart(planetSpec, cuspSpec, badhakaHouse = 11) {
  const planets = {};
  PLANET_ORDER.forEach((p, idx) => {
    const spec = planetSpec[p] || { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su', bhava: (idx % 12) + 1, deg: idx * 30 + 5, signIdx: 0 };
    planets[p] = { name: p, signIdx: 0, ...spec };
  });
  const cusps = Array.from({ length: 12 }, (_, i) => {
    const spec = cuspSpec[i + 1] || { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su', deg: i * 30 };
    return { cusp: i + 1, signIdx: i, ...spec };
  });
  return { engine: 'Synthetic', badhakaHouse, utcMs: Date.UTC(2000, 0, 1), cusps, planets };
}

describe('v7.3 Book-Verified Audit Fixes (Fixes #1–#9) & Scientific Safeguards (#1–#3)', () => {
  beforeAll(async () => {
    await initSwissEph();
  });

  it('Fix #2 (Kalamsa Ch. 10): Dual-cusp natal denial requires BOTH Asc-SSL & Primary-SSL to negate (or Primary denied + Asc fails)', () => {
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
    // Asc SSL = Mo (promises 7,5,11 DIRECT), Primary 7th SSL = Ve (commits strictly to Sa in H4 -> DENIED)
    // Because Asc passes while 7th denies -> OBSTRUCTED (severe delay/friction), NOT outright DENIED!
    const c = makeSyntheticChart({
      Mo: { rl: 'Mo', stl: 'Mo', sl: 'Ju', ssl: 'Ju', bhava: 7 },
      Ju: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju', bhava: 11 },
      Ve: { rl: 'Ve', stl: 'Ve', sl: 'Sa', ssl: 'Sa', bhava: 4 },
      Sa: { rl: 'Sa', stl: 'Sa', sl: 'Sa', ssl: 'Sa', bhava: 4 },
    }, {
      1: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      4: { rl: 'Sa', stl: 'Sa', sl: 'Sa', ssl: 'Sa' },
      7: { rl: 'Ve', stl: 'Mo', sl: 'Mo', ssl: 'Ve' },
      11: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju' },
    });
    const kc = analyzeKhullarChart(c);
    const pr = evaluateNatalPromise(c, kc, marEv);
    expect(pr.ascEval.pass).toBe(true);
    expect(pr.priEval.denied).toBe(true);
    expect(pr.overall).toBe('OBSTRUCTED');
  });

  it('Fix #3 (KT Lesson 9): Node as Primary Cusp SSL stays CONTRADICTORY_NODE instead of selfDenied override', () => {
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
    // Ra itself commits to H4 (DENIED), but Ra's sign lord Mo promises 7/11 (DIRECT) -> must be CONTRADICTORY_NODE!
    const c = makeSyntheticChart({
      Ra: { rl: 'Mo', stl: 'Ve', sl: 'Ve', ssl: 'Ve', bhava: 4 },
      Mo: { rl: 'Mo', stl: 'Mo', sl: 'Ju', ssl: 'Ju', bhava: 7 },
      Ju: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju', bhava: 11 },
      Ve: { rl: 'Ve', stl: 'Ve', sl: 'Ve', ssl: 'Ve', bhava: 4 },
    }, {
      4: { rl: 'Ve', stl: 'Ve', sl: 'Ve', ssl: 'Ve' },
      7: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Ra' },
      11: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju' },
    });
    const kc = analyzeKhullarChart(c);
    const res = evalPlanetStrict(c, kc, 'Ra', marEv, { isPrimaryCuspSSL: true });
    expect(res.status).toBe('CONTRADICTORY_NODE');
  });

  it('Fix #4: Distinguishes Self-Primary Link (7→7 = INDIRECT) from True Supporting Direct Link (7→11 = DIRECT)', () => {
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
    const c = makeSyntheticChart({
      Su: { rl: 'Su', stl: 'Mo', sl: 'Mo', ssl: 'Mo', bhava: 1 }, // Inv=7, Com=7 (no 5 or 11!)
      Ma: { rl: 'Ma', stl: 'Mo', sl: 'Ju', ssl: 'Ju', bhava: 1 }, // Inv=7, Com=11 (supporting!)
      Mo: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo', bhava: 7 },
      Ju: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju', bhava: 11 },
    }, {
      7: { rl: 'Mo', stl: 'Mo', sl: 'Mo', ssl: 'Mo' },
      11: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju' },
    });
    const kc = analyzeKhullarChart(c);
    expect(evalIdentityStrict(c, kc, 'Su', marEv).status).toBe('INDIRECT');
    expect(evalIdentityStrict(c, kc, 'Ma', marEv).status).toBe('DIRECT');
  });

  it('Fix #5: Judgment Location timezone formatter & Sunrise-to-Sunrise Vedic Day Lord eliminate UTC/midnight bugs', () => {
    // 2026-12-17T20:30:00Z == 2026-12-18 02:00:00 IST (Friday early morning BEFORE sunrise ~07:15 IST!)
    // Vedic Day Lord must still be Thursday = Jupiter ('Ju'), NOT Friday = Venus ('Ve')!
    const preSunriseUTC = new Date('2026-12-17T20:30:00Z');
    const fmt = formatDateInTimezone(preSunriseUTC, 'Asia/Kolkata');
    expect(fmt.dob).toBe('2026-12-18');
    expect(fmt.tob).toBe('02:00:00');

    const ahmedabad = CITY_PRESETS.find((c) => c.name.includes('Ahmedabad'));
    const vedic = computeVedicDayLord(fmt.dob, fmt.tob, ahmedabad.lat, ahmedabad.lon, fmt.offsetHours);
    expect(vedic.beforeSunrise).toBe(true);
    expect(vedic.dayLord).toBe('Ju'); // Thursday lord before Friday sunrise!

    const rp = computeLiveRulingPlanets({ ...ahmedabad, place: ahmedabad.name }, preSunriseUTC, 'hourly');
    expect(rp.dStr).toBe('2026-12-18');
    expect(rp.tStr).toBe('02:00:00');
    expect(rp.dayLord).toBe('Ju');
    expect(rp.beforeSunrise).toBe(true);

    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
    const hor = castHoraryChart({ ...ahmedabad, place: ahmedabad.name }, preSunriseUTC, 'number', 108, marEv);
    expect(hor.dStr).toBe('2026-12-18');
    expect(hor.tStr).toBe('02:00:00');
    expect(hor.dayLord).toBe('Ju');
  });

  it('Fix #6: Polar Circle births above 66°33′39″ use Topocentric ("T") when SwissEph WASM is active', () => {
    const polarBirth = {
      name: 'Polar Test', gender: 'M', dob: '2000-06-15', tob: '12:00:00',
      place: 'Tromso, Norway', lat: 69.6492, lon: 18.9553, tzName: 'Europe/Oslo', tzOverride: '2',
    };
    const chart = castChart(polarBirth, { ayanMode: 'hourly', useSwiss: true });
    expect(chart.abovePolar).toBe(true);
    if (chart.usingSwiss) {
      expect(chart.houseSystem).toBe('Topocentric (Polar — SwissEph T)');
    }
  });

  it('Fix #7: Stage 5 scanner uses 4x/day intraday checkpoints and reports full scannedDays without 90-day silent clip', () => {
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const natal = castChart(dishant, { ayanMode: 'hourly' });
    const kc = analyzeKhullarChart(natal);
    const ev = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_engagement');
    const win = {
      md: 'Ve', ad: 'Ju', pd: 'Ra',
      startMs: Date.UTC(2023, 7, 1),
      endMs: Date.UTC(2023, 11, 15), // ~136 days (> 90 days!)
      startStr: '2023-08-01',
    };
    const res = sweepStage5And6(natal, kc, dishant, win, ev, { ayanMode: 'hourly' });
    expect(res.totalWindowDays).toBeGreaterThan(120);
    expect(res.scannedDays).toBeGreaterThan(90);
  });

  it('Fix #8 & p.328: Horary Child Gender evaluates Case (a)/(b) & Matchmaking Step 6 includes 7th-cusp partner guard', () => {
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const jackie = BOOK_REFERENCE_CHARTS[1].data;
    const cA = castChart(dishant, { ayanMode: 'hourly' });
    const cB = castChart(jackie, { ayanMode: 'hourly' });
    const cg = evaluateHoraryChildGender(cA, 'M');
    expect(cg.cuspNum).toBe(5);
    expect(typeof cg.malePromised).toBe('boolean');
    expect(['M', 'F']).toContain(cg.finalCode);
    expect(cg.reasoning.length).toBeGreaterThan(15);

    const kA = analyzeKhullarChart(cA);
    const kB = analyzeKhullarChart(cB);
    const m = evaluateSevenStepMatch(cA, kA, cB, kB, APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage'));
    expect(typeof m.aPartnerLifeGuard).toBe('boolean');
    expect(typeof m.bPartnerLifeGuard).toBe('boolean');
  });

  it('Fix #9: Cancer signature does NOT false-fire when Ra/Ju is only passive Sign Lord or Ascendant is healthy', () => {
    // Asc SSL = Su in Ju's sign (passive rl='Ju'), NOT active in stl/sl/ssl -> cancerFlag MUST be false!
    const c = makeSyntheticChart({
      Su: { rl: 'Ju', stl: 'Sa', sl: 'Ma', ssl: 'Me', bhava: 1 },
      Sa: { rl: 'Sa', stl: 'Sa', sl: 'Sa', ssl: 'Sa', bhava: 6 },
      Ma: { rl: 'Ma', stl: 'Ma', sl: 'Ma', ssl: 'Ma', bhava: 8 },
      Me: { rl: 'Me', stl: 'Me', sl: 'Me', ssl: 'Me', bhava: 12 },
    }, {
      1: { rl: 'Su', stl: 'Su', sl: 'Su', ssl: 'Su' },
      6: { rl: 'Sa', stl: 'Sa', sl: 'Sa', ssl: 'Sa' },
      8: { rl: 'Ma', stl: 'Ma', sl: 'Ma', ssl: 'Ma' },
      12: { rl: 'Me', stl: 'Me', sl: 'Me', ssl: 'Me' },
    });
    const kc = analyzeKhullarChart(c);
    const diag = evaluateDiseaseDiagnostics(c, kc);
    expect(diag.cancerFlag).toBe(false);
  });

  it('Safeguards #2 & #3: BTR Blind Holdout tracks train vs holdout separately & Reverse Dasha ranks active opportunities/cautions', () => {
    const dishant = {
      ...BOOK_REFERENCE_CHARTS[0].data,
      events: [
        { id: 'e1', label: 'Engagement', date: '2023-09-17', eventId: 'h7_engagement', isHoldout: false },
        { id: 'e2', label: 'Breakup', date: '2024-02-15', eventId: 'h7_divorce', isHoldout: true },
      ],
    };
    const sweep = runMultiEventCalibrationSweep(dishant, { rangeSec: 15, stepSec: 15 });
    expect(sweep[1].trainTotal).toBe(1);
    expect(sweep[1].holdoutTotal).toBe(1);

    const natal = castChart(dishant, { ayanMode: 'hourly' });
    const kc = analyzeKhullarChart(natal);
    const da = computeDashaAt(natal.utcMs, natal.planets.Mo.deg, Date.UTC(2026, 11, 17));
    const themes = computeActiveRightNowThemes(natal, kc, da, { includeSensitive: false });
    expect(Array.isArray(themes.opportunities)).toBe(true);
    expect(Array.isArray(themes.cautions)).toBe(true);
    // Ensure sensitive fatal events are excluded when includeSensitive=false
    expect(themes.cautions.every((c) => !c.ev.isDeath)).toBe(true);
  });
});
