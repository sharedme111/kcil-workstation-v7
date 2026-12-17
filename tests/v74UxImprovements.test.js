import { describe, expect, it } from 'vitest';
import {
  POPULAR_EVENT_IDS, QUICK_SEARCH_CHIPS, countManualOverrides,
  filterSmartEvents, getDateRangePreset, getEventWindowRange, rankCalibrationRows,
} from '../src/engine/uxHelpers.js';

describe('v7.4 Product Engineering & UX Helpers', () => {
  it('defaults empty Smart Event Search to popular everyday goals (never H1 Disease/Unnatural Death)', () => {
    const defaults = filterSmartEvents('');
    expect(defaults).toHaveLength(POPULAR_EVENT_IDS.length);
    expect(defaults.some((e) => e.isDeath)).toBe(false);
    expect(defaults[0].id).toBe('h7_marriage');
    expect(QUICK_SEARCH_CHIPS.length).toBeGreaterThanOrEqual(6);
  });

  it('filters 115 Appendix B queries by keyword or house code cleanly', () => {
    const marr = filterSmartEvents('marriage');
    expect(marr.length).toBeGreaterThanOrEqual(3);
    const h10 = filterSmartEvents('h10');
    expect(h10.every((e) => e.house === 10)).toBe(true);
  });

  it('computes Quick Date-Range presets and ±1 yr Stored Life Event ranges accurately', () => {
    expect(getDateRangePreset('2026-12-17', 3)).toEqual({ start: '2026-12-17', end: '2029-12-17' });
    expect(getEventWindowRange('2023-09-17', 1)).toEqual({ start: '2022-01-01', end: '2024-12-31' });
  });

  it('ranks BTR calibration rows by Best Fit (Holdout -> Train -> BTR Score -> smallest |delta|)', () => {
    const rows = [
      { tob: '12:44:30', delta: -30, btrScore: 5, evRes: [true, false], trainPassed: 1, holdoutPassed: 0 },
      { tob: '12:45:00', delta: 0, btrScore: 5, evRes: [true, true], trainPassed: 1, holdoutPassed: 1 },
      { tob: '12:45:15', delta: 15, btrScore: 4, evRes: [true, true], trainPassed: 1, holdoutPassed: 1 },
    ];
    const ranked = rankCalibrationRows(rows);
    expect(ranked[0].tob).toBe('12:45:00');
    expect(ranked[0].isBestFit).toBe(true);
    expect(ranked[1].isBestFit).toBe(false);
  });

  it('counts active manual overrides accurately', () => {
    expect(countManualOverrides(null)).toBe(0);
    expect(countManualOverrides({ planets: { Su: '242.06', Mo: '' }, cusps: { 0: '330.9' } })).toBe(2);
  });
});
