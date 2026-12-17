// Full 110 Queries from Appendix B of S.P. Khullar's "Key to Learn Sub Sub & Cuspal Interlinks"
// Notes on Transparency:
// - Primary, Supporting, and Bracketed cusps follow Appendix B & Kalamsa chapters (D6 fixed: H10 Service/Biz = [6,7], H7 Divorce = [4,6,10,12]).
// - `negation` represents Derived Adverse Cusps (derived via Golden Rule 6 & Kalamsa Ch. 7/9/10; not printed verbatim in Appendix B).
// - `freq` represents Curated Frequency Mapping (operational encoding of Kalamsa Ch. 14 Frequency Doctrine).

export const APPENDIX_B_META = {
  totalQueries: 115,
  title: 'Full 115 Appendix B Queries (Key to Learn + Kalamsa)',
  adverseNote: 'Derived Adverse Cusps (Golden Rule 6 & Kalamsa)',
  freqNote: 'Curated Frequency Mapping (Kalamsa Ch. 14)',
};

export const APPENDIX_B_EVENTS = [
  // ==================== House 1 (12) ====================
  { id: 'h1_disease', house: 1, name: 'Proneness to Disease', primary: 1, supporting: [6, 8, 12], bracketed: [], negation: [5, 9, 11], inauspicious: true, freq: 'common' },
  { id: 'h1_unnatural_death', house: 1, name: 'Unnatural Death (1st)', primary: 1, supporting: [2, 7, 12, 8], bracketed: [8], negation: [5, 11], usesBadhaka: true, isDeath: true, inauspicious: true, freq: 'rare' },
  { id: 'h1_accident', house: 1, name: 'Accident / Physical Injury', primary: 1, supporting: [4, 8], bracketed: [8], negation: [5, 11], inauspicious: true, freq: 'common' },
  { id: 'h1_self_efforts', house: 1, name: 'Success in Self Efforts', primary: 1, supporting: [11, 6], bracketed: [6], negation: [8, 12], freq: 'common' },
  { id: 'h1_status', house: 1, name: 'Status and Respect', primary: 1, supporting: [10, 11], bracketed: [], negation: [8, 12], freq: 'moderate' },
  { id: 'h1_longevity', house: 1, name: 'Longevity / Good Vitality', primary: 1, supporting: [3, 5, 8, 9, 11], bracketed: [], negation: [2, 7, 12], freq: 'rare' },
  { id: 'h1_name_fame', house: 1, name: 'Name, Fame & Public Recognition', primary: 1, supporting: [9, 10, 11], bracketed: [10], negation: [8, 12], freq: 'moderate' },
  { id: 'h1_suicide', house: 1, name: 'Suicidal Tendency / Self-Harm', primary: 1, supporting: [2, 7, 8, 12], bracketed: [8], negation: [5, 9, 11], usesBadhaka: true, isDeath: true, inauspicious: true, freq: 'rare' },
  { id: 'h1_imprisonment', house: 1, name: 'Imprisonment / Confinement', primary: 1, supporting: [8, 12], bracketed: [12], negation: [5, 9, 11], inauspicious: true, freq: 'rare' },
  { id: 'h1_absconding', house: 1, name: 'Absconding / Going Underground', primary: 1, supporting: [3, 9, 12], bracketed: [12], negation: [2, 4, 11], inauspicious: true, freq: 'rare' },
  { id: 'h1_spiritual', house: 1, name: 'Spiritual Discipline / Renunciation', primary: 1, supporting: [5, 9, 12], bracketed: [9], negation: [2, 7], freq: 'rare' },
  { id: 'h1_assault', house: 1, name: 'Assault / Outrage / Physical Violation', primary: 1, supporting: [6, 8, 12], bracketed: [8], negation: [5, 9, 11], inauspicious: true, freq: 'rare' },

  // ==================== House 2 (12) ====================
  { id: 'h2_wealth', house: 2, name: 'Accumulation of Wealth / Finance', primary: 2, supporting: [6, 10, 11], bracketed: [], negation: [1, 5, 8, 9, 12], freq: 'moderate' },
  { id: 'h2_family_addition', house: 2, name: 'Addition to Family', primary: 2, supporting: [5, 11], bracketed: [], negation: [1, 4, 10, 12], freq: 'moderate' },
  { id: 'h2_bank_balance', house: 2, name: 'Gain of Money / Bank Balance', primary: 2, supporting: [11, 6], bracketed: [], negation: [1, 5, 8, 9, 12], freq: 'common' },
  { id: 'h2_loss_money', house: 2, name: 'Loss of Money / Financial Drain', primary: 2, supporting: [5, 8, 12], bracketed: [], negation: [6, 11], inauspicious: true, freq: 'common' },
  { id: 'h2_jewellery', house: 2, name: 'Purchase of Jewellery / Ornaments', primary: 2, supporting: [11, 4], bracketed: [], negation: [5, 8, 12], freq: 'common' },
  { id: 'h2_speech_defect', house: 2, name: 'Speech / Eye Defect', primary: 2, supporting: [6, 8, 12], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'rare' },
  { id: 'h2_invest_gain', house: 2, name: 'Gain in Investment', primary: 2, supporting: [6, 11], bracketed: [11], negation: [1, 5, 8, 9, 12], freq: 'moderate' },
  { id: 'h2_invest_loss', house: 2, name: 'Loss in Investment', primary: 2, supporting: [5, 8, 12], bracketed: [12], negation: [6, 11], inauspicious: true, freq: 'moderate' },
  { id: 'h2_gifts', house: 2, name: 'Gifts / Presents / Free Receipts', primary: 2, supporting: [6, 11], bracketed: [], negation: [5, 8, 12], freq: 'common' },
  { id: 'h2_lost_articles_recover', house: 2, name: 'Recovery of Lost Articles', primary: 2, supporting: [6, 11], bracketed: [11], negation: [8, 12], freq: 'common' },
  { id: 'h2_lost_articles', house: 2, name: 'Loss of Articles / Misplacement', primary: 2, supporting: [8, 12], bracketed: [], negation: [6, 11], inauspicious: true, freq: 'common' },
  { id: 'h2_family_help', house: 2, name: 'Financial Help from Family', primary: 2, supporting: [4, 11], bracketed: [], negation: [5, 8, 12], freq: 'common' },

  // ==================== House 3 (11) ====================
  { id: 'h3_short_travel', house: 3, name: 'Short Journey / Travel', primary: 3, supporting: [9, 12], bracketed: [], negation: [2, 4, 11], freq: 'common' },
  { id: 'h3_writing', house: 3, name: 'Authorship / Writing / Publication', primary: 3, supporting: [5, 9, 11], bracketed: [9], negation: [2, 8, 12], freq: 'moderate' },
  { id: 'h3_transfer', house: 3, name: 'Change of Residence / Transfer', primary: 3, supporting: [9, 12], bracketed: [], negation: [2, 4, 11], freq: 'moderate' },
  { id: 'h3_sibling_birth', house: 3, name: 'Birth of Younger Sibling', primary: 3, supporting: [11, 5], bracketed: [], negation: [2, 10, 12], freq: 'rare' },
  { id: 'h3_contract', house: 3, name: 'Signing Contract / Agreement', primary: 3, supporting: [9, 11], bracketed: [], negation: [2, 8, 12], freq: 'common' },
  { id: 'h3_media', house: 3, name: 'Media / Communication / IT Work', primary: 3, supporting: [10, 11], bracketed: [10], negation: [8, 12], freq: 'moderate' },
  { id: 'h3_negotiation', house: 3, name: 'Success in Negotiation / Interview', primary: 3, supporting: [6, 10, 11], bracketed: [], negation: [2, 5, 8, 12], freq: 'common' },
  { id: 'h3_commission_biz', house: 3, name: 'Commission / Agency / Brokerage Business', primary: 3, supporting: [7, 10, 11], bracketed: [10], negation: [5, 8, 12], freq: 'moderate' },
  { id: 'h3_export_biz', house: 3, name: 'Export / Import / Foreign Trade', primary: 3, supporting: [9, 10, 12], bracketed: [10], negation: [2, 5, 8], freq: 'moderate' },
  { id: 'h3_journalism', house: 3, name: 'Journalism / Press / Publishing', primary: 3, supporting: [5, 9, 10], bracketed: [10], negation: [8, 12], freq: 'moderate' },
  { id: 'h3_job_change', house: 3, name: 'Change of Job / Switching Employer', primary: 3, supporting: [6, 10, 12], bracketed: [10], negation: [2, 5, 8], freq: 'moderate' },

  // ==================== House 4 (10) ====================
  { id: 'h4_property', house: 4, name: 'Purchase of House / Property', primary: 4, supporting: [11, 12], bracketed: [], negation: [3, 5, 8], freq: 'rare' },
  { id: 'h4_vehicle', house: 4, name: 'Purchase of Vehicle / Car', primary: 4, supporting: [11, 12], bracketed: [], negation: [3, 8], freq: 'moderate' },
  { id: 'h4_sale_property', house: 4, name: 'Sale of Property', primary: 4, supporting: [3, 10, 11], bracketed: [], negation: [2, 4], freq: 'moderate' },
  { id: 'h4_basic_edu', house: 4, name: 'Basic Education / Schooling', primary: 4, supporting: [9, 11], bracketed: [], negation: [3, 8, 12], freq: 'moderate' },
  { id: 'h4_mother_health', house: 4, name: 'Mother Sickness / Trouble', primary: 4, supporting: [6, 8, 12], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'common' },
  { id: 'h4_rental_income', house: 4, name: 'Rental Income from Property', primary: 4, supporting: [2, 6, 11], bracketed: [], negation: [3, 8, 12], freq: 'moderate' },
  { id: 'h4_construction', house: 4, name: 'House Construction / Renovation', primary: 4, supporting: [2, 11, 12], bracketed: [], negation: [3, 8], freq: 'rare' },
  { id: 'h4_land_estate', house: 4, name: 'Land / Agricultural Estate Gain', primary: 4, supporting: [2, 11], bracketed: [], negation: [3, 8, 12], freq: 'rare' },
  { id: 'h4_mother_welfare', house: 4, name: 'Mother Welfare & Longevity', primary: 4, supporting: [1, 11], bracketed: [], negation: [3, 8, 12], freq: 'moderate' },
  { id: 'h4_edu_break', house: 4, name: 'Break / Discontinuity in Education', primary: 4, supporting: [3, 8, 12], bracketed: [], negation: [9, 11], inauspicious: true, freq: 'moderate' },

  // ==================== House 5 (10) ====================
  { id: 'h5_childbirth', house: 5, name: 'Birth of First Child / Progeny', primary: 5, supporting: [2, 11], bracketed: [], negation: [4, 10, 12], freq: 'moderate' },
  { id: 'h5_love_affair', house: 5, name: 'Love Affair / Romance', primary: 5, supporting: [7, 11], bracketed: [], negation: [4, 6, 10, 12], freq: 'common' },
  { id: 'h5_love_marriage', house: 5, name: 'Love Marriage', primary: 5, supporting: [7, 11], bracketed: [7], negation: [4, 6, 10, 12], freq: 'rare' },
  { id: 'h5_speculation', house: 5, name: 'Speculation / Share Market Gain', primary: 5, supporting: [2, 11], bracketed: [], negation: [4, 8, 12], freq: 'common' },
  { id: 'h5_sports', house: 5, name: 'Sports / Arts / Entertainment', primary: 5, supporting: [3, 10, 11], bracketed: [], negation: [4, 8, 12], freq: 'moderate' },
  { id: 'h5_miscarriage', house: 5, name: 'Abortion / Miscarriage', primary: 5, supporting: [4, 8, 12], bracketed: [], negation: [2, 11], inauspicious: true, freq: 'common' },
  { id: 'h5_winning_love', house: 5, name: 'Winning in Love / Reciprocated Affection', primary: 5, supporting: [7, 11], bracketed: [11], negation: [4, 6, 10, 12], freq: 'common' },
  { id: 'h5_adoption', house: 5, name: 'Adoption of Child', primary: 5, supporting: [4, 8, 11], bracketed: [], negation: [10, 12], freq: 'rare' },
  { id: 'h5_research', house: 5, name: 'Success in Research / Innovation', primary: 5, supporting: [8, 9, 11], bracketed: [9], negation: [4, 12], freq: 'moderate' },
  { id: 'h5_childlessness', house: 5, name: 'Childlessness / Denied Progeny', primary: 5, supporting: [4, 10, 12], bracketed: [], negation: [2, 11], inauspicious: true, freq: 'rare' },

  // ==================== House 6 (12) ====================
  { id: 'h6_job', house: 6, name: 'Getting a Job / Service', primary: 6, supporting: [2, 10, 11], bracketed: [], negation: [5, 8, 9, 12], freq: 'moderate' },
  { id: 'h6_competition', house: 6, name: 'Success in Competition / Exam', primary: 6, supporting: [11, 1], bracketed: [], negation: [5, 8, 9, 12], freq: 'common' },
  { id: 'h6_litigation_win', house: 6, name: 'Success in Litigation / Court Case', primary: 6, supporting: [11, 1], bracketed: [1], negation: [5, 7, 8, 9, 12], freq: 'moderate' },
  { id: 'h6_loan_repay', house: 6, name: 'Repayment of Debt / Loan', primary: 6, supporting: [2, 11, 12], bracketed: [], negation: [5, 8, 9], freq: 'common' },
  { id: 'h6_disease', house: 6, name: 'Sickness / Hospitalization (Involved Cusp)', primary: 6, supporting: [1, 8, 12], bracketed: [], negation: [5, 9, 11], inauspicious: true, freq: 'common' },
  { id: 'h6_recovery', house: 6, name: 'Recovery from Disease / Cure', primary: 6, supporting: [5, 11, 1], bracketed: [], negation: [6, 8, 12], freq: 'common' },
  { id: 'h6_disease_unknown', house: 6, name: 'Disease Unknown to Science (Ra/Ke Mod)', primary: 6, supporting: [1, 8, 12], bracketed: [8], negation: [5, 11], inauspicious: true, freq: 'rare' },
  { id: 'h6_surgeon', house: 6, name: 'Surgeon / Medical Profession', primary: 6, supporting: [8, 10, 12], bracketed: [10], negation: [5, 9], freq: 'rare' },
  { id: 'h6_suspension', house: 6, name: 'Suspension from Service', primary: 6, supporting: [8, 12], bracketed: [10], negation: [2, 11], inauspicious: true, freq: 'rare' },
  { id: 'h6_reinstatement', house: 6, name: 'Reinstatement in Service', primary: 6, supporting: [2, 10, 11], bracketed: [10], negation: [5, 8, 12], freq: 'rare' },
  { id: 'h6_removal_service', house: 6, name: 'Removal / Dismissal from Service', primary: 6, supporting: [5, 8, 9, 12], bracketed: [10], negation: [2, 11], inauspicious: true, freq: 'rare' },
  { id: 'h6_service_break', house: 6, name: 'Break in Service / Temporary Layoff', primary: 6, supporting: [5, 9, 12], bracketed: [10], negation: [2, 11], inauspicious: true, freq: 'moderate' },

  // ==================== House 7 (10) ====================
  { id: 'h7_marriage', house: 7, name: 'Marriage (Strictly 5, 7, 11)', primary: 7, supporting: [5, 11], bracketed: [], negation: [4, 6, 10, 12], freq: 'moderate' },
  { id: 'h7_engagement', house: 7, name: 'Marriage – Engagement', primary: 7, supporting: [3, 9, 11], bracketed: [], negation: [4, 6, 10, 12], freq: 'common' },
  { id: 'h7_divorce', house: 7, name: 'Divorce / Broken Engagement', primary: 7, supporting: [4, 6, 10, 12], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'moderate' },
  { id: 'h7_second_child', house: 7, name: 'Second Child', primary: 7, supporting: [2, 11], bracketed: [], negation: [6, 10, 12], freq: 'moderate' },
  { id: 'h7_partnership', house: 7, name: 'Business Partnership', primary: 7, supporting: [5, 11], bracketed: [], negation: [6, 8, 12], freq: 'moderate' },
  { id: 'h7_theft', house: 7, name: 'Theft / Burglary', primary: 7, supporting: [2, 12], bracketed: [], negation: [11], inauspicious: true, freq: 'common' },
  { id: 'h7_bank_loan', house: 7, name: 'Loans from Bank', primary: 7, supporting: [6, 2, 11], bracketed: [], negation: [5, 12], freq: 'common' },
  { id: 'h7_secret_partner', house: 7, name: 'Secret Activities of Partner', primary: 7, supporting: [8, 12], bracketed: [12], negation: [5, 11], inauspicious: true, freq: 'common' },
  { id: 'h7_marriage_denial', house: 7, name: 'Denial / Extreme Delay of Marriage', primary: 7, supporting: [4, 6, 10, 12], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'rare' },
  { id: 'h7_spouse_wealth', house: 7, name: 'Spouse Wealth / Joint Financial Assets', primary: 7, supporting: [2, 8, 11], bracketed: [], negation: [6, 12], freq: 'moderate' },

  // ==================== House 8 (9) ====================
  { id: 'h8_unexpected_gain', house: 8, name: 'Unexpected Gains / Cash Inheritance', primary: 8, supporting: [2, 11], bracketed: [], negation: [5, 12], freq: 'common' },
  { id: 'h8_unexpected_loss', house: 8, name: 'Unexpected Loss', primary: 8, supporting: [5, 12], bracketed: [], negation: [11], inauspicious: true, freq: 'common' },
  { id: 'h8_prop_inherit', house: 8, name: 'Property / Vehicle from Inheritance', primary: 8, supporting: [4, 11], bracketed: [], negation: [3, 12], freq: 'moderate' },
  { id: 'h8_unnatural_death', house: 8, name: 'Unnatural Death (8th)', primary: 8, supporting: [1, 12, 2, 7], bracketed: [], negation: [5, 11], usesBadhaka: true, isDeath: true, inauspicious: true, freq: 'rare' },
  { id: 'h8_death_sick', house: 8, name: 'Death Due to Sickness', primary: 8, supporting: [6, 12, 2, 7], bracketed: [], negation: [5, 11], usesBadhaka: true, isDeath: true, inauspicious: true, freq: 'rare' },
  { id: 'h8_death_acc', house: 8, name: 'Death Due to Accident', primary: 8, supporting: [4, 12, 1, 2, 7], bracketed: [], negation: [5, 11], usesBadhaka: true, isDeath: true, inauspicious: true, freq: 'rare' },
  { id: 'h8_depression', house: 8, name: 'Depression / Mental Agony', primary: 8, supporting: [1, 3, 12], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'common' },
  { id: 'h8_criminality', house: 8, name: 'Criminality / Illegal Profession', primary: 8, supporting: [6, 10, 12], bracketed: [10], negation: [5, 9, 11], inauspicious: true, freq: 'rare' },
  { id: 'h8_astrology', house: 8, name: 'Astrology / Occult Mastery', primary: 8, supporting: [5, 9, 11], bracketed: [9], negation: [7, 12], freq: 'moderate' },

  // ==================== House 9 (7) ====================
  { id: 'h9_higher_edu', house: 9, name: 'Higher Education / Degree', primary: 9, supporting: [4, 11], bracketed: [4], negation: [3, 8, 12], freq: 'moderate' },
  { id: 'h9_foreign_travel', house: 9, name: 'Foreign Travel / Long Journey', primary: 9, supporting: [3, 12], bracketed: [], negation: [2, 4, 11], freq: 'moderate' },
  { id: 'h9_second_marriage', house: 9, name: 'Second Marriage / Remarriage', primary: 9, supporting: [5, 7, 11], bracketed: [], negation: [4, 6, 10, 12], freq: 'rare' },
  { id: 'h9_teaching', house: 9, name: 'Teaching / Professor / Advisory', primary: 9, supporting: [2, 10, 11], bracketed: [9], negation: [8, 12], freq: 'moderate' },
  { id: 'h9_pilgrimage', house: 9, name: 'Pilgrimage / Spiritual Initiation', primary: 9, supporting: [3, 12], bracketed: [], negation: [8], freq: 'common' },
  { id: 'h9_father_sick', house: 9, name: 'Father Sickness / Trouble (6/8/12 from 9th)', primary: 9, supporting: [2, 4, 8], bracketed: [8], negation: [1, 7], inauspicious: true, freq: 'common' },
  { id: 'h9_politics', house: 9, name: 'Politics / Public Leadership & Office', primary: 9, supporting: [1, 6, 10, 11], bracketed: [10], negation: [8, 12], freq: 'rare' },

  // ==================== House 10 (11) ====================
  { id: 'h10_service_biz', house: 10, name: 'Service or Business (Profession)', primary: 10, supporting: [6, 7], bracketed: [], negation: [5, 8, 9, 12], freq: 'moderate' },
  { id: 'h10_promotion', house: 10, name: 'Promotion / Rise in Career', primary: 10, supporting: [2, 6, 11], bracketed: [], negation: [5, 8, 9, 12], freq: 'moderate' },
  { id: 'h10_legal_prof', house: 10, name: 'Legal Profession / Judge / Lawyer', primary: 10, supporting: [6, 9, 11], bracketed: [9, 10], negation: [8, 12], freq: 'rare' },
  { id: 'h10_programmer', house: 10, name: 'Software / Engineering / Technical', primary: 10, supporting: [3, 6, 11], bracketed: [10], negation: [8, 12], freq: 'moderate' },
  { id: 'h10_job_loss', house: 10, name: 'Loss of Job / Demotion', primary: 10, supporting: [5, 8, 12], bracketed: [], negation: [2, 6, 11], inauspicious: true, freq: 'moderate' },
  { id: 'h10_govt_service', house: 10, name: 'Government Service / Authority', primary: 10, supporting: [1, 2, 6, 9, 11], bracketed: [1], negation: [5, 8, 12], freq: 'rare' },
  { id: 'h10_retire_normal', house: 10, name: 'Retirement — Normal / Superannuation', primary: 10, supporting: [5, 9, 12], bracketed: [], negation: [2, 6, 11], freq: 'rare' },
  { id: 'h10_retire_voluntary', house: 10, name: 'Retirement — Voluntary (VRS)', primary: 10, supporting: [3, 5, 9, 12], bracketed: [], negation: [2, 6, 11], freq: 'rare' },
  { id: 'h10_retire_compulsory', house: 10, name: 'Retirement — Compulsory / Forced', primary: 10, supporting: [5, 8, 9, 12], bracketed: [8], negation: [2, 6, 11], inauspicious: true, freq: 'rare' },
  { id: 'h10_transfer_local', house: 10, name: 'Transfer Type A — Local / Same City', primary: 10, supporting: [3, 11], bracketed: [], negation: [8, 12], freq: 'common' },
  { id: 'h10_transfer_distant', house: 10, name: 'Transfer Type B — Distant / Outstation', primary: 10, supporting: [3, 9, 12], bracketed: [], negation: [2, 4, 11], freq: 'moderate' },

  // ==================== House 11 (5) ====================
  { id: 'h11_desire', house: 11, name: 'Fulfillment of Desires / Gains', primary: 11, supporting: [2, 6, 10], bracketed: [], negation: [5, 8, 12], freq: 'common' },
  { id: 'h11_friends', house: 11, name: 'Help from Friends / Elder Sibling', primary: 11, supporting: [2, 5], bracketed: [], negation: [8, 12], freq: 'common' },
  { id: 'h11_awards', house: 11, name: 'Awards / Honours / Recognition', primary: 11, supporting: [1, 10], bracketed: [], negation: [8, 12], freq: 'moderate' },
  { id: 'h11_satisfaction', house: 11, name: 'Satisfaction of Desires & Mental Peace', primary: 11, supporting: [1, 5, 9], bracketed: [], negation: [8, 12], freq: 'common' },
  { id: 'h10_transfer_promo', house: 10, name: 'Transfer Type C — Promotion / Foreign Posting', primary: 10, supporting: [3, 9, 11, 12], bracketed: [11], negation: [5, 8], freq: 'moderate' },

  // ==================== House 12 (6) ====================
  { id: 'h12_foreign_settle', house: 12, name: 'Foreign Settlement / Permanent PR', primary: 12, supporting: [3, 9], bracketed: [], negation: [2, 4, 11], freq: 'rare' },
  { id: 'h12_hospital', house: 12, name: 'Hospitalization / Surgery', primary: 12, supporting: [6, 8], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'common' },
  { id: 'h12_investment', house: 12, name: 'Heavy Expenditure / Capital Outlay', primary: 12, supporting: [2, 8], bracketed: [], negation: [11], inauspicious: true, freq: 'common' },
  { id: 'h12_raid', house: 12, name: 'Government Raid / Scrutiny (D15)', primary: 12, supporting: [8, 10], bracketed: [10], negation: [5, 11], inauspicious: true, freq: 'rare' },
  { id: 'h12_secret_enemies', house: 12, name: 'Secret Enemies / Conspiracy', primary: 12, supporting: [6, 8], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'common' },
  { id: 'h12_foreign_edu', house: 12, name: 'Foreign Education / Study Abroad', primary: 12, supporting: [4, 9, 11], bracketed: [9], negation: [2, 8], freq: 'rare' },
];
