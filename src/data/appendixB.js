// 66 Selected Queries from Appendix B (~110 in book)
// Negation = Derived Adverse Cusps; Freq = Curated Frequency Mapping
export const APPENDIX_B_EVENTS = [
  // House 1 (5)
  { id: 'h1_disease', house: 1, name: 'Proneness to Disease', primary: 1, supporting: [6, 8, 12], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'common' },
  { id: 'h1_unnatural_death', house: 1, name: 'Unnatural Death (1st)', primary: 1, supporting: [2, 7, 12, 8], bracketed: [8], negation: [5, 11], usesBadhaka: true, isDeath: true, inauspicious: true, freq: 'rare' },
  { id: 'h1_accident', house: 1, name: 'Accident', primary: 1, supporting: [4, 8], bracketed: [8], negation: [5, 11], inauspicious: true, freq: 'common' },
  { id: 'h1_self_efforts', house: 1, name: 'Success in Self Efforts', primary: 1, supporting: [11, 6], bracketed: [6], negation: [8, 12], freq: 'common' },
  { id: 'h1_status', house: 1, name: 'Status and Respect', primary: 1, supporting: [10, 11], bracketed: [], negation: [8, 12], freq: 'moderate' },
  // House 2 (6)
  { id: 'h2_wealth', house: 2, name: 'Accumulation of Wealth / Finance', primary: 2, supporting: [6, 10, 11], bracketed: [], negation: [5, 8, 12], freq: 'moderate' },
  { id: 'h2_family_addition', house: 2, name: 'Addition to Family', primary: 2, supporting: [5, 11], bracketed: [], negation: [4, 10, 12], freq: 'moderate' },
  { id: 'h2_bank_balance', house: 2, name: 'Gain of Money / Bank Balance', primary: 2, supporting: [11, 6], bracketed: [], negation: [5, 8, 12], freq: 'common' },
  { id: 'h2_loss_money', house: 2, name: 'Loss of Money', primary: 2, supporting: [5, 8, 12], bracketed: [], negation: [11], inauspicious: true, freq: 'common' },
  { id: 'h2_jewellery', house: 2, name: 'Purchase of Jewellery / Ornaments', primary: 2, supporting: [11, 4], bracketed: [], negation: [8, 12], freq: 'common' },
  { id: 'h2_speech_defect', house: 2, name: 'Speech / Eye Defect', primary: 2, supporting: [6, 8, 12], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'rare' },
  // House 3 (6)
  { id: 'h3_short_travel', house: 3, name: 'Short Journey / Travel', primary: 3, supporting: [9, 12], bracketed: [], negation: [2, 4, 11], freq: 'common' },
  { id: 'h3_writing', house: 3, name: 'Authorship / Writing / Publication', primary: 3, supporting: [5, 9, 11], bracketed: [9], negation: [8, 12], freq: 'moderate' },
  { id: 'h3_transfer', house: 3, name: 'Change of Residence / Transfer', primary: 3, supporting: [9, 12], bracketed: [], negation: [2, 4, 11], freq: 'moderate' },
  { id: 'h3_sibling_birth', house: 3, name: 'Birth of Younger Sibling', primary: 3, supporting: [11, 5], bracketed: [], negation: [2, 10, 12], freq: 'rare' },
  { id: 'h3_contract', house: 3, name: 'Signing Contract / Agreement', primary: 3, supporting: [9, 11], bracketed: [], negation: [8, 12], freq: 'common' },
  { id: 'h3_media', house: 3, name: 'Media / Communication / IT Work', primary: 3, supporting: [10, 11], bracketed: [10], negation: [8, 12], freq: 'moderate' },
  // House 4 (6)
  { id: 'h4_property', house: 4, name: 'Purchase of House / Property', primary: 4, supporting: [11, 12], bracketed: [], negation: [3, 5, 8], freq: 'rare' },
  { id: 'h4_vehicle', house: 4, name: 'Purchase of Vehicle / Car', primary: 4, supporting: [11, 12], bracketed: [], negation: [3, 8], freq: 'moderate' },
  { id: 'h4_sale_property', house: 4, name: 'Sale of Property', primary: 4, supporting: [3, 10, 11], bracketed: [], negation: [2, 4], freq: 'moderate' },
  { id: 'h4_basic_edu', house: 4, name: 'Basic Education / Schooling', primary: 4, supporting: [9, 11], bracketed: [], negation: [3, 8, 12], freq: 'moderate' },
  { id: 'h4_mother_health', house: 4, name: 'Mother Sickness / Trouble', primary: 4, supporting: [6, 8, 12], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'common' },
  { id: 'h4_rental_income', house: 4, name: 'Rental Income from Property', primary: 4, supporting: [2, 6, 11], bracketed: [], negation: [3, 8, 12], freq: 'moderate' },
  // House 5 (6)
  { id: 'h5_childbirth', house: 5, name: 'Birth of First Child / Progeny', primary: 5, supporting: [2, 11], bracketed: [], negation: [4, 10, 12], freq: 'moderate' },
  { id: 'h5_love_affair', house: 5, name: 'Love Affair / Romance', primary: 5, supporting: [7, 11], bracketed: [], negation: [4, 6, 10, 12], freq: 'common' },
  { id: 'h5_love_marriage', house: 5, name: 'Love Marriage', primary: 5, supporting: [7, 11], bracketed: [7], negation: [4, 6, 10, 12], freq: 'rare' },
  { id: 'h5_speculation', house: 5, name: 'Speculation / Share Market Gain', primary: 5, supporting: [2, 11], bracketed: [], negation: [4, 8, 12], freq: 'common' },
  { id: 'h5_sports', house: 5, name: 'Sports / Arts / Entertainment', primary: 5, supporting: [3, 10, 11], bracketed: [], negation: [8, 12], freq: 'moderate' },
  { id: 'h5_miscarriage', house: 5, name: 'Abortion / Miscarriage', primary: 5, supporting: [4, 8, 12], bracketed: [], negation: [2, 11], inauspicious: true, freq: 'common' },
  // House 6 (6)
  { id: 'h6_job', house: 6, name: 'Getting a Job / Service', primary: 6, supporting: [2, 10, 11], bracketed: [], negation: [5, 8, 12], freq: 'moderate' },
  { id: 'h6_competition', house: 6, name: 'Success in Competition / Exam', primary: 6, supporting: [11, 1], bracketed: [], negation: [5, 8, 12], freq: 'common' },
  { id: 'h6_litigation_win', house: 6, name: 'Success in Litigation / Court Case', primary: 6, supporting: [11, 1], bracketed: [], negation: [5, 8, 12], freq: 'moderate' },
  { id: 'h6_loan_repay', house: 6, name: 'Repayment of Debt / Loan', primary: 6, supporting: [2, 11, 12], bracketed: [], negation: [5, 8], freq: 'common' },
  { id: 'h6_disease', house: 6, name: 'Sickness / Hospitalization', primary: 6, supporting: [1, 8, 12], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'common' },
  { id: 'h6_recovery', house: 6, name: 'Recovery from Disease', primary: 6, supporting: [5, 11, 1], bracketed: [], negation: [6, 8, 12], freq: 'common' },
  // House 7 (7)
  { id: 'h7_marriage', house: 7, name: 'Marriage (Strictly 5, 7, 11)', primary: 7, supporting: [5, 11], bracketed: [], negation: [4, 6, 10, 12], freq: 'moderate' },
  { id: 'h7_engagement', house: 7, name: 'Marriage – Engagement', primary: 7, supporting: [3, 9, 11], bracketed: [], negation: [4, 6, 10, 12], freq: 'common' },
  { id: 'h7_divorce', house: 7, name: 'Divorce / Broken Engagement', primary: 7, supporting: [4, 6, 10, 12], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'moderate' },
  { id: 'h7_second_child', house: 7, name: 'Second Child', primary: 7, supporting: [2, 11], bracketed: [], negation: [6, 10, 12], freq: 'moderate' },
  { id: 'h7_partnership', house: 7, name: 'Business Partnership', primary: 7, supporting: [5, 11], bracketed: [], negation: [6, 8, 12], freq: 'moderate' },
  { id: 'h7_theft', house: 7, name: 'Theft / Burglary', primary: 7, supporting: [2, 12], bracketed: [], negation: [11], inauspicious: true, freq: 'common' },
  { id: 'h7_bank_loan', house: 7, name: 'Loans from Bank', primary: 7, supporting: [6, 2, 11], bracketed: [], negation: [5, 12], freq: 'common' },
  // House 8 (7)
  { id: 'h8_unexpected_gain', house: 8, name: 'Unexpected Gains / Cash Inheritance', primary: 8, supporting: [2, 11], bracketed: [], negation: [5, 12], freq: 'common' },
  { id: 'h8_unexpected_loss', house: 8, name: 'Unexpected Loss', primary: 8, supporting: [5, 12], bracketed: [], negation: [11], inauspicious: true, freq: 'common' },
  { id: 'h8_prop_inherit', house: 8, name: 'Property / Vehicle from Inheritance', primary: 8, supporting: [4, 11], bracketed: [], negation: [3, 12], freq: 'moderate' },
  { id: 'h8_unnatural_death', house: 8, name: 'Unnatural Death (8th)', primary: 8, supporting: [1, 12, 2, 7], bracketed: [], negation: [5, 11], usesBadhaka: true, isDeath: true, inauspicious: true, freq: 'rare' },
  { id: 'h8_death_sick', house: 8, name: 'Death Due to Sickness', primary: 8, supporting: [6, 12, 2, 7], bracketed: [], negation: [5, 11], usesBadhaka: true, isDeath: true, inauspicious: true, freq: 'rare' },
  { id: 'h8_death_acc', house: 8, name: 'Death Due to Accident', primary: 8, supporting: [4, 12, 1, 2, 7], bracketed: [], negation: [5, 11], usesBadhaka: true, isDeath: true, inauspicious: true, freq: 'rare' },
  { id: 'h8_depression', house: 8, name: 'Depression / Mental Agony', primary: 8, supporting: [1, 3, 12], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'common' },
  // House 9 (5)
  { id: 'h9_higher_edu', house: 9, name: 'Higher Education / Degree', primary: 9, supporting: [4, 11], bracketed: [4], negation: [3, 8, 12], freq: 'moderate' },
  { id: 'h9_foreign_travel', house: 9, name: 'Foreign Travel / Long Journey', primary: 9, supporting: [3, 12], bracketed: [], negation: [2, 4, 11], freq: 'moderate' },
  { id: 'h9_second_marriage', house: 9, name: 'Second Marriage', primary: 9, supporting: [5, 7, 11], bracketed: [], negation: [4, 6, 10, 12], freq: 'rare' },
  { id: 'h9_teaching', house: 9, name: 'Teaching / Professor / Advisory', primary: 9, supporting: [2, 10, 11], bracketed: [9], negation: [8, 12], freq: 'moderate' },
  { id: 'h9_pilgrimage', house: 9, name: 'Pilgrimage / Spiritual Initiation', primary: 9, supporting: [3, 12], bracketed: [], negation: [8], freq: 'common' },
  // House 10 (5)
  { id: 'h10_service_biz', house: 10, name: 'Service or Business (Profession)', primary: 10, supporting: [6, 7], bracketed: [], negation: [5, 8, 12], freq: 'moderate' },
  { id: 'h10_promotion', house: 10, name: 'Promotion / Rise in Career', primary: 10, supporting: [2, 6, 11], bracketed: [], negation: [5, 8, 12], freq: 'moderate' },
  { id: 'h10_legal_prof', house: 10, name: 'Legal Profession / Judge / Lawyer', primary: 10, supporting: [6, 9, 11], bracketed: [9, 10], negation: [8, 12], freq: 'rare' },
  { id: 'h10_programmer', house: 10, name: 'Software / Engineering / Technical', primary: 10, supporting: [3, 6, 11], bracketed: [10], negation: [8, 12], freq: 'moderate' },
  { id: 'h10_job_loss', house: 10, name: 'Loss of Job / Demotion', primary: 10, supporting: [5, 8, 12], bracketed: [], negation: [2, 6, 11], inauspicious: true, freq: 'moderate' },
  // House 11 (3)
  { id: 'h11_desire', house: 11, name: 'Fulfillment of Desires / Gains', primary: 11, supporting: [2, 6, 10], bracketed: [], negation: [8, 12], freq: 'common' },
  { id: 'h11_friends', house: 11, name: 'Help from Friends / Elder Sibling', primary: 11, supporting: [2, 5], bracketed: [], negation: [8, 12], freq: 'common' },
  { id: 'h11_awards', house: 11, name: 'Awards / Honours / Recognition', primary: 11, supporting: [1, 10], bracketed: [], negation: [8, 12], freq: 'moderate' },
  // House 12 (4)
  { id: 'h12_foreign_settle', house: 12, name: 'Foreign Settlement / PR', primary: 12, supporting: [3, 9], bracketed: [], negation: [2, 4, 11], freq: 'rare' },
  { id: 'h12_hospital', house: 12, name: 'Hospitalization / Surgery', primary: 12, supporting: [6, 8], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'common' },
  { id: 'h12_investment', house: 12, name: 'Heavy Expenditure / Investment', primary: 12, supporting: [2, 8], bracketed: [], negation: [11], inauspicious: true, freq: 'common' },
  { id: 'h12_raid', house: 12, name: 'Government Raid / Scrutiny', primary: 12, supporting: [8, 10], bracketed: [], negation: [5, 11], inauspicious: true, freq: 'rare' },
];
