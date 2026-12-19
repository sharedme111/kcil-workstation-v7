// v8.1 Audited 133-Query Catalog: Key to Learn Appendix B (pp. 277-283) + Kalamsa / YTH Supplemental Queries
// Transparency Notes:
// - Entries tagged `source: 'Appendix B'` match S.P. Khullar's Key to Learn Appendix B (pp. 277-283) Primary, Supporting & Bracketed cusps verbatim.
// - Entries tagged `source: 'Kalamsa / YTH'` come from chapters in Kalamsa & Cuspal Interlinks or Your True Horoscope.
// - `negation` represents Derived Adverse Cusps (Golden Rule 6 & Kalamsa Ch. 7/9/10; not printed verbatim in Appendix B).
// - `freq` represents Frequency Tier Mapping (Kalamsa Ch. 14 p. 308 & Key to Learn L14 p. 143).

export const APPENDIX_B_META = {
  totalQueries: 133,
  title: 'Audited 133 Queries (Key to Learn Appendix B + Kalamsa / YTH)',
  adverseNote: 'Derived Adverse Cusps (Golden Rule 6 & Kalamsa)',
  freqNote: 'Frequency Tier Mapping (Kalamsa Ch. 14 p. 308)',
};

export const APPENDIX_B_EVENTS = [
  // ==================== House 1 (12) ====================
  { id: 'h1_disease', house: 1, name: 'Proneness to Disease', primary: 1, supporting: [6, 8, 12], bracketed: [], negation: [5, 9, 11], inauspicious: true, freq: 'common', source: 'Appendix B' },
  { id: 'h1_unnatural_death', house: 1, name: 'Unnatural Death (1st)', primary: 1, supporting: [2, 7, 12, 8], bracketed: [8], negation: [5, 11], usesBadhaka: true, isDeath: true, inauspicious: true, freq: 'rare', source: 'Appendix B' },
  { id: 'h1_accident', house: 1, name: 'Accident / Physical Injury', primary: 1, supporting: [4, 8], bracketed: [8], negation: [5, 11], inauspicious: true, freq: 'common', source: 'Appendix B' },
  { id: 'h1_self_efforts', house: 1, name: 'Success in Self Efforts', primary: 1, supporting: [11, 6], bracketed: [6], negation: [8, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h1_status', house: 1, name: 'Status and Respect', primary: 1, supporting: [10, 11], bracketed: [], negation: [8, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h1_longevity', house: 1, name: 'Longevity / Good Vitality', primary: 1, supporting: [3, 5, 8, 9, 11], bracketed: [], negation: [2, 7, 12], freq: 'rare', source: 'Kalamsa / YTH' },
  { id: 'h1_name_fame', house: 1, name: 'Name, Fame & Public Recognition', primary: 1, supporting: [9, 10, 11], bracketed: [10], negation: [8, 12], freq: 'moderate', source: 'Kalamsa / YTH' },
  { id: 'h1_suicide', house: 1, name: 'Suicidal Tendency / Self-Harm', primary: 1, supporting: [2, 7, 8, 12], bracketed: [8], negation: [5, 9, 11], usesBadhaka: true, isDeath: true, inauspicious: true, freq: 'rare', source: 'Kalamsa / YTH' },
  { id: 'h1_imprisonment', house: 1, name: 'Imprisonment / Confinement (1st)', primary: 1, supporting: [3, 8, 12], bracketed: [12], negation: [5, 9, 11], inauspicious: true, freq: 'rare', source: 'Kalamsa / YTH' },
  { id: 'h1_absconding', house: 1, name: 'Absconding / Going Underground (1st)', primary: 1, supporting: [3, 8, 12], bracketed: [12], negation: [2, 4, 11], inauspicious: true, freq: 'rare', source: 'Kalamsa / YTH' },
  { id: 'h1_spiritual', house: 1, name: 'Spiritual Discipline / Renunciation', primary: 1, supporting: [5, 9, 12], bracketed: [9], negation: [2, 7], freq: 'rare', source: 'Kalamsa / YTH' },
  { id: 'h1_assault', house: 1, name: 'Assault / Outrage / Physical Violation', primary: 1, supporting: [6, 8, 12], bracketed: [8], negation: [5, 9, 11], inauspicious: true, freq: 'rare', source: 'Kalamsa / YTH' },

  // ==================== House 2 (12) ====================
  { id: 'h2_wealth', house: 2, name: 'Financial Status / Wealth', primary: 2, supporting: [6, 11], bracketed: [], negation: [1, 5, 8, 9, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h2_loans', house: 2, name: 'Obtaining Loans (2nd)', primary: 2, supporting: [11, 6], bracketed: [6], negation: [1, 5, 8, 9, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h2_bank_balance', house: 2, name: 'Opening Bank Account / Bank Balance', primary: 2, supporting: [6, 11], bracketed: [], negation: [1, 5, 8, 9, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h2_loss_money', house: 2, name: 'Loss of Money / Financial Drain', primary: 2, supporting: [5, 8, 12], bracketed: [], negation: [6, 11], inauspicious: true, freq: 'common', source: 'Kalamsa / YTH' },
  { id: 'h2_jewellery', house: 2, name: 'Obtaining Jewellery / Ornaments', primary: 2, supporting: [11], bracketed: [], negation: [5, 8, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h2_speech_defect', house: 2, name: 'Defect in Speech, Vision', primary: 2, supporting: [8, 12], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'rare', source: 'Appendix B' },
  { id: 'h2_invest_gain', house: 2, name: 'Investment – Expenditure', primary: 2, supporting: [11, 12], bracketed: [12], negation: [1, 5, 8, 9], freq: 'moderate', source: 'Appendix B' },
  { id: 'h2_insurance_claim', house: 2, name: 'Insurance Claims', primary: 2, supporting: [8, 11], bracketed: [], negation: [5, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h2_medical_claim', house: 2, name: 'Medical Claims', primary: 2, supporting: [6, 8, 11], bracketed: [], negation: [5, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h2_family_addition', house: 2, name: 'Addition to Family', primary: 2, supporting: [5, 11], bracketed: [], negation: [1, 4, 10, 12], freq: 'moderate', source: 'Kalamsa / YTH' },
  { id: 'h2_lost_articles', house: 2, name: 'Loss of Articles / Misplacement', primary: 2, supporting: [8, 12], bracketed: [], negation: [6, 11], inauspicious: true, freq: 'common', source: 'Kalamsa / YTH' },
  { id: 'h2_family_help', house: 2, name: 'Financial Help from Family', primary: 2, supporting: [4, 11], bracketed: [], negation: [5, 8, 12], freq: 'common', source: 'Kalamsa / YTH' },

  // ==================== House 3 (11) ====================
  { id: 'h3_short_travel', house: 3, name: 'Starting Journey', primary: 3, supporting: [5, 9, 11], bracketed: [], negation: [2, 4], freq: 'common', source: 'Appendix B' },
  { id: 'h3_writing', house: 3, name: 'Publication as Profession (3rd)', primary: 3, supporting: [2, 11, 10], bracketed: [10], negation: [8, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h3_transfer', house: 3, name: 'Change of Place – Transfer', primary: 3, supporting: [10, 11, 12], bracketed: [], negation: [2, 4], freq: 'moderate', source: 'Appendix B' },
  { id: 'h3_passport_visa', house: 3, name: 'Getting Passport, Green Card, Visa', primary: 3, supporting: [9, 11, 12], bracketed: [], negation: [2, 4], freq: 'moderate', source: 'Appendix B' },
  { id: 'h3_contract', house: 3, name: 'Signing a Contract', primary: 3, supporting: [6, 9, 11], bracketed: [], negation: [2, 8, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h3_programmer', house: 3, name: 'Computer Programmer (3rd)', primary: 3, supporting: [2, 11, 10], bracketed: [10], negation: [8, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h3_negotiation', house: 3, name: 'Negotiations', primary: 3, supporting: [9, 11], bracketed: [], negation: [2, 8, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h3_court_case', house: 3, name: 'Filing a Court Case', primary: 3, supporting: [6, 11], bracketed: [], negation: [2, 8, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h3_bank_overdraft', house: 3, name: 'Meeting Bank Officer for Overdraft', primary: 3, supporting: [6, 9, 11], bracketed: [], negation: [2, 8, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h3_younger_sick', house: 3, name: 'Younger Co-born Proneness to Sickness (6/8/12 from 3rd)', primary: 3, supporting: [8, 10, 2], bracketed: [], negation: [7, 1], inauspicious: true, freq: 'common', source: 'Appendix B' },
  { id: 'h3_export_biz', house: 3, name: 'Export / Foreign Communication Trade', primary: 3, supporting: [9, 10, 12], bracketed: [10], negation: [2, 5, 8], freq: 'moderate', source: 'Kalamsa / YTH' },

  // ==================== House 4 (13) ====================
  { id: 'h4_property', house: 4, name: 'Purchase of Property, Vehicle, Furniture', primary: 4, supporting: [9, 11, 12], bracketed: [], negation: [3, 5, 8], freq: 'rare', source: 'Appendix B' },
  { id: 'h4_possession', house: 4, name: 'Taking Possession of Flat / Quarter', primary: 4, supporting: [9, 11], bracketed: [], negation: [3, 8], freq: 'moderate', source: 'Appendix B' },
  { id: 'h4_sale_property', house: 4, name: 'Sale of Property etc.', primary: 4, supporting: [3, 5, 10], bracketed: [], negation: [2, 11], freq: 'moderate', source: 'Appendix B' },
  { id: 'h4_basic_edu', house: 4, name: 'Basic Education', primary: 4, supporting: [11], bracketed: [], negation: [3, 8, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h4_mother_health', house: 4, name: 'Mother Proneness to Sickness (6/8/12 from 4th)', primary: 4, supporting: [9, 11, 3], bracketed: [], negation: [8, 2], inauspicious: true, freq: 'common', source: 'Appendix B' },
  { id: 'h4_foundation', house: 4, name: 'Laying Foundation of a House', primary: 4, supporting: [11], bracketed: [], negation: [3, 8, 12], freq: 'rare', source: 'Appendix B' },
  { id: 'h4_occupy_house', house: 4, name: 'Occupying a New House', primary: 4, supporting: [11], bracketed: [], negation: [3, 8, 12], freq: 'rare', source: 'Appendix B' },
  { id: 'h4_teaching', house: 4, name: 'Teaching as Profession (4th)', primary: 4, supporting: [2, 6, 10, 9], bracketed: [9], negation: [3, 8, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h4_engineering_study', house: 4, name: 'Engineering as Subject of Study', primary: 4, supporting: [10], bracketed: [], negation: [3, 8], freq: 'moderate', source: 'Appendix B' },
  { id: 'h4_medicine_study', house: 4, name: 'Medicine as Subject of Study', primary: 4, supporting: [6], bracketed: [], negation: [3, 8], freq: 'moderate', source: 'Appendix B' },
  { id: 'h4_law_study', house: 4, name: 'Law as Subject of Study (6 or 9)', primary: 4, supporting: [6, 9], supportingMode: 'any', bracketed: [], negation: [3, 8], freq: 'moderate', source: 'Appendix B' },
  { id: 'h4_fine_arts', house: 4, name: 'Fine Arts as Subject of Study', primary: 4, supporting: [5], bracketed: [], negation: [3, 8], freq: 'moderate', source: 'Appendix B' },
  { id: 'h4_edu_break', house: 4, name: 'Break / Discontinuity in Education', primary: 4, supporting: [3, 8, 12], bracketed: [], negation: [9, 11], inauspicious: true, freq: 'moderate', source: 'Kalamsa / YTH' },

  // ==================== House 5 (11) ====================
  { id: 'h5_childbirth', house: 5, name: 'Child Birth / Pregnancy (1st Child)', primary: 5, supporting: [2, 11], bracketed: [], negation: [4, 10, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h5_love_affair', house: 5, name: 'Love Affair / Romance', primary: 5, supporting: [7, 11], bracketed: [], negation: [4, 6, 10, 12], freq: 'common', source: 'Kalamsa / YTH' },
  { id: 'h5_love_marriage', house: 5, name: 'Love Marriage', primary: 5, supporting: [7, 11], bracketed: [], negation: [4, 6, 10, 12], freq: 'rare', source: 'Appendix B' },
  { id: 'h5_rape', house: 5, name: 'Rape / Sexual Assault (Victim, 5th)', primary: 5, supporting: [8, 12], bracketed: [], negation: [4, 11], inauspicious: true, freq: 'rare', source: 'Appendix B' },
  { id: 'h5_speculation', house: 5, name: 'Sports, Fine Arts, Film, Speculation as Profession', primary: 5, supporting: [2, 11, 10], bracketed: [10], negation: [4, 8, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h5_sports', house: 5, name: 'Success in Sports', primary: 5, supporting: [6, 11], bracketed: [], negation: [4, 8, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h5_caesarian', house: 5, name: 'Caesarian Delivery', primary: 5, supporting: [2, 8], bracketed: [], negation: [4, 12], inauspicious: true, freq: 'moderate', source: 'Appendix B' },
  { id: 'h5_miscarriage', house: 5, name: 'Abortion / Miscarriage', primary: 5, supporting: [4, 6, 12], bracketed: [], negation: [2, 11], inauspicious: true, freq: 'common', source: 'Kalamsa / YTH' },
  { id: 'h5_adoption', house: 5, name: 'Adoption of Child', primary: 5, supporting: [4, 8, 11], bracketed: [], negation: [10, 12], freq: 'rare', source: 'Kalamsa / YTH' },
  { id: 'h5_research', house: 5, name: 'Success in Research / Innovation (5th)', primary: 5, supporting: [8, 9, 11], bracketed: [9], negation: [4, 12], freq: 'moderate', source: 'Kalamsa / YTH' },
  { id: 'h5_childlessness', house: 5, name: 'Childlessness / Denied Progeny', primary: 5, supporting: [4, 10, 12], bracketed: [], negation: [2, 11], inauspicious: true, freq: 'rare', source: 'Kalamsa / YTH' },

  // ==================== House 6 (11) ====================
  { id: 'h6_job', house: 6, name: 'Getting a Job / Service', primary: 6, supporting: [2, 10, 11], bracketed: [], negation: [5, 8, 9, 12], freq: 'moderate', source: 'Kalamsa / YTH' },
  { id: 'h6_job_change', house: 6, name: 'Change of Job / Switching Service (Leave 1,5,9 / Join 2,6,10)', primary: 10, supporting: [2, 6, 11, 5, 9], bracketed: [], negation: [8], freq: 'moderate', source: 'Kalamsa Ch. 11 & 14' },
  { id: 'h6_promise_loan', house: 6, name: 'Promise of Loan (Private / 6th)', primary: 6, supporting: [2, 11], bracketed: [], negation: [5, 8, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h6_secret_partner', house: 6, name: 'Secret Activities of Partner', primary: 6, supporting: [5], bracketed: [], negation: [7, 11], inauspicious: true, freq: 'common', source: 'Appendix B' },
  { id: 'h6_competition', house: 6, name: 'Success in Competition', primary: 6, supporting: [1, 11], bracketed: [], negation: [5, 8, 9, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h6_litigation_win', house: 6, name: 'Success in Litigation', primary: 6, supporting: [1, 11], bracketed: [], negation: [5, 7, 8, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h6_disease', house: 6, name: 'Disease — Nature & Part (Involved Cusp)', primary: 6, supporting: [1, 8, 12], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'common', source: 'Appendix B' },
  { id: 'h6_recovery', house: 6, name: 'Recovery from Disease', primary: 6, supporting: [5, 11], bracketed: [], negation: [8, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h6_disease_unknown', house: 6, name: 'Disease Unknown in Medical Science', primary: 6, supporting: [1, 8, 12], bracketed: [8], negation: [5, 11], inauspicious: true, freq: 'rare', source: 'Kalamsa / YTH' },
  { id: 'h6_medical_pract', house: 6, name: 'Medical Practitioner (6th)', primary: 6, supporting: [2, 11, 10], bracketed: [10], negation: [5, 9], freq: 'rare', source: 'Appendix B' },
  { id: 'h6_legal_prof', house: 6, name: 'Legal Profession (6th)', primary: 6, supporting: [2, 11, 9, 10], bracketed: [9, 10], negation: [8, 12], freq: 'rare', source: 'Appendix B' },

  // ==================== House 7 (9) ====================
  { id: 'h7_marriage', house: 7, name: 'Marriage (Strictly 5, 7, 11)', primary: 7, supporting: [5, 11], bracketed: [], negation: [4, 6, 10, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h7_engagement', house: 7, name: 'Marriage – Engagement', primary: 7, supporting: [3, 9, 11], bracketed: [], negation: [4, 6, 10, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h7_divorce', house: 7, name: 'Divorce / Separation', primary: 7, supporting: [4, 6, 10, 12], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'moderate', source: 'Kalamsa / YTH' },
  { id: 'h7_second_child', house: 7, name: 'Second Child', primary: 7, supporting: [2, 11], bracketed: [], negation: [6, 10, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h7_partnership', house: 7, name: 'Partnership', primary: 7, supporting: [5, 11], bracketed: [], negation: [6, 8, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h7_theft', house: 7, name: 'Theft', primary: 7, supporting: [2, 12], bracketed: [], negation: [11], inauspicious: true, freq: 'common', source: 'Appendix B' },
  { id: 'h7_danger_opponents', house: 7, name: 'Danger from Opponents', primary: 7, supporting: [8, 12], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'common', source: 'Appendix B' },
  { id: 'h7_bank_loan', house: 7, name: 'Loans from Bank', primary: 7, supporting: [6, 2, 11], bracketed: [], negation: [5, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h7_spouse_wealth', house: 7, name: 'Spouse Wealth / Joint Financial Assets', primary: 7, supporting: [2, 8, 11], bracketed: [], negation: [6, 12], freq: 'moderate', source: 'Kalamsa / YTH' },

  // ==================== House 8 (12) ====================
  { id: 'h8_unexpected_gain', house: 8, name: 'Unexpected Gains / Cash Inheritance', primary: 8, supporting: [2, 11], bracketed: [], negation: [5, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h8_unexpected_loss', house: 8, name: 'Unexpected Loss', primary: 8, supporting: [5, 12], bracketed: [], negation: [11], inauspicious: true, freq: 'common', source: 'Appendix B' },
  { id: 'h8_gifts', house: 8, name: 'Receipt of Gifts', primary: 8, supporting: [6, 11], bracketed: [], negation: [5, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h8_prop_inherit', house: 8, name: 'Property / Vehicle from Inheritance', primary: 8, supporting: [4, 11], bracketed: [], negation: [3, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h8_recover_lost', house: 8, name: 'Recovery of Lost Articles (8th)', primary: 8, supporting: [2, 6, 11], bracketed: [], negation: [5, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h8_unnatural_death', house: 8, name: 'Unnatural Death (8th)', primary: 8, supporting: [1, 12, 2, 7], bracketed: [], negation: [5, 11], usesBadhaka: true, isDeath: true, inauspicious: true, freq: 'rare', source: 'Appendix B' },
  { id: 'h8_death_sick', house: 8, name: 'Death Due to Sickness', primary: 8, supporting: [6, 12, 2, 7], bracketed: [], negation: [5, 11], usesBadhaka: true, isDeath: true, inauspicious: true, freq: 'rare', source: 'Appendix B' },
  { id: 'h8_death_acc', house: 8, name: 'Death Due to Accident', primary: 8, supporting: [4, 12, 1, 2, 7], bracketed: [], negation: [5, 11], usesBadhaka: true, isDeath: true, inauspicious: true, freq: 'rare', source: 'Appendix B' },
  { id: 'h8_depression', house: 8, name: 'Depression / Mental Agony', primary: 8, supporting: [1, 3, 12], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'common', source: 'Appendix B' },
  { id: 'h8_commit_rape', house: 8, name: 'Committing Rape (8th)', primary: 8, supporting: [5, 12], bracketed: [], negation: [11], inauspicious: true, freq: 'rare', source: 'Appendix B' },
  { id: 'h8_criminality', house: 8, name: 'Criminality as Profession', primary: 8, supporting: [2, 11, 10], bracketed: [10], negation: [5, 9], inauspicious: true, freq: 'rare', source: 'Appendix B' },
  { id: 'h8_surgeons', house: 8, name: 'Surgeons', primary: 8, supporting: [2, 11, 10], bracketed: [10], negation: [5, 9], freq: 'rare', source: 'Appendix B' },

  // ==================== House 9 (7) ====================
  { id: 'h9_higher_edu', house: 9, name: 'Higher Education', primary: 9, supporting: [11, 4], bracketed: [4], negation: [3, 8, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h9_foreign_travel', house: 9, name: 'Long Journeys / Foreign Travel', primary: 9, supporting: [3, 12], bracketed: [], negation: [2, 4, 11], freq: 'moderate', source: 'Appendix B' },
  { id: 'h9_second_marriage', house: 9, name: 'Second Marriage', primary: 9, supporting: [7, 11], bracketed: [], negation: [4, 6, 10, 12], freq: 'rare', source: 'Appendix B' },
  { id: 'h9_third_child', house: 9, name: 'Third Child', primary: 9, supporting: [2, 11], bracketed: [], negation: [4, 8, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h9_father_sick', house: 9, name: 'Father Proneness to Sickness (6/8/12 from 9th)', primary: 9, supporting: [2, 4, 8], bracketed: [], negation: [1, 7], inauspicious: true, freq: 'common', source: 'Appendix B' },
  { id: 'h9_spiritual_success', house: 9, name: 'Success in Spiritual Discipline', primary: 9, supporting: [6, 11], bracketed: [], negation: [8, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h9_politics', house: 9, name: 'Politics as Profession (9th)', primary: 9, supporting: [2, 6, 11, 10], bracketed: [10], negation: [8, 12], freq: 'rare', source: 'Appendix B' },

  // ==================== House 10 (18) ====================
  { id: 'h10_service_biz', house: 10, name: 'Service or Business', primary: 10, supporting: [6, 7], bracketed: [], negation: [5, 8, 9, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h10_commission_biz', house: 10, name: 'Commission as Business', primary: 10, supporting: [3, 11], bracketed: [], negation: [5, 8, 9], freq: 'moderate', source: 'Appendix B' },
  { id: 'h10_name_fame', house: 10, name: 'Name & Fame', primary: 10, supporting: [1, 11], bracketed: [], negation: [5, 8, 9, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h10_promotion', house: 10, name: 'Promotion in Service or Business', primary: 10, supporting: [2, 6, 11], bracketed: [], negation: [5, 8, 9, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h10_publications', house: 10, name: 'Publications as Profession (10th)', primary: 10, supporting: [2, 6, 11, 3], bracketed: [3], negation: [5, 8, 9], freq: 'moderate', source: 'Appendix B' },
  { id: 'h10_legal_prof', house: 10, name: 'Legal Profession (10th)', primary: 10, supporting: [2, 6, 11, 9], bracketed: [9], negation: [5, 8, 12], freq: 'rare', source: 'Appendix B' },
  { id: 'h10_politics', house: 10, name: 'Politics as Profession (10th)', primary: 10, supporting: [2, 6, 11, 9], bracketed: [9], negation: [5, 8, 12], freq: 'rare', source: 'Appendix B' },
  { id: 'h10_programmer', house: 10, name: 'Computer Programmer (10th)', primary: 10, supporting: [2, 6, 11, 3], bracketed: [3], negation: [5, 8, 9], freq: 'moderate', source: 'Appendix B' },
  { id: 'h10_teaching', house: 10, name: 'Teaching as Profession (10th)', primary: 10, supporting: [2, 6, 11, 4, 9], bracketed: [4, 9], negation: [5, 8, 12], freq: 'moderate', source: 'Appendix B' },
  { id: 'h10_medical_pract', house: 10, name: 'Medical Practitioner (10th)', primary: 10, supporting: [2, 6, 11, 8], bracketed: [8], negation: [5, 9], freq: 'rare', source: 'Appendix B' },
  { id: 'h10_export_biz', house: 10, name: 'Export Business (10th)', primary: 10, supporting: [2, 6, 11, 12], bracketed: [12], negation: [5, 8, 9], freq: 'moderate', source: 'Appendix B' },
  { id: 'h10_suspension', house: 10, name: 'Suspension in Service', primary: 10, supporting: [5, 6, 8], bracketed: [8], negation: [2, 11], inauspicious: true, freq: 'rare', source: 'Appendix B' },
  { id: 'h10_removal_service', house: 10, name: 'Removal from Service', primary: 10, supporting: [5, 9, 8], bracketed: [8], negation: [2, 6, 11], inauspicious: true, freq: 'rare', source: 'Appendix B' },
  { id: 'h10_service_break', house: 10, name: 'Break in Service', primary: 10, supporting: [5, 9], bracketed: [], negation: [2, 6, 11], inauspicious: true, freq: 'moderate', source: 'Appendix B' },
  { id: 'h10_retire_normal', house: 10, name: 'Retirement (Superannuation)', primary: 10, supporting: [5, 9], bracketed: [], negation: [2, 6, 11], freq: 'rare', source: 'Appendix B' },
  { id: 'h10_retire_voluntary', house: 10, name: 'Voluntary Retirement (VRS)', primary: 10, supporting: [1, 5, 9], bracketed: [], negation: [2, 6, 11], freq: 'rare', source: 'Appendix B' },
  { id: 'h10_retire_compulsory', house: 10, name: 'Compulsory Retirement', primary: 10, supporting: [5, 9, 8], bracketed: [8], negation: [2, 6, 11], inauspicious: true, freq: 'rare', source: 'Appendix B' },
  { id: 'h10_problems_biz', house: 10, name: 'Problems in Business or Service', primary: 10, supporting: [5, 8], bracketed: [], negation: [2, 6, 11], inauspicious: true, freq: 'common', source: 'Appendix B' },

  // ==================== House 11 (4) ====================
  { id: 'h11_winning_love', house: 11, name: 'Winning in Love / Sexual Relationship with Friend', primary: 11, supporting: [5, 7], bracketed: [], negation: [4, 6, 10, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h11_satisfaction', house: 11, name: 'Satisfaction of Desires', primary: 11, supporting: [1], bracketed: [], negation: [8, 12], freq: 'common', source: 'Appendix B' },
  { id: 'h11_desire', house: 11, name: 'Fulfillment of Desires / Gains', primary: 11, supporting: [2, 6, 10], bracketed: [], negation: [5, 8, 12], freq: 'common', source: 'Kalamsa / YTH' },
  { id: 'h11_awards', house: 11, name: 'Awards / Honours / Recognition', primary: 11, supporting: [1, 10], bracketed: [], negation: [8, 12], freq: 'moderate', source: 'Kalamsa / YTH' },

  // ==================== House 12 (13) ====================
  { id: 'h12_loan_repay', house: 12, name: 'Repayment of Loan', primary: 12, supporting: [5, 8], bracketed: [], negation: [2, 6, 11], freq: 'common', source: 'Appendix B' },
  { id: 'h12_recover_lost', house: 12, name: 'Recovery of Lost Article (12th)', primary: 12, supporting: [2, 6, 11], bracketed: [], negation: [5, 8], freq: 'common', source: 'Appendix B' },
  { id: 'h12_secret_prof', house: 12, name: 'Secret Activities as Profession', primary: 12, supporting: [2, 11, 10], bracketed: [10], negation: [5, 8], freq: 'rare', source: 'Appendix B' },
  { id: 'h12_invest_gain', house: 12, name: 'Gain in Investment', primary: 12, supporting: [2, 6, 11], bracketed: [], negation: [5, 8], freq: 'moderate', source: 'Appendix B' },
  { id: 'h12_invest_loss', house: 12, name: 'Loss in Investment', primary: 12, supporting: [5, 8], bracketed: [], negation: [2, 6, 11], inauspicious: true, freq: 'moderate', source: 'Appendix B' },
  { id: 'h12_secret_danger', house: 12, name: 'Danger from Involvement in Secret Activities', primary: 12, supporting: [7, 8], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'rare', source: 'Appendix B' },
  { id: 'h12_imprisonment', house: 12, name: 'Imprisonment / Absconding (12th)', primary: 12, supporting: [3, 8], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'rare', source: 'Appendix B' },
  { id: 'h12_secret_docs', house: 12, name: 'Receipt of Secret Documents', primary: 12, supporting: [4, 11], bracketed: [], negation: [5, 8], freq: 'common', source: 'Appendix B' },
  { id: 'h12_research', house: 12, name: 'Success in Research', primary: 12, supporting: [6, 11], bracketed: [], negation: [5, 8], freq: 'moderate', source: 'Appendix B' },
  { id: 'h12_export_biz', house: 12, name: 'Export Business (12th)', primary: 12, supporting: [2, 11, 10], bracketed: [10], negation: [5, 8], freq: 'moderate', source: 'Appendix B' },
  { id: 'h12_foreign_settle', house: 12, name: 'Foreign Settlement / Permanent PR', primary: 12, supporting: [3, 9], bracketed: [], negation: [2, 4, 11], freq: 'rare', source: 'Kalamsa / YTH' },
  { id: 'h12_hospital', house: 12, name: 'Hospitalization / Surgery', primary: 12, supporting: [6, 8], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'common', source: 'Kalamsa / YTH' },
  { id: 'h12_raid', house: 12, name: 'Government Raid / Scrutiny (YTH Ch. 4)', primary: 12, supporting: [8, 10], bracketed: [10], negation: [5, 11], inauspicious: true, freq: 'rare', source: 'Kalamsa / YTH' },
];
