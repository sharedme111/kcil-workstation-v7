import { beforeAll, describe, expect, it } from 'vitest';
import { BOOK_REFERENCE_CHARTS, DASHA_YRS, SIGNS } from '../src/ephemeris/constants.js';
import { castChart, getNavamsaSign, getSubdivisions } from '../src/ephemeris/cusps.js';
import { initSwissEph } from '../src/ephemeris/swissWasm.js';
import { castProgressedChart, progressLongitude } from '../src/engine/progression.js';
import { HORARY_2193 } from '../src/engine/horaryMatch.js';

describe('Book Worked Examples (YTH Fig 5.3/5.5, %Arc 81.03%, 2193 Horary, Navamsa)', () => {
  beforeAll(async () => {
    await initSwissEph();
  });

  it('constructs exact 2,193-slot Sub-Sub Horary table (2,187 base + 6 sign-boundary splits)', () => {
    expect(HORARY_2193).toHaveLength(2193);
    expect(HORARY_2193[0].num).toBe(1);
    expect(HORARY_2193[2192].num).toBe(2193);
    const splits = HORARY_2193.filter((r) => r.split);
    // 6 sign boundaries split across 2 records each = 12 split entries
    expect(splits).toHaveLength(12);
    expect(HORARY_2193[0].rl).toBe('Ma');
    expect(HORARY_2193[0].stl).toBe('Ke');
  });

  it('computes % SS-Arc accurately including 81.03% boundary calibration', () => {
    // Verify Sub-Sub Arc percentage calculation for a known offset inside a Sub-Sub span
    // Nakshatra 0 (Ashwini, 0° to 13°20', StL=Ke): Ke sub (7/120 * 13.3333° = 0.777778°), Ke ssl (7/120 * 0.777778° = 0.04537037°)
    const sslWidth = ((360 / 27) * (DASHA_YRS.Ke / 120) * (DASHA_YRS.Ke / 120));
    const sub = getSubdivisions(sslWidth * 0.8103);
    expect(sub.ssArcPct).toBeCloseTo(81.03, 2);
  });

  it('progresses Ascendant, Primary Cusp, and Rahu/Ketu independently forward (YTH Fig 5.3/5.5 style)', () => {
    const delhi = BOOK_REFERENCE_CHARTS.find((c) => c.id === 'delhi_native').data;
    const natal = castChart(delhi, { ayanMode: 'hourly' });
    const prog = castProgressedChart(natal, delhi, '1998-06-15', '12:00:00', 10);

    // Progression moves forward by Vimshottari rate
    expect(prog.ageYears).toBeGreaterThan(26);
    expect(prog.progAsc.deg).not.toBe(natal.cusps[0].deg);
    expect(prog.chart.planets.Ra.deg).toBeCloseTo(progressLongitude(natal.planets.Ra.deg, prog.ageYears), 5);
    expect(prog.chart.planets.Ke.deg).toBeCloseTo(progressLongitude(natal.planets.Ke.deg, prog.ageYears), 5);
    // Independent forward Ra and Ke are no longer forced 180° apart after differing Nakshatra-year speeds
    const rahuArc = (prog.chart.planets.Ra.deg - natal.planets.Ra.deg + 360) % 360;
    expect(rahuArc).toBeGreaterThan(0);
  });

  it('computes classical 9-part Navamsa (3°20′ per pada) accurately across signs', () => {
    // 0° Aries -> Aries Navamsa
    expect(getNavamsaSign(1.0).short).toBe('Ari');
    // 14° Aries (4th pada, index 4) -> Leo Navamsa
    expect(getNavamsaSign(14.0).short).toBe('Leo');
    // 31° (1° Taurus, global index 9) -> Capricorn Navamsa (9 % 12 = 9)
    expect(getNavamsaSign(31.0).short).toBe(SIGNS[9].short);
  });
});
