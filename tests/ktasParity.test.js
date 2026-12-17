import { beforeAll, describe, expect, it } from 'vitest';
import { BOOK_REFERENCE_CHARTS, PLANET_ORDER, toDMS, toSignDMS } from '../src/ephemeris/constants.js';
import { castChart } from '../src/ephemeris/cusps.js';
import { computeKhullarAyanamsa, initSwissEph, isSwissEphReady, parseDateTimeUTC } from '../src/ephemeris/swissWasm.js';
import { analyzeKhullarChart } from '../src/engine/interlinks.js';

describe('KTAS Parity — Dishant (Morbi, 1999-12-18 12:45:00 IST)', () => {
  const dishant = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'dishant').data;
  let chart;
  let kc;

  beforeAll(async () => {
    await initSwissEph();
    chart = castChart(dishant, { ayanMode: 'hourly', useSwiss: true });
    kc = analyzeKhullarChart(chart);
  });

  it('initializes swisseph-wasm and uses SWIEPH precision', () => {
    expect(isSwissEphReady()).toBe(true);
    expect(chart.usingSwiss).toBe(true);
    expect(chart.engine).toContain('SwissEph WASM');
  });

  it('matches exact 0.0000" Khullar Hourly Ayanamsa (23°50′42″)', () => {
    const { utcDate } = parseDateTimeUTC(dishant.dob, dishant.tob, dishant.tzName, dishant.tzOverride);
    const ayan = computeKhullarAyanamsa(utcDate, 'hourly');
    expect(toDMS(ayan)).toBe('23°50′42″');
    expect(chart.ayanDMS).toBe('23°50′42″');
  });

  it('matches 12/12 cusps across all 6 subdivision levels (RL-StL-SL-SSL-SukL-PraL)', () => {
    const expectedCusps = [
      [1, 'Pis 00°54′06″', 'Ju', 'Ju', 'Ma', 'Sa', 'Mo', 'Ve'],
      [2, 'Ari 07°46′18″', 'Ma', 'Ke', 'Ju', 'Ju', 'Ra', 'Sa'],
      [3, 'Tau 07°18′57″', 'Ve', 'Su', 'Ke', 'Ma', 'Ve', 'Sa'],
      [4, 'Gem 02°31′50″', 'Me', 'Ma', 'Ke', 'Sa', 'Ra', 'Me'],
      [5, 'Gem 27°17′23″', 'Me', 'Ju', 'Ve', 'Ma', 'Me', 'Ke'],
      [6, 'Can 25°29′35″', 'Mo', 'Me', 'Ra', 'Ve', 'Mo', 'Su'],
      [7, 'Vir 00°54′06″', 'Me', 'Su', 'Ra', 'Su', 'Sa', 'Ju'],
      [8, 'Lib 07°46′18″', 'Ve', 'Ra', 'Ra', 'Me', 'Ju', 'Ve'],
      [9, 'Sco 07°18′57″', 'Ma', 'Sa', 'Me', 'Sa', 'Ju', 'Ve'],
      [10, 'Sag 02°31′50″', 'Ju', 'Ke', 'Ve', 'Sa', 'Ju', 'Ke'],
      [11, 'Sag 27°17′23″', 'Ju', 'Su', 'Su', 'Ve', 'Ju', 'Mo'],
      [12, 'Cap 25°29′35″', 'Sa', 'Ma', 'Ra', 'Ve', 'Mo', 'Su'],
    ];

    expect(chart.cusps).toHaveLength(12);
    expectedCusps.forEach(([num, sdms, rl, stl, sl, ssl, sukl, pral], i) => {
      const c = chart.cusps[i];
      expect(c.cusp).toBe(num);
      expect(toSignDMS(c.deg)).toBe(sdms);
      expect([c.rl, c.stl, c.sl, c.ssl, c.sukl, c.pral]).toEqual([rl, stl, sl, ssl, sukl, pral]);
    });
  });

  it('matches 9/9 planet positions, Bhavas, and Positional Status (PS)', () => {
    const expectedPlanets = {
      Su: { bhava: 9, ps: true, sub: ['Ju', 'Ke', 'Ve', 'Ju'] },
      Mo: { bhava: 1, ps: true, sub: ['Ma', 'Ke', 'Ke', 'Ju'] },
      Ma: { bhava: 11, ps: true, sub: ['Sa', 'Mo', 'Su', 'Me'] },
      Me: { bhava: 9, ps: true, sub: ['Ma', 'Sa', 'Ju', 'Ra'] },
      Ju: { bhava: 1, ps: false, sub: ['Ma', 'Ke', 'Ve', 'Su'] },
      Ve: { bhava: 8, ps: false, sub: ['Ve', 'Ju', 'Ju', 'Me'] },
      Sa: { bhava: 2, ps: false, sub: ['Ma', 'Ve', 'Mo', 'Me'] },
      Ra: { bhava: 5, ps: true, sub: ['Mo', 'Sa', 'Su', 'Ra'] },
      Ke: { bhava: 11, ps: true, sub: ['Sa', 'Mo', 'Mo', 'Sa'] },
    };

    PLANET_ORDER.forEach((p) => {
      const pd = chart.planets[p];
      const a = kc.analysis[p];
      expect(pd.bhava).toBe(expectedPlanets[p].bhava);
      expect(a.hasPS).toBe(expectedPlanets[p].ps);
      expect([pd.rl, pd.stl, pd.sl, pd.ssl]).toEqual(expectedPlanets[p].sub);
    });
  });
});
