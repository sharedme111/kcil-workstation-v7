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

## v7.7 — Stage 1 Real-Person Audit Fixes & Stage 2 Consultation Trust Upgrades

### Stage 1 — Stability & Silent Bug Fixes (BUG-01 .. BUG-07)
- **BUG-01 (`constants.js`, `swissWasm.js`, `App.jsx`):** Added explicit **Local Mean Time (`LMT = lon/15`)** timezone preset, pre-1950 historical LMT warning banner with 1-click LMT switch, and SwissEph `1800–2400 AD` date-range guard.
- **BUG-02 (`swissWasm.js`, `App.jsx`):** Upgraded `analyticalPlanetsTrop` fallback with J2000-to-equinox-of-date precession and JPL Standish Table 1 orbital elements (`30×–60×` accuracy gain) + added persistent non-dismissible amber warning banner whenever `usingSwiss === false` or Moshier fallback is active.
- **BUG-03 (`interlinks.js` — Critical P0):** Fixed `areRelated()` to expand `Ra/Ke` inside `stl`, `sl`, `effectiveSub`, and `ssl` on both sides (repaired silent failures across BTR Gate 2, Genetical Connections, Matchmaking Steps 3–4, Transit `MoLock`/`SuLock`, Zero Longevity, and Markesh).
- **BUG-04 (`domains.js` — Critical P0):** Fixed `evaluateLongevityAndDeath` so mixed life+Maraka charts classify cleanly as `MEDIUM (33–66 yrs)` rather than false `SHORT (≤33 yrs)`; added 8th Cusp violent-sign check (`unnaturalDeathFlag`) matching *Kalamsa* Fig 14.7 (Ayrton Senna).
- **BUG-05 (`domains.js` — High P1):** Tightened `cancerFlag` to require active `{6,8,12}` commitment without `5/9/11` cure rescue on both Asc SSL and 6th/8th SSL (eliminated false-positive cancer alerts on healthy & accident charts).
- **BUG-06 (`cusps.js`):** Replaced hardcoded `Ra/Ke` retrogression with exact `spd < 0` from SwissEph `SEFLG_SPEED`.
- **BUG-07 (`btr.js`, `swissWasm.js`):** Included `prA.end` in Birth Prana Gate 5 (Senna now scores `5/5`) and passed local `dob` into `daily` Khullar Ayanamsa.

### Stage 2 — Usability, Auditability & Golden Real-Person Tests
- **Genetical Connections UI (`BtrTab.jsx`):** Interactive panel verifying Father (`H9`), Mother (`H4`), Siblings (`H3/H11`), Spouse (`H7`), and Children (`H5/H7/H9`) Moon Stars against rectified cusp SSLs + Virtual SSLs.
- **"Show the Work" Chain Inspector (`ui.jsx`, `TimingTab.jsx`):** Collapsible `Star/PS → Sub → SSL` & 3-identity Rahu/Ketu chain breakdown with `PS`, `Bunched`, `Virtual SSL`, and `Ra/Ke Bhava Proxy` pills.
- **Practitioner Mode Clinical Badges (`NatalDomainsTab.jsx`):** Surfaced `suicidePromise`, `suicideAttemptFlag`, `organTransplantFlag`, and `congenitalDefectFlag`.
- **Progression Year-Length Toggle (`ProgressionTransitTab.jsx`):** Dedicated inline `365.2422 d` (Book Dasha) vs `365.25 d` (True Astrology v4.3 Parity) toggle.
- **Clean Printable Consultation Report (`App.jsx`, `index.css`):** Dedicated `@media print` client report with BTR gates, natal promise, and top timed MD–AD–PD windows.
- **Golden Real-Person & Stage 1/2 Vitest Suites (`tests/realPeopleAA.test.js`, `tests/v77Stage1And2Fixes.test.js`).**

## v7.8 — S.P. Khullar Book-Faithful Prediction & Clarity Calibration

Focused strictly on S.P. Khullar's three books (*Key to Learn*, *Kalamsa & Cuspal Interlinks*, *Your True Horoscope 2nd Ed.*):
- **Promise Strength Spectrum (0–100%) + Sub-Lord Stability Check (`promise.js`, `TimingTab.jsx`):** Replaces flat `OBSTRUCTED` labels with a clear 0–100% strength rating (`Strong Promise`, `Promised With Delay`, `Mixed / Conditional`, `Denied`) and adds the *Kalamsa* Ch. 14 p. 308 **Sub-Lord Stability Check** whenever birth time is unrectified (`BTR < 4/5`).
- **YTH Ch. 5 p. 255 Co-Ruler & Joint-Period Dasha Qualification (`dasha.js`, `TimingTab.jsx`):** Bhukti/Antara lords that co-rule the Primary cusp while signifying supporting cusps now qualify (`CO_RULER_PASS`), Antara supporting contributors pair cleanly with Primary-linked Bhukti lords (`SUPPORT`), and every Stage 3 window displays **Joint House Coverage %** and **Confidence (`HIGH / GOOD / MODERATE`)**.
- **Book-Faithful Sun & Moon Luminary Transit Locks (`transit.js`):** Evaluates Moon Star Lord and Sun Sub/Star Lord by cusp appearance & signification (per *Kalamsa* Ch. 13 p. 295 & Ch. 14 pp. 246, 322, 356) instead of over-strict full 3-level pass, and adds a 3-tier Stage 5 ladder (`Strict 4/4` → `Cascade 3/4` → `Luminary`).
- **Pure S.P. Khullar UI Language:** Removed internal audit codes (`D1/D2/D3/D9/D10/D15/G1..G4`) from all user-facing screens, notes, and headings.

## v7.9 — Adversarial Audit Hardening Pass (All 14 Bugs Fixed + Golden Corpus Regression Gate)

Pure accuracy & rule-compliance hardening release resolving all 14 bugs (5 Critical P0, 6 High P1, 3 Medium P2) from the adversarial Golden Corpus audit:
- **P0 Fixes (`BUG-01..BUG-05`):** Removed invented `ascSslLinks10` Gate 1 rejection (`btr.js`, fixes Bath Twins); tightened `unnaturalDeathFlag` so natural-death & surviving charts no longer false-fire (`domains.js`, fixes Jackie Kennedy & Bath Elder Twin); replaced `shiftTimeStr` with calendar-aware `shiftDateTime` for midnight-crossing BTR sweeps & nudges (`swissWasm.js`, `btr.js`, `App.jsx`); added `buildEventCastBirth` with explicit `eventLoc` & dynamic seasonal DST resolution (`swissWasm.js`, `transit.js`, `btr.js`, `progression.js`); fixed dead `usedMoshier` runtime detection (`swissWasm.js`).
- **P1 Fixes (`BUG-06..BUG-11`):** Removed unverified `ampmBand` readout & passed `lon` for `LMT` in Live RPs & Horary (`btr.js`, `horaryMatch.js`, `BtrTab.jsx`); restricted 3-way Node `C5` PS to non-node planets (`interlinks.js`, fixes B2 Fig 5.1 & Fig 5.9); unified `evaluateDashaTriplet` across Stage 3, Stage 4, and BTR (`dasha.js`, `btr.js`, `progression.js`); defaulted Progression to `365.25d` True Astrology v4.3 parity + added pre-birth warning (`progression.js`, `ProgressionTransitTab.jsx`); expanded `Ra/Ke` on `ssl2` in Horary Child Gender (`horaryMatch.js`); added B1 L9 Condition (c) & per-identity node evaluation to `checkSuicideCusp` (`domains.js`).
- **P2 Fixes & Polish (`BUG-12..BUG-14`, `AI-02`, `AI-04`, `AI-05`):** 2-pass DST-safe `resolveTzOffsetHours`; DST-safe `addCalendarDays` in Stage 5 scanner; `swe.rise_trans()` sunrise + leap-year NOAA fallback; 1-click **Book Edition Preset** (`YTH 2nd Ed. / True Astrology` vs `Key to Learn / Kalamsa Classic`); explicit **Interpretive Summary Overlay** label on the Strength Meter; and **`tests/goldenCorpusParity.test.js`** locking in Golden Corpus worked examples.

## v7.9.1 — Full 47-File Verification Patch (`V-01` .. `V-11`)

- **V-01 (`domains.js`):** Checked `{8, 12}` across full `c8All` chain while preserving strict fatal commitment (`c8CommitsFatal`), ensuring Trivandrum Suicide (`B3 Fig 14.6`), Ayrton Senna, and Bath Younger Twin pass `unnaturalDeathFlag = true` while Jacqueline Kennedy and Bath Elder Twin stay `false`.
- **V-02 & V-10 (`uxHelpers.js`, `App.jsx`, `TimingTab.jsx`, `MatchHoraryTab.jsx`, `ProgressionTransitTab.jsx`):** Added `isValidDateStr()` / `normalizeDateInput()` guards across every date picker to prevent `NaN` crashes when clearing `<input type="date">`, passed `safeBirthForCast` uniformly, and clamped Feb 29 in `getDateRangePreset()`.
- **V-03 (`App.jsx`):** Synced `document.documentElement.classList.toggle('dark', darkMode)` so all 21 Tailwind `dark:*` utilities activate in Dark Mode.
- **V-04 (`TimingTab.jsx`):** Wired `buildEventCastBirth()` into Dasha Explorer & Blind Chart Elimination, hoisted the single transit `castChart()` outside `.map()`, and switched Blind Elimination to shared `evaluateDashaTriplet()`.
- **V-05, V-07, V-08, V-09 (`App.jsx`, `BtrTab.jsx`, `MatchHoraryTab.jsx`, `ui.jsx`):** Tracked `originalDob` alongside `originalTob` for midnight-safe restore, added `tzName`/`tzOverride` to stale-result clear effects, added custom IANA `<option>` fallback & Horary `"Match Client Birth Place"`, fixed midnight BTR table keys/date badges, validated imported JSON charts, and revoked Blob download URLs.
- **V-06 & V-11 (`index.html`, `package.json`, `NatalDomainsTab.jsx`, `guidance.js`, tests):** Hardened `usedMoshier` test, synced all UI/guidance labels to `v7.9.1` / `125` topics / `4-Gate Zero-Longevity`, removed stale `AM/PM Band` text, and pruned all 8 unused test imports.

## v7.9.2 — *True Astrology: Basic & Traditional Concepts* Audit Upgrades (`BTC-05`, `BTC-08`, `BTC-09`, `BTC-12`, `BTC-22`, `BTC-26`)

- **BTC-22 (`horaryMatch.js`, `MatchHoraryTab.jsx`):** Added Partner-Birth-RP Dasha Lock (`rpDashaLock`, `strongRpDashaLock`, `rpLockScore`) to Matchmaking Step 7 overlaps per Ch. 14 p. 251, sorting and highlighting RP-locked marriage windows (`★RP` / `•RP`).
- **BTC-08 (`swissWasm.js`):** Added configurable `sunriseMode` (`'upper_limb'` default matching *Kalamsa* software headers within `1–6s`, plus `'disc_center'` via `SE_BIT_DISC_CENTER` / `90.567°` per Ch. 4 pp. 64 & 71).
- **BTC-12 & BTC-26 (`cusps.js`, `NatalDomainsTab.jsx`):** Added Nakshatra `pada` (`1–4`), exact `navDeg = (deg * 9) % 360`, and True Navamsa (`Table 18A` & `Table 18B`) columns to both the 12 Placidus Cusps and 9 Planets tables, plus Moon/Asc Nakshatra+Pada display.
- **BTC-09 / AI-BTC-02 (`ChartsSvg.jsx`, `NatalDomainsTab.jsx`):** Added a shared **`Bhava | Rashi`** toggle supporting both North Indian and South Indian chart SVGs.
- **BTC-05 (`constants.js`) & Tests (`tests/v792BasicTraditionalAudit.test.js`):** Documented `CLASSICAL_VIOLENT_SIGNS` (`['Ari', 'Sco']`, BTC p. 27) alongside `VIOLENT_SIGNS` (*YTH* p. 395) and added regression tests verifying Table 18A/18B, disc-center sunrise, and Step 7 RP-Dasha Lock.

## v7.9.3 — Spreadsheet Benchmark Timing Fixes (`14/14` Stage 1 & Stage 3 Pass Rate)

Resolves the 3 timing gaps uncovered by auditing the 50-row S.P. Khullar book spreadsheet:
- **Bug #1 (`promise.js`):** Treated Houses `1` & `8` as dual primary cusps for `ev.isDeath`, adjusted `requireAllRelevant` on `4+` house events (such as 6–7 house death/suicide combinations) to require primary + `≥2` supporting houses (incl. Maraka/Badhaka/`12`), and allowed non-denied `markeshAll3` nodes where Node-self + `≥1` representative pass — raising fatal book-event Stage 3 recall from `0/3` to `3/3` (Senna `Ra-Ra-Sa`, Trivandrum `Me-Ve-Ve`, Bath Younger `Ra-Ve-Ve`).
- **Bug #2 (`promise.js`, `dasha.js`):** Extended `resolveNodeConsonance()` to planets whose `effectiveSub` is `Ra`/`Ke` (fixing Karolbagh 1st Child `Ju-Ju-Ra`), honored Node-self precedence (`WEAK_PROMISE`) on Cusp SSL Sub-Node splits, and checked Virtual SSL rescue (`priEffectivePass && ascEffectivePass`) before falling back to `CONTRADICTORY_NODE`.
- **Bug #3 (`dasha.js`):** Set `strictDashaEssential: false` on `MD` & `AD` (allowing `adverseEndOnly` Bhuktis with strong Star/Sub commitment to pass as `OBSTRUCTED`, fixing Jacqueline Kennedy's `1957` 1st Child `Su-Ju-Ra`) while keeping `PD` (Antara) strictly enforced (`strictDashaEssential: true`).
- **Automated Benchmark Gate (`tests/spreadsheetBenchmark.test.js`):** Encoded all 9 audited S.P. Khullar book charts (`14` real timed events) verifying `14/14` (`100%`) Stage 1 Promise and `14/14` (`100%`) Stage 3 Dasha Window qualification.

## v7.10 — Quick Easy-Facts & Sibling BTR (±5m / ±15m / ±30m) + Guidance Refresh

- **Zero-Date Easy-Facts & Sibling BTR (`btr.js`, `BtrTab.jsx`):** Added a dedicated **Quick Easy-Facts & Sibling BTR** sub-tab allowing rectification across `±5m / ±15m / ±30m` without exact event dates using:
  - **Sibling Order & Gender Arcs (`Cusps 3 & 11`):** Has younger vs. youngest, has elder vs. eldest, and immediate brother/sister 50% SS-Arc gender halves (*Key to Learn* L13 p. 133), plus 1st Child gender (`Cusp 5`).
  - **Binary Yes/No Natal Promises:** Career type (`Salaried H6/10` vs. `Business H7/10` vs. `Non-Working`), Married, Divorced, Has Children, Higher Degree, Foreign Travel, Major Surgery, and Own House.
  - **Family Birth Dates (Auto Moon Star):** Enter only birth dates (no birth time needed) for Father, Mother, Younger/Elder Sibling, Spouse, and 1st Child — auto-computing Moon Star Lord(s) including Nakshatra boundary days (`spansTwoStars`) and evaluating Genetical Connections + Virtual SSLs.
  - **1-Click Fine-Tune Jump:** Apply the top-ranked candidate time and jump directly into `5-Clock Multi-Event Calibration (±2m)` to lock the exact birth second.
- **Updated Guidance & Learn KCIL Encyclopedia (`guidance.js`):** Added `GUIDE_CARDS['btr:easy']`, documented **Easy-Facts & Sibling BTR (L13)** and **Genetical Connections (Family Moon Stars)**, and synced 4 stale concept descriptions (Matchmaking 5th cusp on both partners, YTH Ch. 2 p. 22 Earth-to-Akash Tattva order, `≤33 / 33–66 / >66` Longevity tiers, and 4-Gate Zero Longevity).

## v7.11 — Streamlined 4-Field Birth Form UX, Autosave & `swisseph-wasm@1.0.0` Lifecycle

- **Streamlined 4-Field Primary Form (`BirthProfileForm.jsx`, `App.jsx`, `NatalDomainsTab.jsx`):** Cut the 14-field flat grid down to **4 essential inputs** (`Date of Birth`, forgiving `Time of Birth`, segmented `Male | Female` toggle, and searchable 27-city Combobox with custom city support) plus optional `Name`. Moved Coordinates, Timezone/UTC Offset, and Book Edition settings into a collapsible Advanced drawer with a live summary pill, moved Reference Chart quick-load to the header bar, and moved Chart Rotation (`1–12`) beside the Chart Diagram.
- **Forgiving Inline Validation & Error Recovery (`uxHelpers.js`, `BirthProfileForm.jsx`):** Added `parseFlexibleTimeInput()` (`2:30 PM`, `1430`, `9:5` → `HH:MM:SS`), `parseCoordinateInput()` (decimal or DMS `23N01'21"`, eliminating blank-to-`0°` Null Island resets), `step="any"` decimal UTC offsets (Nepal `+5.75` / LMT), spring-forward DST gap detection (`detectDstAmbiguity`), and an explicit **"Paused"** chip so stale cusps are never mistaken for live recalculations.
- **Debounced Autosave, Draft Recovery & Undo (`uxHelpers.js`, `App.jsx`):** Added `600ms` debounced `localStorage` draft autosave with graceful Private Mode / Quota error handling, reload draft recovery banner, and 6-second **Undo** toasts for destructive chart switches.
- **Latest `swisseph-wasm@^1.0.0` Integration & Print Fix (`swissWasm.js`, `App.jsx`, `package.json`):** Hardened `swisseph-wasm@1.0.0` (AGPL-3.0-or-later) with `retrySwissEph()`, `closeSwissEph()`, runtime version tracking, and fixed printable report Dasha rendering (`liveNow.d.MD..PrD`).

## v7.11.1 — Upgraded Ephemeris Dependency to `swisseph-wasm@^1.1.0`

- **Dependency Upgrade (`package.json`):** Updated `swisseph-wasm` from `^1.0.0` to **`^1.1.0`** (latest npm release).
- **Adapter & UI Sync (`src/ephemeris/swissWasm.js`, `src/App.jsx`, `index.html`, `tests/v711UxFormAndSwiss10.test.js`):** Updated `getSwissStatus().packageVersion` to `'1.1.0'`, added defensive 0/1-indexed `houses().cusps` handling, updated UI WASM status badges/notifications to `swisseph-wasm 1.1`, and synced the Vitest lifecycle suite.

## v8.0 — Multi-Clock Convergence Ranker, Sookshma/Prana Narrowing & `28/28` Book Parity

Resolves all 6 exact-timing blockers identified in the full 3-book (`1,148`-page) chapter-by-chapter audit of *Key to Learn*, *Your True Horoscope*, and *Kalamsa & Cuspal Interlinks*:
- **Multi-Clock Convergence Ranker (`timingRanker.js`, `TimingTab.jsx`, `App.jsx`):** Automatically scores every qualifying window (`0–100`, `PEAK/STRONG/GOOD/MODERATE`) across Stage 2 Macro Progressed Era (`365.25d`), Stage 3 Dasha & House Coverage, Stage 4 Recast Progressed Lock, Stage 5 Midpoint Transit Pulse, and optional **Lesson 14 Live Ruling Planets**, surfacing the **Top 3 Multi-Clock Bounded Windows** with a Stage 1 Natal Denial Gate.
- **Sookshma (`SD`) & Prana (`PrD`) Narrowing (`dasha.js`, `transit.js`, `TimingTab.jsx`):** Added `evalSubPeriodLord()` and `enumerateSookshmaWindows()` (subdividing any Antara into all 9 Sookshma day-bands — cleanly separating same-Antara events such as *Kalamsa* Ch. 14 Ex 3 Marriage vs. Divorce 17 days apart in `Me-Mo-Ve`).
- **Full-Window Stage 5 + 1–2 Minute Stage 6 Clock Bands (`transit.js`, `TimingTab.jsx`):** Removed the silent 20-day break in Stage 5 (now scans the full window with `SD/PrD` + Nadi + RP scoring), fixed `checkLuminaryLocks()` to always target **8th Cusp SSL** for all death events (including `h1_suicide`), and upgraded Stage 6 to 1–2 minute resolution merging contiguous minutes into bounded clock windows (`startTime → endTime`) with full 4-co-ruler Natal/Transit & Prana checks plus an **Event City** picker.
- **1-Click Relative Perspective & 3-Tier BTR (`TimingTab.jsx`, `BtrTab.jsx`, `btr.js`):** Added a 1-click **Relative Perspective** (`Self H1 / Father H9 / Mother H4 / Spouse H7 / 1st Child H5 / Siblings H3,H11`) selector inside Exact Timing, restored *Your True Horoscope* Ch. 3 p. 90 **`ampmBand`** in Live Ruling Planets, and upgraded 5-Clock BTR Calibration to 3 precision tiers (`±2m/15s`, `±60s/5s`, `±15s/1s Prana`) with per-event **Time** & **Event City** fields.
- **28/28 Book Case Parity (`appendixB.js`, `promise.js`, `tests/v80ExactTimingEngine.test.js`, `guidance.js`):** Added `h6_job_change` (`126` audited queries), fixed `evaluateNatalPromise()` for split-Node Asc SSL with passing Primary/Virtual SSL (*Kalamsa* Ch. 14 Ex 5 Lady 1977), updated `guidance.js` with 3 new encyclopedia concepts, and verified **`28/28` (`100%`)** Stage 1 & Stage 3 parity across 15 rectified S.P. Khullar book charts.

## v8.1 — Beginner-First UX Layer (`Simple | Pro` Mode, Welcome Card, Plain-English Timing Summary & 160+ Cities)

Built directly from a zero-jargon first-time user walkthrough while keeping 100% of the strict `v8.0` S.P. Khullar KCIL engine untouched:
- **Simple vs. Pro Mode Switch (`App.jsx`, `OverviewTab.jsx`, `TimingTab.jsx`, `BtrTab.jsx`):** Defaults to **Simple Mode** with 3 clear tabs (`My Summary`, `When Will It Happen?`, `Check My Birth Time`), full English planet names (`Venus – Mercury – Saturn`), plain-English status badges (`Strong Yes`, `Yes (With Delay)`, `Not Promised`), and hidden specialist clutter — plus 1-click switch to **Pro Mode** unlocking all 6 tabs, `±1s` nudges, Manual Overrides, and full KCIL tables.
- **First-Time Welcome Card (`WelcomeOnboardingCard.jsx`):** Replaces the cold drop into a sample profile with 3 clear choices: *Enter My Birth Details*, *Approximate Birth Time?*, or *Explore Sample Chart First*.
- **Plain-English Timing Answer Summary Box (`TimingTab.jsx`, `uxHelpers.js`):** Displays the clear verdict, #1 Best Period (`Mar 14 – May 2, 2027`), Best Specific Days (labeled `Morning / Afternoon / Evening` instead of misleading raw `:00` checkpoints), Best Daytime Clock Hours (`10:26 AM – 10:34 AM` with `Daytime (7 AM–10 PM)` filter), Sookshma day-band legend, and an automatic birth-time precision caution when `BTR < 4/5`.
- **160+ Offline Worldwide Cities (`src/data/cities.js`, `BirthProfileForm.jsx`):** Expanded from 27 presets to 160+ major Indian & global cities searchable by city, state, country, or timezone.
- **Dynamic Dates, Consistent Verdicts & Safe Saving (`App.jsx`, `OverviewTab.jsx`, `ui.jsx`):** Replaced hardcoded `2025–2028` dates with dynamic `Today → Today + 3 Years` (auto-centering historical Book Reference Charts to their stored events), unified `OverviewTab` cards onto full Stage 1 `evaluateNatalPromise` (eliminating Overview vs. Timing mismatches), labeled the **Save** button, added a Private Browser Storage notice, added a `beforeunload` exit guard for unsaved edits, and upgraded the Printable Report to lead with a human-readable summary.

## v8.1.1 — Patch Release (`104/104` Full Vitest Suite Pass)

- **Progression Parity Test (`tests/goldenCorpusParity.test.js`):** Verifies `<2"` exact formula parity from *Your True Horoscope* Fig 5.3's printed natal Sun (`Can 12°17′54″` → `Leo 01°42′56.81″`) alongside end-to-end SwissEph apparent Sun (`<40"` accounting for 1929 `-11.36″` nutation scaled by `19/7`) and exact `Su-Ke-Ve-Ra` SSL match.
- **Job Change Primary Cusp (`src/data/appendixB.js`):** Aligned `h6_job_change` to `primary: 10, supporting: [2, 6, 11, 5, 9, 12], negation: [8]` per *Kalamsa* Ch. 14 p. 317 (completing `28/28` book case parity).
- **Sookshma / Prana Troubled-End Qualification (`src/engine/dasha.js`, `src/engine/transit.js`):** Updated `evalSubPeriodLord` default `strictEssential = false` (consistent with `MD`/`AD` in `evaluateDashaTriplet`) so events that happen with a troubled end (e.g., *Kalamsa* Ch. 14 Ex 3 Man 1962 Marriage `Mo` SD ending in divorce 17 days later) qualify as `OBSTRUCTED` rather than `FAIL`.
