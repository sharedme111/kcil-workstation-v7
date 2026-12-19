// v7.6 Strictly Book-Verified S.P. Khullar Reference Tables:
// - Golden Rule 6 Relative House Classification (Key to Learn Lesson 6 p. 43 & Kalamsa Ch. 5 p. 118)
// - Cause / Mode of Death & Place of Death Tables (Kalamsa Ch. 3 pp. 48-50 & Ch. 6 pp. 138-139)
// - Medical & Disease Modifiers + House-to-Body-Part Table (Kalamsa Ch. 6 p. 136 & Ch. 9 pp. 206-217)
// - Service-Matter Scenarios (Kalamsa Ch. 11 pp. 250-254 & Key to Learn App. B p. 282)

export const GOLDEN_RULE_6_OFFSETS = {
  favourable: [1, 3, 5, 9, 11],
  neutral: [2, 6, 10],
  unfavourable: [4, 7, 8, 12],
};

// Kalamsa Ch. 3 pp. 48-49 & Ch. 6 p. 138: Planet ruling 8th SSL -> Nature / Cause of Death
export const CAUSE_OF_DEATH_BY_PLANET = {
  Su: { mode: 'Due to fire, accident' },
  Mo: { mode: 'Public place, drowning, shipwreck, public calamity' },
  Ma: { mode: 'Sudden or violent death, may be due to weapon' },
  Me: { mode: 'By a fall' },
  Ju: { mode: 'Due to fever, damaged liver, pleasant death, over-production of fat' },
  Ve: { mode: 'Due to indigestion, kidney failure' },
  Sa: { mode: 'Due to chronic and lingering disease, painful death, death due to hunger' },
  Ra: { mode: 'Due to poison, respiration problems, death in jail, degenerative/nervous disorders, mass catastrophes' },
  Ke: { mode: 'Due to poison, respiration problems, death in jail, degenerative/neuro-muscular disorders, mass catastrophes' },
};

// Kalamsa Ch. 3 pp. 49-50 & Ch. 6 p. 139: House of Star Lord of 8th SSL -> Nature & Place of Death
export const PLACE_OF_DEATH_BY_HOUSE = {
  1: 'Generally at residence; may indicate due to self-efforts (suicide)',
  2: 'Natural death (Maraka house)',
  3: 'During journey or at a nearby place',
  4: 'Generally at residence; may indicate due to self-efforts (suicide)',
  5: 'May be during a ceremony',
  6: 'Sickness, accident, operation, poison',
  7: 'Natural death (Maraka house)',
  8: 'Sickness, accident, operation, poison',
  9: 'Long journey or unknown place (or Natural death if Badhaka for Fixed Asc)',
  10: 'Generally at residence or at the workplace; may indicate suicide',
  11: 'May be during a ceremony (or Natural death if Badhaka for Movable Asc)',
  12: 'Sickness, accident, operation, poison — in hospital or far-off place',
};

// Kalamsa Ch. 9 pp. 207-208: Disease Modifiers by Planet
export const DISEASE_MODIFIER_BY_PLANET = {
  Sa: { tag: 'CHRONIC', label: 'Chronic / Lingering', detail: 'Disease becomes chronic; bones, teeth, joints, nails, skin, backbone.' },
  Ma: { tag: 'ACUTE / SURGERY', label: 'Acute / Sudden / Operations', detail: 'Acute, sudden, painful; may cause operations; blood, muscles, fevers, inflammations.' },
  Me: { tag: 'COMPLICATED', label: 'Complicated', detail: 'Disease gets complicated; nervous system, respiratory system, speech & hearing.' },
  Ra: { tag: 'UNDIAGNOSED', label: 'Undiagnosed / Cancerous', detail: 'More often than not remains undiagnosed; respiratory/lung trouble, sharp acute pain, cancer.' },
  Ke: { tag: 'UNDIAGNOSED', label: 'Undiagnosed / Obscure', detail: 'More often than not remains undiagnosed; acidity, enlarged spleen, cataract, hydroceles.' },
  Su: { tag: 'CARDIAC / HEAT', label: 'Heart / Cardiovascular', detail: 'Heart or cardiovascular system, right eye, vitality, fevers.' },
  Mo: { tag: 'FLUID / BLOOD', label: 'Fluids / Glands / Blood', detail: 'Body fluids, gland secretions, digestive juices, mucous membranes, blood.' },
  Ju: { tag: 'METABOLIC / GROWTH', label: 'Liver / Tumours / Fat', detail: 'Liver, pancreas, sciatic nerve, excess growth like tumours & obesity (cancer with Ra).' },
  Ve: { tag: 'RENAL / THROAT', label: 'Kidneys / Thyroid / Bladder', detail: 'Throat, thyroid gland, kidneys, bladder, vision.' },
};

// Kalamsa Ch. 6 p. 136 (Exact Table): House linked via Sub Lord of Ascendant SSL -> Body Part Prone to Sickness
export const BODY_PART_BY_HOUSE = {
  1: 'Head, brain, hair, skin, upper part of face',
  2: 'Face, mouth, cheeks, eyes, throat, tongue, chin, teeth',
  3: 'Throat, neck, shoulders, arms, upper part of chest, ears, nervous system, thymus gland, trachea',
  4: 'Chest, heart, lungs, arteries, diaphragm, portion above stomach',
  5: 'Abdomen, liver, gall bladder, spleen, heart, intestines',
  6: 'Large intestines, kidneys, anus',
  7: 'Uterus, bladder, urinary organs',
  8: 'External genitals, seminal vesicles, scrotum',
  9: 'Hips, groin, femoral arteries, thighs',
  10: 'Knees, spinal cord, popliteal fossa',
  11: 'Legs, left ear, left hand, tibia, and calf muscles',
  12: 'Feet, left side sex organs, left eye, heel, sole',
};

// v8.1 Book-Exact (Kalamsa Ch. 11 pp. 250-254 & Key to Learn App. B p. 282)
export const SERVICE_MATTER_SPECS = [
  { id: 'svc_transfer_a', name: 'Transfer Table A — Transfer with Promotion', cusp: 10, primary: 10, supporting: [2, 3, 11, 12], negation: [5, 8, 9], rule: 'Kalamsa p.251 Table A: Star 10/11 → Sub 2, 3 or 12, 11', mode: 'transfer_a' },
  { id: 'svc_transfer_b', name: 'Transfer Table B — Routine Transfer', cusp: 10, primary: 10, supporting: [3, 12], negation: [4, 8], rule: 'Kalamsa p.251 Table B: Star 6 or 10 → Sub 3, 12', mode: 'transfer_b' },
  { id: 'svc_transfer_c', name: 'Transfer Table C — Transfer due to Punishment', cusp: 10, primary: 10, supporting: [3, 8, 12], negation: [2, 11], inauspicious: true, rule: 'Kalamsa pp.251-252 Table C: Star 6 or 10 → Sub 3, 8, 12 (S/P in 8)', mode: 'transfer_c' },
  { id: 'svc_suspension', name: 'Suspension in Service', cusp: 10, primary: 10, supporting: [5, 6, 8, 9], bracketed: [8], negation: [2, 11], inauspicious: true, rule: 'Kalamsa p.252: Asc(1→8,9) & 10th(10→9) & 11th(8→9), SSL not fav 10', mode: 'suspension' },
  { id: 'svc_reinstatement', name: 'Reinstatement in Service (Joining Job)', cusp: 6, primary: 6, supporting: [2, 10], negation: [5, 8, 9, 12], rule: 'Kalamsa p.253: Same as Joining Job (2, 6, 10)' },
  { id: 'svc_retire_normal', name: 'Retirement (Superannuation)', cusp: 10, primary: 10, supporting: [5, 9], negation: [2, 6, 11], rule: 'Key to Learn App.B p.282: 10th SSL → 5, 9' },
  { id: 'svc_retire_vol', name: 'Voluntary Retirement (VRS)', cusp: 10, primary: 10, supporting: [1, 5, 9], negation: [2, 6, 11], rule: 'App.B p.282 (1,5,9) & Kalamsa p.254 (6/10 → 5,9)' },
  { id: 'svc_retire_comp', name: 'Compulsory Retirement / Removal', cusp: 10, primary: 10, supporting: [5, 9, 8], bracketed: [8], negation: [2, 6, 11], inauspicious: true, rule: 'Key to Learn App.B p.282: 10th SSL → 5, 9 (8)' },
  { id: 'svc_job_change', name: 'Change of Job (Leave 1,5,9 / Join 2,6,10)', cusp: 6, primary: 6, supporting: [2, 5, 9, 10, 11], negation: [8], rule: 'Kalamsa pp.253-254: Leave 1,5,9; Join 2,6,10 (beneficial 6/10→2,11)', mode: 'job_change' },
];
