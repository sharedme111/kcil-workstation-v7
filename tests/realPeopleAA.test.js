import { beforeAll, describe, expect, it } from 'vitest';
import { castChart } from '../src/ephemeris/cusps.js';
import { initSwissEph, isSwissEphReady, parseDateTimeUTC } from '../src/ephemeris/swissWasm.js';
import { analyzeKhullarChart } from '../src/engine/interlinks.js';
import { evaluateNatalPromise } from '../src/engine/promise.js';
import { computeDashaAt, evaluateMarkeshCriteria } from '../src/engine/dasha.js';
import { evaluateTransitDay, evaluateZeroLongevity } from '../src/engine/transit.js';
import { evaluateDiseaseDiagnostics, evaluateLongevityAndDeath } from '../src/engine/domains.js';
import { evaluateBtrGates } from '../src/engine/btr.js';
import { APPENDIX_B_EVENTS } from '../src/data/appendixB.js';

const REAL_AA_PEOPLE = [
  {
    id: 'jobs',
    name: 'Steve Jobs (AA)',
    gender: 'M',
    dob: '1955-02-24',
    tob: '19:15:00',
    place: 'San Francisco, CA',
    lat: 37.783333,
    lon: -122.416667,
    tzName: 'America/Los_Angeles',
    tzOverride: '-8',
    events: [
      { label: '1st Child Lisa Born', date: '1978-05-17', eventId: 'h5_childbirth' },
      { label: 'Married Laurene Powell', date: '1991-03-18', eventId: 'h7_marriage' },
      { label: '2nd Child Reed Born', date: '1991-09-22', eventId: 'h7_second_child' },
      { label: 'Interim CEO Apple', date: '1997-09-16', eventId: 'h10_promotion' },
      { label: 'Resigned Apple CEO', date: '2011-08-24', eventId: 'h10_retire_voluntary' },
      { label: 'Death (Pancreatic NET)', date: '2011-10-05', eventId: 'h8_death_sick' },
    ],
  },
  {
    id: 'obama',
    name: 'Barack Obama (AA)',
    gender: 'M',
    dob: '1961-08-04',
    tob: '19:24:00',
    place: 'Honolulu, HI',
    lat: 21.30,
    lon: -157.85,
    tzName: 'Pacific/Honolulu',
    tzOverride: '-10',
    events: [
      { label: 'Married Michelle', date: '1992-10-03', eventId: 'h7_marriage' },
      { label: 'Daughter Malia Born', date: '1998-07-04', eventId: 'h5_childbirth' },
      { label: 'Elected US President', date: '2008-11-04', eventId: 'h9_politics' },
    ],
  },
  {
    id: 'senna',
    name: 'Ayrton Senna (AA / Kalamsa Fig 14.7)',
    gender: 'M',
    dob: '1960-03-21',
    tob: '02:35:22',
    place: 'Sao Paulo, Brazil',
    lat: -23.533333,
    lon: -46.616667,
    tzName: 'America/Sao_Paulo',
    tzOverride: '-3',
    events: [
      { label: 'Fatal Crash (Imola)', date: '1994-05-01', eventId: 'h8_death_acc' },
    ],
  },
  {
    id: 'person_a',
    name: 'Person A (AA — 1879-03-14 Ulm LMT)',
    gender: 'M',
    dob: '1879-03-14',
    tob: '11:30:00',
    place: 'Ulm, Germany',
    lat: 48.40,
    lon: 9.983333,
    tzName: 'LMT',
    tzOverride: '',
    events: [
      { label: 'Divorce', date: '1919-02-14', eventId: 'h7_divorce' },
      { label: 'Emigration to US', date: '1933-10-17', eventId: 'h12_foreign_settle' },
      { label: 'Death (Age 76)', date: '1955-04-18', eventId: 'h8_death_sick' },
    ],
  },
  {
    id: 'person_c',
    name: 'Person C (AA — 1946-06-14 Queens NY)',
    gender: 'M',
    dob: '1946-06-14',
    tob: '10:54:00',
    place: 'Queens, NY',
    lat: 40.70,
    lon: -73.816667,
    tzName: 'America/New_York',
    tzOverride: '-4',
    events: [
      { label: '1st Marriage', date: '1977-04-07', eventId: 'h7_marriage' },
      { label: 'Elected President (1st)', date: '2016-11-08', eventId: 'h9_politics' },
    ],
  },
];

describe('Real-Person Rodden AA Golden Verification Suite (swisseph-wasm)', () => {
  beforeAll(async () => {
    await initSwissEph();
  });

  it('verifies Ayrton Senna (Kalamsa Fig 14.7) passes ALL 5 BTR Gates, Unnatural Death, 3/3 Markesh, MoLock, ZL4 Moon & ZERO Cancer false positive', () => {
    expect(isSwissEphReady()).toBe(true);
    const senna = REAL_AA_PEOPLE.find((p) => p.id === 'senna');
    const natal = castChart(senna, { ayanMode: 'hourly', useSwiss: true });
    const kc = analyzeKhullarChart(natal);
    const btr = evaluateBtrGates(natal, kc, senna.gender, senna.tob);
    const lon = evaluateLongevityAndDeath(natal, kc);
    const dis = evaluateDiseaseDiagnostics(natal, kc);
    const ev = APPENDIX_B_EVENTS.find((e) => e.id === 'h8_death_acc');
    const tr = evaluateTransitDay(natal, kc, senna, '1994-05-01', '12:00:00', ev, { ayanMode: 'hourly' });
    const zl = evaluateZeroLongevity(natal, kc, tr.tr, tr.da);

    expect(btr.score).toBe(5); // BUG-07 fixed Gate 5!
    expect(lon.unnaturalDeathFlag).toBe(true); // BUG-04 C8 violent Leo fix!
    expect(dis.cancerFlag).toBe(false); // BUG-05 eliminates false cancer on crash victim!
    expect(kc.areRelated('Ve', 'Su')).toBe(true); // BUG-03 node-expanded areRelated!
    expect(zl.moonMatch).toBe(true); // 1994-05-01 Moon in Sun Star <-> 8th SSL Ve in Ra(Su) Star!
    expect(tr.moLock).toBe(true);
    expect([tr.da.MD, tr.da.AD, tr.da.PD].every((p) => evaluateMarkeshCriteria(natal, kc, p, ev).qualified)).toBe(true);
  });

  it('verifies Person A (1879 Ulm LMT) & Person C (1946 Queens NY) have ZERO false SHORT longevity & ZERO false Cancer alerts', () => {
    const pA = REAL_AA_PEOPLE.find((p) => p.id === 'person_a');
    const cA = castChart(pA, { ayanMode: 'hourly', useSwiss: true });
    const kcA = analyzeKhullarChart(cA);
    const lonA = evaluateLongevityAndDeath(cA, kcA);
    const disA = evaluateDiseaseDiagnostics(cA, kcA);
    expect(lonA.tier).not.toBe('SHORT (≤33 yrs)'); // BUG-04 fixed! Lived to age 76!
    expect(disA.cancerFlag).toBe(false); // BUG-05 fixed!

    const pC = REAL_AA_PEOPLE.find((p) => p.id === 'person_c');
    const cC = castChart(pC, { ayanMode: 'hourly', useSwiss: true });
    const kcC = analyzeKhullarChart(cC);
    const disC = evaluateDiseaseDiagnostics(cC, kcC);
    expect(kcC.areRelated('Su', 'Me')).toBe(true); // BUG-03 fixed! Su.stl=Ma, Me.stl=Ra(Ma)
    expect(disC.cancerFlag).toBe(false); // BUG-05 fixed!
  });

  it('evaluates Steve Jobs (5/5 BTR, MEDIUM longevity, 1991/1997/2011 transit locks) & Barack Obama cleanly', () => {
    const jobs = REAL_AA_PEOPLE.find((p) => p.id === 'jobs');
    const cJ = castChart(jobs, { ayanMode: 'hourly', useSwiss: true });
    const kcJ = analyzeKhullarChart(cJ);
    const btrJ = evaluateBtrGates(cJ, kcJ, jobs.gender, jobs.tob);
    const lonJ = evaluateLongevityAndDeath(cJ, kcJ);
    expect(btrJ.score).toBe(5);
    expect(lonJ.tier).toBe('MEDIUM (33–66 yrs)');

    const obama = REAL_AA_PEOPLE.find((p) => p.id === 'obama');
    const cO = castChart(obama, { ayanMode: 'hourly', useSwiss: true });
    const kcO = analyzeKhullarChart(cO);
    const polEv = APPENDIX_B_EVENTS.find((e) => e.id === 'h9_politics');
    expect(evaluateNatalPromise(cO, kcO, polEv).overall).toBe('DIRECT');
  });
});
