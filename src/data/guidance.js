export const QUICK_START_STEPS = [
  'Verify all 5 Lesson 13 BTR Gates before trusting exact dates.',
  'Search any life event in plain English from the 115 Appendix B queries.',
  'Click Find Dates to run Stages 1–6 (Promise → Progression → Dasha → L11 Transit → 24h Lagna).',
  'Use 1–2193 Horary or Instant Prashna when birth time is uncertain.',
];

export const GUIDE_BANNERS = {
  overview: 'Start here: check the 5-Gate BTR Coach, search any Appendix B event, or click any card on the 8-Area Life Radar.',
  timing: 'Stages 1–6 narrow Natal Promise down to Sequential Dasha (Rule 10), Recast Progressed Lock (G3), L11 Transit AND-Cascade (D5/G2), and 24-Hr Lagna.',
  natal: 'Inspect 6-level cusp & planet subdivisions, PS-gated Residential Positions (D1), Bunching, non-merged 3-branch Rahu/Ketu (G1), and Golden Rule 6 (12×12), all 115 queries, Longevity/Death, Disease & Service tables.',
  progressed: 'Compare the Recast Progressed Chart (G3) with Lesson 11 Transit AND-Cascade, Active Dasha transits, and Zero-Longevity checks.',
  btr: 'Run all 5 mandatory Lesson 13 BTR Gates (D12) and calibrate uncertain birth times using the ±2 min 5-Clock Multi-Event Sweep (G4).',
  mth: 'Verify 7-Step Matchmaking, Side-by-Side Twins differentiation, and 1–2193 Sub-Sub Horary / Instant Prashna.',
};

export const KCIL_GLOSSARY = [
  { term: 'RL – StL – SL – SSL', def: 'Sign Lord, Star Lord, Sub Lord, Sub-Sub Lord. In S.P. Khullar’s KCIL, the Sub-Sub Lord (SSL) is the decisive end-result authority.' },
  { term: 'Involvement → Commitment → End', def: 'Star Lord (+ Self if PS) shows Involvement; Sub Lord shows Commitment; Sub-Sub Lord shows final End Result.' },
  { term: '5-Condition Positional Status (PS)', def: 'A planet gains PS if: (1) no planet in its star, (2) in own star, (3) mutual star exchange, (4) in Ra/Ke star where node represents it, or (5) indirect 3-way node exchange.' },
  { term: 'PS-Gated Residential Position (D1)', def: 'Kalamsa Ch. 5: Star Lord always gives its occupied Bhava. Sub & SSL give their occupied Bhava ONLY if they have PS (otherwise fallback to Star Lord Bhava if appearing in no cusp).' },
  { term: 'Bunching', def: 'When Star Lord equals Sub Lord (or planet has PS and equals its own Sub Lord), Commitment shifts to the Sub-Sub Lord (SSL).' },
  { term: '3-Planet Rahu & Ketu (G1)', def: 'Nodes act as 3 separate planets (Self, Sign Lord, Star Lord) without merging contradictory branches—both at top level and inside Star/Sub/SSL.' },
  { term: 'Essential SSL Condition (D2)', def: 'Key to Learn L14 Note 2: Each selected period lord’s own SSL must appear in at least one relevant cusp to deliver the event.' },
  { term: 'Linkage-Based Denial (D3)', def: 'Kalamsa Ch. 10: Denial occurs when Primary/Asc SSL links to adverse cusps (e.g., 4, 6, 10, 12 for marriage) without supporting cusps.' },
  { term: 'Full L13 Relationship Depth (D4)', def: 'Two planets are related if same planet, Star/Sub/Sub-Sub cross, or both occupy the same Star (expanding nodes to 3 identities).' },
  { term: 'Lesson 11 Transit AND-Cascade (D5)', def: 'Transit Sign Lord is the gatekeeper; then Star, Sub, and SSL must cascade (AND, not OR), plus active Dasha transits and Ju/Sa excitation.' },
  { term: 'Same-Planet Repetition (D9)', def: 'Kalamsa Ch. 14: A planet repeating at MD=AD or AD=PD delivers only if it signifies ALL relevant houses of the event.' },
  { term: 'Progressed Chart & Era (G3)', def: 'Ascendant, Primary Cusp, and all 9 planets (incl. independent forward Ra/Ke) progress by Vimshottari speed. Active Dasha lords must also signify the event inside the recast Progressed Chart.' },
  { term: '1–2193 Horary & Instant Prashna', def: 'When birth time is uncertain, pick a number 1–2193 (exact Sub-Sub arc) or cast Instant Prashna; 11th Cusp SSL gates fulfillment.' },
];

export function translatePromise(status, eventName) {
  switch (status) {
    case 'DIRECT':
      return `${eventName} is strongly promised directly (Star involves primary, Sub commits to supporting, SSL confirms).`;
    case 'INDIRECT':
      return `${eventName} is promised via supporting involvement and primary commitment, confirmed by SSL.`;
    case 'OBSTRUCTED':
      return `${eventName} is promised but faces delays/effort due to adverse cusp linkages.`;
    case 'CONTRADICTORY_NODE':
      return `${eventName} involves a split Rahu/Ketu 3-planet node (some branches promise, others deny).`;
    case 'DENIED':
      return `${eventName} is denied at the natal promise gate via adverse cusp linkage.`;
    default:
      return `${eventName} lacks sufficient natal interlink confirmation (Essential SSL or commitment missing).`;
  }
}
