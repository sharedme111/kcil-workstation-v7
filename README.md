# S.P. Khullar KCIL Strict Book Workstation (v7.2 — Phase 1 + Phase 2)

A modular, strictly book-faithful **Kalamsa & Cuspal Interlinks (KCIL)** workstation implementing S.P. Khullar's *Key to Learn Sub Sub & Cuspal Interlinks*, *Kalamsa & Cuspal Interlinks Theory*, and *Your True Horoscope* with Vite, React, `swisseph-wasm`, and Vitest automated parity suites.

## Quick Start

```bash
npm install
npm test        # Runs KTAS parity, worked book examples, Phase 1 (P0/P1) & Phase 2 (P2) tests
npm run dev     # Starts local workstation at http://localhost:5173
```

## Phase 1 (P0 + P1) & Phase 2 (P2) Coverage

- **Astronomical Base:** `swisseph-wasm` (`v2.10.03`) + exact `< 0.08"` Placidus fallback + 60-term Meeus / 3D Osculating True Node + exact `0.0000"` KTAS Khullar Hourly Ayanamsa + NOAA daily sunrise + True Placidus RAMC recasting for Progression & 1–2193 Horary.
- **Core KCIL Rules (P0/P1):** 5-Condition PS, Bunching, **D1** PS-gated residential positions, **D2** strict Essential SSL, **D3** linkage-based denial, **D4** SSL-depth `areRelated()`, **G1** non-merged 3-branch nodes inside Star/Sub/SSL, **D5/G2** L11 transit AND-cascade + Ju/Sa excitation + Kalamsa Ch. 13 same-SSL-arc Nadi, **G3** recast progressed chart lock, **D7** bracketed cusps, **D8** Lesson 12 node-dasha alignment, **D9** same-planet repetition, **D10** `365.2422d` book default / `365.25d` KTAS toggle, **D11** YTH Ch. 2 Tattva sexes + daily sunrise, **D12/G4** all 5 Lesson 13 BTR gates + 5-clock calibration, and **D14** Kalamsa Ch. 10 7-step matchmaking (female H11 progeny, p. 328 longevity guard, 5-yr Dasha overlap).
- **Phase 2 Additions (P2):**
  - **Full 115 Appendix B Queries** (`src/data/appendixB.js`) with D6 fixes (`H10 Service/Biz = [6,7]`, `H7 Divorce = [4,6,10,12]`).
  - **Golden Rule 6 Dynamic 12×12 Cusp-to-Cusp Matrix** (`src/engine/domains.js`).
  - **3-Tier Longevity Classifier (Short/Medium/Long), Infant Mortality Rule & Cause/Place of Death Tables** (*Kalamsa* Ch. 3 & 6).
  - **Medical & Disease Modifiers** (*Kalamsa* Ch. 9: Saturn chronic, Mars acute/surgery, Mercury complicated, Ra/Ke undiagnosed, Blood Disease 5/11→6,8, Cancer Asc→6+8+12+Ra/Ju).
  - **Service-Matter Outcome Tables** (*Kalamsa* Ch. 11: Transfers A/B/C, Suspension, Reinstatement, Normal/Voluntary/Compulsory Retirement, Job Change).
  - **D15 Raid Rule** (*YTH* Ch. 4: Asc & 12th SSL star→12, sub→8 + 10th SSL star→12).
  - **D13 Indirect RP Qualification & Retrograde RP Caution** (`src/engine/btr.js`).
  - **Full 3-Gate Zero-Longevity Validation** (*Key to Learn* App. A, `src/engine/transit.js`).
