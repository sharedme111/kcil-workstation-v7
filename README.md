# S.P. Khullar KCIL Workstation v7.0

A modular React + Vite + Tailwind CSS + `swisseph-wasm` workstation implementing S.P. Khullar's **Khullar's Cuspal Interlinks (KCIL)** book methodology (`Kalamsa` & `Your True Horoscope`).

## Structure
- `src/ephemeris/`: `swisseph-wasm` adapter + 60-term Meeus / 3D Osculating True Node analytical fallback, Khullar Hourly/Daily Ayanamsa, Placidus cusps (with Polar Fallback), and 6-level subdivisions (`RL-StL-SL-SSL-SukL-PraL`).
- `src/engine/`: Strict KCIL rules (5-condition Positional Status, Bunching, PS-gated Residential Position, non-merged 3-planet Rahu/Ketu, Essential SSL, Linkage Denial, L13 Relationship Depth, 5-level Vimshottari Dasha & Progression, L11 Transit AND-cascade, 5-gate BTR & 5-Clock Sweep, 2,193-slot Horary, 7-Step Matchmaking, Twins).
- `src/data/`: 66 Appendix B queries & guided glossary/explanations.
- `src/components/`: 6 workspace tabs (`Smart Overview`, `Exact Timing`, `Natal & Domains`, `Progression & Transit`, `Rectification (BTR)`, `Match, Twins & Horary`).
- `tests/`: Vitest parity, book worked examples, and strict Phase-1 rule tests.

## Commands
```bash
npm install
npm test
npm run dev
npm run build
```
