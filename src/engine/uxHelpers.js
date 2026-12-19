import { APPENDIX_B_EVENTS } from '../data/appendixB.js';
import { CITY_PRESETS, PLANET_NAMES, POLAR_CIRCLE_DEG, STORAGE_KEY_DRAFT } from '../ephemeris/constants.js';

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

// Clean "New Chart" factory — inherits user's preferred city/timezone, makes Name optional, empty events[]
export function createBlankBirthProfile(cityPreset = CITY_PRESETS[1]) {
  const loc = cityPreset || CITY_PRESETS[1];
  return {
    chartId: `chart_${Date.now()}`,
    name: '',
    gender: 'M',
    dob: '1995-01-01',
    tob: '12:00:00',
    place: loc.place || loc.name || CITY_PRESETS[1].name,
    lat: loc.lat ?? CITY_PRESETS[1].lat,
    lon: loc.lon ?? CITY_PRESETS[1].lon,
    tzName: loc.tzName || CITY_PRESETS[1].tzName,
    tzOverride: loc.tzOverride ?? '',
    isApproxTime: false,
    events: [],
  };
}

export function formatChartDisplayName(birth) {
  const trimmed = (birth?.name || '').trim();
  if (trimmed) return trimmed;
  return birth?.dob ? `Chart (${birth.dob})` : 'Untitled Chart';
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


// =========================================================================
// v7.11 UX Form Helpers: Forgiving Time/Coord Parsers, Inline Validation & Safe Autosave
// =========================================================================

// Accepts "14:30", "14:30:15", "2:30 PM", "2:30:15 pm", "12:15 am", "1430", "9:5" -> "HH:MM:SS" or null
export function parseFlexibleTimeInput(str) {
  if (typeof str !== 'string') return null;
  const raw = str.trim();
  if (!raw) return null;

  // Compact 4-digit or 6-digit 24-hr military time (e.g. "1430", "090515")
  const compact = raw.match(/^(\d{2})(\d{2})(\d{2})?$/);
  if (compact) {
    const hh = Number(compact[1]);
    const mm = Number(compact[2]);
    const ss = compact[3] !== undefined ? Number(compact[3]) : 0;
    if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59 && ss >= 0 && ss <= 59) {
      return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
    }
    return null;
  }

  // Flexible HH:MM(:SS) with optional AM/PM
  const m = raw.match(/^(\d{1,2})[:.](\d{1,2})(?:[:.](\d{1,2}))?\s*(am|pm|a\.m\.|p\.m\.)?$/i);
  if (!m) return null;
  let hh = Number(m[1]);
  const mm = Number(m[2]);
  const ss = m[3] !== undefined ? Number(m[3]) : 0;
  const mer = m[4] ? m[4].replace(/\./g, '').toLowerCase() : null;

  if (mm < 0 || mm > 59 || ss < 0 || ss > 59) return null;
  if (mer) {
    if (hh < 1 || hh > 12) return null;
    if (mer === 'pm' && hh !== 12) hh += 12;
    if (mer === 'am' && hh === 12) hh = 0;
  } else if (hh < 0 || hh > 23) {
    return null;
  }
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

// Accepts decimal ("23.0225", "-73.8167") OR DMS ("23°01'21"N", "23N01'21", "72E34", "73W49'12"")
// Never turns empty string "" into 0 (fixes Null Island bug!)
export function parseCoordinateInput(val, axis = 'lat') {
  const maxAbs = axis === 'lat' ? 90 : 180;
  if (typeof val === 'number') {
    if (!Number.isFinite(val) || Math.abs(val) > maxAbs) {
      return { valid: false, value: null, error: `${axis === 'lat' ? 'Latitude' : 'Longitude'} must be between -${maxAbs}° and +${maxAbs}°.` };
    }
    return { valid: true, value: Number(val.toFixed(6)), error: null };
  }
  if (typeof val !== 'string') {
    return { valid: false, value: null, error: `Enter a valid ${axis === 'lat' ? 'latitude' : 'longitude'}.` };
  }
  const raw = val.trim();
  if (!raw) {
    return { valid: false, value: null, error: `${axis === 'lat' ? 'Latitude' : 'Longitude'} is required (cannot be blank).` };
  }

  // Plain signed decimal
  if (/^[+-]?\d+(?:\.\d+)?$/.test(raw)) {
    const num = Number(raw);
    if (!Number.isFinite(num) || Math.abs(num) > maxAbs) {
      return { valid: false, value: null, error: `${axis === 'lat' ? 'Latitude' : 'Longitude'} must be between -${maxAbs}° and +${maxAbs}°.` };
    }
    return { valid: true, value: Number(num.toFixed(6)), error: null };
  }

  // DMS formats: 23N01'21", 23°01'21"N, 72E34, 40 42 N
  const hemiPat = axis === 'lat' ? '([NS])' : '([EW])';
  const reMid = new RegExp(`^(\\d{1,3})\\s*${hemiPat}\\s*(\\d{1,2})(?:\\s*['’:\\s]\\s*(\\d{1,2}(?:\\.\\d+)?))?["”]?$`, 'i');
  const reEnd = new RegExp(`^(\\d{1,3})[°\\s:]+(\\d{1,2})(?:['’\\s:]+(\\d{1,2}(?:\\.\\d+)?))?["”\\s]*${hemiPat}$`, 'i');
  const m1 = raw.match(reMid);
  const m2 = !m1 ? raw.match(reEnd) : null;

  let deg; let min; let sec; let hemi;
  if (m1) {
    deg = Number(m1[1]); hemi = m1[2].toUpperCase(); min = Number(m1[3]); sec = m1[4] ? Number(m1[4]) : 0;
  } else if (m2) {
    deg = Number(m2[1]); min = Number(m2[2]); sec = m2[3] ? Number(m2[3]) : 0; hemi = m2[4].toUpperCase();
  } else {
    return {
      valid: false,
      value: null,
      error: axis === 'lat' ? "Use decimal (23.0225) or DMS (23N01'21\")." : "Use decimal (72.5714) or DMS (72E34'17\").",
    };
  }
  if (min >= 60 || sec >= 60) {
    return { valid: false, value: null, error: 'Minutes and seconds must be below 60.' };
  }
  const sign = (hemi === 'S' || hemi === 'W') ? -1 : 1;
  const dec = sign * (deg + min / 60 + sec / 3600);
  if (Math.abs(dec) > maxAbs) {
    return { valid: false, value: null, error: `${axis === 'lat' ? 'Latitude' : 'Longitude'} must be between -${maxAbs}° and +${maxAbs}°.` };
  }
  return { valid: true, value: Number(dec.toFixed(6)), error: null };
}

// India standardized IST (UTC+05:30) on 1906-01-01 (and swissWasm.js models 1942-1945 WWII War Time).
export function needsPre1950LmtWarning(dob, tzName, tzOverride) {
  if (!dob || !isValidDateStr(dob)) return false;
  if (tzOverride !== '' && tzOverride !== null && tzOverride !== undefined) return false;
  if (tzName === 'LMT' || tzName === 'UTC') return false;
  if (tzName === 'Asia/Kolkata' && dob >= '1906-01-01') return false;
  return dob < '1950-01-01';
}

export function validateBirthForm(birth, rawInputs = {}, todayStr = null) {
  const errors = {};
  const warnings = {};

  if (!isValidDateStr(birth?.dob)) {
    errors.dob = 'Enter a valid calendar date (YYYY-MM-DD).';
  } else {
    const yr = Number(birth.dob.slice(0, 4));
    if (yr < 1800 || yr > 2400) warnings.outOfRange = 'Outside bundled SwissEph .se1 range (1800–2400 AD).';
    if (needsPre1950LmtWarning(birth.dob, birth.tzName, birth.tzOverride)) {
      warnings.pre1950 = 'Pre-1950 birth: consider Local Mean Time (LMT) or a manual UTC offset.';
    }
    if (todayStr && birth.dob > todayStr) {
      warnings.futureDate = 'Birth date is in the future (ok for muhurta/forecasting).';
    }
  }

  const tobRaw = rawInputs.tob !== undefined ? rawInputs.tob : birth?.tob;
  const parsedTob = parseFlexibleTimeInput(tobRaw);
  if (!parsedTob) {
    errors.tob = 'Enter a valid time (e.g., 14:30, 14:30:15, or 2:30 PM).';
  } else {
    const [, mm, ss] = parsedTob.split(':').map(Number);
    if (birth?.isApproxTime || (ss === 0 && mm % 5 === 0)) {
      warnings.roundedTime = 'Approximate / rounded birth time — calibrate in Easy-Facts BTR before exact timing.';
    }
  }

  const latRaw = rawInputs.lat !== undefined ? rawInputs.lat : birth?.lat;
  const latRes = parseCoordinateInput(latRaw, 'lat');
  if (!latRes.valid) errors.lat = latRes.error;
  else if (Math.abs(latRes.value) > POLAR_CIRCLE_DEG) {
    warnings.polarLat = 'Above Polar Circle (66°33′) — chart auto-switches to Topocentric cusps.';
  }

  const lonRaw = rawInputs.lon !== undefined ? rawInputs.lon : birth?.lon;
  const lonRes = parseCoordinateInput(lonRaw, 'lon');
  if (!lonRes.valid) errors.lon = lonRes.error;

  const tzRaw = rawInputs.tzOverride !== undefined ? rawInputs.tzOverride : birth?.tzOverride;
  if (tzRaw !== '' && tzRaw !== null && tzRaw !== undefined) {
    const num = Number(tzRaw);
    if (!Number.isFinite(num) || num < -12 || num > 14) {
      errors.tzOverride = 'UTC offset must be between -12 and +14 hours (e.g., 5.5, 5.75, -5).';
    }
  }

  const errorCount = Object.keys(errors).length;
  return {
    valid: errorCount === 0,
    errorCount,
    errors,
    warnings,
    parsed: {
      tob: parsedTob,
      lat: latRes.value,
      lon: lonRes.value,
    },
  };
}

// Safe localStorage draft autosave (handles Safari Private Mode & QuotaExceededError gracefully)
export function saveActiveDraft(payload, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return { ok: false, error: 'Storage unavailable' };
  try {
    const wrapped = {
      version: 1,
      savedAt: new Date().toISOString(),
      ...payload,
    };
    storage.setItem(STORAGE_KEY_DRAFT, JSON.stringify(wrapped));
    return { ok: true, savedAt: wrapped.savedAt, error: null };
  } catch (err) {
    return { ok: false, error: err?.name === 'QuotaExceededError' ? 'Storage full' : 'Private/restricted storage' };
  }
}

export function loadActiveDraft(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY_DRAFT);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.birth || !isValidDateStr(parsed.birth.dob) || !isValidTimeStr(parsed.birth.tob)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearActiveDraft(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return;
  try { storage.removeItem(STORAGE_KEY_DRAFT); } catch { /* noop */ }
}

// =========================================================================
// v8.1 Beginner-First Plain-English Helpers (Dates, 12h Clock, Planet Names, Status Labels & Timing Summary)
// =========================================================================

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const PLAIN_STATUS_LABELS = {
  DIRECT: 'Strong Yes',
  INDIRECT: 'Yes (Indirect)',
  PASS: 'Passed',
  CO_RULER_PASS: 'Active Match',
  SUPPORT: 'Supporting',
  WEAK_PROMISE: 'Possible (With Effort)',
  OBSTRUCTED: 'Yes (With Delay)',
  MODERATE: 'Moderate',
  CONTRADICTORY_NODE: 'Mixed Signal',
  DENIED: 'Not Promised',
  HIGH_RISK: 'High Caution',
  CLEAR: 'Clear',
  ASCENDANT: 'Depends on Topic',
  NEUTRAL: 'Neutral',
  FAIL: 'Not Active',
};

export function getPlainStatusLabel(status) {
  return PLAIN_STATUS_LABELS[status] || status;
}

export function formatPlanetName(code) {
  return PLANET_NAMES[code] || code;
}

export function formatPlanetChain(codes = [], sep = ' – ') {
  return (codes || []).filter(Boolean).map((c) => PLANET_NAMES[c] || c).join(sep);
}

export function formatFriendlyDate(dateStr) {
  if (!isValidDateStr(dateStr)) return dateStr || '';
  const [y, m, d] = dateStr.split('-').map(Number);
  return `${SHORT_MONTHS[m - 1]} ${d}, ${y}`;
}

export function formatFriendlyDateRange(startStr, endStr) {
  if (!isValidDateStr(startStr) || !isValidDateStr(endStr)) return `${startStr || ''} – ${endStr || ''}`;
  const [y1, m1, d1] = startStr.split('-').map(Number);
  const [y2, m2, d2] = endStr.split('-').map(Number);
  if (y1 === y2 && m1 === m2 && d1 === d2) return `${SHORT_MONTHS[m1 - 1]} ${d1}, ${y1}`;
  if (y1 === y2) return `${SHORT_MONTHS[m1 - 1]} ${d1} – ${SHORT_MONTHS[m2 - 1]} ${d2}, ${y1}`;
  return `${SHORT_MONTHS[m1 - 1]} ${d1}, ${y1} – ${SHORT_MONTHS[m2 - 1]} ${d2}, ${y2}`;
}

export function formatFriendlyTime12h(timeStr) {
  if (!timeStr) return '';
  const m = String(timeStr).match(/^(\d{1,2}):(\d{2})/);
  if (!m) return timeStr;
  let hh = Number(m[1]);
  const mm = m[2];
  const suffix = hh >= 12 ? 'PM' : 'AM';
  hh = hh % 12 || 12;
  return `${hh}:${mm} ${suffix}`;
}

export function formatCheckpointLabel(hitTime) {
  if (!hitTime) return 'Day match';
  const hh = Number(String(hitTime).slice(0, 2));
  if (hh < 6) return 'Early morning';
  if (hh < 12) return 'Morning';
  if (hh < 18) return 'Afternoon';
  return 'Evening';
}

export function isDaytimeClockSlot(timeStr) {
  if (!timeStr) return true;
  const hh = Number(String(timeStr).slice(0, 2));
  return hh >= 7 && hh <= 21;
}

export function getDefaultTimingRange(todayStr, yearsAhead = 3) {
  return getDateRangePreset(normalizeDateInput(todayStr, '2026-01-01'), yearsAhead);
}

// Build a single plain-English answer card for Exact Timing (zero jargon required!)
export function buildPlainTimingSummary({
  selectedEvent,
  natalPromise,
  topWindows = [],
  finderDayRows = [],
  finderLagnaRows = [],
  finderSelectedDay = null,
  btrIntegrity = null,
}) {
  const name = selectedEvent?.name || 'this event';
  const overall = natalPromise?.overall || 'FAIL';
  const denied = overall === 'DENIED';
  const topWin = topWindows[0] || null;
  const birthTimeApproximate = Boolean(btrIntegrity && (btrIntegrity.isRounded || btrIntegrity.score < 4));

  let verdictHeadline = `${getPlainStatusLabel(overall)} for ${name}`;
  if (overall === 'DIRECT') verdictHeadline = `Strong Yes — ${name} is clearly supported in this chart`;
  else if (overall === 'INDIRECT') verdictHeadline = `Yes — ${name} is supported in this chart`;
  else if (overall === 'OBSTRUCTED') verdictHeadline = `Yes, with some delay or extra effort — ${name} is possible`;
  else if (overall === 'WEAK_PROMISE') verdictHeadline = `Possible with steady effort — ${name} has a mild signal`;
  else if (overall === 'CONTRADICTORY_NODE') verdictHeadline = `Mixed signal — ${name} depends heavily on timing`;
  else if (denied) verdictHeadline = `Not Promised — this chart resists ${name}`;

  const bestPeriodText = topWin
    ? formatFriendlyDateRange(topWin.startStr, topWin.endStr)
    : null;
  const bestPeriodPlanets = topWin
    ? formatPlanetChain([topWin.md, topWin.ad, topWin.pd])
    : null;

  const topDays = (finderDayRows || []).slice(0, 4).map((d) => ({
    date: d.date,
    label: formatFriendlyDate(d.date),
    score: d.dayScore,
    partOfDay: formatCheckpointLabel(d.hitTime),
  }));

  const daytimeSlots = (finderLagnaRows || []).filter((l) => isDaytimeClockSlot(l.startTime || l.time));
  const bestHoursPool = daytimeSlots.length > 0 ? daytimeSlots : (finderLagnaRows || []);
  const bestHours = bestHoursPool.slice(0, 3).map((l) => {
    const start12 = formatFriendlyTime12h(l.startTime || l.time);
    const end12 = l.endTime && l.endTime !== (l.startTime || l.time) ? formatFriendlyTime12h(l.endTime) : null;
    return {
      date: l.date,
      time: l.time,
      label: end12 ? `${start12} – ${end12}` : start12,
      score: l.score,
      daytime: isDaytimeClockSlot(l.startTime || l.time),
    };
  });

  const caution = birthTimeApproximate
    ? 'Your birth time appears rounded or unverified. Broad month ranges are still useful, but verify your birth time in "Check My Birth Time" before relying on exact hours.'
    : null;

  return {
    denied,
    verdictHeadline,
    verdictLabel: getPlainStatusLabel(overall),
    bestPeriodText,
    bestPeriodPlanets,
    bestPeriodScore: topWin?.convergenceScore ?? null,
    bestPeriodTier: topWin?.convergenceTier ?? null,
    topDays,
    selectedDayLabel: finderSelectedDay ? formatFriendlyDate(finderSelectedDay) : (topDays[0]?.label || null),
    bestHours,
    caution,
  };
}
