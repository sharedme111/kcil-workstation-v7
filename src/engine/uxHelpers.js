import { APPENDIX_B_EVENTS } from '../data/appendixB.js';
import { CITY_PRESETS } from '../ephemeris/constants.js';

export const POPULAR_EVENT_IDS = [
  'h7_marriage',
  'h6_job',
  'h10_promotion',
  'h2_wealth',
  'h4_property',
  'h9_foreign_travel',
  'h9_higher_edu',
  'h5_childbirth',
];

export const QUICK_SEARCH_CHIPS = [
  { label: 'Marriage', query: 'marriage' },
  { label: 'Career & Job', query: 'job' },
  { label: 'Finance', query: 'wealth' },
  { label: 'Property', query: 'property' },
  { label: 'Foreign', query: 'foreign' },
  { label: 'Transfer / Retire', query: 'transfer' },
  { label: 'Education', query: 'edu' },
  { label: 'Health', query: 'disease' },
];

export function filterSmartEvents(queryText, limit = 12) {
  const q = (queryText || '').trim().toLowerCase();
  if (!q) {
    return POPULAR_EVENT_IDS
      .map((id) => APPENDIX_B_EVENTS.find((e) => e.id === id))
      .filter(Boolean);
  }
  return APPENDIX_B_EVENTS
    .filter((e) => e.name.toLowerCase().includes(q) || `h${e.house}`.includes(q) || (e.id && e.id.toLowerCase().includes(q)))
    .slice(0, limit);
}

// Group Appendix B events cleanly by House 1..12 for <EventPicker />
export function groupEventsByHouse(events = APPENDIX_B_EVENTS) {
  const HOUSE_LABELS = {
    1: 'H1 — Self, Health & Fame',
    2: 'H2 — Wealth, Finance & Family',
    3: 'H3 — Travel, Contracts & Job Switch',
    4: 'H4 — Property, Vehicles & Basic Study',
    5: 'H5 — Children, Love & Research',
    6: 'H6 — Job, Exams, Loans & Health',
    7: 'H7 — Marriage, Divorce & Partnership',
    8: 'H8 — Inheritance, Occult & Critical',
    9: 'H9 — Higher Study, Foreign & Politics',
    10: 'H10 — Career, Promotion, Transfer & Retire',
    11: 'H11 — Gains, Desires & Friends',
    12: 'H12 — Foreign PR, Hospital & Raids',
  };
  const map = new Map();
  for (let h = 1; h <= 12; h++) map.set(h, { house: h, label: HOUSE_LABELS[h], items: [] });
  for (const ev of events) {
    if (map.has(ev.house)) map.get(ev.house).items.push(ev);
  }
  return Array.from(map.values()).filter((g) => g.items.length > 0);
}

// v7.9.1 V-02 Fix: Strict YYYY-MM-DD validator preventing NaN crashes when a <input type="date"> is cleared
export function isValidDateStr(str) {
  if (typeof str !== 'string') return false;
  const m = str.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (y < 1000 || y > 2999 || mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && (dt.getUTCMonth() + 1) === mo && dt.getUTCDate() === d;
}

export function normalizeDateInput(str, fallback = '2000-01-01') {
  return isValidDateStr(str) ? str.trim() : fallback;
}

// Strict HH:MM or HH:MM:SS validator (00:00:00 .. 23:59:59)
export function isValidTimeStr(str) {
  if (typeof str !== 'string') return false;
  const m = str.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return false;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  const ss = m[3] !== undefined ? Number(m[3]) : 0;
  return hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59 && ss >= 0 && ss <= 59;
}

export function normalizeTimeInput(str, fallback = '12:00:00') {
  if (!isValidTimeStr(str)) return fallback;
  const parts = str.trim().split(':').map((v) => Number(v));
  const hh = String(parts[0]).padStart(2, '0');
  const mm = String(parts[1]).padStart(2, '0');
  const ss = String(parts[2] ?? 0).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function clampHoraryNumber(val) {
  const n = Math.round(Number(val));
  if (Number.isNaN(n) || n < 1) return 1;
  if (n > 2193) return 2193;
  return n;
}

// Clean "New Chart" factory (empty events array so previous preset's life events never leak!)
export function createBlankBirthProfile(cityPreset = CITY_PRESETS[1]) {
  return {
    chartId: `chart_${Date.now()}`,
    name: 'New Native',
    gender: 'M',
    dob: '1995-01-01',
    tob: '12:00:00',
    place: cityPreset.name,
    lat: cityPreset.lat,
    lon: cityPreset.lon,
    tzName: cityPreset.tzName,
    tzOverride: '',
    events: [],
  };
}

// Safe chart identity & upsert (never silently overwrites a different client who shares the same first name!)
export function getChartIdentityKey(b) {
  if (!b) return '';
  if (b.chartId) return String(b.chartId);
  return `${(b.name || '').trim().toLowerCase()}|${b.dob || ''}|${b.tob || ''}`;
}

export function upsertSavedChart(savedCharts = [], birthData) {
  const chartId = birthData.chartId || `chart_${Date.now()}`;
  const dataToSave = { ...birthData, chartId };
  const targetKey = getChartIdentityKey(dataToSave);
  const existingIdx = savedCharts.findIndex((item) => getChartIdentityKey(item.data) === targetKey);
  const entry = {
    id: existingIdx >= 0 ? savedCharts[existingIdx].id : Date.now(),
    savedAt: new Date().toISOString().slice(0, 10),
    data: dataToSave,
  };
  if (existingIdx >= 0) {
    const next = [...savedCharts];
    next[existingIdx] = entry;
    return { next, entry, updated: true };
  }
  return { next: [entry, ...savedCharts], entry, updated: false };
}

export function hasUnsavedChanges(savedCharts = [], currentBirth) {
  const key = getChartIdentityKey(currentBirth);
  const found = savedCharts.find((item) => getChartIdentityKey(item.data) === key);
  if (!found) return true;
  return JSON.stringify(found.data) !== JSON.stringify(currentBirth);
}

// v7.9.1 V-10 Fix: Clamp Feb 29 to Feb 28 on non-leap target years
export function getDateRangePreset(todayStr, yearsAhead = 3) {
  const safeStart = normalizeDateInput(todayStr, '2026-01-01');
  const [y, m, d] = safeStart.split('-').map(Number);
  const start = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const endY = y + Number(yearsAhead);
  const maxDay = new Date(Date.UTC(endY, m, 0)).getUTCDate();
  const clampedD = Math.min(d, maxDay);
  const end = `${endY}-${String(m).padStart(2, '0')}-${String(clampedD).padStart(2, '0')}`;
  return { start, end };
}

export function getEventWindowRange(eventDateStr, padYears = 1) {
  const [y] = (eventDateStr || '2024-01-01').split('-').map(Number);
  return {
    start: `${y - padYears}-01-01`,
    end: `${y + padYears}-12-31`,
  };
}

export function rankCalibrationRows(rows = []) {
  const scored = rows.map((r) => {
    const trainScore = r.trainPassed ?? r.evRes.filter(Boolean).length;
    const holdoutScore = r.holdoutPassed ?? 0;
    const composite = holdoutScore * 1000 + trainScore * 100 + r.btrScore * 10;
    return { ...r, _composite: composite };
  });
  const maxComposite = scored.reduce((m, r) => Math.max(m, r._composite), -1);
  return scored
    .map((r) => ({ ...r, isBestFit: maxComposite > 0 && r._composite === maxComposite }))
    .sort((a, b) => (b._composite - a._composite) || (Math.abs(a.delta) - Math.abs(b.delta)));
}

export function countManualOverrides(overrides) {
  if (!overrides) return 0;
  const pCount = Object.values(overrides.planets || {}).filter((v) => v !== '' && v !== undefined && v !== null).length;
  const cCount = Object.values(overrides.cusps || {}).filter((v) => v !== '' && v !== undefined && v !== null).length;
  return pCount + cCount;
}
