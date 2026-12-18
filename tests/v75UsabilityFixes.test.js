import { beforeAll, describe, expect, it } from 'vitest';
import { BOOK_REFERENCE_CHARTS, TIMEZONE_PRESETS } from '../src/ephemeris/constants.js';
import { castChart } from '../src/ephemeris/cusps.js';
import { initSwissEph } from '../src/ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from '../src/data/appendixB.js';
import { analyzeKhullarChart } from '../src/engine/interlinks.js';
import { evaluateStage2ErasInRange } from '../src/engine/progression.js';
import {
  clampHoraryNumber, createBlankBirthProfile, getChartIdentityKey,
  groupEventsByHouse, hasUnsavedChanges, isValidTimeStr,
  normalizeTimeInput, upsertSavedChart,
} from '../src/engine/uxHelpers.js';

describe('v7.5 High-Severity Usability Fixes', () => {
  beforeAll(async () => {
    await initSwissEph();
  });

  it('Fix #1: provides global TIMEZONE_PRESETS and respects manual UTC offset on custom coordinates', () => {
    expect(TIMEZONE_PRESETS.length).toBeGreaterThanOrEqual(10);
    const dubai = {
      name: 'Dubai Test', gender: 'M', dob: '2000-01-01', tob: '12:00:00',
      place: 'Dubai', lat: 25.2048, lon: 55.2708, tzName: 'Asia/Dubai', tzOverride: '4',
    };
    const chart = castChart(dubai, { ayanMode: 'hourly' });
    expect(chart.offsetHrs).toBe(4);
  });

  it('Fix #2: restores Stage 2 Macro Progressed Eras inside [finderStart, finderEnd]', () => {
    const dishant = BOOK_REFERENCE_CHARTS[0].data;
    const natal = castChart(dishant, { ayanMode: 'hourly' });
    const kc = analyzeKhullarChart(natal);
    const marEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h7_marriage');
    const eras = evaluateStage2ErasInRange(natal, kc, '2025-01-01', '2028-12-31', marEv);
    expect(eras.length).toBeGreaterThanOrEqual(1);
    expect(eras[0].startYear).toBe(2025);
    expect(typeof eras[0].rl).toBe('string');
    expect(typeof eras[0].status).toBe('string');
  });

  it('Fix #4: New Chart creates clean empty events[] & Safe Save never overwrites distinct clients sharing a name', () => {
    const fresh = createBlankBirthProfile();
    expect(fresh.events).toEqual([]);
    expect(fresh.chartId).toBeTruthy();

    const amit1 = { name: 'Amit', gender: 'M', dob: '1990-05-10', tob: '08:15:00', place: 'Delhi', events: [] };
    const amit2 = { name: 'Amit', gender: 'M', dob: '1994-11-22', tob: '19:40:00', place: 'Mumbai', events: [] };
    const s1 = upsertSavedChart([], amit1);
    expect(s1.next).toHaveLength(1);
    expect(hasUnsavedChanges(s1.next, s1.entry.data)).toBe(false);

    const s2 = upsertSavedChart(s1.next, amit2);
    expect(s2.next).toHaveLength(2); // Distinct chartId / dob -> does NOT overwrite amit1!
    expect(getChartIdentityKey(s1.entry.data)).not.toBe(getChartIdentityKey(s2.entry.data));

    // Updating amit1 in place keeps total count at 2
    const s3 = upsertSavedChart(s2.next, { ...s1.entry.data, tob: '08:15:12' });
    expect(s3.next).toHaveLength(2);
    expect(s3.updated).toBe(true);
  });

  it('Fix #5 & #6: validates 24-hr times strictly, clamps Horary # to 1..2193, and groups all 126 audited events across 12 houses', () => {
    expect(isValidTimeStr('14:30:00')).toBe(true);
    expect(isValidTimeStr('9:05')).toBe(true);
    expect(isValidTimeStr('25:99:00')).toBe(false);
    expect(isValidTimeStr('12.45')).toBe(false);
    expect(normalizeTimeInput('9:05')).toBe('09:05:00');
    expect(normalizeTimeInput('bad', '12:00:00')).toBe('12:00:00');

    expect(clampHoraryNumber(0)).toBe(1);
    expect(clampHoraryNumber(-50)).toBe(1);
    expect(clampHoraryNumber(9999)).toBe(2193);
    expect(clampHoraryNumber(108.4)).toBe(108);

    const grouped = groupEventsByHouse(APPENDIX_B_EVENTS);
    expect(grouped).toHaveLength(12);
    const total = grouped.reduce((acc, g) => acc + g.items.length, 0);
    expect(total).toBe(APPENDIX_B_EVENTS.length);
    expect(total).toBe(126);
  });
});
