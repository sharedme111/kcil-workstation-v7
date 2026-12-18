import { describe, expect, it } from 'vitest';
import {
  ABBREVIATION_CHEAT_SHEET, CONCEPT_CATEGORIES, GUIDE_CARDS, HOUSE_QUICK_MAP,
  KCIL_CONCEPTS, KCIL_GLOSSARY, QUICK_START_STEPS, STATUS_GUIDE,
  explainBtrSummary, explainHoraryVerdict, explainMatchSummary, translatePromise,
} from '../src/data/guidance.js';

describe('Plain-English Guidance & Learn KCIL Encyclopedia Integrity', () => {
  it('provides 4 quick-start steps, 12 house map entries, all status badges & shorthand decoder', () => {
    expect(QUICK_START_STEPS).toHaveLength(4);
    expect(HOUSE_QUICK_MAP).toHaveLength(12);
    expect(ABBREVIATION_CHEAT_SHEET.length).toBeGreaterThanOrEqual(15);
    for (const s of ['DIRECT', 'INDIRECT', 'PASS', 'OBSTRUCTED', 'CONTRADICTORY_NODE', 'DENIED', 'FAIL', 'NEUTRAL']) {
      expect(STATUS_GUIDE[s]).toBeDefined();
      expect(STATUS_GUIDE[s].plain.length).toBeGreaterThan(2);
    }
  });

  it('covers every workspace and sub-tab with structured GUIDE_CARDS whose keyTerms all exist in KCIL_CONCEPTS', () => {
    const requiredKeys = [
      'overview', 'timing:finder', 'timing:dasha', 'timing:blind',
      'natal:chart', 'natal:rule6', 'natal:matrix', 'natal:domains',
      'progressed:progressed', 'progressed:transit',
      'btr:gates', 'btr:easy', 'btr:calib', 'btr:tattva',
      'mth:match', 'mth:twins', 'mth:horary',
    ];
    const conceptTerms = new Set(KCIL_CONCEPTS.map((c) => c.term));
    for (const k of requiredKeys) {
      const card = GUIDE_CARDS[k];
      expect(card, `Missing GUIDE_CARDS['${k}']`).toBeDefined();
      expect(card.headline.length).toBeGreaterThan(5);
      expect(card.howToRead.length).toBeGreaterThanOrEqual(2);
      for (const term of card.keyTerms) {
        expect(conceptTerms.has(term), `GUIDE_CARDS['${k}'] keyTerm '${term}' missing from KCIL_CONCEPTS`).toBe(true);
      }
    }
  });

  it('documents 30+ KCIL concepts across all 6 learning categories with simple + analogy + app usage + example', () => {
    expect(KCIL_CONCEPTS.length).toBeGreaterThanOrEqual(30);
    expect(KCIL_GLOSSARY.length).toBe(KCIL_CONCEPTS.length);
    const validCats = new Set(CONCEPT_CATEGORIES.filter((c) => c.id !== 'ALL').map((c) => c.id));
    for (const c of KCIL_CONCEPTS) {
      expect(validCats.has(c.category)).toBe(true);
      expect(c.simple.length).toBeGreaterThan(20);
      expect(c.analogy.length).toBeGreaterThan(15);
      expect(c.howAppUses.length).toBeGreaterThan(10);
      expect(c.example.length).toBeGreaterThan(10);
    }
  });

  it('plain-English live translators produce clear human verdicts', () => {
    expect(translatePromise('DIRECT', 'Marriage')).toContain('Strong Yes');
    expect(translatePromise('DENIED', 'Marriage')).toContain('Blocked');
    expect(explainBtrSummary({ score: 5, isRounded: false }, '12:45:17')).toContain('All 5');
    expect(explainHoraryVerdict('DIRECT', 'INDIRECT', 'Getting a Job')).toContain('Clear YES');
    expect(explainMatchSummary({ passedCount: 6 })).toContain('Strong Compatibility');
  });
});
