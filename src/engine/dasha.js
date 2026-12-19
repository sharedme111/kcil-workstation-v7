import {
  DASHA_SEQ, DASHA_YRS, DEFAULT_DASHA_YEAR_DAYS, PLANET_ORDER, SIGNS,
  getLongevityHouseSets, getMsPerYear, norm360,
} from '../ephemeris/constants.js';
import { formatDateInTimezone } from '../ephemeris/swissWasm.js';
import { evalIdentityStrict, evalPlanetStrict } from './promise.js';

function formatMsDate(ms, tzCtx = null) {
  if (tzCtx && tzCtx.tzName) {
    return formatDateInTimezone(new Date(ms), tzCtx.tzName, tzCtx.tzOverride ?? '', Number(tzCtx.lon) || 0).dob;
  }
  return new Date(ms).toISOString().slice(0, 10);
}

export function computeDashaAt(birthUtcMs, moonDeg, targetUtcMs, yearDays = DEFAULT_DASHA_YEAR_DAYS) {
  const msPerYr = getMsPerYear(yearDays);
  const nakSpan = 360 / 27;
  const nakIdx = Math.floor(norm360(moonDeg) / nakSpan);
  const fracRem = 1 - ((norm360(moonDeg) - nakIdx * nakSpan) / nakSpan);
  const startIdx = nakIdx % 9;
  const firstLord = DASHA_SEQ[startIdx];
  const elapsedAtBirthMs = (1 - fracRem) * DASHA_YRS[firstLord] * msPerYr;
  const cycleStartMs = birthUtcMs - elapsedAtBirthMs;

  const findLevel = (seqStartLord, spanMs, tMs) => {
    const idx0 = DASHA_SEQ.indexOf(seqStartLord);
    let cur = 0;
    for (let i = 0; i < 9; i++) {
      const lord = DASHA_SEQ[(idx0 + i) % 9];
      const dur = (spanMs * DASHA_YRS[lord]) / 120;
      if (tMs < cur + dur || i === 8) {
        return { lord, offsetMs: tMs - cur, durMs: dur, startMs: cur, endMs: cur + dur };
      }
      cur += dur;
    }
    return { lord: seqStartLord, offsetMs: 0, durMs: spanMs, startMs: 0, endMs: spanMs };
  };

  let offset = targetUtcMs - cycleStartMs;
  const cycle120 = 120 * msPerYr;
  while (offset < 0) offset += cycle120;
  offset %= cycle120;

  const md = findLevel(firstLord, cycle120, offset);
  const ad = findLevel(md.lord, md.durMs, md.offsetMs);
  const pd = findLevel(ad.lord, ad.durMs, ad.offsetMs);
  const sd = findLevel(pd.lord, pd.durMs, pd.offsetMs);
  const prd = findLevel(sd.lord, sd.durMs, sd.offsetMs);

  const mdStart = cycleStartMs + md.startMs;
  const adStart = mdStart + ad.startMs;
  const pdStart = adStart + pd.startMs;
  const sdStart = pdStart + sd.startMs;
  const prStart = sdStart + prd.startMs;

  return {
    MD: md.lord, AD: ad.lord, PD: pd.lord, SD: sd.lord, PrD: prd.lord,
    mdRange: [mdStart, mdStart + md.durMs],
    adRange: [adStart, adStart + ad.durMs],
    pdRange: [pdStart, pdStart + pd.durMs],
    sdRange: [sdStart, sdStart + sd.durMs],
    prRange: [prStart, prStart + prd.durMs],
  };
}

export function enumerateAntaraWindows(birthUtcMs, moonDeg, startDate, endDate, yearDays = DEFAULT_DASHA_YEAR_DAYS, tzCtx = null) {
  const msPerYr = getMsPerYear(yearDays);
  const sMs = Date.parse(`${startDate}T00:00:00Z`);
  const eMs = Date.parse(`${endDate}T23:59:59Z`);
  const nakSpan = 360 / 27;
  const nakIdx = Math.floor(norm360(moonDeg) / nakSpan);
  const fracRem = 1 - ((norm360(moonDeg) - nakIdx * nakSpan) / nakSpan);
  const startIdx = nakIdx % 9;
  const firstLord = DASHA_SEQ[startIdx];
  let mdCursor = birthUtcMs - (1 - fracRem) * DASHA_YRS[firstLord] * msPerYr;
  const out = [];

  for (let m = 0; m < 10; m++) {
    const md = DASHA_SEQ[(startIdx + m) % 9];
    const mdDur = DASHA_YRS[md] * msPerYr;
    const mdEnd = mdCursor + mdDur;
    if (mdEnd >= sMs && mdCursor <= eMs) {
      const adIdx0 = DASHA_SEQ.indexOf(md);
      let adCursor = mdCursor;
      for (let a = 0; a < 9; a++) {
        const ad = DASHA_SEQ[(adIdx0 + a) % 9];
        const adDur = (mdDur * DASHA_YRS[ad]) / 120;
        const adEnd = adCursor + adDur;
        if (adEnd >= sMs && adCursor <= eMs) {
          const pdIdx0 = DASHA_SEQ.indexOf(ad);
          let pdCursor = adCursor;
          for (let p = 0; p < 9; p++) {
            const pd = DASHA_SEQ[(pdIdx0 + p) % 9];
            const pdDur = (adDur * DASHA_YRS[pd]) / 120;
            const pdEnd = pdCursor + pdDur;
            if (pdEnd >= sMs && pdCursor <= eMs) {
              out.push({
                id: `${md}-${ad}-${pd}-${Math.round(pdCursor)}`,
                md,
                ad,
                pd,
                startMs: Math.max(pdCursor, sMs),
                endMs: Math.min(pdEnd, eMs),
                startStr: formatMsDate(Math.max(pdCursor, sMs), tzCtx),
                endStr: formatMsDate(Math.min(pdEnd, eMs), tzCtx),
              });
            }
            pdCursor = pdEnd;
          }
        }
        adCursor = adEnd;
      }
    }
    mdCursor = mdEnd;
  }
  return out;
}

// v7.9.3 Bug #2 Fix: Resolve consonance for BOTH direct Ra/Ke lords AND planets whose effectiveSub is Ra/Ke
function resolveNodeConsonance(chart, kc, planet, ev, opts) {
  const subResolved = evalPlanetStrict(chart, kc, planet, ev, { ...opts, resolveSubNodeSplit: true });
  if (subResolved.pass) {
    return { ...subResolved, consonanceResolved: true };
  }
  if (opts.markeshAll3 || opts.isTripleNodeSelf || subResolved.status !== 'CONTRADICTORY_NODE') return subResolved;
  const passingProfile = subResolved.profiles.find((pr) => pr.pass);
  if (!passingProfile) return subResolved;
  return {
    ...subResolved,
    status: passingProfile.status,
    pass: true,
    denied: false,
    alignedRep: passingProfile.identity,
    consonanceResolved: true,
  };
}

/**
 * v7.8 S.P. Khullar Period Lord Evaluator (YTH Ch. 5 p. 255 & Kalamsa Ch. 14 pp. 305, 310):
 * 1. Direct or Indirect strict linkage pass.
 * 2. YTH Ch. 5 p. 255 Co-Ruler Rule: If a Bhukti/Antara lord co-rules the Primary Cusp (RL/StL/SL/SSL or Bhava occupant)
 *    AND signifies supporting cusps without being DENIED, it qualifies as CO_RULER_PASS!
 */
export function evalPeriodLordKhullar(chart, kc, planet, ev, opts = {}) {
  const strict = evalPlanetStrict(chart, kc, planet, ev, opts);
  if (strict.pass || strict.denied || opts.markeshAll3 || opts.requireAllRelevant) return strict;

  const priCusp = chart.cusps[ev.primary - 1];
  const priCoRulers = new Set([priCusp.rl, priCusp.stl, priCusp.sl, priCusp.ssl]);
  const priOccs = new Set(kc.getVirtualSSLs ? kc.getVirtualSSLs(ev.primary) : []);
  const ids = kc.analysis[planet].identities;
  const isPrimaryCoRuler = ids.some((id) => priCoRulers.has(id) || priOccs.has(id));

  if (isPrimaryCoRuler) {
    const supporting = ev.usesBadhaka ? Array.from(new Set([...ev.supporting, chart.badhakaHouse])) : ev.supporting;
    const a = kc.analysis[planet];
    const allH = new Set([...a.inv, ...a.com]);
    const hitsSupporting = supporting.some((h) => allH.has(h));
    const endRelevant = a.end.some((h) => h === ev.primary || supporting.includes(h));
    if (hitsSupporting && endRelevant) {
      return {
        ...strict,
        status: 'CO_RULER_PASS',
        pass: true,
        viaCoRuler: true,
      };
    }
  }
  return strict;
}

/**
 * S.P. Khullar Joint-Period Dasha Screening (Kalamsa Ch. 14 + YTH Ch. 5 p. 255 + Key to Learn L12 Cases 1-4):
 * Evaluates sequential MD -> AD -> PD permission, Co-Ruler qualification, and joint house coverage!
 */
// v7.9 BUG-08 Fix: Single shared MD-AD-PD evaluator (Co-Ruler + L12 Node Cases 1-4 + Repetition + Markesh + Joint Support)
// Used identically across Stage 3 Dasha Screening, Stage 4 Progressed Lock, and BTR Multi-Event Calibration!
export function evaluateDashaTriplet(chart, kc, md, ad, pd, ev) {
  const isNode = (p) => p === 'Ra' || p === 'Ke';
  const supporting = ev.usesBadhaka ? Array.from(new Set([...ev.supporting, chart.badhakaHouse])) : ev.supporting;
  const relPos = Array.from(new Set([ev.primary, ...supporting]));

  const tripleSelf = md === ad && ad === pd && isNode(md);
  const case1NodeNodeRep = md === ad && isNode(md) && !tripleSelf && kc.nodeReps(md).includes(pd);

  const repMDAD = md === ad && !case1NodeNodeRep;
  const repADPD = ad === pd;

  const mdAlignRep = case1NodeNodeRep ? pd : null;
  const adAlignRep = case1NodeNodeRep
    ? pd
    : (!tripleSelf && isNode(ad) && kc.nodeReps(ad).includes(md))
      ? md
      : null;
  const pdAlignRep = (!tripleSelf && isNode(pd) && kc.nodeReps(pd).includes(ad))
    ? ad
    : (!tripleSelf && isNode(pd) && kc.nodeReps(pd).includes(md))
      ? md
      : null;

  const hasNodeSub = (p) => isNode(kc.analysis[p]?.effectiveSub);
  // v7.9.3 Bug #3 Fix: MD & AD allow adverseEndOnly -> OBSTRUCTED (event occurs with hurdles/delays, e.g. Jackie 1957 Child); PD stays strictDashaEssential = true!
  const mdOpts = { isTripleNodeSelf: tripleSelf, alignWithRep: mdAlignRep, markeshAll3: ev.isDeath, requireAllRelevant: repMDAD, strictDashaEssential: false };
  const adOpts = { isTripleNodeSelf: tripleSelf, alignWithRep: adAlignRep, markeshAll3: ev.isDeath, requireAllRelevant: repMDAD || repADPD, strictDashaEssential: false };
  const pdOpts = { isTripleNodeSelf: tripleSelf, alignWithRep: pdAlignRep, markeshAll3: ev.isDeath, requireAllRelevant: repADPD, strictDashaEssential: true };

  let mE = evalPeriodLordKhullar(chart, kc, md, ev, mdOpts);
  let aE = evalPeriodLordKhullar(chart, kc, ad, ev, adOpts);
  let pE = evalPeriodLordKhullar(chart, kc, pd, ev, pdOpts);

  // v7.9.3 Bug #2 Fix: Resolve consonance for both direct Nodes and planets with a Ra/Ke Sub Lord
  if (!ev.isDeath && (isNode(md) || hasNodeSub(md)) && mE.status === 'CONTRADICTORY_NODE' && (aE.pass || (md === ad && pE.pass))) {
    mE = resolveNodeConsonance(chart, kc, md, ev, mdOpts);
  }
  if (!ev.isDeath && (isNode(ad) || hasNodeSub(ad)) && aE.status === 'CONTRADICTORY_NODE' && !mE.denied && pE.pass) {
    aE = resolveNodeConsonance(chart, kc, ad, ev, adOpts);
  }
  if (!ev.isDeath && (isNode(pd) || hasNodeSub(pd)) && pE.status === 'CONTRADICTORY_NODE' && aE.pass) {
    pE = resolveNodeConsonance(chart, kc, pd, ev, pdOpts);
  }

  const pdA = kc.analysis[pd];
  const pdContributesSupport = !pE.denied && !repADPD
    && supporting.some((h) => pdA.inv.includes(h) || pdA.com.includes(h))
    && relPos.some((h) => pdA.end.includes(h));

  const pdEffectivePass = pE.pass || (aE.pass && !ev.isDeath && pdContributesSupport);

  const seqPass = ev.freq === 'rare'
    ? (mE.pass && aE.pass && pdEffectivePass)
    : ev.freq === 'moderate'
      ? (!mE.denied && aE.pass && pdEffectivePass)
      : (!mE.denied && !aE.denied && (pE.pass || (aE.pass && pdContributesSupport)));

  const jointSet = new Set();
  [md, ad, pd].forEach((lord) => {
    const la = kc.analysis[lord];
    [...la.inv, ...la.com].forEach((h) => { if (relPos.includes(h)) jointSet.add(h); });
  });
  const jointHouses = Array.from(jointSet).sort((a, b) => a - b);
  const coveragePct = Math.round((jointHouses.length / Math.max(1, relPos.length)) * 100);
  const confidence = (mE.pass && aE.pass && pE.pass && coveragePct === 100)
    ? 'HIGH'
    : (aE.pass && pE.pass && coveragePct >= 67)
      ? 'GOOD'
      : 'MODERATE';

  return {
    mE,
    aE,
    pE,
    pdEffectivePass,
    seqPass,
    mStatus: mE.status,
    aStatus: aE.status,
    pStatus: pE.pass ? pE.status : ((aE.pass && !ev.isDeath && pdContributesSupport) ? 'SUPPORT' : pE.status),
    jointHouses,
    coveragePct,
    confidence,
    mdAligned: mE.alignedRep || mdAlignRep,
    adAligned: aE.alignedRep || adAlignRep,
    pdAligned: pE.alignedRep || pdAlignRep,
  };
}

export function enumerateQualifyingWindows(chart, kc, ev, startDate, endDate, yearDays = DEFAULT_DASHA_YEAR_DAYS, limit = 200, tzCtx = null) {
  const all = enumerateAntaraWindows(chart.utcMs, chart.planets.Mo.deg, startDate, endDate, yearDays, tzCtx);
  const out = [];

  for (const w of all) {
    const tri = evaluateDashaTriplet(chart, kc, w.md, w.ad, w.pd, ev);
    if (tri.seqPass) {
      out.push({
        ...w,
        mStatus: tri.mStatus,
        aStatus: tri.aStatus,
        pStatus: tri.pStatus,
        jointHouses: tri.jointHouses,
        coveragePct: tri.coveragePct,
        confidence: tri.confidence,
        mdAligned: tri.mdAligned,
        adAligned: tri.adAligned,
        pdAligned: tri.pdAligned,
      });
    }
    if (out.length >= limit) break;
  }
  return out;
}

// v8.0 Sookshma (SD — Days) & Prana (PrD — Hours) Qualification Evaluator
// Resolves sub-Antara timing (e.g., Kalamsa Ch. 14 Ex 3 Marriage vs Divorce 17 days apart in the same Me-Mo-Ve Antara!)
export function evalSubPeriodLord(chart, kc, lord, ev, opts = {}) {
  const { strictEssential = false, allowSupport = true } = opts;
  const isNode = (p) => p === 'Ra' || p === 'Ke';
  const hasNodeSub = (p) => isNode(kc.analysis[p]?.effectiveSub);
  const subOpts = {
    markeshAll3: Boolean(ev.isDeath),
    strictDashaEssential: strictEssential,
  };
  let res = evalPeriodLordKhullar(chart, kc, lord, ev, subOpts);
  if (!ev.isDeath && (isNode(lord) || hasNodeSub(lord)) && res.status === 'CONTRADICTORY_NODE') {
    res = resolveNodeConsonance(chart, kc, lord, ev, subOpts);
  }
  if (res.pass || res.denied || !allowSupport || ev.isDeath) return res;

  // Supporting contribution check (Kalamsa Ch. 14 p. 333): SD/PrD signifying relevant cusps without being DENIED
  const supporting = ev.usesBadhaka ? Array.from(new Set([...ev.supporting, chart.badhakaHouse])) : ev.supporting;
  const relPos = Array.from(new Set([ev.primary, ...supporting]));
  const a = kc.analysis[lord];
  if (a) {
    const hitsPrimaryOrSup = relPos.some((h) => a.inv.includes(h) || a.com.includes(h));
    const hitsEnd = relPos.some((h) => a.end.includes(h));
    if (hitsPrimaryOrSup && hitsEnd) {
      return { ...res, status: 'SUPPORT', pass: true, viaSupport: true };
    }
  }
  return res;
}

// v8.0: Subdivide any MD-AD-PD Antara window into its exact 9 Sookshma (SD) day-bands with strict qualification!
export function enumerateSookshmaWindows(birthUtcMs, moonDeg, win, chart, kc, ev, yearDays = DEFAULT_DASHA_YEAR_DAYS, tzCtx = null) {
  if (!win) return [];
  const msPerYr = getMsPerYear(yearDays);
  const nakSpan = 360 / 27;
  const nakIdx = Math.floor(norm360(moonDeg) / nakSpan);
  const fracRem = 1 - ((norm360(moonDeg) - nakIdx * nakSpan) / nakSpan);
  const firstLord = DASHA_SEQ[nakIdx % 9];
  const cycleStartMs = birthUtcMs - (1 - fracRem) * DASHA_YRS[firstLord] * msPerYr;
  const cycle120 = 120 * msPerYr;

  const midMs = (win.startMs + win.endMs) / 2;
  let offset = midMs - cycleStartMs;
  while (offset < 0) offset += cycle120;
  const cycleIdx = Math.floor((midMs - cycleStartMs) / cycle120);
  const baseCycleMs = cycleStartMs + cycleIdx * cycle120;
  offset %= cycle120;

  const findExact = (seqStartLord, spanMs, tMs) => {
    const idx0 = DASHA_SEQ.indexOf(seqStartLord);
    let cur = 0;
    for (let i = 0; i < 9; i++) {
      const lord = DASHA_SEQ[(idx0 + i) % 9];
      const dur = (spanMs * DASHA_YRS[lord]) / 120;
      if (tMs < cur + dur || i === 8) return { lord, startMs: cur, durMs: dur, offsetMs: tMs - cur };
      cur += dur;
    }
    return { lord: seqStartLord, startMs: 0, durMs: spanMs, offsetMs: 0 };
  };

  const md = findExact(firstLord, cycle120, offset);
  const ad = findExact(md.lord, md.durMs, md.offsetMs);
  const pd = findExact(ad.lord, ad.durMs, ad.offsetMs);
  const pdStartAbs = baseCycleMs + md.startMs + ad.startMs + pd.startMs;

  const sdIdx0 = DASHA_SEQ.indexOf(pd.lord);
  let sdCursor = pdStartAbs;
  const out = [];
  for (let s = 0; s < 9; s++) {
    const sd = DASHA_SEQ[(sdIdx0 + s) % 9];
    const sdDur = (pd.durMs * DASHA_YRS[sd]) / 120;
    const sdEnd = sdCursor + sdDur;
    if (sdEnd >= win.startMs && sdCursor <= win.endMs) {
      const clampedStart = Math.max(sdCursor, win.startMs);
      const clampedEnd = Math.min(sdEnd, win.endMs);
      const sdEval = evalSubPeriodLord(chart, kc, sd, ev, { strictEssential: false, allowSupport: true });
      out.push({
        id: `${win.md}-${win.ad}-${win.pd}-${sd}-${Math.round(sdCursor)}`,
        md: win.md,
        ad: win.ad,
        pd: win.pd,
        sd,
        startMs: clampedStart,
        endMs: clampedEnd,
        startStr: formatMsDate(clampedStart, tzCtx),
        endStr: formatMsDate(clampedEnd, tzCtx),
        durationDays: Number(((clampedEnd - clampedStart) / 86400000).toFixed(1)),
        status: sdEval.status,
        pass: sdEval.pass,
        denied: sdEval.denied,
      });
    }
    sdCursor = sdEnd;
  }
  return out;
}

export function evaluateMarkeshCriteria(chart, kc, planet, deathEvent) {
  const lonSets = getLongevityHouseSets(chart.cusps[0].signIdx);
  const badhaka = lonSets.badhaka;
  const ev = deathEvent || {
    primary: 8,
    supporting: [1, 2, 7, 12, badhaka],
    negation: lonSets.life.filter((h) => h !== 8 && h !== 1),
    usesBadhaka: true,
    isDeath: true,
    inauspicious: true,
  };

  const keyCusps = [chart.cusps[0], chart.cusps[7], chart.cusps[badhaka - 1]];
  const coRulerSet = new Set();
  keyCusps.forEach((c) => ['rl', 'stl', 'sl', 'ssl'].forEach((k) => coRulerSet.add(c[k])));
  const occ1or8 = new Set(PLANET_ORDER.filter((p) => chart.planets[p].bhava === 1 || chart.planets[p].bhava === 8));
  const ids = kc.analysis[planet].identities;
  const isCoRulerOrOccupant = ids.some((id) => coRulerSet.has(id) || occ1or8.has(id));

  const c8SSL = chart.cusps[7].ssl;
  const c8Occupants = PLANET_ORDER.filter((p) => chart.planets[p].bhava === 8);
  const relatesTo8thSSL = kc.areRelated(planet, c8SSL) || c8Occupants.some((occ) => kc.areRelated(planet, occ));

  const res = evalPlanetStrict(chart, kc, planet, ev, { markeshAll3: true });
  const a = kc.analysis[planet];
  const allH = new Set([...a.inv, ...a.com, ...a.end]);
  const hasMaraka = [2, 7, 12, 8, badhaka].some((h) => allH.has(h));

  const rescueHouses = [5, 11].filter((h) => h !== badhaka);
  const lacksRescue = rescueHouses.every((h) => !a.com.includes(h));

  const pd = chart.planets[planet];
  const isNode = planet === 'Ra' || planet === 'Ke';
  const stellarCheck = evalIdentityStrict(chart, kc, planet, ev);
  const allIdentitiesPass = res.pass;
  const stellarPass = isNode ? res.pass : stellarCheck.pass;

  const violentSign = Boolean(SIGNS[pd.signIdx]?.violent);
  // YTH Ch. 4 p. 120 Criteria 1-4: Do NOT disqualify on mixed 5/11 (lacksRescue) when Maraka + 8th + Badhaka all pass
  // (e.g., Ra in Rajiv Gandhi Ra-Me-Ra & Indira Gandhi Sa-Ra-Ra). Exclusive 5/11 rescue is already DENIED by evalPlanetStrict.
  const qualified = isCoRulerOrOccupant && relatesTo8thSSL && allIdentitiesPass && stellarPass && hasMaraka;

  return {
    planet,
    isCoRulerOrOccupant,
    relatesTo8thSSL,
    c8SSL,
    hasMaraka,
    lacksRescue,
    allIdentitiesPass,
    stellarPass,
    violentSign,
    qualified,
    status: res.status,
  };
}
