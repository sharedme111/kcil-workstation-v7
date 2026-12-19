// Plain-English Guidance, Contextual Help Cards, Badge Decoder, Shorthand Sheet &
// Complete "Learn KCIL" Encyclopedia covering every concept used in the workstation.

export const QUICK_START_STEPS = [
  {
    step: 1,
    title: 'Check Birth Time First (BTR)',
    short: 'Make sure at least 4 of 5 BTR Gates pass.',
    detail: 'In KCIL, even 20–30 seconds can change the Ascendant Sub-Sub Lord. If your birth time is rounded (like 12:45:00), calibrate it in Rectification (BTR) or use 1–2193 Horary.',
  },
  {
    step: 2,
    title: 'Check the Natal Promise',
    short: 'Search any of the 133 life topics in plain English.',
    detail: 'Before asking "When?", KCIL always asks "Is it promised?" Green (DIRECT / INDIRECT) means yes; Amber (OBSTRUCTED) means with effort/delay; Red (DENIED) means blocked.',
  },
  {
    step: 3,
    title: 'Narrow Down with the 4 Clocks',
    short: 'Click Find Dates to run Stages 1 to 6.',
    detail: 'The app checks Promise (Stage 1) → Dasha Windows (Stage 3) → Recast Progressed Chart (Stage 4) → Strict Transit Days (Stage 5) → 24-Hour Clock Times (Stage 6).',
  },
  {
    step: 4,
    title: 'No Exact Birth Time? Use Horary',
    short: 'Pick any number 1–2193 or Instant Prashna.',
    detail: 'Open Match, Twins & Horary to answer any specific question right now without needing an exact birth second.',
  },
];

export const HOUSE_QUICK_MAP = [
  { house: 1, label: 'H1 — Self & Health', topics: 'Body, vitality, personality, longevity, self-effort, fame' },
  { house: 2, label: 'H2 — Money & Family', topics: 'Bank balance, savings, family addition, speech, jewellery, Maraka' },
  { house: 3, label: 'H3 — Effort & Travel', topics: 'Short trips, siblings, contracts, writing, negotiation, job switch' },
  { house: 4, label: 'H4 — Home & Study', topics: 'House/property, car, basic education, mother, peace of mind' },
  { house: 5, label: 'H5 — Children & Love', topics: 'First child, romance, intellect, research, shares/speculation, arts' },
  { house: 6, label: 'H6 — Job, Loans & Health', topics: 'Service/salary, exams, winning court cases, debts, sickness onset' },
  { house: 7, label: 'H7 — Marriage & Partners', topics: 'Spouse, marriage, business partnership, open contracts, Maraka' },
  { house: 8, label: 'H8 — Sudden & Deep', topics: 'Inheritance, insurance, surgery, chronic trouble, occult, longevity' },
  { house: 9, label: 'H9 — Higher Study & Luck', topics: 'Masters/PhD, long/foreign travel, father, law, teaching, 2nd marriage' },
  { house: 10, label: 'H10 — Career & Status', topics: 'Profession, promotion, business authority, transfers, retirement' },
  { house: 11, label: 'H11 — Gains & Wishes', topics: 'Fulfillment of desires, profit, friends, elder sibling, female progeny' },
  { house: 12, label: 'H12 — Abroad & Expenses', topics: 'Foreign settlement/PR, hospital, heavy spending, secret enemies, raids' },
];

export const STATUS_GUIDE = {
  DIRECT: {
    plain: 'Strong Green Light',
    meaning: 'Directly promised. The Star Lord triggers the main house, the Sub Lord commits to supporting houses, and the Sub-Sub Lord (SSL) approves.',
    action: 'Great candidate for timing exact dates.',
  },
  INDIRECT: {
    plain: 'Valid Side-Road Yes',
    meaning: 'Promised indirectly. The Star Lord triggers a supporting house, the Sub Lord commits to the main house, and the SSL approves.',
    action: 'Delivers the event cleanly when Dasha and Transits agree.',
  },
  PASS: {
    plain: 'Check Passed',
    meaning: 'This specific KCIL gate, lock, or compatibility check met all strict book requirements.',
    action: 'Proceed to the next stage or clock.',
  },
  OBSTRUCTED: {
    plain: 'Yes, With Speed Bumps',
    meaning: 'Promised, but adverse houses are also mixed in. Expect delays, extra effort, or partial hurdles before the result arrives.',
    action: 'Wait for a clean Dasha and strong Jupiter/Transit support.',
  },
  CONTRADICTORY_NODE: {
    plain: 'Split Rahu/Ketu Decision',
    meaning: 'Rahu or Ketu acts as 3 separate planets—one branch promises the event while another denies it. KCIL never blurs them together.',
    action: 'Check which branch activates during the running Dasha/Transit.',
  },
  DENIED: {
    plain: 'Red Light (Blocked)',
    meaning: 'Linkage-based denial: the planet commits to adverse/negating houses without supporting the main event.',
    action: 'This period or natal house resists the event.',
  },
  FAIL: {
    plain: 'Not Qualified',
    meaning: 'Did not meet the required linkage, Essential SSL confirmation, or repetition rule for this event.',
    action: 'Skip this period/date and focus on PASS / DIRECT / INDIRECT matches.',
  },
  CO_RULER_PASS: {
    plain: 'Primary Co-Ruler Pass (YTH Ch. 5)',
    meaning: 'Per Your True Horoscope Ch. 5 p. 255, this period lord co-rules the primary cusp (RL/StL/SL/SSL or Bhava occupant) and signifies supporting cusps without negation.',
    action: 'Valid Bhukti/Antara period to deliver the event when transit agrees.',
  },
  SUPPORT: {
    plain: 'Joint Supporting Contributor',
    meaning: 'Contributes supporting cusps alongside a Primary-linked Bhukti lord without negating the event (Kalamsa Ch. 14 joint-period rule).',
    action: 'Can trigger the event during strong transit alignment.',
  },
  WEAK_PROMISE: {
    plain: 'Weak Promise (Node Precedence)',
    meaning: 'Rahu/Ketu as Cusp SSL promises the event as itself, while a represented planet conflicts (Key to Learn Lesson 9 p. 74: Node takes precedence as weak promise).',
    action: 'Event can occur with effort during strong consonant Dasha & Transit.',
  },
  HIGH_RISK: {
    plain: 'High Risk Alert',
    meaning: 'Strict YTH Ch. 4 adverse signature (e.g., Govt Raid: Asc/12th 12→8 or 1→12 + 10th→12) is active.',
    action: 'Exercise heightened compliance and caution during matching Dasha & Transits.',
  },
  MODERATE: {
    plain: 'Moderate Indicator',
    meaning: 'Partial scrutiny or risk signature is present without full multi-cusp confirmation.',
    action: 'Monitor timing clocks carefully.',
  },
  CLEAR: {
    plain: 'Clear (No Adverse Signature)',
    meaning: 'No strict adverse risk signature detected under the book criteria.',
    action: 'No special alert required.',
  },
  ASCENDANT: {
    plain: 'Ascendant (Aspect-Specific)',
    meaning: 'Per Kalamsa Ch. 5 p. 120, generic 4/7/8/12 Rule 6 adversity is NOT applied to the Ascendant because houses 4, 7, 8, 12 carry distinct life meanings for Lagna.',
    action: 'Evaluate Ascendant linkages per specific life topic instead.',
  },
  NEUTRAL: {
    plain: 'Neutral Support',
    meaning: 'Links mainly to neutral houses (2, 6, or 10 from the involved cusp) without strong push or denial.',
    action: 'Depends on Dasha and other cusps to tip the balance.',
  },
};

// Detailed contextual guides for EVERY main workspace AND every sub-tab!
export const GUIDE_CARDS = {
  overview: {
    headline: 'Your Starting Cockpit — See the Big Picture First',
    whatItMeans: 'This dashboard checks whether the birth time is calibrated, shows what Dasha and Progressed Era are running today, and lets you search all 133 life topics in everyday words.',
    howToRead: [
      'Check the BTR Readiness Coach on the right first — aim for 4/5 or 5/5 gates before trusting exact calendar dates.',
      'Type any goal (like "marriage", "job", "house", or "foreign") in Smart Event Search to see its instant Natal Promise badge.',
      'Click "Find Dates" on any search card or 8-Domain Life Radar tile to launch the 6-Stage Exact Timing Funnel.',
    ],
    keyTerms: ['The 4 Timing Clocks', 'Natal Promise Gate', '5 Mandatory BTR Gates (D12)', '1–2193 Sub-Sub Horary'],
  },
  'timing:finder': {
    headline: 'v8.0 6-Stage Exact Date & Time Funnel + Multi-Clock Convergence Ranker',
    whatItMeans: 'S.P. Khullar never predicts from one clock alone. v8.0 automatically scores every qualifying window across Stage 2 Progressed Era, Stage 3 Dasha, Stage 4 Recast Progressed Lock, Stage 5 Transit Pulse, and optional Lesson 14 Live Ruling Planets—then narrows into Sookshma (SD) day-bands and 1–2 minute bounded Event Lagna clock slots.',
    howToRead: [
      'Top Bar Controls: Choose the Target Event (133 topics), Relative Perspective (Self H1, Father H9, Mother H4, Spouse H7, Child H5, Siblings H3/H11), Event City (for accurate transit/Lagna), and optional Live Ruling Planets confirmation.',
      'Stage 1 Gate & Top 3 Bounded Windows: If Stage 1 is DENIED, timing is suppressed by default (per S.P. Khullar’s rule: never time an unpromised event). Otherwise, the Top 3 Convergence Windows rank your highest-probability date ranges automatically.',
      'Stages 4–6 (Right Panel): Click any window to inspect all 9 Sookshma (SD) day-bands (which separate two events inside the same Antara), full-window ranked Transit days (using 8th SSL locks for all death events), and 1–2 min contiguous Event Ascendant + Prana clock windows.',
    ],
    keyTerms: ['Multi-Clock Convergence Ranker', 'Sookshma (SD) & Prana (PrD) Narrowing', 'Relative-House Rotation (Father/Mother/Spouse)', 'The 4 Timing Clocks', 'Recast Progressed Chart (G3)', 'Lesson 11 Transit Cascade (D5/G2)'],
  },
  'timing:dasha': {
    headline: '5-Level Vimshottari Dasha Inspector (MD → AD → PD → SD → PrD)',
    whatItMeans: 'Shows which 5 planetary timekeepers are running on any chosen date and whether each one approves your selected life event.',
    howToRead: [
      'Mahadasha (MD) is the big chapter (years), Bhukti (AD) is the sub-chapter (months), Antara (PD) narrows to weeks, Sookshma (SD) to days, and Prana (PrD) to hours.',
      'Notice the Dasha Year toggle in the Profile bar: Book default is 365.2422 days/year (Kalamsa Ch. 14); switch to 365.25 only when matching KTAS software.',
      'If the same planet repeats (e.g., MD = AD), KCIL’s D9 Repetition Rule strictly demands that it signify ALL houses of the event.',
    ],
    keyTerms: ['5-Level Vimshottari Dasha', 'Dasha Year (365.2422 vs 365.25)', 'Same-Planet Repetition (D9)', 'Lesson 12 Node Alignment (D8)'],
  },
  'timing:blind': {
    headline: 'Blind Chart Elimination (Key to Learn Lesson 15)',
    whatItMeans: 'Have a known date and want to figure out WHICH event actually happened (or test competing possibilities)? Compare up to 4 candidate events side-by-side on one date.',
    howToRead: [
      'Pick the event date at the top right, then choose different life events in the 4 dropdown boxes.',
      'Any card highlighted in green passed Promise, active AD/PD Dasha, and Lesson 11 Transit simultaneously — eliminating the weaker guesses.',
    ],
    keyTerms: ['Natal Promise Gate', 'Rule 10 & Frequency Rule', 'Lesson 11 Transit Cascade (D5/G2)'],
  },
  'natal:chart': {
    headline: 'Natal Chart Blueprint — Cusps, Planets & Interlink Chains',
    whatItMeans: 'Every planet and cusp is broken down into 6 precision layers (Sign → Star → Sub → Sub-Sub → Sukshma → Prana). This table is the exact "engine room" behind every verdict in the app.',
    howToRead: [
      'In the 12 Cusps table, the bold SSL (Sub-Sub Lord) is the final decision-maker of that house.',
      'In the 9 Planets table, read left-to-right: Inv (Star) = topic triggered, Com (Sub) = commitment, End (SSL) = final result. Hover over YES/NO in the PS column to see why a planet has Positional Status.',
      'Click Ra or Ke (3) to expand their 3 separate non-merged identities (Self, Sign Lord, Star Lord).',
    ],
    keyTerms: ['RL – StL – SL – SSL (6 Levels)', 'Involvement → Commitment → End', 'Positional Status (PS — 5 Rules)', 'PS-Gated Houses (D1)', 'Bunching', '3-Planet Rahu & Ketu (G1)'],
  },
  'natal:rule6': {
    headline: 'Golden Rule 6 — Universal 12×12 House Favorability Grid',
    whatItMeans: 'Even for life questions not listed in Appendix B, S.P. Khullar’s Golden Rule 6 evaluates every house C1–C12 against all 12 houses relative to itself.',
    howToRead: [
      'Green cells are Favourable houses (1, 3, 5, 9, 11 counted from that cusp); Rose cells are Unfavourable (4, 7, 8, 12 from that cusp); Grey cells are Neutral (2, 6, 10).',
      'Letters inside cells show WHERE that cusp’s SSL links: I = Involvement (Star), C = Commitment (Sub), E = End Result (SSL).',
      'A cusp with Green C + E and no Rose C scores DIRECT — meaning that life area flows naturally with minimal obstacles.',
    ],
    keyTerms: ['Golden Rule 6 (1,3,5,9,11 vs 4,7,8,12)', 'Involvement → Commitment → End', 'RL – StL – SL – SSL (6 Levels)'],
  },
  'natal:matrix': {
    headline: 'Complete 133-Event Appendix B Promise Scanner',
    whatItMeans: 'Scans the entire chart at once across all 133 queries from S.P. Khullar’s Appendix B and Kalamsa chapters, showing which life areas are promised, delayed, or denied.',
    howToRead: [
      'Use the search box or House filter (H1–H12) to quickly zoom into Career, Marriage, Health, Finance, Travel, or Legal matters.',
      'Pri = Primary cusp, Sup = Supporting cusps, Brk = Bracketed cusps (D7), Adv = Derived Adverse cusps.',
    ],
    keyTerms: ['Natal Promise Gate', 'Bracketed Cusps (D7)', 'Derived Adverse & Frequency'],
  },
  'natal:domains': {
    headline: 'Deep Domain Diagnostics — Longevity, Disease, Service & Raids',
    whatItMeans: 'Applies S.P. Khullar’s specialized Kalamsa & Your True Horoscope tables: 3-Tier Lifespan & Death Tables, Medical/Disease Modifiers, 9 Service-Matter Scenarios, and the D15 Raid Check.',
    howToRead: [
      'Longevity Card: Check the Lifespan Tier (Short/Medium/Long) first, then inspect Infant Mortality, Cause/Mode of Death (by planet), and Place of Death (by house).',
      'Disease Card: Highlights Saturn (Chronic), Mars (Acute/Surgery), Mercury (Complicated), Ra/Ke (Undiagnosed), plus Blood Disease and Cancer signatures.',
      'Service Matters: Instantly evaluates Transfers A/B/C, Suspension, Reinstatement, 3 Retirement types, and Job Changes.',
    ],
    keyTerms: ['3-Tier Longevity & Infant Mortality', 'Cause & Place of Death', 'Medical & Disease Modifiers', 'Service-Matter Tables', 'Raid Susceptibility Rule (D15)'],
  },
  'progressed:progressed': {
    headline: 'Full Recast Progressed Chart & Macro Era Map (Your True Horoscope Ch. 5)',
    whatItMeans: 'In KCIL, your horoscope slowly evolves forward over your lifetime at Vimshottari speed (13°20′ per Nakshatra-lord years). Here, all 12 Placidus cusps are genuinely recast for your chosen age.',
    howToRead: [
      'Compare "Prog Asc" and "Independent Progressed Primary Cusp" against your target event — they act as your long-term Destiny Era.',
      'Check the table below: active Dasha lords (MD/AD/PD) should ALSO pass inside this recast Progressed Chart (G3 rule), not just in the birth chart.',
      'In the Macro Era Map (ages 0–80), watch for "8+12 Era" markers indicating periods requiring extra health/longevity care.',
    ],
    keyTerms: ['Recast Progressed Chart (G3)', 'Macro Era Map & 8+12 Filter', 'True Placidus RAMC Recast'],
  },
  'progressed:transit': {
    headline: 'Strict Lesson 11 Transit Cascade, Excitation, Markesh & Zero Longevity',
    whatItMeans: 'Checks whether the sky on your chosen date actually triggers the event. KCIL requires Sign → Star → Sub → SSL agreement (AND-cascade) plus Sun/Moon locks and Jupiter/Saturn excitation.',
    howToRead: [
      'Top 4 cards check fast triggers: Moon Star lock, Sun Sub lock, 4-Gate Zero Longevity (for fatal/critical dates), and Kalamsa Ch. 13 Nadi same-SSL-arc conjunctions.',
      'In the table, Jupiter excites auspicious events and Saturn excites inauspicious events — its Sign Gate (RL) MUST pass first, followed by Star, Sub, and SSL.',
      'Active Dasha lords (AD/PD/SD/PrD) should also show passing transits on the event day.',
    ],
    keyTerms: ['Lesson 11 Transit Cascade (D5/G2)', 'Nadi Dispositor Conjunction', 'Markesh 4-Criteria', '4-Gate Zero-Longevity (App. A)'],
  },
  'btr:easy': {
    headline: 'Quick Easy-Facts & Sibling BTR (Zero Event Dates Needed, ±5m to ±30m)',
    whatItMeans: 'Don’t have exact dates of past life events? Rectify an uncertain birth time down to a tight ~30–60 second window using facts anyone knows instantly: elder/younger sibling status & brother/sister gender (Cusps 3 & 11), simple Yes/No life facts (job vs. business, married, children, foreign travel, surgery), and family birth dates (auto-computing Moon Stars for Cusps 3, 4, 5, 7, 9, 11).',
    howToRead: [
      'Step 1 (Highest Power): Enter 2–3 family birth dates (Father, Mother, Siblings, Spouse, 1st Child — birth TIME is not needed!). The app automatically calculates each relative’s Moon Star Lord.',
      'Step 2: Set elder/younger sibling status and brother/sister gender (checks 3rd & 11th Cusp SSLs and 50% SS-Arc halves per Key to Learn L13 p. 133), plus any clear Yes/No life facts.',
      'Step 3: Pick your uncertainty range (±5m, ±15m, or ±30m), click "Run Easy-Facts Sweep", apply the top-scoring candidate, and then optionally fine-tune the exact second with 1 dated event in 5-Clock Calibration.',
    ],
    keyTerms: ['Easy-Facts & Sibling BTR (L13)', 'Genetical Connections (Family Moon Stars)', '5 Mandatory BTR Gates (D12)', '5-Clock Calibration Sweep (G4)'],
  },
  'btr:gates': {
    headline: 'All 5 Mandatory Lesson 13 BTR Gates & Live 6-Level Ruling Planets',
    whatItMeans: 'Before trusting any exact prediction, verify that the birth time passes S.P. Khullar’s 5 built-in birth-time checks (Lesson 13) and family Genetical Connections. You can nudge birth time ±1s / ±10s in the top bar and watch the gates update live.',
    howToRead: [
      'Left panel: All 5 gates should ideally pass (or at least 4/5 with Gate 2 Asc SSL ↔ Moon StL and Gate 3 Gender Arc matching).',
      'Right panel: Live 6-Level Ruling Planets (RPs) ranked SSSS → RL, Indirect RPs, and the restored YTH Ch. 3 p. 90 AM/PM Time-of-Day Band (Movable 00–08h, Fixed 08–16h, Common 16–24h).',
      'Bottom panel: Cross-check family Moon Stars directly against Cusps 3, 4, 5, 7, 9, and 11 (or use Quick Easy-Facts BTR to sweep ±15 minutes automatically from family birth dates).',
    ],
    keyTerms: ['5 Mandatory BTR Gates (D12)', 'Genetical Connections (Family Moon Stars)', 'Full Planet Relationship (D4)', 'Ruling Planets & Retrograde Caution (D13)'],
  },
  'btr:calib': {
    headline: '5-Clock Multi-Event Birth Time Calibration Sweep (3-Tier Precision up to 1s Prana)',
    whatItMeans: 'Lock in your exact birth second using 2–5 known past milestones. v8.0 supports 3 precision passes (±2m/15s coarse → ±60s/5s medium → ±15s/1s Prana fine pass) plus optional Event Time and Event City for each milestone.',
    howToRead: [
      'Add 2–5 known past milestones (and optionally their exact HH:MM:SS time & Event City when known). Mark 1 event as Holdout (Blind) to prevent overfitting.',
      'Start with ±2 min (15s) to locate the right minute, click Apply on the top row, then switch to ±15 sec (1s Prana Fine Pass) to verify Sookshma & Prana alignment to the exact second.',
    ],
    keyTerms: ['5-Clock Calibration Sweep (G4)', 'Sookshma (SD) & Prana (PrD) Narrowing', '5 Mandatory BTR Gates (D12)', 'The 4 Timing Clocks'],
  },
  'btr:tattva': {
    headline: '24-Hour Birth-Day Moon Table & Daily Sunrise Tattva Estimate',
    whatItMeans: 'Helpful when the birth hour itself is uncertain. Track how the Moon’s Star/Sub/SSL shifts every 3 hours on your birth date, alongside a daily-sunrise Tattva gender estimate.',
    howToRead: [
      'Use the 24-hour Moon table to see which Moon Star/Sub was active in the morning, afternoon, or night on the birth date.',
      'Tattva uses computed daily sunrise, weekday starting element, and corrected YTH Ch. 2 sexes (Earth=Male, Air=Female, Akash=Male) as a secondary hint.',
    ],
    keyTerms: ['Daily Sunrise Tattva (D11)', '5 Mandatory BTR Gates (D12)'],
  },
  'mth:match': {
    headline: '7-Step Horoscope Matchmaking (Kalamsa Ch. 10)',
    whatItMeans: 'Evaluates marriage compatibility strictly by KCIL rules—no traditional Gun Milan points. Checks both partners’ individual marriage promises, divorce risk, progeny, longevity, and synchronized marriage timelines.',
    howToRead: [
      'Load Partner B from presets (or edit Partner B’s profile); per Kalamsa pp. 229 & 238, potency & progeny are evaluated from the 5th cusp on BOTH partners, and Step 7 highlights Partner-RP Dasha locked marriage windows (Basic & Traditional Concepts p. 251).',
      'Pay special attention to Step 2 (both promise marriage), Step 4 (no mutual divorce signature), Step 6 (p.328 longevity guard), and Step 7 (overlapping marriage Dasha windows).',
    ],
    keyTerms: ['7-Step Matchmaking (D14)', 'Linkage-Based Denial (D3)', '3-Tier Longevity & Infant Mortality'],
  },
  'mth:twins': {
    headline: 'Side-by-Side Twins Verifier (Your True Horoscope Ch. 6)',
    whatItMeans: 'Twins born minutes apart share almost identical planets—yet live different lives because their Ascendant Sub-Sub Lords (SSLs) and house cusps shift rapidly.',
    howToRead: [
      'Set Twin 1 as the main profile and Twin 2 as Partner B.',
      'Verify all 4 book conditions: shared Birth Moon Star, distinct Ascendant SSL (or Sukshma), 3rd/11th sibling cusp linked to the co-twin’s Ascendant, and diverging cuspal SSLs.',
    ],
    keyTerms: ['Side-by-Side Twins (YTH Ch. 6)', 'Full Planet Relationship (D4)'],
  },
  'mth:horary': {
    headline: '1–2193 Sub-Sub Horary & Instant Prashna (No Birth Time Needed)',
    whatItMeans: 'When birth time is unknown or you want a fast yes/no + timeframe for one specific question, pick any number from 1 to 2193 (or cast Instant Prashna for right now).',
    howToRead: [
      'Select your question in Exact Timing / Overview first, then enter a spontaneous number 1–2193 (each maps to an exact Sub-Sub arc with true Placidus recasting).',
      'The 11th Cusp SSL is the main Fulfillment Gate: DIRECT/INDIRECT means YES; OBSTRUCTED means YES with effort/delay; DENIED means NO.',
      'Use the 4-Horizon Timing Shortcut at the bottom to judge timeframe (Ascendant = hours, Moon = days/month, Sun = months/year, Jupiter = >1 year).',
    ],
    keyTerms: ['1–2193 Sub-Sub Horary', 'True Placidus RAMC Recast', 'Natal Promise Gate'],
  },
};

// Backwards-compatible flat banner strings (used by older callers or quick tooltips)
export const GUIDE_BANNERS = {
  overview: GUIDE_CARDS.overview.whatItMeans,
  timing: GUIDE_CARDS['timing:finder'].whatItMeans,
  natal: GUIDE_CARDS['natal:chart'].whatItMeans,
  progressed: GUIDE_CARDS['progressed:progressed'].whatItMeans,
  btr: GUIDE_CARDS['btr:gates'].whatItMeans,
  mth: GUIDE_CARDS['mth:match'].whatItMeans,
};

// Shorthand & UI Label Decoder (A-Z reference for beginners)
export const ABBREVIATION_CHEAT_SHEET = [
  { code: 'H1 – H12 / C1 – C12', meaning: 'Houses 1 to 12 / Cusps 1 to 12. In KCIL, each cusp is the exact starting degree of that house (Placidus).' },
  { code: 'RL', meaning: 'Rashi (Sign) Lord — ruler of the zodiac sign (broadest backdrop).' },
  { code: 'StL', meaning: 'Star (Nakshatra) Lord — shows INVOLVEMENT (what topic gets triggered).' },
  { code: 'SL', meaning: 'Sub Lord — shows COMMITMENT (how strongly the planet commits to results).' },
  { code: 'SSL', meaning: 'Sub-Sub Lord — shows END RESULT (the final judge in S.P. Khullar’s KCIL).' },
  { code: 'SukL / PraL', meaning: 'Sukshma (5th level) & Prana (6th level) Lords — micro-subdivisions used for exact birth seconds and twins.' },
  { code: 'SS Arc %', meaning: 'How far (0–100%) a cusp sits inside its Sub-Sub arc. Used in BTR Gate 3 for gender verification.' },
  { code: 'PS', meaning: 'Positional Status — a planet with PS acts as its own Star Lord and gets to include its occupied house at Sub/SSL levels (D1).' },
  { code: 'Bunched', meaning: 'When Star Lord = Sub Lord (or Self = Sub with PS), Commitment shifts down to the SSL.' },
  { code: 'Inv / Com / End', meaning: 'The 3 house sets for a planet: Involvement (Star), Commitment (Sub), and End Result (SSL).' },
  { code: 'I / C / E (Rule 6)', meaning: 'Inside the 12×12 matrix: I = active in Involvement, C = active in Commitment, E = active in End Result.' },
  { code: 'MD / AD / PD / SD / PrD', meaning: 'The 5 Vimshottari Dasha levels: Mahadasha → Bhukti (Antardasha) → Pratyantara → Sookshma → Prana.' },
  { code: 'ETr', meaning: 'Event Transit — planetary positions in the sky on the actual day/time of an event.' },
  { code: 'BTR', meaning: 'Birth Time Rectification — refining an approximate birth time to the exact second.' },
  { code: 'RP', meaning: 'Ruling Planets — the planetary lords governing the exact moment of astrological judgment.' },
  { code: 'Badhaka', meaning: 'Obstructing house by Ascendant sign type: H11 (Movable), H9 (Fixed), H7 (Common).' },
  { code: 'D1–D15 / G1–G4', meaning: 'Internal audit tags showing exact S.P. Khullar book rules enforced by this workstation.' },
];

export const CONCEPT_CATEGORIES = [
  { id: 'ALL', label: 'All Concepts' },
  { id: 'foundations', label: '1. Foundations' },
  { id: 'interlinks', label: '2. Interlinks' },
  { id: 'promise', label: '3. Promise' },
  { id: 'timing', label: '4. Timing & Transits' },
  { id: 'btr', label: '5. BTR & Horary' },
  { id: 'domains', label: '6. Domains & Match' },
];

// Complete "Learn KCIL" Encyclopedia — Every single concept used across Phases 1 & 2 explained simply!
export const KCIL_CONCEPTS = [
  // ==================== 1. FOUNDATIONS ====================
  {
    term: 'RL – StL – SL – SSL (6 Levels)',
    category: 'foundations',
    tag: 'Core Building Block',
    simple: 'Every planet and house starting point (cusp) is divided into 6 nested layers—from broadest (Sign) down to sharpest (Sub-Sub, Sukshma, Prana). The Sub-Sub Lord (SSL) is the final boss.',
    analogy: 'Think of a postal address: Country (Sign/RL) → City (Star/StL) → Street (Sub/SL) → House Door (Sub-Sub/SSL). You only know who lives there when you reach the exact door.',
    howAppUses: 'Shown in every table across Natal, Progression, Transit, BTR, and Horary.',
    example: 'If Cusp 7 reads Me–Su–Ra–Su, Mercury is the Sign, Sun is Star, Rahu is Sub, and Sun (bold) is the deciding 7th Cusp SSL.',
  },
  {
    term: 'Placidus Cusps & Geocentric Latitude',
    category: 'foundations',
    tag: 'Astronomy',
    simple: 'KCIL uses Placidus unequal houses where each cusp is the START of a house (not the middle), calculated using Geocentric Latitude rather than map (Geographic) latitude.',
    analogy: 'Earth is slightly flattened at the poles like a tangerine; Geocentric Latitude measures your angle from Earth’s true center so house boundaries match reality to the arc-second.',
    howAppUses: 'Computed via Swiss Ephemeris WASM (or exact <0.08″ Placidus fallback) using tan(GeoLat) = tan(Lat) × 0.99330546.',
    example: 'A planet at 10° sits in House 2 if Cusp 2 starts at 7°46′ and Cusp 3 starts at 37°18′.',
  },
  {
    term: 'Khullar Hourly Ayanamsa',
    category: 'foundations',
    tag: 'Astronomy',
    simple: 'Ayanamsa converts Western tropical degrees into Vedic sidereal degrees. S.P. Khullar uses his own hourly precession formula matching KTAS software to 0.0000″.',
    analogy: 'Like calibrating a precision wristwatch to atomic clock time before timing a 100-meter sprint.',
    howAppUses: 'Editable in the Profile bar: defaults to Hourly (exact KTAS parity) with a Daily (Book) toggle.',
    example: 'On 18 Dec 1999 12:45 IST, Khullar Hourly Ayanamsa is exactly 23°50′42″.',
  },
  {
    term: 'Derived Adverse & Frequency',
    category: 'foundations',
    tag: 'Catalog Transparency',
    simple: 'Every life event has Primary + Supporting houses (from Appendix B), plus Derived Adverse houses (which oppose it) and a Frequency tag (Rare, Moderate, or Common).',
    analogy: 'Winning a match (Primary + Supporting) vs scoring an own-goal (Adverse). Rare events like marriage need stronger permission than common ones like short trips.',
    howAppUses: 'Used across all 133 Appendix B queries to keep promise checks honest and transparent.',
    example: 'Marriage: Primary 7, Supporting [5, 11], Derived Adverse [4, 6, 10, 12].',
  },

  // ==================== 2. INTERLINKS ====================
  {
    term: 'Involvement → Commitment → End',
    category: 'interlinks',
    tag: 'Heart of KCIL',
    simple: 'To read what any planet will actually do, read its 3 layers in order: Star Lord = Involvement (what topic starts), Sub Lord = Commitment (what it promises), SSL = End Result (how it finishes).',
    analogy: 'A salesperson pitches a deal (Star = Involvement), the manager signs the contract (Sub = Commitment), and the bank clears the payment (SSL = End Result).',
    howAppUses: 'Displayed as Inv / Com / End columns for every planet in Natal & Domains.',
    example: 'If Inv hits H7, Com hits H11, and End hits H5, the planet delivers marriage cleanly (DIRECT).',
  },
  {
    term: 'Positional Status (PS — 5 Rules)',
    category: 'interlinks',
    tag: 'Key to Learn L1–L2',
    simple: 'A planet gains "Positional Status" (PS) when it stands independently strong at the Star level—meaning it acts as its own Star Lord and carries extra weight.',
    analogy: 'An employee who reports directly to themselves (no boss above them) makes decisions much more independently than one who must pass everything through a supervisor.',
    howAppUses: 'Checked automatically across all 5 book rules: (1) no planet in its star, (2) in own star, (3) mutual star exchange, (4) in Ra/Ke star representing it, (5) 3-way exchange via Ra/Ke.',
    example: 'Hover over YES/NO in the PS column to see the exact condition(s) a planet satisfied.',
  },
  {
    term: 'PS-Gated Houses (D1)',
    category: 'interlinks',
    tag: 'Kalamsa Ch. 5',
    simple: 'A Star Lord ALWAYS gives the house it physically sits in. A Sub Lord or SSL ONLY gives its physically occupied house if it has Positional Status (PS)—otherwise only its cusp appearances count.',
    analogy: 'At the Star level, everyone gets to vote from their home address. At the Sub/SSL level, only VIPs with PS get to use their home address (unless they hold zero cusps, in which case they borrow their Star Lord’s home).',
    howAppUses: 'Enforced in housesOf() across Promise, Dasha, Progression, Transit, and Horary to prevent inflated false positives.',
    example: 'If Venus sits in H8 without PS and does not appear on Cusp 8, H8 will NOT be added to Venus’s Sub/SSL house list.',
  },
  {
    term: 'Bunching',
    category: 'interlinks',
    tag: 'YTH Ch. 5',
    simple: 'When a planet’s Star Lord and Sub Lord are the exact same planet (or the planet has PS and equals its own Sub Lord), Involvement and Commitment merge together—so the SSL steps up to act as Commitment.',
    analogy: 'If the salesperson and the manager are the same person, you look to the next person up the chain (the SSL) to check the commitment.',
    howAppUses: 'Marked with an amber "→SSL" badge in the Bunched column of the Planets table.',
    example: 'Moon in Ketu Star and Ketu Sub (Ke–Ke–Ju) bunches together, so Jupiter (SSL) becomes the effective Commitment.',
  },
  {
    term: '3-Planet Rahu & Ketu (G1)',
    category: 'interlinks',
    tag: 'Key to Learn L4–L9',
    simple: 'Rahu and Ketu are shadow nodes, not ordinary planets. Each acts simultaneously as 3 separate planets: Itself, its Sign Lord, and its Star Lord—without ever blending conflicting branches.',
    analogy: 'Like a panel of 3 judges: if Judge 1 says YES and Judge 2 says NO, KCIL flags a Split Decision (CONTRADICTORY_NODE) instead of averaging them into a fake YES.',
    howAppUses: 'Applied both when Ra/Ke is the main planet AND when Ra/Ke appears inside another planet’s Star, Sub, or SSL. Click Ra/Ke (3) in the table to inspect all 3 identities.',
    example: 'If Rahu’s Sign Lord promises marriage (5,7,11) but its Star Lord denies it (4,6,10), the verdict displays CONTRADICTORY_NODE.',
  },
  {
    term: 'Bracketed Cusps (D7)',
    category: 'interlinks',
    tag: 'Appendix B Note',
    simple: 'Some Appendix B events list an extra "bracketed" cusp alongside the Primary cusp (like H4 for Higher Education or H10 for Legal Profession) that significantly modifies the promise.',
    analogy: 'Buying a car needs both a valid license (Primary) and financing approval (Bracketed). If financing is denied, the purchase gets obstructed.',
    howAppUses: 'Evaluated automatically in Stage 1 (Natal Promise); if a bracketed cusp is DENIED, an otherwise clean promise is downgraded to OBSTRUCTED.',
    example: 'Higher Education (Primary H9, Bracketed H4) shows H4’s SSL badge right below Stage 1.',
  },
  {
    term: 'Golden Rule 6 (1,3,5,9,11 vs 4,7,8,12)',
    category: 'interlinks',
    tag: 'Key to Learn L8',
    simple: 'From ANY house X in the chart, houses 1, 3, 5, 9, and 11 counted from X help it; houses 2, 6, and 10 are neutral; and houses 4, 7, 8, and 12 harm or oppose it.',
    analogy: 'A universal compass for astrology—you don’t have to memorize every event formula when you can count from any house using one rule.',
    howAppUses: 'Powers the interactive 12×12 Golden Rule 6 Matrix inside Natal & Domains.',
    example: 'Counting from Marriage (H7): H11 is 5th from H7 (Favourable), while H6 is 12th from H7 (Unfavourable).',
  },

  // ==================== 3. PROMISE ====================
  {
    term: 'Natal Promise Gate',
    category: 'promise',
    tag: 'Golden Rule 1',
    simple: 'No event can happen in life—no matter how good the Dasha or Transit looks—unless both the Ascendant SSL (you) and the Primary Cusp SSL (the event) allow it.',
    analogy: 'You cannot withdraw cash from an ATM if your bank account balance is zero, no matter how many times you swipe the card.',
    howAppUses: 'Stage 1 of Exact Timing and the verdict badges on Smart Overview & All-133 Matrix.',
    example: 'For Marriage, the app tests both the 1st Cusp SSL and 7th Cusp SSL against houses 7, 5, 11 vs 4, 6, 10, 12.',
  },
  {
    term: 'Essential SSL Condition (D2)',
    category: 'promise',
    tag: 'Key to Learn L14',
    simple: 'A planet cannot deliver an event unless its own Sub-Sub Lord (SSL) hits at least one relevant positive house of that event (and does not land in pure negation).',
    analogy: 'The contract looks great on paper, but if the final signature line (SSL) is blank or says "Rejected", the deal fails.',
    howAppUses: 'Strictly enforced in evalIdentityStrict() — zero relevant SSL hits always prevents a DIRECT/INDIRECT pass.',
    example: 'Even if Star hits H7 and Sub hits H11, if SSL hits only H8, the planet fails the Essential SSL check.',
  },
  {
    term: 'Linkage-Based Denial (D3)',
    category: 'promise',
    tag: 'Kalamsa Ch. 10',
    simple: 'An event is DENIED when the deciding SSL links only to opposing/negating houses with zero commitment to the event’s positive houses (not merely because a planet sits in a "bad" house).',
    analogy: 'Denial is determined by where the wiring actually connects (linkages), not just which room the switch box is mounted in.',
    howAppUses: 'Replaces simplistic physical-house rules with Khullar’s authentic linkage pattern.',
    example: 'Marriage is denied when 7th SSL commits only to 4, 6, 10, or 12 with zero link to 5, 7, or 11.',
  },

  // ==================== 4. TIMING & TRANSITS ====================
  {
    term: 'The 4 Timing Clocks',
    category: 'timing',
    tag: 'Master Workflow',
    simple: 'An event happens ONLY when 4 clocks strike together: (1) Natal Promise, (2) Progressed Era/Chart, (3) 5-Level Dasha, and (4) Strict Transits + 24-Hr Lagna.',
    analogy: 'Like a bank vault that requires 4 separate keys turned at the exact same time before the door swings open.',
    howAppUses: 'Drives the entire 6-Stage Exact Date & Time Finder in the Exact Timing tab.',
    example: 'A good marriage transit in 2026 will NOT produce marriage unless a qualifying marriage MD–AD–PD Dasha and Progressed Chart are also active.',
  },
  {
    term: '5-Level Vimshottari Dasha',
    category: 'timing',
    tag: 'Timekeeping Clock',
    simple: 'A 120-year planetary timeline split into 5 zooming levels: Mahadasha (MD: years) → Bhukti (AD: months) → Antara (PD: weeks) → Sookshma (SD: days) → Prana (PrD: hours).',
    analogy: 'Like reading a calendar down to the exact moment: Year (MD) → Month (AD) → Week (PD) → Day (SD) → Hour (PrD).',
    howAppUses: 'Available in Today’s Snapshot, Stage 3, 5-Level Dasha Explorer, and Stage 6 clock slots.',
    example: 'Ve–Ju–Ra–Me–Mo means Venus MD, Jupiter AD, Rahu PD, Mercury SD, Moon PrD.',
  },
  {
    term: 'Dasha Year (365.2422 vs 365.25)',
    category: 'timing',
    tag: 'D10 — Kalamsa Ch. 14',
    simple: 'S.P. Khullar’s books define 1 solar year as 365.2422 days, whereas KTAS software uses 365.25 days. Over 40–60 years, this tiny difference shifts Sookshma/Prana windows by hours.',
    analogy: 'Choosing between a scientific solar calendar and a leap-year Julian calendar.',
    howAppUses: 'Defaults to 365.2422 (Book) with a one-click 365.25 (KTAS) toggle inside Edit Profile.',
    example: 'Keep 365.2422 for book case studies; switch to 365.25 only when cross-checking KTAS printouts.',
  },
  {
    term: 'Rule 10 & Frequency Rule',
    category: 'timing',
    tag: 'Key to Learn L10',
    simple: 'Dasha permission flows top-down (a junior lord cannot deliver if its senior lord blocks it). Rare events need MD+AD+PD approval; moderate events need AD+PD (with MD not denied); common events need PD.',
    analogy: 'Buying a house (Rare) needs CEO + Director + Manager approval; buying groceries (Common) just needs your own okay.',
    howAppUses: 'Automatically filters Stage 3 windows so only realistic periods appear.',
    example: 'Marriage or Foreign Settlement requires stronger senior-lord support than a Short Trip.',
  },
  {
    term: 'Lesson 12 Node Alignment (D8)',
    category: 'timing',
    tag: 'Key to Learn L12',
    simple: 'When a Rahu or Ketu sub-period (AD or PD) runs inside the period of a planet that Rahu/Ketu represents (its Sign or Star Lord), the node acts strictly like that parent planet.',
    analogy: 'When an assistant attends a meeting alongside their own boss, they speak strictly on behalf of their boss instead of going rogue.',
    howAppUses: 'Wired automatically in Stage 3 Dasha screening (alignWithRep) to resolve split node verdicts accurately.',
    example: 'If Rahu sits in Jupiter’s sign and Rahu Bhukti runs inside Jupiter Mahadasha, Rahu aligns with Jupiter’s result.',
  },
  {
    term: 'Same-Planet Repetition (D9)',
    category: 'timing',
    tag: 'Kalamsa Ch. 14',
    simple: 'When the exact same planet repeats back-to-back (like Venus–Venus or Mars–Mars at MD=AD or AD=PD), it can deliver the event ONLY if it signifies EVERY relevant house of that event.',
    analogy: 'If one person has to play both goalkeeper and striker at once, they must be qualified for BOTH jobs—partial skill isn’t enough.',
    howAppUses: 'Enforced in Stage 3 and the 5-Level Dasha Explorer via requireAllRelevant.',
    example: 'For Marriage [7, 5, 11], a Venus–Venus period passes only if Venus connects to all three houses 5, 7, and 11.',
  },
  {
    term: 'Recast Progressed Chart (G3)',
    category: 'timing',
    tag: 'YTH Ch. 5–6',
    simple: 'Every planet (including Rahu & Ketu moving forward independently!), the Ascendant, and the Primary Cusp move forward at Vimshottari speed. All 12 Placidus cusps are then recast for that age.',
    analogy: 'Your birth chart is your childhood photo; the Recast Progressed Chart is your live passport photo at age 30—showing what is active in THIS chapter of life.',
    howAppUses: 'Stage 4 checks whether active MD/AD/PD lords also signify the event INSIDE the recast Progressed Chart, not only in the birth chart.',
    example: 'Displayed in full detail under Progression & Transit → Full Progressed Chart & Era.',
  },
  {
    term: 'True Placidus RAMC Recast',
    category: 'timing',
    tag: 'High-Precision Math',
    simple: 'Whenever the Ascendant moves (in a Progressed Chart or a 1–2193 Horary chart), all other 11 houses are recalculated using exact spherical Placidus geometry at your latitude—never a crude equal shift.',
    analogy: 'Adjusting a real sundial for a new hour rather than just rotating a paper cutout.',
    howAppUses: 'Runs automatically in both Progression and 1–2193 Horary via solveRAMCForTropicalAsc().',
    example: 'Ensures progressed Bhava placements match S.P. Khullar’s printed YTH Fig. 5.3 → 5.5 charts.',
  },
  {
    term: 'Macro Era Map & 8+12 Filter',
    category: 'timing',
    tag: 'YTH 5.9',
    simple: 'Maps which zodiac signs and Sign Lords your Progressed Ascendant passes through from age 0 to 80, highlighting "8+12 Era" chapters where longevity/health need extra watch.',
    analogy: 'A high-altitude weather forecast showing sunny decades vs stormy seasons across your lifespan.',
    howAppUses: 'Shown at the bottom of Progression & Transit → Full Progressed Chart & Era.',
    example: 'If an era’s Sign Lord links strongly to H8, H12, and Maraka houses, an "8+12 Era" warning appears.',
  },
  {
    term: 'Lesson 11 Transit Cascade (D5/G2)',
    category: 'timing',
    tag: 'Key to Learn L11',
    simple: 'For a transit planet to trigger an event, its Sign Lord MUST pass first (Gatekeeper), followed by Star AND Sub AND SSL (an AND-chain, not OR), plus active Dasha lords’ own transits and Ju/Sa excitation.',
    analogy: 'A row of 4 security doors: if Door 1 (Sign Lord) is locked, it doesn’t matter if Door 2 (Star Lord) is open—you still cannot walk through.',
    howAppUses: 'Jupiter excites auspicious events (marriage, job); Saturn excites inauspicious ones (loss, surgery). Checked in Stage 5 and the Transit Lab.',
    example: 'Stage 5 prioritizes STRICT 4/4 days where all 4 transit levels, Primary SSL excitation, Sun SL, and Moon StL lock together.',
  },
  {
    term: 'Nadi Dispositor Conjunction',
    category: 'timing',
    tag: 'Kalamsa Ch. 13',
    simple: 'A razor-sharp transit trigger occurring when a transiting planet enters the EXACT same Sign–Star–Sub–SSL arc occupied by a natal planet.',
    analogy: 'Two gears clicking into the exact same millimeter-wide tooth at the moment of an event.',
    howAppUses: 'Computed automatically in Progression & Transit → L11 Transit tab.',
    example: 'Shows how many exact same-SSL-arc transit-to-natal hits occur on your chosen date.',
  },

  // ==================== 5. BTR & HORARY ====================
  {
    term: '5 Mandatory BTR Gates (D12)',
    category: 'btr',
    tag: 'Key to Learn L13',
    simple: 'S.P. Khullar’s 5 quick tests to verify a birth time: (1) Asc co-rulers → 1/7/10, (2) Asc SSL linked to Moon Star, (3) Gender matches Asc SS-Arc half, (4) Moon co-rulers → 1/7/10, (5) Birth Prana → ≥2 of 1/7/10.',
    analogy: 'A 5-point pre-flight safety check before takeoff—if the gauges don’t line up, adjust the birth second before predicting dates.',
    howAppUses: 'Shown live in the top bar (BTR X/5), Smart Overview Coach, and Rectification (BTR).',
    example: 'Use the −10s / −1s / +1s / +10s nudge buttons in the top bar to test nearby birth seconds.',
  },
  {
    term: 'Full Planet Relationship (D4)',
    category: 'btr',
    tag: 'Key to Learn L13',
    simple: 'Two planets are "related" in KCIL if they are the same planet, linked through Star/Sub/Sub-Sub (SSL) placement, share the same Star (4th Same-Star rule), or connect via Rahu/Ketu’s 3 identities.',
    analogy: 'Two people are connected if they are the same person, work directly under each other at any level, or share the exact same boss.',
    howAppUses: 'Powers BTR Gate 2, Sun/Moon transit locks, Matchmaking Steps 1 & 3, and Twins checks.',
    example: 'Even if Asc SSL is not in Moon’s Star, being in Moon’s SSL (or sharing the same Star Lord) counts as a valid link.',
  },
  {
    term: 'Easy-Facts & Sibling BTR (L13)',
    category: 'btr',
    tag: 'Key to Learn L13 p. 133',
    simple: 'Narrows an uncertain birth time (±5m to ±30m) without needing dated past events by combining elder/younger sibling status & brother/sister gender (Cusps 3 & 11 SSLs + 50% SS-Arc halves), binary life facts (service vs. business, married, children, foreign travel, surgery), and family birth dates. Exact total sibling count is intentionally avoided as unreliable under modern family planning.',
    analogy: 'Using unmistakable yes/no fingerprints (eldest vs. youngest, sister vs. brother, job vs. business) to eliminate 90% of wrong minutes before checking a single calendar date.',
    howAppUses: 'Under Rectification (BTR) → Quick Easy-Facts BTR (±15m). Locks cusp SSLs cleanly, then lets you jump to 5-Clock Calibration for final second-level tuning.',
    example: 'In Key to Learn Lesson 13 (p. 133), Khullar sets Cusp 3’s SS-Arc into the 50–100% half because a male sign rose on the 3rd cusp and the native had a younger sister.',
  },
  {
    term: 'Genetical Connections (Family Moon Stars)',
    category: 'btr',
    tag: 'L13 & YTH Ch. 4–5',
    simple: 'One of S.P. Khullar’s strongest rectification locks: the Moon Star Lord on a family member’s birth date (no birth time needed!) must be related to the matching cusp SSL (or Bhava occupant Virtual SSL): Father = H9, Mother = H4, Younger Sibling = H3, Elder Sibling = H11, 1st Spouse = H7, 1st/2nd/3rd Child = H5/H7/H9.',
    analogy: 'Every family member’s birth date leaves an astronomical barcode on the exact house cusp representing them in your chart.',
    howAppUses: 'Available manually in BTR → 5-Gate BTR and automatically from date pickers (with boundary-day dual-star support) inside BTR → Quick Easy-Facts BTR.',
    example: 'If your father’s birth date places Moon in Venus’s Nakshatra, your rectified 9th Cusp SSL (or a planet occupying Bhava 9) must relate to Venus.',
  },
  {
    term: '5-Clock Calibration Sweep (G4)',
    category: 'btr',
    tag: 'YTH Ch. 5',
    simple: 'Tests candidate birth seconds (±2 minutes) against your real past life events—checking all 5 BTR gates plus Promise, Dasha, Recast Progressed Chart, and L11 Transit simultaneously.',
    analogy: 'Tuning an old radio dial until every station (every past life event) comes in crystal-clear at the exact same frequency.',
    howAppUses: 'Found in Rectification (BTR) → 5-Clock Multi-Event Calibration. Click "Apply" on the highest-scoring row.',
    example: 'Adding 3 known past dates (e.g., first job, engagement, relocation) usually pinpoints the exact birth second.',
  },
  {
    term: 'Ruling Planets & Retrograde Caution (D13)',
    category: 'btr',
    tag: 'YTH Ch. 3 & 5',
    simple: 'The planets ruling the exact moment of judgment (Ascendant, Moon, Sun, Day Lord), ranked strongest (SSSS) to weakest (RL). Planets sitting in a direct RP’s Star/Sub/SSL also qualify indirectly; retrograde RPs are flagged with caution.',
    analogy: 'Like checking who is "on duty" at the control tower right now to help narrow down uncertain birth times or event windows.',
    howAppUses: 'Live in Rectification (BTR) with separate 6-level RP(Asc) & RP(Moon), Indirect RPs, YTH Ch. 3 p. 90 AM/PM Time-of-Day Band, and an optional L14 confirmation toggle inside Exact Timing.',
    example: 'If Mercury is currently retrograde and appears as an RP, an amber Retrograde RP Caution warns you to double-check it.',
  },
  {
    term: 'Daily Sunrise Tattva (D11)',
    category: 'btr',
    tag: 'YTH Ch. 2',
    simple: 'Divides each 90-minute cycle after actual daily sunrise into 5 elements (Earth 6m M, Water 12m F, Fire 18m M, Air 24m F, Akash 30m M — YTH Ch. 2 p. 22) starting from the weekday’s element.',
    analogy: 'A traditional elemental tide clock starting at sunrise—used only as a secondary hint alongside KCIL’s cuspal checks.',
    howAppUses: 'Computes real local sunrise via NOAA solar equations under BTR → Moon 24h & Tattva.',
    example: 'Note: S.P. Khullar himself cautions that Tattva is secondary to strict cuspal interlinks.',
  },
  {
    term: '1–2193 Sub-Sub Horary',
    category: 'btr',
    tag: 'Horary & Prashna',
    simple: 'Splits the entire 360° zodiac into 2,187 Sub-Sub arcs plus 6 sign-boundary splits = 2,193 numbered slots. Pick a number (or cast Instant Prashna) to judge any question without a birth chart.',
    analogy: 'Like pulling a fresh, timestamped ticket for one specific question—the 11th Cusp SSL immediately tells you whether your wish will be fulfilled.',
    howAppUses: 'Under Match, Twins & Horary → 1–2193 Horary, using true Placidus recasting plus the 4-Horizon Timing Shortcut.',
    example: 'Number 108 sets the Horary Ascendant to slot #108 and tests the 11th Cusp SSL against your selected question.',
  },

  // ==================== 6. DOMAINS & MATCH ====================
  {
    term: '3-Tier Longevity & Infant Mortality',
    category: 'domains',
    tag: 'Kalamsa Ch. 6',
    simple: 'Classifies lifespan into Short (≤33y), Medium (33–66y), or Long (>66y) (Kalamsa Ch. 3 p. 47 & YTH Ch. 6 p. 394) by weighing Life houses (1, 3, 5, 8 + 9/11 by Asc modality) against Maraka (2, 7, Badhaka) & 12th. Also checks the Infant Mortality rule at birth.',
    analogy: 'Checking how full the fuel tank is (Lifespan Tier) BEFORE asking when the car might run out of gas.',
    howAppUses: 'Displayed in Natal & Domains → Domains, Longevity, Disease & Service.',
    example: 'For Movable Ascendants (like Aries/Cancer/Libra/Capricorn), Badhaka is H11; for Fixed, H9; for Common, H7.',
  },
  {
    term: 'Markesh 4-Criteria',
    category: 'domains',
    tag: 'YTH Ch. 5',
    simple: 'A Dasha lord acts as a strict Markesh (life-threatening period) only when it links to 2/7/8/12/Badhaka, lacks 5/11 rescue, passes across all 3 node identities (if Ra/Ke), and involves violent signs where applicable.',
    analogy: 'Requires multiple independent warning bells ringing together—a single Maraka house alone is never enough.',
    howAppUses: 'Shown for active MD, AD, and PD under Progression & Transit → L11 Transit tab.',
    example: 'Violent signs in Kalamsa Ch. 6 are Aries, Taurus, Leo, Scorpio, Sagittarius, and Capricorn.',
  },
  {
    term: '4-Gate Zero-Longevity (App. A)',
    category: 'domains',
    tag: 'Key to Learn App. A',
    simple: 'Checks critical/fatal dates across 4 strict gates: (1) Event Moon Star ↔ Natal 8th SSL, (2) Event Ascendant co-ruled by natal 1/8 rulers & linked to Event Moon, (3) Event 8th SSL ↔ Event Moon, and (4) Active MD/AD/PD & Event Moon co-rulers linked to 1, 8, 2, 7, or Badhaka.',
    analogy: 'Three separate tripwires that all align on critical life-ending dates.',
    howAppUses: 'Evaluated live on any chosen date in Progression & Transit → L11 Transit tab.',
    example: 'Each gate displays its own ✓/✗ badge (Mo, Asc, Per) so you can see immediately how many triggered.',
  },
  {
    term: 'Cause & Place of Death',
    category: 'domains',
    tag: 'Kalamsa Ch. 3 & 6',
    simple: 'Uses the 8th Cusp SSL’s planetary chain to indicate likely mode/cause (e.g., Saturn = chronic/old age, Mars = accident/surgery) and its linked houses to indicate likely place (e.g., H4 = home, H12 = hospital/abroad).',
    analogy: 'Reading both the "how" (planet nature) and the "where" (house setting) from the 8th Cusp SSL.',
    howAppUses: 'Built right into the Longevity & Death card under Natal & Domains → Domains.',
    example: '8th SSL linking to H12 points toward hospital, nursing home, or foreign surroundings.',
  },
  {
    term: 'Medical & Disease Modifiers',
    category: 'domains',
    tag: 'Kalamsa Ch. 9',
    simple: 'Identifies the clinical flavor of health issues from the 1st & 6th SSL chains: Saturn = Chronic, Mars = Acute/Surgery, Mercury = Complicated, Ra/Ke = Undiagnosed; plus Blood Disease (5/11→6,8) and Cancer (Asc→6+8+12 with Ra/Ju).',
    analogy: 'Not just saying "there is a health bump", but distinguishing a quick surgical fix (Mars) from a long-term condition (Saturn) or tricky diagnosis (Rahu/Ketu).',
    howAppUses: 'Displayed with clear alert pills and vulnerable body regions under Natal & Domains → Domains.',
    example: 'Note: For educational/astrological study only—always consult a qualified doctor for medical care.',
  },
  {
    term: 'Service-Matter Tables',
    category: 'domains',
    tag: 'Kalamsa Ch. 11',
    simple: 'Evaluates 9 specific career scenarios directly from S.P. Khullar’s tables: Transfer A (local), Transfer B (distant), Transfer C (promotion/abroad), Suspension, Reinstatement, Normal/Voluntary/Compulsory Retirement, and Job Change.',
    analogy: 'A dedicated HR dashboard showing which career transitions your 6th and 10th Cusp SSLs support.',
    howAppUses: 'Shown as a 9-card grid under Natal & Domains → Domains.',
    example: 'Transfer Type B (Distant) tests 10th SSL linking to 3, 9, and 12.',
  },
  {
    term: 'Raid Susceptibility Rule (D15)',
    category: 'domains',
    tag: 'YTH Ch. 4',
    simple: 'Checks government/tax raid vulnerability strictly via Ascendant SSL & 12th SSL (Star → 12, Sub → 8), plus 10th SSL (Star → 12) for official government agency involvement.',
    analogy: 'H12 = secret scrutiny/loss, H8 = sudden shock, H10 = government authority.',
    howAppUses: 'Dedicated diagnostic card under Natal & Domains → Domains.',
    example: 'Flags CLEAR, MODERATE, or HIGH RISK with exact ✓/✗ breakdowns for Asc, 12th, and 10th SSLs.',
  },
  {
    term: '7-Step Matchmaking (D14)',
    category: 'domains',
    tag: 'Kalamsa Ch. 10',
    simple: 'Matches two horoscopes through 7 strict KCIL checks: (1) All Asc + Moon RPs cross-link, (2) Both promise marriage, (3) Mutual 7th SSL link, (4) Divorce guard, (5) Progeny (5th cusp on both partners), (6) Partner longevity (p.328), (7) 5-Yr synchronized Dasha overlap.',
    analogy: 'Checking not just "do they like each other?" but "do both charts support a lasting marriage, children, good health, and matching marriage timelines?"',
    howAppUses: 'Found in Match, Twins & Horary → 7-Step Matchmaking.',
    example: 'Per Kalamsa Ch. 10 p. 229, Step 5 evaluates the 5th cusp SSL in each partner’s horoscope.',
  },
  {
    term: 'Side-by-Side Twins (YTH Ch. 6)',
    category: 'domains',
    tag: 'YTH Ch. 6',
    simple: 'Explains why twins diverge in life by verifying 4 rules: shared Birth Moon Star, distinct Ascendant SSL (or Sukshma), 3rd/11th sibling cusp linking to the co-twin’s Ascendant, and diverging cuspal SSLs.',
    analogy: 'Even 4 minutes apart shifts the Ascendant SSL into a different planet, changing the steering wheel of the whole chart.',
    howAppUses: 'Found in Match, Twins & Horary → Side-by-Side Twins.',
    example: 'Shows exactly how many of the 12 cusps diverge at the SSL level between Twin 1 and Twin 2.',
  },
  {
    term: 'Judgment Location & Sunrise Day Lord',
    category: 'btr',
    tag: 'YTH Ch. 3 & Kalamsa Ch. 12',
    simple: 'Live Ruling Planets and 1–2193 Horary charts are ALWAYS cast for the astrologer’s current city and exact moment—never the client’s birth place—and the Vedic Day Lord changes at local sunrise, not midnight.',
    analogy: 'If you are checking local weather for a live meeting in Ahmedabad, you look out the window in Ahmedabad—not at the city where your guest was born 30 years ago.',
    howAppUses: 'Configurable via the Judgment City picker in BTR and Horary; computes local timezone and sunrise-to-sunrise Day Lord automatically.',
    example: 'At 02:00 AM IST on Friday (before ~07:15 AM sunrise), the Vedic Day Lord is still Thursday’s lord (Jupiter).',
  },
  {
    term: 'What Is Active Right Now? (Reverse Scan)',
    category: 'timing',
    tag: 'Consultation View',
    simple: 'Instead of guessing which event to search, this reverse scan checks your currently running MD–AD–PD across all 133 Appendix B topics and lists the top promised Opportunities and Cautions active today.',
    analogy: 'Like opening a daily dashboard that highlights what is actually on your schedule this month instead of searching every page of a diary one by one.',
    howAppUses: 'Displayed right at the top of Smart Overview; click any Opportunity or Caution to jump directly into its 6-Stage Exact Date Finder.',
    example: 'Shows up to 6 active Opportunities and 6 active Cautions with their Promise, AD, and PD verdicts.',
  },
  {
    term: 'Practitioner / Research Mode & Blind Holdout',
    category: 'domains',
    tag: 'Scientific Ethics',
    simple: 'Sensitive death, lifespan, infant-mortality, and severe medical alerts stay locked behind an opt-in toggle, while BTR calibration lets you mark 1 past event as a Blind Holdout to guard against overfitting.',
    analogy: 'A lab safety shield: never flash scary alerts on an uncalibrated birth time, and always test your tuned birth second on one unseen event.',
    howAppUses: 'Toggle Practitioner Mode inside Natal & Domains → Domains; toggle Train/Holdout on any event inside BTR → 5-Clock Calibration.',
    example: 'Calibrate on Events 1 & 2 (Train), then check whether Event 3 (Holdout) passes blindly at the exact same birth second.',
  },
  {
    term: 'Multi-Clock Convergence Ranker',
    category: 'timing',
    tag: 'v8.0 Synthesis Engine',
    simple: 'Combines all 4 S.P. Khullar timing clocks (Macro Progressed Era, Dasha Joint Coverage, Recast Progressed Lock, Midpoint Transit Pulse) plus optional Live Ruling Planets into a single 0–100 score that surfaces the Top 3 bounded event windows automatically.',
    analogy: 'Like checking weather radar, wind speed, barometric pressure, and satellite imagery together so the 2–3 real storm windows jump to the top instead of reading 40 equal-looking dates.',
    howAppUses: 'Powers the Top 3 Bounded Windows spotlight and ranked Stage 3 window list inside Exact Timing → 6-Stage Exact Date & Time Finder.',
    example: 'A window scoring 86/100 (PEAK) has Era Pass + Strong Dasha Coverage + Stage 4 Recast Progressed Lock + Transit Excitation aligned simultaneously.',
  },
  {
    term: 'Sookshma (SD) & Prana (PrD) Narrowing',
    category: 'timing',
    tag: 'Kalamsa Ch. 14 & B1 L14',
    simple: 'After narrowing to an Antara (PD, weeks/months), Sookshma (SD) narrows the timeline to exact days and Prana (PrD) narrows to exact hours—even separating two different events (like marriage and divorce) occurring inside the exact same Antara.',
    analogy: 'If Mahadasha is the year and Antara is the month, Sookshma is the exact calendar week/day and Prana is the appointment slot on your watch.',
    howAppUses: 'Displayed as the 9 Sookshma day-bands strip in Stage 5, weighted into Stage 5 daily scores, and strictly checked in Stage 6 1–2 minute bounded clock windows and 1-second BTR calibration.',
    example: 'In Kalamsa Ch. 14 Ex 3 (Man 1962), both marriage (5 Dec) and divorce (22 Dec) fell in Me–Mo–Ve Antara, separated cleanly when Sookshma shifted from Moon (marriage) to Rahu (divorce).',
  },
  {
    term: 'Relative-House Rotation (Father/Mother/Spouse)',
    category: 'domains',
    tag: 'YTH Ch. 6 & Kalamsa Ch. 14',
    simple: 'To time an event for a family member from your own chart, rotate the chart so their cusp becomes House 1: Father (H9), Mother (H4), First Spouse (H7), First Child (H5), Younger Sibling (H3), or Elder Sibling (H11).',
    analogy: 'Turning a floor plan around so you are standing in your father’s or spouse’s doorway before checking which rooms are 7th (marriage) or 8th (longevity/health) from them.',
    howAppUses: 'Available as a 1-click Relative Perspective selector right inside Exact Timing (and Natal & Domains), automatically rotating Natal cusps, Bhavas, and Recast Progressed charts together.',
    example: 'In YTH Ch. 6 (Madurai Twins), rotating to House 11 timed the elder twin sister’s marriage (13 Dec 2007) and rotating to House 9 timed the father’s death (22 Apr 2001).',
  },
];

// Backwards-compatible flat glossary alias
export const KCIL_GLOSSARY = KCIL_CONCEPTS.map((c) => ({
  term: c.term,
  def: `${c.simple} (${c.analogy})`,
}));

// ==================== PLAIN-ENGLISH LIVE TRANSLATORS ====================

export function translatePromise(status, eventName) {
  switch (status) {
    case 'DIRECT':
      return `Strong Yes — ${eventName} is directly promised (Star triggers the main house, Sub commits to supporting houses, and SSL approves).`;
    case 'INDIRECT':
      return `Yes — ${eventName} is promised through a valid indirect path (supporting involvement + primary commitment, confirmed by SSL).`;
    case 'OBSTRUCTED':
      return `Yes, with delays/effort — ${eventName} is promised, but adverse houses or a bracketed cusp add friction before delivery.`;
    case 'CONTRADICTORY_NODE':
      return `Split Node Signal — ${eventName} involves Rahu/Ketu where one branch promises and another denies. Timing depends on which branch activates.`;
    case 'DENIED':
      return `Blocked — ${eventName} shows linkage-based denial (commits to adverse houses without positive support).`;
    default:
      return `Weak / Unconfirmed — ${eventName} lacks complete commitment or Essential SSL confirmation.`;
  }
}

export function explainBtrSummary(btrIntegrity, tob) {
  if (!btrIntegrity) return '';
  if (btrIntegrity.score === 5 && !btrIntegrity.isRounded) {
    return 'All 5 Lesson 13 BTR gates pass on a precise birth second. You are ready for exact date & time predictions.';
  }
  if (btrIntegrity.score >= 4 && btrIntegrity.isRounded) {
    return `${btrIntegrity.score}/5 gates pass, but ${tob} looks like a rounded time (:00 / 5-min). Use the 5-Clock Sweep in Rectification (BTR) to verify the exact second.`;
  }
  if (btrIntegrity.score >= 4) {
    return `${btrIntegrity.score}/5 gates pass — strong foundation! Double-check the failing gate or run a quick 5-Clock Sweep with 2–3 past life events.`;
  }
  return `Only ${btrIntegrity.score}/5 gates pass right now. Calibrate the birth time in Rectification (BTR) before trusting exact dates—or use 1–2193 Horary for instant answers.`;
}

export function explainHoraryVerdict(c11Status, priStatus, eventName) {
  const c11Good = c11Status === 'DIRECT' || c11Status === 'INDIRECT';
  const priGood = priStatus === 'DIRECT' || priStatus === 'INDIRECT';
  if (c11Good && priGood) {
    return `Clear YES — Both the 11th Cusp Fulfillment Gate (${c11Status}) and the Primary Cusp (${priStatus}) support "${eventName}".`;
  }
  if (c11Good || (c11Status === 'OBSTRUCTED' && priStatus !== 'DENIED')) {
    return `Conditional YES (Effort/Delay) — Fulfillment Gate is ${c11Status} and Primary Cusp is ${priStatus}. Expect hurdles before "${eventName}" materializes.`;
  }
  if (c11Status === 'DENIED' || priStatus === 'DENIED') {
    return `NO (Denied) — The Horary Fulfillment Gate (${c11Status}) or Primary Cusp (${priStatus}) blocks "${eventName}" at this time.`;
  }
  return `Unclear / Weak — Fulfillment Gate (${c11Status}) and Primary Cusp (${priStatus}) do not strongly confirm "${eventName}".`;
}

export function explainMatchSummary(matchRes) {
  if (!matchRes) return '';
  if (matchRes.passedCount >= 6) {
    return `Strong Compatibility (${matchRes.passedCount}/7) — Marriage promise, harmony, longevity, and timeline checks align well.`;
  }
  if (matchRes.passedCount >= 4) {
    return `Moderate Compatibility (${matchRes.passedCount}/7) — Core areas pass, but review any failing steps (especially Divorce Guard, Progeny, or Longevity) carefully.`;
  }
  return `Caution Advised (${matchRes.passedCount}/7) — Multiple Kalamsa Ch. 10 compatibility checks fail; inspect Steps 2, 4, and 6 in detail.`;
}
