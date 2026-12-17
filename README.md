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
