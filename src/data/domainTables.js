// Phase 2 S.P. Khullar Book Reference Tables:
// - Golden Rule 6 Relative House Classification (Key to Learn Lesson 8)
// - Cause / Mode of Death & Place of Death Tables (Kalamsa Ch. 3 & 6)
// - Medical & Disease Modifiers + House-to-Body-Part Table (Kalamsa Ch. 9)
// - Service-Matter Scenarios (Kalamsa Ch. 11)

export const GOLDEN_RULE_6_OFFSETS = {
  favourable: [1, 3, 5, 9, 11],   // Relative 1st, 3rd, 5th, 9th, 11th from cusp X
  neutral: [2, 6, 10],            // Relative 2nd, 6th, 10th from cusp X
  unfavourable: [4, 7, 8, 12],    // Relative 4th, 7th, 8th, 12th from cusp X
};

// Kalamsa Ch. 3 & 6: Planet -> Mode / Cause of Death
export const CAUSE_OF_DEATH_BY_PLANET = {
  Su: { mode: 'Heart failure, high fever, sunstroke, burns, bone/cardiac arrest, authority/fire incident' },
  Mo: { mode: 'Drowning, water/fluid imbalance, lung/respiratory failure, blood/mental distress' },
  Ma: { mode: 'Accident, surgery, weapon/sharp injury, burns, explosions, sudden hemorrhage, violence' },
  Me: { mode: 'Nervous breakdown, complicated/multi-system ailment, respiratory/skin/brain disorder' },
  Ju: { mode: 'Liver/metabolic failure, tumour/growth, obesity/diabetes complications, peaceful natural decline' },
  Ve: { mode: 'Renal/kidney failure, endocrine/reproductive disorder, overdose/poisoning, comfort-related decline' },
  Sa: { mode: 'Chronic prolonged illness, wasting/degeneration, fall from height, paralysis, suffocation, old age' },
  Ra: { mode: 'Sudden/undiagnosed cause, poison/toxins, epidemic/infection, strange accident, suicide/mysterious end' },
  Ke: { mode: 'Mysterious/undetected ailment, surgical/septic complication, sudden stroke, electric/fall shock' },
};

// Kalamsa Ch. 3 & 6: House -> Place of Death
export const PLACE_OF_DEATH_BY_HOUSE = {
  1: 'At home / birthplace or familiar surroundings',
  2: 'At home / among family members',
  3: 'During a short journey, transit, road, or sibling’s residence',
  4: 'At own residence / home / vehicle / native place',
  5: 'Place of recreation, theatre, public gathering, or child’s home',
  6: 'Clinic, medical ward, workplace, or due to acute clinical treatment',
  7: 'Away from home, partner’s residence, business trip, or public venue',
  8: 'Sudden/isolated location, accident site, surgical theatre, or water body',
  9: 'Long-distance travel, pilgrimage, foreign trip, or religious/academic place',
  10: 'Workplace, office, public/official duty, or open public road',
  11: 'Friend’s place, social gathering, or elder sibling’s residence',
  12: 'Hospital, nursing home, confinement, asylum, or foreign land',
};

// Kalamsa Ch. 9: Disease Modifiers by Planet
export const DISEASE_MODIFIER_BY_PLANET = {
  Sa: { tag: 'CHRONIC', label: 'Chronic / Prolonged / Degenerative', detail: 'Long-standing, slow-recovering, bones/joints/teeth/paralysis/obstruction.' },
  Ma: { tag: 'ACUTE / SURGERY', label: 'Acute / Inflammatory / Surgical', detail: 'Sudden fever, cuts, burns, blood pressure, marrow, operations/surgery.' },
  Me: { tag: 'COMPLICATED', label: 'Complicated / Nervous / Multi-Factor', detail: 'Nervous system, skin, speech, lungs, asthma, tricky/layered diagnosis.' },
  Ra: { tag: 'UNDIAGNOSED', label: 'Undiagnosed / Unknown to Science / Toxic', detail: 'Mysterious onset, hidden malignancy, toxins, phobias, hard-to-diagnose.' },
  Ke: { tag: 'UNDIAGNOSED', label: 'Undiagnosed / Sudden / Septic', detail: 'Obscure causes, viral/septic complications, sudden nerve/spine shocks.' },
  Su: { tag: 'CARDIAC / HEAT', label: 'Cardiac / Fever / Vision / Vitality', detail: 'Heart, eyes, spine, bilious heat, bone vitality.' },
  Mo: { tag: 'FLUID / MIND', label: 'Mental / Respiratory / Blood Fluids', detail: 'Lungs, cold/phlegm, emotional/sleep disturbance, blood plasma.' },
  Ju: { tag: 'METABOLIC', label: 'Liver / Growth / Metabolic / Fat', detail: 'Liver, pancreas, diabetes, abnormal growths/tumours (esp. with Ra).' },
  Ve: { tag: 'RENAL / ENDOCRINE', label: 'Kidney / Reproductive / Hormonal', detail: 'Kidneys, urinary tract, throat, endocrine/hormonal balance.' },
};

// Kalamsa Ch. 9: House -> Primary Body Region
export const BODY_PART_BY_HOUSE = {
  1: 'Head, brain, overall vitality',
  2: 'Face, right eye, teeth, throat, speech',
  3: 'Shoulders, arms, collarbone, ears, respiratory tubes',
  4: 'Chest, lungs, heart, ribcage',
  5: 'Upper abdomen, stomach, liver, heart rhythm, blood',
  6: 'Intestines, lower abdomen, kidneys, clinical disease onset',
  7: 'Lower back, pelvis, urinary/reproductive organs',
  8: 'Chronic/incurable/surgical zone, excretory/pelvic deep organs',
  9: 'Hips, thighs, arterial circulation',
  10: 'Knees, joints, skeletal frame',
  11: 'Calves, ankles, left ear, blood circulation',
  12: 'Feet, left eye, sleep/lymphatic system, hospitalisation',
};

// Kalamsa Ch. 11: Service-Matter Reference Matrix (9 Scenarios)
export const SERVICE_MATTER_SPECS = [
  { id: 'svc_transfer_a', name: 'Transfer Type A — Local / Same City', cusp: 10, primary: 10, supporting: [3, 11], negation: [8, 12], rule: '10th SSL → 3 & 11 (without 9/12)' },
  { id: 'svc_transfer_b', name: 'Transfer Type B — Distant / Outstation', cusp: 10, primary: 10, supporting: [3, 9, 12], negation: [2, 4, 11], rule: '10th SSL → 3, 9, 12' },
  { id: 'svc_transfer_c', name: 'Transfer Type C — Promotion / Foreign Posting', cusp: 10, primary: 10, supporting: [3, 9, 11, 12], negation: [5, 8], rule: '10th SSL → 3, 9, 11, 12' },
  { id: 'svc_suspension', name: 'Suspension from Service', cusp: 6, primary: 6, supporting: [8, 12], negation: [2, 11], inauspicious: true, rule: '6th/10th SSL → 8 & 12 (with 5/9 obstruction)' },
  { id: 'svc_reinstatement', name: 'Reinstatement in Service', cusp: 6, primary: 6, supporting: [2, 10, 11], negation: [5, 8, 12], rule: '6th SSL → 2, 10, 11' },
  { id: 'svc_retire_normal', name: 'Normal Retirement (Superannuation)', cusp: 10, primary: 10, supporting: [5, 9, 12], negation: [2, 6, 11], rule: '10th SSL → 5, 9, 12' },
  { id: 'svc_retire_vol', name: 'Voluntary Retirement (VRS)', cusp: 10, primary: 10, supporting: [3, 5, 9, 12], negation: [2, 6, 11], rule: '10th SSL → 3, 5, 9, 12' },
  { id: 'svc_retire_comp', name: 'Compulsory / Forced Retirement', cusp: 10, primary: 10, supporting: [5, 8, 9, 12], negation: [2, 6, 11], inauspicious: true, rule: '10th SSL → 5, 8, 9, 12' },
  { id: 'svc_job_change', name: 'Change of Job / Employer Switch', cusp: 6, primary: 6, supporting: [3, 10, 12], negation: [2, 5, 8], rule: '6th/3rd SSL → 3, 10, 12 (with 2/11 for gain)' },
];
