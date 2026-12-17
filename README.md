# S.P. Khullar KCIL Strict Book Workstation (v7.3 — Book-Verified Audit & Consultation Safeguards)

A modular, strictly book-faithful **Kalamsa & Cuspal Interlinks (KCIL)** workstation implementing S.P. Khullar's *Key to Learn Sub Sub & Cuspal Interlinks*, *Kalamsa & Cuspal Interlinks Theory*, and *Your True Horoscope* with Vite, React, `swisseph-wasm`, and 6 automated Vitest parity suites.

## Quick Start

```bash
npm install
npm test        # Runs all 6 Vitest suites (KTAS parity, worked examples, Phase 1, Phase 2, Guidance & v7.3 Audit Fixes)
npm run dev     # Starts local workstation at http://localhost:5173
```

## What’s New in v7.3 (9 Book-Verified Fixes + 3 Consultation Safeguards)

1. **Adverse End-Result SSL Separation (`promise.js`):** Positive Involvement + Positive Commitment with an adverse SSL (`endPureNeg`) is now `OBSTRUCTED` (troubled end) for natal promise and `FAIL` (D2 Essential fail) for Dasha lords—no longer misclassified as lifelong natal `DENIED`.
2. **Kalamsa Ch. 10 Dual-Cusp Denial (`promise.js`):** Total natal `DENIED` requires both Ascendant SSL and Primary Cusp SSL to negate (or Primary denied without Ascendant rescue).
3. **Lesson 9 Node Primary SSL Independence (`promise.js`):** Rahu/Ketu on a Primary Cusp evaluates all 3 identities equally (`CONTRADICTORY_NODE` when split, never overridden by Self alone).
4. **Direct vs. Self-Only Link (`promise.js`):** Distinguishes `Primary → Supporting` (`DIRECT`) from `Primary → Primary` (`INDIRECT`).
5. **Judgment Location, Timezone & Sunrise Day Lord (`swissWasm.js`, `btr.js`, `horaryMatch.js`):** Live Ruling Planets and 1–2193 Horary cast strictly for the astrologer’s Judgment City (eliminating UTC/local clock mixing) with a sunrise-to-sunrise Vedic Day Lord.
6. **Polar Topocentric `'T'` & Honest Ephemeris Detection (`swissWasm.js`):** Uses true Polich–Page Topocentric (`'T'`) above `66°33′39″` in SwissEph WASM and detects SWIEPH vs. Moshier honestly.
7. **4×/Day Intraday Stage 5 Transit Scanning (`transit.js`):** Samples `00:00`, `06:00`, `12:00`, and `18:00` across the full PD window (up to 365 days), eliminating intraday Moon/Sun aliasing.
8. **Kalamsa Ch. 12 pp. 265–266 Child Gender Case (a)/(b) & p. 328 Partner-Short-Life Guard (`horaryMatch.js`).**
9. **Tighter Kalamsa Ch. 9 Disease Specificity (`domains.js`):** Prevents false Cancer/Blood flags on healthy Ascendants or passive Sign Lords.
10. **3 Consultation & Scientific Safeguards:** Practitioner/Research Mode lock for sensitive death/medical alerts, BTR Blind Holdout event toggle, and the **"What Is Active Right Now?"** reverse Dasha consultation card on Smart Overview.

## v7.6 — Full 3-Book Audit Fixes (Key to Learn, Kalamsa & Cuspal Interlinks, Your True Horoscope)

All P0, P1, and P2 discrepancies uncovered during the full chapter-by-chapter audit of S.P. Khullar's three books have been resolved:
- **Core Interlinks (`interlinks.js`):** C5-forward 3-way Node PS exchange (R-08), Rahu/Ketu Bhava Placement Proxy (R-12), strict YTH Ch. 5 Bunching (`StL === SL` only, R-16), node-expanded `analysis[p].inv/com/end` (R-11), and Virtual SSL Bhava-occupant helper (R-17).
- **Promise, Dasha & Transit (`promise.js`, `dasha.js`, `transit.js`):** Lesson 9 Node-as-Node precedence (`WEAK_PROMISE`, R-13), non-negating relative favourable Sub commitments (R-14), full 4-criteria Markesh Dasha (R-21), complete Lesson 12 Cases 1–4 Node Dasha alignment (R-31), Ra/Ke expansion in Lesson 11 Transit AND-cascade + Saturn death Sign-Lord gate (R-32), full 4-gate Appendix A Zero Longevity (R-22), and transit-to-transit Nadi dispositor SSL-arc conjunctions (R-33).
- **Domains & Appendix B (`domains.js`, `domainTables.js`, `appendixB.js`):** Exact 3-cusp Longevity (`1st, 3rd, 8th`, `≤33 / 33–66 / >66`, R-19), 3-condition Unnatural Death & Suicide checks (R-20), Kalamsa p. 136/139 Body-Part & Place-of-Death tables, dual-cusp Cancer + Organ Transplant + Congenital Defect checks (R-26), verbatim Kalamsa Ch. 11 Transfer Tables A/B/C & YTH p. 143 Raid Row 2 (`1→12`) with non-inverted verdicts (R-28), Ascendant Rule 6 exemption (AI-09), and 125-query audited Appendix B catalog fixing all 24 verified mismatches (R-41).
- **BTR, Matchmaking, Twins & Horary (`btr.js`, `horaryMatch.js`, `constants.js`, `swissWasm.js`):** Exact YTH Ch. 2 p. 22 Tattva & Antara-Tattva table (R-35), separate 6-level `RP(Asc)` & `RP(Moon)` without Day Lord (R-37), Gender all-same-gender exception & Asc SSL → 10th gate (R-38/39), Genetical Connections verifier & all 4 YTH Ch. 6 Twins checks (R-40), verbatim Kalamsa pp. 265–266 Horary Child Gender (R-25), exact Kalamsa pp. 228–229 7-Step Matchmaking (R-27), Polich-Page Topocentric polar fallback (R-01), verified book reference presets (AI-01), and `toDMS` carry fix (AI-06).
