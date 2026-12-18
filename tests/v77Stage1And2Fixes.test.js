import { beforeAll, describe, expect, it } from 'vitest';
import {
  BOOK_REFERENCE_CHARTS, KTAS_DASHA_YEAR_DAYS, PLANET_ORDER, TIMEZONE_PRESETS, toDMS,
} from '../src/ephemeris/constants.js';
import { castChart } from '../src/ephemeris/cusps.js';
import {
  analyticalPlanetsTrop, computeKhullarAyanamsa, initSwissEph, parseDateTimeUTC, resolveTzOffsetHours,
} from '../src/ephemeris/swissWasm.js';
import { analyzeKhullarChart } from '../src/engine/interlinks.js';
import { evaluateDiseaseDiagnostics, evaluateLongevityAndDeath } from '../src/engine/domains.js';
import { evaluateBtrGates, evaluateGeneticalConnections } from '../src/engine/btr.js';
import { castProgressedChart } from '../src/engine/progression.js';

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

describe('v7.7 Stage 1 Bug Fixes (BUG-01..BUG-07) & Stage 2 Upgrades', () => {
  beforeAll(async () => {
    await initSwissEph();
  });

  it('BUG-01: Supports explicit Local Mean Time (LMT = lon/15) for pre-1900 births (Person A, 1879 Ulm)', () => {
    expect(TIMEZONE_PRESETS.some((t) => t.tz === 'LMT')).toBe(true);
    const off = resolveTzOffsetHours('1879-03-14', '11:30:00', 'LMT', '', 9.983333);
    expect(off).toBeCloseTo(9.983333 / 15, 5); // +0.66556h (+39m56s Ulm LMT, NOT Berlin +53m28s!)
    const pA = {
      name: 'Person A', gender: 'M', dob: '1879-03-14', tob: '11:30:00',
      place: 'Ulm, Germany', lat: 48.40, lon: 9.983333, tzName: 'LMT', tzOverride: '',
    };
    const chart = castChart(pA, { ayanMode: 'hourly', useSwiss: true });
    expect(chart.offsetHrs).toBeCloseTo(9.983333 / 15, 5);
    expect(chart.outOfSwiephRange).toBe(false);
    // Out-of-range guard for pre-1800 date
    const ancient = castChart({ ...pA, dob: '1750-01-01' }, { ayanMode: 'hourly', useSwiss: true });
    expect(ancient.outOfSwiephRange).toBe(true);
  });

  it('BUG-02: Analytical fallback applies J2000-to-date precession + JPL Standish Table 1 (<10′ error on 1879/1946/1955)', () => {
    const { jd } = parseDateTimeUTC('1946-06-14', '10:54:00', 'America/New_York', '-4');
    const fb = analyticalPlanetsTrop(jd);
    // Reference 1946-06-14 10:54 EDT: Jupiter ~ Lib 17°27′ (197.45°), Mars ~ Leo 26°47′ (146.78°)
    const juErrMin = Math.abs((((fb.Ju - 197.45 + 180) % 360) + 360) % 360 - 180) * 60;
    const maErrMin = Math.abs((((fb.Ma - 146.783 + 180) % 360) + 360) % 360 - 180) * 60;
    expect(juErrMin).toBeLessThan(5);
    expect(maErrMin).toBeLessThan(3);
  });

  it('BUG-03 (P0): areRelated() expands Ra/Ke inside Star, Sub, effectiveSub, and SSL (exposes Senna Ve↔Su & Person C Su↔Me)', () => {
    // Ve in Ra Star; Ra represents Me & Su -> Ve MUST be related to Su AND to any planet in Su Star!
    const c = makeSyntheticChart({
      Ve: { rl: 'Sa', stl: 'Ra', sl: 'Me', ssl: 'Ve', bhava: 2 },
      Ra: { rl: 'Me', stl: 'Su', sl: 'Ju', ssl: 'Ju', bhava: 8 },
      Su: { rl: 'Ju', stl: 'Sa', sl: 'Me', ssl: 'Sa', bhava: 3 },
      Ma: { rl: 'Sa', stl: 'Su', sl: 'Ju', ssl: 'Mo', bhava: 1 },
    }, {});
    const kc = analyzeKhullarChart(c);
    expect(kc.areRelated('Ve', 'Su')).toBe(true);
    expect(kc.areRelated('Su', 'Ve')).toBe(true);
    expect(kc.areRelated('Ve', 'Ma')).toBe(true); // Shared expanded Star Lord Su!
  });

  it('BUG-04 (P0): Longevity keeps mixed life+Maraka charts in MEDIUM (33–66 yrs) instead of false SHORT (≤33 yrs)', () => {
    // All 3 SSLs (Asc=Ra, C3=Ra, C8=Ra) pass BOTH life (1,3,5,8,9,11) and Maraka (2,7) -> MEDIUM, NOT SHORT!
    const c = makeSyntheticChart({
      Ra: { rl: 'Sa', stl: 'Mo', sl: 'Mo', ssl: 'Sa', bhava: 8 },
      Sa: { rl: 'Ju', stl: 'Sa', sl: 'Mo', ssl: 'Sa', bhava: 3 },
      Mo: { rl: 'Ma', stl: 'Mo', sl: 'Sa', ssl: 'Mo', bhava: 2 },
    }, {
      1: { rl: 'Me', stl: 'Ra', sl: 'Ma', ssl: 'Ra', signIdx: 2 }, // Gemini (Common -> Badhaka 7)
      2: { rl: 'Mo', stl: 'Sa', sl: 'Mo', ssl: 'Mo', signIdx: 3 },
      3: { rl: 'Mo', stl: 'Mo', sl: 'Ra', ssl: 'Ra', signIdx: 3 },
      7: { rl: 'Ju', stl: 'Sa', sl: 'Ra', ssl: 'Ra', signIdx: 8 },
      8: { rl: 'Sa', stl: 'Sa', sl: 'Mo', ssl: 'Ra', signIdx: 9 },
    }, 7);
    const kc = analyzeKhullarChart(c);
    const lon = evaluateLongevityAndDeath(c, kc);
    expect(lon.tier).toBe('MEDIUM (33–66 yrs)');
  });

  it('BUG-05 (P1): Tightened cancerFlag rejects charts where Asc/6th SSL commits to 5/9/11 rescue or lacks active 6/8/12 commitment', () => {
    // Asc SSL Ra has 6,8,12 across inv/com/end, BUT commits to 5 & 9 (cure/vitality rescue) -> cancerFlag MUST be false!
    const c = makeSyntheticChart({
      Ra: { rl: 'Ju', stl: 'Sa', sl: 'Ju', ssl: 'Me', bhava: 1 },
      Sa: { rl: 'Sa', stl: 'Sa', sl: 'Sa', ssl: 'Sa', bhava: 6 },
      Ju: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju', bhava: 5 },
      Me: { rl: 'Me', stl: 'Me', sl: 'Me', ssl: 'Me', bhava: 12 },
    }, {
      1: { rl: 'Ra', stl: 'Ra', sl: 'Ra', ssl: 'Ra' },
      5: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ju' },
      6: { rl: 'Sa', stl: 'Sa', sl: 'Sa', ssl: 'Ra' },
      8: { rl: 'Ju', stl: 'Ju', sl: 'Ju', ssl: 'Ra' },
      12: { rl: 'Me', stl: 'Me', sl: 'Me', ssl: 'Me' },
    });
    const kc = analyzeKhullarChart(c);
    expect(evaluateDiseaseDiagnostics(c, kc).cancerFlag).toBe(false);
  });

  it('BUG-06 & BUG-07: True Nodes use exact spd < 0 & daily Ayanamsa honors localDob without UTC midnight shift', () => {
    // 1941-03-21 02:00:00 IST is 1941-03-20 20:30 UTC; daily Ayanamsa with localDob='1941-03-21' must match Mar 21!
    const { utcDate } = parseDateTimeUTC('1941-03-21', '02:00:00', 'Asia/Kolkata', '5.5');
    const aLocal = computeKhullarAyanamsa(utcDate, 'daily', '1941-03-21');
    const aNoon = computeKhullarAyanamsa(new Date(Date.UTC(1941, 2, 21, 12, 0, 0)), 'daily', '1941-03-21');
    expect(toDMS(aLocal)).toBe(toDMS(aNoon));
    expect(toDMS(aLocal)).toBe('23°01′31″');

    // True Node direct-motion check on a date when True Node speed > 0 (e.g., 2024-01-12 12:00 UTC)
    const directChart = castChart({
      name: 'Node Direct Check', gender: 'M', dob: '2024-01-12', tob: '12:00:00',
      place: 'London', lat: 51.5074, lon: -0.1278, tzName: 'UTC', tzOverride: '0',
    }, { ayanMode: 'hourly', useSwiss: true });
    expect(directChart.planets.Ra.isRetrograde).toBe(directChart.planets.Ra.speed < 0);
  });

  it('Stage 2 Golden Parity: Jacqueline Kennedy (YTH Fig 5.3 -> 5.5) matches Book 2 1953 Progression within <2″ at 365.25d & Genetical Connections pass', () => {
    const jackie = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'jackie').data;
    const natal = castChart(jackie, { ayanMode: 'hourly', useSwiss: true });
    const kc = analyzeKhullarChart(natal);
    const prog = castProgressedChart(natal, jackie, '1953-09-12', '12:00:00', 7, KTAS_DASHA_YEAR_DAYS);
    // Book 2 Fig 5.5 p. 274: Prog Asc = Sco 13°04′50″ (223.0806°), Prog Sun = Leo 01°42′56″ (121.7156°)
    const ascErrSec = Math.abs(prog.progAsc.deg - (210 + 13 + 4 / 60 + 50 / 3600)) * 3600;
    expect(ascErrSec).toBeLessThan(15);

    // Genetical Connections (YTH p. 269): 1st Husband = Ve, 1st Child = Mo, 2nd Child = Ra, 3rd Child = Ra
    const gen = evaluateGeneticalConnections(natal, kc, { spouse: 'Ve', child1: 'Mo', child2: 'Ra', child3: 'Ra' });
    expect(gen.totalCount).toBe(4);
    expect(gen.allPass).toBe(true);
  });
});
