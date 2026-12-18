import { PLANET_ORDER } from '../ephemeris/constants.js';

/**
 * D1 (P0): Kalamsa Ch. 5 PS-Gated Residential Position
 * Star Lord always gives its occupied Bhava (incl. R-12 Ra/Ke Bhava proxy).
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

export function analyzeKhullarChart(chart, opts = {}) {
  const { psMode = 'strict5' } = opts;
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

  // v7.6 R-12 (P0): Rahu/Ketu Bhava Placement Proxy Rule (Key to Learn Ans L13 p. 254; YTH Ch. 4 p. 175, Ch. 5 pp. 271, 275, 303)
  ['Ra', 'Ke'].forEach((nc) => {
    if (!planets[nc]) return;
    nodeReps(nc).forEach((rep) => {
      if (bhavaOcc[rep]) bhavaOcc[rep].add(planets[nc].bhava);
    });
  });

  cusps.forEach((c) => {
    ['rl', 'stl', 'sl', 'ssl'].forEach((k) => {
      if (cuspAppears[c[k]]) cuspAppears[c[k]].add(c.cusp);
    });
  });

  const psMap = {};
  const psReasonsMap = {};
  const bunchedMap = {};
  const effSubMap = {};

  // v7.6 R-08 (P0): Complete 5-Condition PS (incl. C5-forward & C5-reverse) & R-16 (P0): Strict Bunching (stl === pd.sl)
  PLANET_ORDER.forEach((p) => {
    const pd = planets[p];
    const stl = pd.stl;
    const c1 = !starOccupied[p];
    const c2 = stl === p;
    const c3 = planets[stl].stl === p;
    const c4 = (stl === 'Ra' || stl === 'Ke') && nodeReps(stl).includes(p);
    // v7.9 BUG-07 Fix: Restrict 3-way Node exchange (C5) to non-node planets (matches B2 Fig 5.1 Ra & Fig 5.9 Ke = False!)
    const isNode = p === 'Ra' || p === 'Ke';
    const stl2 = planets[stl].stl;
    const c5Rev = psMode !== 'table4' && !isNode && (stl2 === 'Ra' || stl2 === 'Ke') && nodeReps(stl2).includes(p);
    const c5Fwd = psMode !== 'table4' && !isNode && (stl === 'Ra' || stl === 'Ke') && nodeReps(stl).some((r) => planets[r].stl === p);
    const hasPS = c1 || c2 || c3 || c4 || c5Rev || c5Fwd;

    const reasons = [];
    if (c1) reasons.push('C1: Untenanted star');
    if (c2) reasons.push('C2: Own star');
    if (c3) reasons.push('C3: Mutual star exchange');
    if (c4) reasons.push('C4: Node star rep');
    if (c5Rev) reasons.push('C5: 3-way Node exchange (reverse)');
    if (c5Fwd) reasons.push('C5: 3-way Node exchange (forward)');
    psMap[p] = hasPS;
    psReasonsMap[p] = reasons;

    const isBunched = stl === pd.sl;
    bunchedMap[p] = isBunched;
    effSubMap[p] = isBunched ? pd.ssl : pd.sl;
  });

  const kcBase = { chart, cuspAppears, bhavaOcc, psMap, psReasonsMap, bunchedMap, effSubMap, nodeReps, expandNode };

  // v7.6 R-11 (P0): Node-expanded inv/com/end on analysis[p]
  const analysis = {};
  PLANET_ORDER.forEach((p) => {
    const pd = planets[p];
    const invDirect = new Set(housesOf(kcBase, pd.stl, 'star'));
    if (psMap[p]) housesOf(kcBase, p, 'star').forEach((h) => invDirect.add(h));
    const comDirect = housesOf(kcBase, effSubMap[p], 'sub');
    const endDirect = housesOf(kcBase, pd.ssl, 'ssl');

    const inv = new Set(invDirect);
    expandNode(pd.stl).forEach((b) => housesOf(kcBase, b, 'star').forEach((h) => inv.add(h)));

    const com = new Set(comDirect);
    expandNode(effSubMap[p]).forEach((b) => housesOf(kcBase, b, 'sub').forEach((h) => com.add(h)));

    const end = new Set(endDirect);
    expandNode(pd.ssl).forEach((b) => housesOf(kcBase, b, 'ssl').forEach((h) => end.add(h)));

    analysis[p] = {
      planet: p,
      hasPS: psMap[p],
      psReasons: psReasonsMap[p],
      isBunched: bunchedMap[p],
      effectiveSub: effSubMap[p],
      cuspsDirect: Array.from(cuspAppears[p]).sort((a, b) => a - b),
      bhava: pd.bhava,
      bhavasEffective: Array.from(bhavaOcc[p]).sort((a, b) => a - b),
      invDirect: Array.from(invDirect).sort((a, b) => a - b),
      comDirect: Array.from(comDirect).sort((a, b) => a - b),
      endDirect: Array.from(endDirect).sort((a, b) => a - b),
      inv: Array.from(inv).sort((a, b) => a - b),
      com: Array.from(com).sort((a, b) => a - b),
      end: Array.from(end).sort((a, b) => a - b),
      identities: expandNode(p),
    };
  });

  // v7.7 BUG-03 Fix (P0 — Key to Learn L5 pp. 30-38; Kalamsa Ch. 14 p. 356):
  // Expand Ra/Ke inside Star, Sub, effectiveSub, AND SSL on BOTH sides so a planet in Ra/Ke's Star/Sub/SSL
  // properly establishes relationship with the planets Ra/Ke represent!
  const areRelated = (a, b, opts = {}) => {
    if (opts.ascIsMoonAutoPass && a === 'Mo') return true;
    for (const x of expandNode(a)) {
      const xStls = new Set(expandNode(planets[x].stl));
      const xSls = new Set([...expandNode(planets[x].sl), ...expandNode(analysis[x].effectiveSub)]);
      const xSsls = new Set(expandNode(planets[x].ssl));
      for (const y of expandNode(b)) {
        if (x === y) return true;
        const yStls = new Set(expandNode(planets[y].stl));
        const ySls = new Set([...expandNode(planets[y].sl), ...expandNode(analysis[y].effectiveSub)]);
        const ySsls = new Set(expandNode(planets[y].ssl));
        if (xStls.has(y) || yStls.has(x)) return true;
        for (const s of xStls) if (yStls.has(s)) return true;
        if (xSls.has(y) || ySls.has(x)) return true;
        if (xSsls.has(y) || ySsls.has(x)) return true;
      }
    }
    return false;
  };

  // R-17 (YTH Ch. 5 pp. 256, 262, 269, 332-333): Bhava occupants act as Virtual SSLs of that cusp
  const getVirtualSSLs = (houseNum) => PLANET_ORDER.filter((p) => planets[p].bhava === houseNum);

  return {
    ...kcBase,
    analysis,
    housesOf: (p, level) => housesOf(kcBase, p, level),
    areRelated,
    getVirtualSSLs,
  };
}
