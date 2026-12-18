import { beforeAll, describe, expect, it } from 'vitest';
import { BOOK_REFERENCE_CHARTS, CITY_PRESETS } from '../src/ephemeris/constants.js';
import { WORLD_CITIES, searchCities } from '../src/data/cities.js';
import { castChart } from '../src/ephemeris/cusps.js';
import { initSwissEph } from '../src/ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../src/data/appendixB.js';
import { analyzeKhullarChart } from '../src/engine/interlinks.js';
import { evaluateNatalPromise } from '../src/engine/promise.js';
import { evaluateBtrGates } from '../src/engine/btr.js';
import { rankEventWindows } from '../src/engine/timingRanker.js';
import {
  buildPlainTimingSummary, formatCheckpointLabel, formatFriendlyDate,
  formatFriendlyDateRange, formatFriendlyTime12h, formatPlanetChain,
  getDefaultTimingRange, getPlainStatusLabel, isDaytimeClockSlot,
} from '../src/engine/uxHelpers.js';

describe('v8.1 Beginner-First UX Layer, 160+ Cities & Plain-English Timing Summary', () => {
  beforeAll(async () => {
    await initSwissEph();
  });

  it('ships 150+ offline India & worldwide cities while keeping CITY_PRESETS[0]=Morbi and [1]=Ahmedabad', () => {
    expect(WORLD_CITIES.length).toBeGreaterThanOrEqual(150);
    expect(CITY_PRESETS).toBe(WORLD_CITIES);
    expect(CITY_PRESETS[0].name).toContain('Morbi');
    expect(CITY_PRESETS[1].name).toContain('Ahmedabad');

    expect(searchCities('Rajkot').some((c) => c.name.includes('Rajkot'))).toBe(true);
    expect(searchCities('Kathmandu').some((c) => c.tzName === 'Asia/Kathmandu')).toBe(true);
    expect(searchCities('Boston').some((c) => c.name.includes('Boston'))).toBe(true);
    expect(searchCities('Gujarat').length).toBeGreaterThanOrEqual(8);
  });

  it('formats dates, ranges, 12-hr times, scan checkpoints, planet chains, and plain status labels cleanly', () => {
    expect(formatFriendlyDate('2027-03-14')).toBe('Mar 14, 2027');
    expect(formatFriendlyDateRange('2027-03-14', '2027-05-02')).toBe('Mar 14 – May 2, 2027');
    expect(formatFriendlyDateRange('2027-12-20', '2028-01-15')).toBe('Dec 20, 2027 – Jan 15, 2028');
    expect(formatFriendlyTime12h('10:26:00')).toBe('10:26 AM');
    expect(formatFriendlyTime12h('14:30:00')).toBe('2:30 PM');
    expect(formatFriendlyTime12h('00:15:00')).toBe('12:15 AM');
    expect(formatCheckpointLabel('12:00')).toBe('Afternoon');
    expect(formatCheckpointLabel('06:00')).toBe('Morning');
    expect(isDaytimeClockSlot('10:30:00')).toBe(true);
    expect(isDaytimeClockSlot('02:15:00')).toBe(false);
    expect(formatPlanetChain(['Ve', 'Me', 'Sa'])).toBe('Venus – Mercury – Saturn');
    expect(getPlainStatusLabel('DIRECT')).toBe('Strong Yes');
    expect(getPlainStatusLabel('OBSTRUCTED')).toBe('Yes (With Delay)');
    expect(getPlainStatusLabel('DENIED')).toBe('Not Promised');
    expect(getDefaultTimingRange('2026-12-19', 3)).toEqual({ start: '2026-12-19', end: '2029-12-19' });
  });

  it('builds a complete plain-English Timing Answer Summary Box with caution on rounded birth times', () => {
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const ch = castChart(dishant, { ayanMode: 'hourly', useSwiss: true });
    const kc = analyzeKhullarChart(ch);
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
    const promise = evaluateNatalPromise(ch, kc, marEv);
    const btr = evaluateBtrGates(ch, kc, dishant.gender, dishant.tob);
    const ranked = rankEventWindows(ch, kc, dishant, marEv, '2026-12-19', '2029-12-19', { ayanMode: 'hourly' });

    const summary = buildPlainTimingSummary({
      selectedEvent: marEv,
      natalPromise: promise,
      topWindows: ranked.topWindows,
      finderDayRows: [{ date: '2027-03-21', hitTime: '12:00', dayScore: 84 }],
      finderLagnaRows: [
        { date: '2027-03-21', time: '02:15:00', startTime: '02:14:00', endTime: '02:22:00', score: 90 },
        { date: '2027-03-21', time: '10:30:00', startTime: '10:26:00', endTime: '10:34:00', score: 88 },
      ],
      finderSelectedDay: '2027-03-21',
      btrIntegrity: btr,
    });

    expect(summary.verdictHeadline.length).toBeGreaterThan(10);
    expect(summary.bestPeriodText).toBeTruthy();
    expect(summary.bestPeriodPlanets).not.toMatch(/(Ve|Me|Sa|Ju|Ra|Ke)/);
    expect(summary.topDays[0].label).toBe('Mar 21, 2027');
    // Daytime filter prioritizes 10:26 AM – 10:34 AM over 2:14 AM overnight slot!
    expect(summary.bestHours[0].label).toBe('10:26 AM – 10:34 AM');
    expect(summary.caution).toContain('rounded or unverified');
  });
});
