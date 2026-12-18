import { beforeAll, describe, expect, it } from 'vitest';
import {
  closeSwissEph, detectDstAmbiguity, getSwissStatus, initSwissEph, isSwissEphReady,
} from '../src/ephemeris/swissWasm.js';
import {
  clearActiveDraft, createBlankBirthProfile, formatChartDisplayName,
  loadActiveDraft, parseCoordinateInput, parseFlexibleTimeInput,
  saveActiveDraft, validateBirthForm,
} from '../src/engine/uxHelpers.js';

describe('v7.11 Streamlined Birth Profile UX, Inline Validation, Autosave & swisseph-wasm@1.1.0', () => {
  beforeAll(async () => {
    await initSwissEph();
  });

  it('verifies swisseph-wasm@1.1.0 singleton status, closeSwissEph teardown, and clean re-init', async () => {
    expect(isSwissEphReady()).toBe(true);
    const status = getSwissStatus();
    expect(status.ready).toBe(true);
    expect(status.packageVersion).toBe('1.1.0');
    expect(status.error).toBeNull();

    // Clean close & re-initialization per swisseph-wasm 1.1 lifecycle guidance
    closeSwissEph();
    expect(isSwissEphReady()).toBe(false);
    await initSwissEph();
    expect(isSwissEphReady()).toBe(true);
  });

  it('parses flexible 12-hour AM/PM, compact 24-hour, and short times cleanly', () => {
    expect(parseFlexibleTimeInput('2:30 PM')).toBe('14:30:00');
    expect(parseFlexibleTimeInput('2:30:15 pm')).toBe('14:30:15');
    expect(parseFlexibleTimeInput('12:15 am')).toBe('00:15:00');
    expect(parseFlexibleTimeInput('12:00 pm')).toBe('12:00:00');
    expect(parseFlexibleTimeInput('1430')).toBe('14:30:00');
    expect(parseFlexibleTimeInput('090515')).toBe('09:05:15');
    expect(parseFlexibleTimeInput('9:5')).toBe('09:05:00');
    expect(parseFlexibleTimeInput('25:00')).toBeNull();
    expect(parseFlexibleTimeInput('13:00 pm')).toBeNull();
    expect(parseFlexibleTimeInput('')).toBeNull();
  });

  it('parses decimal and DMS coordinates while rejecting blank strings (eliminating Null Island 0,0 bug)', () => {
    expect(parseCoordinateInput('23.0225', 'lat')).toEqual({ valid: true, value: 23.0225, error: null });
    expect(parseCoordinateInput('-73.8167', 'lon')).toEqual({ valid: true, value: -73.8167, error: null });
    const dmsLat = parseCoordinateInput("23N01'21\"", 'lat');
    expect(dmsLat.valid).toBe(true);
    expect(dmsLat.value).toBeCloseTo(23 + 1 / 60 + 21 / 3600, 4);
    const dmsLon = parseCoordinateInput("73°49'12\"W", 'lon');
    expect(dmsLon.valid).toBe(true);
    expect(dmsLon.value).toBeCloseTo(-(73 + 49 / 60 + 12 / 3600), 4);

    // Blank input MUST NOT silently coerce to 0!
    expect(parseCoordinateInput('', 'lat').valid).toBe(false);
    expect(parseCoordinateInput('   ', 'lon').valid).toBe(false);
    expect(parseCoordinateInput('95', 'lat').valid).toBe(false);
    expect(parseCoordinateInput('185', 'lon').valid).toBe(false);
  });

  it('validates the full birth form including Nepal +5.75 offset, polar warnings, and optional blank Name', () => {
    const fresh = createBlankBirthProfile({ place: 'Kathmandu', lat: 27.7172, lon: 85.324, tzName: 'Asia/Kathmandu', tzOverride: '5.75' });
    expect(fresh.name).toBe('');
    expect(formatChartDisplayName(fresh)).toBe('Chart (1995-01-01)');

    const vOk = validateBirthForm(fresh, { tob: '2:30 PM', lat: '27.7172', lon: '85.324', tzOverride: '5.75' });
    expect(vOk.valid).toBe(true);
    expect(vOk.parsed.tob).toBe('14:30:00');
    expect(vOk.warnings.roundedTime).toBeTruthy();

    const vBad = validateBirthForm({ ...fresh, dob: '' }, { tob: 'bad', lat: '', lon: '200', tzOverride: '20' });
    expect(vBad.valid).toBe(false);
    expect(vBad.errorCount).toBe(5);
    expect(vBad.errors.dob).toBeTruthy();
    expect(vBad.errors.tob).toBeTruthy();
    expect(vBad.errors.lat).toBeTruthy();
    expect(vBad.errors.lon).toBeTruthy();
    expect(vBad.errors.tzOverride).toBeTruthy();

    const vPolar = validateBirthForm(fresh, { tob: '12:00:05', lat: '69.6492', lon: '18.9553', tzOverride: '1' });
    expect(vPolar.valid).toBe(true);
    expect(vPolar.warnings.polarLat).toBeTruthy();
  });

  it('detects spring-forward DST gap ambiguity cleanly', () => {
    // 2024-03-10 02:30:00 does not exist in America/New_York (clocks jumped 02:00 -> 03:00)
    const gap = detectDstAmbiguity('2024-03-10', '02:30:00', 'America/New_York', '');
    expect(gap.hasIssue).toBe(true);
    expect(gap.type).toBe('dst_gap');

    const normal = detectDstAmbiguity('2024-06-15', '12:00:00', 'America/New_York', '');
    expect(normal.hasIssue).toBe(false);
  });

  it('autosaves and restores active drafts safely and degrades gracefully on storage quota errors', () => {
    const store = new Map();
    const mockStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, v),
      removeItem: (k) => store.delete(k),
    };
    const birth = { name: 'Client A', gender: 'F', dob: '1992-08-15', tob: '06:45:12', place: 'Mumbai, India', lat: 19.076, lon: 72.8777, tzName: 'Asia/Kolkata', tzOverride: '' };
    const saved = saveActiveDraft({ birth, originalDob: birth.dob, originalTob: birth.tob }, mockStorage);
    expect(saved.ok).toBe(true);

    const loaded = loadActiveDraft(mockStorage);
    expect(loaded).not.toBeNull();
    expect(loaded.birth.name).toBe('Client A');

    clearActiveDraft(mockStorage);
    expect(loadActiveDraft(mockStorage)).toBeNull();

    // QuotaExceededError recovery
    const fullStorage = {
      setItem: () => {
        const err = new Error('Quota exceeded');
        err.name = 'QuotaExceededError';
        throw err;
      },
    };
    const fail = saveActiveDraft({ birth }, fullStorage);
    expect(fail.ok).toBe(false);
    expect(fail.error).toBe('Storage full');
  });
});
