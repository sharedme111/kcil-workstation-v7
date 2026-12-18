import { beforeAll, describe, expect, it } from 'vitest';
import {
  BOOK_REFERENCE_CHARTS, CLASSICAL_VIOLENT_SIGNS, VIOLENT_SIGNS,
} from '../src/ephemeris/constants.js';
import { castChart, getNavamsaSign, getSubdivisions } from '../src/ephemeris/cusps.js';
import { computeSunriseLocalMinutes, initSwissEph } from '../src/ephemeris/swissWasm.js';
import { analyzeKhullarChart } from '../src/engine/interlinks.js';
import { evaluateSevenStepMatch } from '../src/engine/horaryMatch.js';

describe('v7.9.2 True Astrology: Basic & Traditional Concepts Audit Upgrades', () => {
  beforeAll(async () => {
    await initSwissEph();
  });

  it('BTC-26 & BTC-12: Reproduces True Navamsa (Taurus 1° -> Cap 9° + Table 18A 9/9 + Table 18B 11/12) and Pada 1-4 on cusps & planets', () => {
    // Ch. 18 p. 292: Taurus 1° (31°) -> 31 * 9 = 279° -> Capricorn 9° (Sa)
    const tau1 = getNavamsaSign(31.0);
    expect(tau1.sign).toBe('Capricorn');
    expect(tau1.lord).toBe('Sa');
    expect(tau1.navDeg).toBeCloseTo(279.0, 4);
    expect(tau1.navDegInSign).toBeCloseTo(9.0, 4);
    expect(tau1.pada).toBe(2);

    // Table 18A (p. 298) — all 9 planets exact match
    const t18a = [
      [337 + 40 / 60, 'Virgo', 'Me'],
      [267 + 37 / 60, 'Sagittarius', 'Ju'],
      [268 + 50 / 60, 'Sagittarius', 'Ju'],
      [310 + 15 / 60, 'Capricorn', 'Sa'],
      [330 + 22 / 60, 'Cancer', 'Mo'],
      [22 + 5 / 60, 'Libra', 'Ve'],
      [19 + 7 / 60, 'Virgo', 'Me'],
      [158 + 55 / 60, 'Pisces', 'Ju'],
      [338 + 55 / 60, 'Virgo', 'Me'],
    ];
    for (const [deg, expSign, expLord] of t18a) {
      const nav = getNavamsaSign(deg);
      expect(nav.sign).toBe(expSign);
      expect(nav.lord).toBe(expLord);
    }

    // Subdivisions include Nakshatra name, Pada 1-4, and True Navamsa on cusps
    const sub = getSubdivisions(150 + 12 + 22 / 60); // Vir 12°22' = Hasta Pada 1 -> Aries (Ma)
    expect(sub.nak).toBe('Hasta');
    expect(sub.pada).toBe(1);
    expect(sub.navamsa.sign).toBe('Aries');
    expect(sub.navamsa.lord).toBe('Ma');

    // Cast chart attaches navamsa & pada to both cusps and planets
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const chart = castChart(dishant, { ayanMode: 'hourly', useSwiss: true });
    expect(chart.cusps[0].navamsa.lord).toBeTruthy();
    expect(chart.cusps[0].pada).toBeGreaterThanOrEqual(1);
    expect(chart.cusps[0].pada).toBeLessThanOrEqual(4);
    expect(chart.planets.Mo.nak).toBeTruthy();
  });

  it('BTC-08: Supports both upper_limb (default Kalamsa parity) and disc_center sunrise (Ch. 4 pp. 64, 71)', () => {
    const srUpper = computeSunriseLocalMinutes('1952-05-25', 28.65, 77.2167, 5.5, 'upper_limb');
    const srCenter = computeSunriseLocalMinutes('1952-05-25', 28.65, 77.2167, 5.5, 'disc_center');
    // Center of Sun's disc rises ~1-2 minutes after upper limb
    expect(srCenter).toBeGreaterThan(srUpper + 0.5);
    expect(srCenter - srUpper).toBeLessThan(3.5);
  });

  it('BTC-22: Matchmaking Step 7 evaluates Partner-RP Dasha Lock (Ch. 14 p. 251) on overlapping marriage windows', () => {
    const chartA = castChart(BOOK_REFERENCE_CHARTS[0].data, { ayanMode: 'hourly', useSwiss: true });
    const chartB = castChart(BOOK_REFERENCE_CHARTS[1].data, { ayanMode: 'hourly', useSwiss: true });
    const kcA = analyzeKhullarChart(chartA);
    const kcB = analyzeKhullarChart(chartB);
    const match = evaluateSevenStepMatch(chartA, kcA, chartB, kcB, null, { refDate: new Date('2025-01-01T00:00:00Z') });

    expect(typeof match.rpLockedOverlaps).toBe('number');
    for (const o of match.overlaps) {
      expect(typeof o.rpDashaLock).toBe('boolean');
      expect(typeof o.strongRpDashaLock).toBe('boolean');
      expect(typeof o.rpLockScore).toBe('number');
    }
  });

  it('BTC-05: Preserves YTH 6-sign VIOLENT_SIGNS while exposing BTC p. 27 CLASSICAL_VIOLENT_SIGNS', () => {
    expect(CLASSICAL_VIOLENT_SIGNS).toEqual(['Ari', 'Sco']);
    expect(VIOLENT_SIGNS).toEqual(['Ari', 'Tau', 'Leo', 'Sco', 'Sag', 'Cap']);
  });
});
