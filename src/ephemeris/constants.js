export const DEG = Math.PI / 180;
export const RAD = 180 / Math.PI;
export const POLAR_CIRCLE_DEG = 66 + 33 / 60 + 39 / 3600;
export const DEFAULT_DASHA_YEAR_DAYS = 365.2422; // D10 (P1): Kalamsa Ch. 14 Book Default
export const KTAS_DASHA_YEAR_DAYS = 365.25;

export const getMsPerYear = (yearDays = DEFAULT_DASHA_YEAR_DAYS) => yearDays * 86400 * 1000;

export const STORAGE_KEY_CHARTS = 'khullar_kcil_saved_charts_v7';
export const STORAGE_KEY_THEME = 'khullar_kcil_theme_v7';
export const STORAGE_KEY_DRAFT = 'khullar_kcil_active_draft_v7';

export const PLANET_ORDER = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'];
export const PLANET_NAMES = {
  Su: 'Sun', Mo: 'Moon', Ma: 'Mars', Me: 'Mercury', Ju: 'Jupiter',
  Ve: 'Venus', Sa: 'Saturn', Ra: 'Rahu', Ke: 'Ketu',
};

export const DASHA_SEQ = ['Ke', 'Ve', 'Su', 'Mo', 'Ma', 'Ra', 'Ju', 'Sa', 'Me'];
export const DASHA_YRS = { Ke: 7, Ve: 20, Su: 6, Mo: 10, Ma: 7, Ra: 18, Ju: 16, Sa: 19, Me: 17 };
export const PLANET_YEARS = DASHA_YRS;

export const SIGNS = [
  { name: 'Aries', short: 'Ari', lord: 'Ma', modality: 'Movable', element: 'Fire', gender: 'M', violent: true },
  { name: 'Taurus', short: 'Tau', lord: 'Ve', modality: 'Fixed', element: 'Earth', gender: 'F', violent: true },
  { name: 'Gemini', short: 'Gem', lord: 'Me', modality: 'Common', element: 'Air', gender: 'M', violent: false },
  { name: 'Cancer', short: 'Can', lord: 'Mo', modality: 'Movable', element: 'Water', gender: 'F', violent: false },
  { name: 'Leo', short: 'Leo', lord: 'Su', modality: 'Fixed', element: 'Fire', gender: 'M', violent: true },
  { name: 'Virgo', short: 'Vir', lord: 'Me', modality: 'Common', element: 'Earth', gender: 'F', violent: false },
  { name: 'Libra', short: 'Lib', lord: 'Ve', modality: 'Movable', element: 'Air', gender: 'M', violent: false },
  { name: 'Scorpio', short: 'Sco', lord: 'Ma', modality: 'Fixed', element: 'Water', gender: 'F', violent: true },
  { name: 'Sagittarius', short: 'Sag', lord: 'Ju', modality: 'Common', element: 'Fire', gender: 'M', violent: true },
  { name: 'Capricorn', short: 'Cap', lord: 'Sa', modality: 'Movable', element: 'Earth', gender: 'F', violent: true },
  { name: 'Aquarius', short: 'Aqu', lord: 'Sa', modality: 'Fixed', element: 'Air', gender: 'M', violent: false },
  { name: 'Pisces', short: 'Pis', lord: 'Ju', modality: 'Common', element: 'Water', gender: 'F', violent: false },
];

// YTH Ch. 6 p. 395 6-sign Unnatural-Death list (Ari, Tau, Leo, Sco, Sag, Cap) vs BTC Ch. 3 p. 27 classical 2-sign Violent list (Ari, Sco)
export const VIOLENT_SIGNS = SIGNS.filter((s) => s.violent).map((s) => s.short);
export const CLASSICAL_VIOLENT_SIGNS = ['Ari', 'Sco'];

export const BADHAKA = {
  Movable: 11,
  Fixed: 9,
  Common: 7,
};

export const LONGEVITY_HOUSES = {
  primary: [1, 8],
  maraka: [2, 7],
  ayush: [1, 3, 8, 12],
  deathSupporting: [2, 7, 12, 8],
};

// Kalamsa Ch. 6 & YTH Ch. 6 Modality-Aware Longevity Houses:
// Life-giving: 1, 3, 5, 8 + 9 (if not Fixed) + 11 (if not Movable); Maraka: 2, 7, Badhaka
export function getLongevityHouseSets(ascSignIdx) {
  const mod = SIGNS[ascSignIdx % 12].modality;
  const badhaka = BADHAKA[mod] || 11;
  const life = [1, 3, 5, 8];
  if (mod !== 'Fixed') life.push(9);
  if (mod !== 'Movable') life.push(11);
  const maraka = Array.from(new Set([2, 7, badhaka]));
  return { modality: mod, badhaka, life, maraka };
}

// v7.6 R-35 Fix (Exact Your True Horoscope Ch. 2 p. 22 Table):
// Cyclic order repeating every 90 min from Sunrise:
// Earth (6m, Me, Wed, M) -> Water (12m, Mo/Ve, Mon/Fri, F) -> Fire (18m, Su/Ma, Sun/Tue, M)
// -> Air (24m, Sa, Sat, F) -> Akash (30m, Ju, Thu, M)
export const TATTVA_TABLE = [
  { key: 'Prithvi', name: 'Prithvi (Earth)', element: 'Earth', durationMin: 6, genderBias: 'M', planet: 'Me', weekdays: [3] },
  { key: 'Jal', name: 'Jala (Water)', element: 'Water', durationMin: 12, genderBias: 'F', planet: 'Mo/Ve', weekdays: [1, 5] },
  { key: 'Agni', name: 'Agni (Fire)', element: 'Fire', durationMin: 18, genderBias: 'M', planet: 'Su/Ma', weekdays: [0, 2] },
  { key: 'Vayu', name: 'Vayu (Air)', element: 'Air', durationMin: 24, genderBias: 'F', planet: 'Sa', weekdays: [6] },
  { key: 'Akash', name: 'Akash (Ether)', element: 'Ether', durationMin: 30, genderBias: 'M', planet: 'Ju', weekdays: [4] },
];

export const WEEKDAY_START_TATTVA = {
  0: 'Agni',    // Sunday (Sun - Fire)
  1: 'Jal',     // Monday (Moon - Water)
  2: 'Agni',    // Tuesday (Mars - Fire)
  3: 'Prithvi', // Wednesday (Mercury - Earth)
  4: 'Akash',   // Thursday (Jupiter - Akash)
  5: 'Jal',     // Friday (Venus - Water)
  6: 'Vayu',    // Saturday (Saturn - Air)
};

export const NAKSHATRAS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
  'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
];

export const TIMEZONE_PRESETS = [
  { tz: 'Asia/Kolkata', label: 'India (IST, UTC+5:30)' },
  { tz: 'Asia/Dubai', label: 'UAE / Gulf (UTC+4:00)' },
  { tz: 'Asia/Singapore', label: 'Singapore / MY (UTC+8:00)' },
  { tz: 'Asia/Tokyo', label: 'Japan (JST, UTC+9:00)' },
  { tz: 'Australia/Sydney', label: 'Sydney (AEST/AEDT)' },
  { tz: 'Europe/London', label: 'UK / London (GMT/BST)' },
  { tz: 'Europe/Berlin', label: 'Central Europe (CET/CEST)' },
  { tz: 'America/New_York', label: 'US Eastern (EST/EDT)' },
  { tz: 'America/Chicago', label: 'US Central (CST/CDT)' },
  { tz: 'America/Los_Angeles', label: 'US Pacific (PST/PDT)' },
  { tz: 'America/Toronto', label: 'Canada Eastern (EST/EDT)' },
  { tz: 'America/Sao_Paulo', label: 'Brazil / Sao Paulo (BRT)' },
  { tz: 'UTC', label: 'UTC (GMT+0:00)' },
  { tz: 'LMT', label: 'Local Mean Time (LMT = Lon/15, Pre-1900)' },
];

export const CITY_PRESETS = [
  { name: 'Morbi, India', lat: 22.81731, lon: 70.8377, tzName: 'Asia/Kolkata' },
  { name: 'Ahmedabad, India', lat: 23.0225, lon: 72.5714, tzName: 'Asia/Kolkata' },
  { name: 'New Delhi, India', lat: 28.6139, lon: 77.2090, tzName: 'Asia/Kolkata' },
  { name: 'Mumbai, India', lat: 19.0760, lon: 72.8777, tzName: 'Asia/Kolkata' },
  { name: 'Kolkata, India', lat: 22.5726, lon: 88.3639, tzName: 'Asia/Kolkata' },
  { name: 'Chennai, India', lat: 13.0827, lon: 80.2707, tzName: 'Asia/Kolkata' },
  { name: 'Bengaluru, India', lat: 12.9716, lon: 77.5946, tzName: 'Asia/Kolkata' },
  { name: 'Hyderabad, India', lat: 17.3850, lon: 78.4867, tzName: 'Asia/Kolkata' },
  { name: 'Pune, India', lat: 18.5204, lon: 73.8567, tzName: 'Asia/Kolkata' },
  { name: 'Surat, India', lat: 21.1702, lon: 72.8311, tzName: 'Asia/Kolkata' },
  { name: 'Vadodara, India', lat: 22.3072, lon: 73.1812, tzName: 'Asia/Kolkata' },
  { name: 'Jaipur, India', lat: 26.9124, lon: 75.7873, tzName: 'Asia/Kolkata' },
  { name: 'Lucknow, India', lat: 26.8467, lon: 80.9462, tzName: 'Asia/Kolkata' },
  { name: 'Chandigarh, India', lat: 30.7333, lon: 76.7794, tzName: 'Asia/Kolkata' },
  { name: 'Indore, India', lat: 22.7196, lon: 75.8577, tzName: 'Asia/Kolkata' },
  { name: 'Madurai, India', lat: 9.935556, lon: 78.130556, tzName: 'Asia/Kolkata' },
  { name: 'Dubai, UAE', lat: 25.2048, lon: 55.2708, tzName: 'Asia/Dubai' },
  { name: 'London, UK', lat: 51.5074, lon: -0.1278, tzName: 'Europe/London' },
  { name: 'Berlin, Germany', lat: 52.5200, lon: 13.4050, tzName: 'Europe/Berlin' },
  { name: 'New York, USA', lat: 40.7128, lon: -74.0060, tzName: 'America/New_York' },
  { name: 'Los Angeles, USA', lat: 34.0522, lon: -118.2437, tzName: 'America/Los_Angeles' },
  { name: 'Toronto, Canada', lat: 43.6532, lon: -79.3832, tzName: 'America/Toronto' },
  { name: 'Southampton, NY', lat: 40.884167, lon: -72.3900, tzName: 'America/New_York' },
  { name: 'Sao Paulo, Brazil', lat: -23.533333, lon: -46.616667, tzName: 'America/Sao_Paulo' },
  { name: 'Singapore', lat: 1.3521, lon: 103.8198, tzName: 'Asia/Singapore' },
  { name: 'Tokyo, Japan', lat: 35.6762, lon: 139.6503, tzName: 'Asia/Tokyo' },
  { name: 'Sydney, Australia', lat: -33.8688, lon: 151.2093, tzName: 'Australia/Sydney' },
];

// v7.6 AI-01 Fix: Verified rectified birth data directly from YTH Ch. 5-6 & Kalamsa Ch. 14
export const BOOK_REFERENCE_CHARTS = [
  {
    id: 'dishant',
    label: 'Dishant (Morbi, 1999)',
    data: {
      name: 'Dishant', gender: 'M', dob: '1999-12-18', tob: '12:45:00',
      place: 'Morbi, India', lat: 22.81731, lon: 70.8377, tzName: 'Asia/Kolkata', tzOverride: '',
      events: [
        { id: 'e1', label: 'Engagement', date: '2023-09-17', eventId: 'h7_engagement' },
        { id: 'e2', label: 'Breakup', date: '2024-02-15', eventId: 'h7_divorce' },
      ],
    },
  },
  {
    id: 'jackie',
    label: 'Jacqueline Kennedy (YTH Fig 5.3, Rectified)',
    data: {
      name: 'Jacqueline Kennedy', gender: 'F', dob: '1929-07-28', tob: '14:28:02',
      place: 'Southampton, NY', lat: 40.884167, lon: -72.3900, tzName: 'America/New_York', tzOverride: '-4',
      events: [
        { id: 'e1', label: '1st Marriage (JFK)', date: '1953-09-12', eventId: 'h7_marriage' },
        { id: 'e2', label: '1st Child (Caroline)', date: '1957-11-27', eventId: 'h5_childbirth' },
        { id: 'e3', label: '2nd Marriage (Onassis)', date: '1968-10-20', eventId: 'h9_second_marriage' },
      ],
    },
  },
  {
    id: 'delhi_native',
    label: 'Karolbagh Delhi Native (YTH Fig 5.9, 1949)',
    data: {
      name: 'Karolbagh Delhi Native', gender: 'M', dob: '1949-02-26', tob: '12:15:34',
      place: 'Karolbagh, Delhi', lat: 28.666667, lon: 77.183333, tzName: 'Asia/Kolkata', tzOverride: '5.5',
      events: [
        { id: 'e1', label: 'Marriage', date: '1971-05-23', eventId: 'h7_marriage' },
        { id: 'e2', label: '1st Child (Female)', date: '1974-06-07', eventId: 'h5_childbirth' },
      ],
    },
  },
  {
    id: 'madurai_twin2',
    label: 'Madurai Twin-2 (YTH Fig 6.1, 1978)',
    data: {
      name: 'Madurai Twin-2', gender: 'M', dob: '1978-04-30', tob: '11:02:07',
      place: 'Madurai, India', lat: 9.935556, lon: 78.130556, tzName: 'Asia/Kolkata', tzOverride: '5.5',
      events: [
        { id: 'e1', label: 'First Job (Engineer)', date: '2000-03-07', eventId: 'h6_job' },
        { id: 'e2', label: 'Marriage', date: '2011-03-21', eventId: 'h7_marriage' },
      ],
    },
  },
  {
    id: 'senna',
    label: 'Ayrton Senna (Kalamsa Fig 14.7, Rectified)',
    data: {
      name: 'Ayrton Senna', gender: 'M', dob: '1960-03-21', tob: '02:35:22',
      place: 'Sao Paulo, Brazil', lat: -23.533333, lon: -46.616667, tzName: 'America/Sao_Paulo', tzOverride: '-3',
      events: [{ id: 'e1', label: 'Fatal Crash (Imola)', date: '1994-05-01', eventId: 'h8_death_acc' }],
    },
  },
];

export const norm360 = (x) => ((x % 360) + 360) % 360;

// v7.6 AI-06 Fix: Carry seconds -> minutes -> degrees cleanly so 12°59'59.8" never formats as 12°60'00"
export function toDMS(deg) {
  const totalSec = Math.round(norm360(deg) * 3600) % 1296000;
  const dd = Math.floor(totalSec / 3600);
  const rem = totalSec % 3600;
  const mm = Math.floor(rem / 60);
  const ss = rem % 60;
  return `${String(dd).padStart(2, '0')}°${String(mm).padStart(2, '0')}′${String(ss).padStart(2, '0')}″`;
}

export function toSignDMS(deg) {
  const d = norm360(deg);
  const totalSec = Math.round(d * 3600) % 1296000;
  const sIdx = Math.floor(totalSec / 108000) % 12;
  const withinSignDeg = (totalSec % 108000) / 3600;
  return `${SIGNS[sIdx].short} ${toDMS(withinSignDeg)}`;
}
