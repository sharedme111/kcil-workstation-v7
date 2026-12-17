import { PLANET_ORDER } from '../ephemeris/constants.js';

/**
 * D1 (P0): Kalamsa Ch. 5 PS-Gated Residential Position
 * Star Lord always gives its occupied Bhava.
 * Sub / SSL give their occupied Bhava ONLY if they have PS (otherwise fallback to Star Lord Bhava if appearing in 0 cusps).
 */
export function housesOf(kc, p, level = 'star') {
  const s = new Set(kc.cuspAppears[p] || []);
  const ps = Boolean(kc.psMap[p]);
  if (level === 'star' || ps) {
    (kc.bhavaOcc[p] || []).forEach((h) => s.add(h));
  } else if (s.size === 0) {
    const stl = kc.chart.planets[p]?.stl;
    if (stl && kc.bhavaOcc[stl]) {
      kc.bhavaOcc[stl].forEach((h) => s.add(h));
    }
  }
  return s;
}

export function analyzeKhullarChart(chart) {
  const { planets, cusps } = chart;
  const starOccupied = {};
  PLANET_ORDER.forEach((p) => { starOccupied[p] = false; });
  PLANET_ORDER.forEach((p) => { starOccupied[planets[p].stl] = true; });

  const nodeReps = (nc) => Array.from(new Set([planets[nc].rl, planets[nc].stl]));
  const expandNode = (p) => ((p === 'Ra' || p === 'Ke') ? Array.from(new Set([p, ...nodeReps(p)])) : [p]);

  const cuspAppears = {};
  const bhavaOcc = {};
  PLANET_ORDER.forEach((p) => {
    cuspAppears[p] = new Set();
    bhavaOcc[p] = new Set([planets[p].bhava]);
  });
  cusps.forEach((c) => {
    ['rl', 'stl', 'sl', 'ssl'].forEach((k) => cuspAppears[c[k]].add(c.cusp));
  });

  const psMap = {};
  const psReasonsMap = {};
  const bunchedMap = {};
  const effSubMap = {};

  // 5-Condition Positional Status (PS) & Bunching
  PLANET_ORDER.forEach((p) => {
    const pd = planets[p];
    const stl = pd.stl;
    const c1 = !starOccupied[p];
    const c2 = stl === p;
    const c3 = planets[stl].stl === p;
    const c4 = (stl === 'Ra' || stl === 'Ke') && nodeReps(stl).includes(p);
    const stl2 = planets[stl].stl;
    const c5 = (stl2 === 'Ra' || stl2 === 'Ke') && nodeReps(stl2).includes(p);
    const hasPS = c1 || c2 || c3 || c4 || c5;
    const reasons = [];
    if (c1) reasons.push('C1: Untenanted star');
    if (c2) reasons.push('C2: Own star');
    if (c3) reasons.push('C3: Mutual star exchange');
    if (c4) reasons.push('C4: Node star rep');
    if (c5) reasons.push('C5: 3-way Node exchange');
    psMap[p] = hasPS;
    psReasonsMap[p] = reasons;

    const isBunched = (stl === pd.sl) || (hasPS && p === pd.sl);
    bunchedMap[p] = isBunched;
    effSubMap[p] = isBunched ? pd.ssl : pd.sl;
  });

  const kcBase = { chart, cuspAppears, bhavaOcc, psMap, psReasonsMap, bunchedMap, effSubMap, nodeReps, expandNode };

  const analysis = {};
  PLANET_ORDER.forEach((p) => {
    const pd = planets[p];
    const inv = new Set(housesOf(kcBase, pd.stl, 'star'));
    if (psMap[p]) housesOf(kcBase, p, 'star').forEach((h) => inv.add(h));
    const com = housesOf(kcBase, effSubMap[p], 'sub');
    const end = housesOf(kcBase, pd.ssl, 'ssl');
    analysis[p] = {
      planet: p,
      hasPS: psMap[p],
      psReasons: psReasonsMap[p],
      isBunched: bunchedMap[p],
      effectiveSub: effSubMap[p],
      cuspsDirect: Array.from(cuspAppears[p]).sort((a, b) => a - b),
      bhava: pd.bhava,
      inv: Array.from(inv).sort((a, b) => a - b),
      com: Array.from(com).sort((a, b) => a - b),
      end: Array.from(end).sort((a, b) => a - b),
      identities: expandNode(p),
    };
  });

  // D4 (P0): Full L13 Relationship Depth (incl. SSL + same-star + 3-planet node expansion)
  const areRelated = (a, b) => {
    for (const x of expandNode(a)) {
      for (const y of expandNode(b)) {
        if (x === y) return true;
        if (planets[x].stl === y || planets[y].stl === x) return true;
        if (planets[x].stl === planets[y].stl) return true;
        if (planets[x].sl === y || planets[y].sl === x) return true;
        if (analysis[x].effectiveSub === y || analysis[y].effectiveSub === x) return true;
        if (planets[x].ssl === y || planets[y].ssl === x) return true;
      }
    }
    return false;
  };

  return {
    ...kcBase,
    analysis,
    housesOf: (p, level) => housesOf(kcBase, p, level),
    areRelated,
  };
}
