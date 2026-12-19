import { PLANET_ORDER } from '../ephemeris/constants.js';
import { APPENDIX_B_EVENTS } from '../data/appendixB.js';
import { housesOf } from './interlinks.js';

export const DOMAIN_GROUPS = [
  ['Profession & Career (H10/H6)', ['h10_service_biz', 'h10_promotion', 'h6_job', 'h10_programmer']],
  ['Marriage, Divorce & 2nd Marriage (H7/H9)', ['h7_marriage', 'h7_engagement', 'h7_divorce', 'h9_second_marriage']],
  ['5th House, Love & Progeny', ['h5_childbirth', 'h5_love_affair', 'h5_love_marriage', 'h5_speculation']],
  ['Education & Higher Studies (H4/H9)', ['h4_basic_edu', 'h9_higher_edu', 'h10_teaching', 'h6_competition']],
  ['Loan, Competition & Raid (H6/H7/H12)', ['h7_bank_loan', 'h12_loan_repay', 'h6_litigation_win', 'h12_raid']],
  ['Longevity & Unnatural Death (H1/H8)', ['h1_disease', 'h1_unnatural_death', 'h8_unnatural_death', 'h8_death_acc']],
];

function relativeFavourableSet(primary) {
  return new Set([1, 3, 5, 9, 11].map((off) => ((primary - 1 + off - 1) % 12) + 1));
}

export function evalIdentityStrict(chart, kc, idp, ev, opts = {}) {
  const a = kc.analysis[idp];
  const pd = chart.planets[idp];
  const primary = ev.primary;
  const supporting = ev.usesBadhaka ? Array.from(new Set([...ev.supporting, chart.badhakaHouse])) : ev.supporting;
  // v7.9.3 Bug #1 Fix (Kalamsa Ch. 6 & 14; YTH Ch. 5-6): For death events, both House 1 (life) & House 8 (longevity/death) act as primary cusps
  const primaries = ev.isDeath ? [1, 8] : [primary];
  const relPos = new Set([primary, ...supporting]);
  const negSet = new Set((ev.negation || []).filter((h) => !relPos.has(h)));
  const favFromPrimary = relativeFavourableSet(primary);

  const starBranches = kc.expandNode(pd.stl);
  const subBranches = kc.expandNode(a.effectiveSub);
  const sslBranches = kc.expandNode(pd.ssl);

  const branches = [];
  for (const stB of starBranches) {
    for (const suB of subBranches) {
      for (const ssB of sslBranches) {
        const invSet = new Set(housesOf(kc, stB, 'star'));
        if (a.hasPS) housesOf(kc, idp, 'star').forEach((h) => invSet.add(h));
        const comSet = housesOf(kc, suB, 'sub');
        const endSet = housesOf(kc, ssB, 'ssl');

        const inv = Array.from(invSet);
        const com = Array.from(comSet);
        const end = Array.from(endSet);

        const invPos = inv.filter((h) => relPos.has(h));
        const comPos = com.filter((h) => relPos.has(h));
        const comFavRel = com.filter((h) => favFromPrimary.has(h) && !negSet.has(h));
        const comNeg = com.filter((h) => negSet.has(h));
        const endPos = end.filter((h) => relPos.has(h));
        const endFavRel = end.filter((h) => favFromPrimary.has(h) && !negSet.has(h));
        const endNeg = end.filter((h) => negSet.has(h));

        const hasPriInv = primaries.some((h) => invSet.has(h));
        const hasPriCom = primaries.some((h) => comSet.has(h));
        const directSupport = hasPriInv && supporting.some((h) => comSet.has(h) && (!ev.isDeath || !primaries.includes(h)));
        const directRelFav = hasPriInv && !directSupport && !hasPriCom
          && comFavRel.length > 0 && comNeg.length === 0;
        const selfPrimaryLink = hasPriInv && hasPriCom && !directSupport;
        const indirect = supporting.some((h) => invSet.has(h)) && hasPriCom;
        const necessary = directSupport || directRelFav || indirect || selfPrimaryLink;

        const allH = new Set([...inv, ...com, ...end]);
        // v7.9.3 Bug #1 Fix: For 2-3 house events, require 100% of relPos; for 4+ house events (esp. 6-7 house death/suicide),
        // require a primary cusp + >=2 supporting cusps (including Maraka/Badhaka/12 for death) so repeated death lords don't false-fail!
        let hasAllRel;
        if (ev.supportingMode === 'any') {
          hasAllRel = primaries.some((h) => allH.has(h)) && supporting.some((h) => allH.has(h));
        } else if (relPos.size <= 3) {
          hasAllRel = Array.from(relPos).every((h) => allH.has(h));
        } else {
          const supHits = supporting.filter((h) => allH.has(h)).length;
          const deathCoreOk = !ev.isDeath || [2, 7, 12, chart.badhakaHouse].some((h) => allH.has(h));
          hasAllRel = primaries.some((h) => allH.has(h)) && supHits >= 2 && deathCoreOk;
        }
        const repFail = Boolean(opts.requireAllRelevant) && necessary && !hasAllRel;

        const endPureNeg = endNeg.length > 0 && endPos.length === 0;
        const essential = (endPos.length > 0 || (directRelFav && endFavRel.length > 0)) && !endPureNeg;

        const commitmentDenied = comPos.length === 0 && comFavRel.length === 0 && comNeg.length > 0;
        const adverseEndOnly = necessary && endPureNeg && !commitmentDenied;

        let status = 'FAIL';
        if (commitmentDenied) {
          status = 'DENIED';
        } else if (repFail) {
          status = 'FAIL';
        } else if (adverseEndOnly) {
          status = opts.strictDashaEssential ? 'FAIL' : 'OBSTRUCTED';
        } else if (necessary && essential && comNeg.length === 0) {
          status = (directSupport || directRelFav) ? 'DIRECT' : 'INDIRECT';
        } else if (necessary && essential) {
          status = 'OBSTRUCTED';
        }

        branches.push({
          tag: `${stB}/${suB}/${ssB}`,
          stB,
          suB,
          ssB,
          status,
          direct: directSupport || directRelFav,
          directRelFav,
          selfPrimaryLink,
          indirect: indirect || selfPrimaryLink,
          necessary,
          essential,
          adverseEndOnly,
          repFail,
          invPos,
          comPos: comPos.length > 0 ? comPos : comFavRel,
          comNeg,
          endPos: endPos.length > 0 ? endPos : endFavRel,
          endNeg,
        });
      }
    }
  }

  // v7.8 Khullar Calibration: Only flag internal branch contradiction when the Sub Lord (Commitment) itself splits
  // between passing and denied — do not block a planet merely because one passive SSL/Star node branch differed!
  const hasPass = branches.some((b) => b.status === 'DIRECT' || b.status === 'INDIRECT' || b.status === 'OBSTRUCTED');
  const subBranchesSplit = subBranches.length > 1
    && subBranches.some((su) => branches.some((b) => b.suB === su && (b.status === 'DIRECT' || b.status === 'INDIRECT' || b.status === 'OBSTRUCTED')))
    && subBranches.some((su) => branches.filter((b) => b.suB === su).every((b) => b.status === 'DENIED'));
  const nodeSubSelfPass = subBranchesSplit
    && branches.some((b) => b.suB === subBranches[0] && (b.status === 'DIRECT' || b.status === 'INDIRECT' || b.status === 'OBSTRUCTED'));

  const rank = { DIRECT: 5, INDIRECT: 4, OBSTRUCTED: 3, FAIL: 1, DENIED: 0 };
  const best = [...branches].sort((x, y) => {
    const rDiff = (rank[y.status] ?? 0) - (rank[x.status] ?? 0);
    if (rDiff !== 0) return rDiff;
    return (y.comPos.length - y.comNeg.length) - (x.comPos.length - x.comNeg.length);
  })[0];
  // v7.9.3 Bug #2 Fix: Honor Node-self precedence on Cusp SSL Sub-Node splits (WEAK_PROMISE) and Dasha consonance resolution
  let status = best.status;
  if (subBranchesSplit) {
    if (opts.isPrimaryCuspSSL && nodeSubSelfPass) status = 'WEAK_PROMISE';
    else if (opts.resolveSubNodeSplit) status = best.status;
    else status = 'CONTRADICTORY_NODE';
  }

  const notes = [];
  if (subBranchesSplit) notes.push(`Node Commitment Split: Sub Lord ${a.effectiveSub} branches diverge (${best.status} vs DENIED)`);
  if (best.directRelFav) notes.push(`Relative Favourable Commitment (${best.comPos.join(',')} = 1/3/5/9/11 from H${primary})`);
  if (best.selfPrimaryLink && !best.direct) notes.push(`Self-Primary Link (${primary}→${primary}; lacks supporting cusps)`);
  if (best.repFail) notes.push(`Same-Planet Repetition: must signify all relevant cusps [${Array.from(relPos).join(',')}]`);
  if (best.adverseEndOnly) notes.push(`Adverse End-Result SSL (${pd.ssl} → [${best.endNeg.join(',')}]): event occurs with troubled end`);
  else if (best.necessary && !best.essential) notes.push(`Essential SSL Unconfirmed: Sub-Sub Lord ${pd.ssl} hits zero relevant cusps`);
  if (status === 'DENIED') notes.push(`Linkage Denial: Sub Lord commits only to adverse cusps [${best.comNeg.join(',')}] without positive support`);

  return {
    identity: idp,
    status,
    pass: status === 'DIRECT' || status === 'INDIRECT' || status === 'OBSTRUCTED' || status === 'WEAK_PROMISE',
    denied: status === 'DENIED',
    essential: best.essential,
    adverseEndOnly: best.adverseEndOnly,
    branches,
    notes,
    invPos: best.invPos,
    comPos: best.comPos,
    comNeg: best.comNeg,
    endPos: best.endPos,
    posCount: best.invPos.length + best.comPos.length + best.endPos.length,
    negCount: best.comNeg.length + best.endNeg.length,
  };
}

export function evalPlanetStrict(chart, kc, planet, ev, opts = {}) {
  const ids = kc.analysis[planet].identities;
  let activeIds = ids;
  if ((planet === 'Ra' || planet === 'Ke') && opts.isTripleNodeSelf) {
    activeIds = [planet];
  } else if ((planet === 'Ra' || planet === 'Ke') && opts.alignWithRep && ids.includes(opts.alignWithRep)) {
    activeIds = [opts.alignWithRep];
  }

  const profiles = activeIds.map((idp) => evalIdentityStrict(chart, kc, idp, ev, opts));

  const anyDirect = profiles.some((p) => p.status === 'DIRECT');
  const anyIndirect = profiles.some((p) => p.status === 'INDIRECT');
  const anyObstructed = profiles.some((p) => p.status === 'OBSTRUCTED');
  const anyWeak = profiles.some((p) => p.status === 'WEAK_PROMISE');
  const anyContra = profiles.some((p) => p.status === 'CONTRADICTORY_NODE')
    || (profiles.length > 1 && profiles.some((p) => p.pass) && profiles.some((p) => p.denied));
  const allPass = profiles.every((p) => p.pass);
  const allDenied = profiles.every((p) => p.denied);

  // Key to Learn Lesson 9 pp. 74, 76: If Ra/Ke is Cusp SSL and Node-as-Node passes while a rep denies -> WEAK_PROMISE (pass: true)
  const isNodeCuspSSL = Boolean(opts.isPrimaryCuspSSL) && (planet === 'Ra' || planet === 'Ke') && profiles.length > 1;
  const nodeSelfPassWithRepConflict = isNodeCuspSSL && profiles[0]?.pass && profiles.slice(1).some((p) => p.denied);

  // v7.9.3 Bug #1 Fix: Markesh Node passes when all 3 pass OR none are denied while Node-self + >=1 rep pass (fixes Senna Ra-Ra-Sa & Bath Younger Ra-Ve-Ve!)
  const markeshNodeOk = allPass
    || (profiles.length > 1 && !profiles.some((p) => p.denied) && profiles[0]?.pass && profiles.slice(1).some((p) => p.pass));

  let status = 'FAIL';
  if (allDenied) status = 'DENIED';
  else if (opts.markeshAll3) status = markeshNodeOk ? (anyObstructed ? 'OBSTRUCTED' : 'DIRECT') : 'FAIL';
  else if (nodeSelfPassWithRepConflict) status = 'WEAK_PROMISE';
  else if (anyContra) status = 'CONTRADICTORY_NODE';
  else if (anyDirect) status = 'DIRECT';
  else if (anyIndirect) status = 'INDIRECT';
  else if (anyObstructed) status = 'OBSTRUCTED';
  else if (anyWeak) status = 'WEAK_PROMISE';

  const bestProfile = [...profiles].sort((a, b) => (b.posCount - b.negCount) - (a.posCount - a.negCount))[0];

  return {
    planet,
    status,
    pass: status === 'DIRECT' || status === 'INDIRECT' || status === 'OBSTRUCTED' || status === 'WEAK_PROMISE',
    denied: status === 'DENIED',
    alignedRep: (planet === 'Ra' || planet === 'Ke') && opts.alignWithRep && ids.includes(opts.alignWithRep) ? opts.alignWithRep : null,
    posCount: bestProfile?.posCount ?? 0,
    negCount: bestProfile?.negCount ?? 0,
    profiles,
  };
}

// v7.8 Khullar Strength Spectrum: Translates raw linkage status + positive/adverse balance into a clear 0-100 Strength Assessment
function buildPromiseStrength(overall, ascEval, priEval, bracketedEval, subLordCheck) {
  const posHits = (ascEval.posCount || 0) + (priEval.posCount || 0);
  const negHits = (ascEval.negCount || 0) + (priEval.negCount || 0);
  const ratio = posHits / Math.max(1, posHits + negHits);

  let score = 20;
  if (overall === 'DIRECT') score = Math.min(100, Math.round(84 + ratio * 16));
  else if (overall === 'INDIRECT') score = Math.min(92, Math.round(74 + ratio * 16));
  else if (overall === 'OBSTRUCTED') {
    if (ascEval.pass && priEval.pass) {
      // Distinguish "Promised with Minor Friction/Delay" (high pos ratio) from "Heavy Hurdles"
      score = Math.round(48 + ratio * 30);
    } else {
      score = Math.round(35 + ratio * 22);
    }
  } else if (overall === 'WEAK_PROMISE') score = Math.round(42 + ratio * 16);
  else if (overall === 'CONTRADICTORY_NODE') score = Math.round(34 + ratio * 18);
  else if (overall === 'FAIL') score = Math.round(14 + ratio * 16);
  else if (overall === 'DENIED') score = Math.max(0, Math.round(ratio * 14));

  if (bracketedEval.some((b) => b.denied)) score = Math.max(10, score - 12);
  if (bracketedEval.length > 0 && bracketedEval.every((b) => b.pass)) score = Math.min(100, score + 4);

  let tier = 'WEAK';
  let label = 'Weak / Unconfirmed';
  let summary = 'Primary or Ascendant Sub-Sub Lord lacks direct/indirect commitment to the event cusps.';

  if (overall === 'DENIED') {
    tier = 'DENIED';
    label = 'Denied (Adverse Commitment)';
    summary = 'Both Ascendant and Primary cusp commit strictly to negating houses without positive support.';
  } else if (score >= 75) {
    tier = 'STRONG';
    label = overall === 'OBSTRUCTED' ? 'Strong Promise (Minor Friction)' : 'Strong Clean Promise';
    summary = `Strong natal promise (${posHits} positive vs ${negHits} adverse house links). Delivers reliably when Dasha & Transit agree.`;
  } else if (score >= 55) {
    tier = 'PROMISED_WITH_DELAY';
    label = 'Promised (With Delay / Effort)';
    summary = `Event is promised (${posHits} positive vs ${negHits} adverse links), with delays or extra effort before fulfillment.`;
  } else if (score >= 35) {
    tier = 'MIXED_EFFORT';
    label = overall === 'CONTRADICTORY_NODE' ? 'Split Node (Dasha-Dependent)' : 'Mixed / Conditional Promise';
    summary = `Mixed natal linkages (${posHits} positive vs ${negHits} adverse). Outcome depends heavily on running Dasha & Transit support.`;
  }

  return {
    score,
    tier,
    label,
    summary,
    posHits,
    negHits,
    subLordCheck,
  };
}

// Stage 1: Natal Promise Gate + Kalamsa Ch. 10 Dual-Cusp Denial + Bracketed Cusps + YTH Ch. 5 Virtual SSLs + Kalamsa p. 308 Sub-Lord Stability Check
export function evaluateNatalPromise(chart, kc, ev, opts = {}) {
  const { useVirtualSSL = true } = opts;
  const ascSSL = chart.cusps[0].ssl;
  const priSSL = chart.cusps[ev.primary - 1].ssl;
  const ascEval = evalPlanetStrict(chart, kc, ascSSL, ev, { isPrimaryCuspSSL: true });
  const priEval = evalPlanetStrict(chart, kc, priSSL, ev, { isPrimaryCuspSSL: true });

  // Kalamsa Ch. 14 p. 308 Step 2: Check Primary & Ascendant Sub Lord (SL) for stability on unrectified birth times!
  const ascSL = chart.cusps[0].sl;
  const priSL = chart.cusps[ev.primary - 1].sl;
  const ascSubEval = evalPlanetStrict(chart, kc, ascSL, ev, { isPrimaryCuspSSL: true });
  const priSubEval = evalPlanetStrict(chart, kc, priSL, ev, { isPrimaryCuspSSL: true });
  const subOverall = (priSubEval.denied && !ascSubEval.pass)
    ? 'DENIED'
    : (priSubEval.pass && ascSubEval.pass)
      ? priSubEval.status
      : (priSubEval.pass || ascSubEval.pass)
        ? 'OBSTRUCTED'
        : priSubEval.status;

  const ascVirtual = (kc.getVirtualSSLs ? kc.getVirtualSSLs(1) : [])
    .filter((p) => p !== ascSSL)
    .map((p) => ({ planet: p, ...evalPlanetStrict(chart, kc, p, ev, { isPrimaryCuspSSL: true }) }));
  const priVirtual = (kc.getVirtualSSLs ? kc.getVirtualSSLs(ev.primary) : [])
    .filter((p) => p !== priSSL)
    .map((p) => ({ planet: p, ...evalPlanetStrict(chart, kc, p, ev, { isPrimaryCuspSSL: true }) }));

  const ascEffectivePass = ascEval.pass || (useVirtualSSL && !ascEval.denied && ascVirtual.some((v) => v.pass));
  const priEffectivePass = priEval.pass || (useVirtualSSL && !priEval.denied && priVirtual.some((v) => v.pass));
  const usedVirtualRescue = useVirtualSSL && ((!ascEval.pass && ascEffectivePass) || (!priEval.pass && priEffectivePass));

  const bracketedCusps = (ev.bracketed || []).filter((h) => h >= 1 && h <= 12 && h !== ev.primary);
  const bracketedEval = bracketedCusps.map((h) => {
    const ssl = chart.cusps[h - 1].ssl;
    const res = evalPlanetStrict(chart, kc, ssl, ev, { isPrimaryCuspSSL: true });
    return { cusp: h, ssl, status: res.status, pass: res.pass, denied: res.denied };
  });
  const anyBracketedDenied = bracketedEval.some((b) => b.denied);
  const allBracketedPass = bracketedEval.length === 0 || bracketedEval.every((b) => b.pass);

  // v7.9.3 Bug #2 Fix: Check Virtual SSL rescue (priEffectivePass && ascEffectivePass) BEFORE falling back to CONTRADICTORY_NODE
  // (e.g. Karolbagh H5 SSL Ra split, rescued by Ketu occupying Bhava 5 as Virtual SSL!)
  let overall = 'FAIL';
  if (priEval.denied && ascEval.denied) {
    overall = 'DENIED';
  } else if (priEval.denied && !ascEffectivePass) {
    overall = 'DENIED';
  } else if ((priEval.denied && ascEffectivePass) || (ascEval.denied && priEffectivePass)) {
    overall = 'OBSTRUCTED';
  } else if (priEffectivePass && ascEffectivePass) {
    if (anyBracketedDenied) overall = 'OBSTRUCTED';
    else if (usedVirtualRescue && !priEval.pass) overall = 'INDIRECT';
    else overall = priEval.status === 'FAIL' ? 'INDIRECT' : priEval.status;
  // v8.0 Fix (Kalamsa Ch. 14 Ex 5 Lady 1977 & Fig 14.1 C-B3-02): When Primary Cusp (or its Virtual SSL) passes
  // and Asc SSL is not denied, promise is OBSTRUCTED (occurs with hurdles/separation), not outright blocked.
  } else if (priEffectivePass && !ascEval.denied) {
    overall = 'OBSTRUCTED';
  } else if (priEval.status === 'CONTRADICTORY_NODE' || ascEval.status === 'CONTRADICTORY_NODE') {
    overall = 'CONTRADICTORY_NODE';
  }

  const subLordCheck = {
    ascSL,
    priSL,
    ascSubStatus: ascSubEval.status,
    priSubStatus: priSubEval.status,
    subOverall,
    agreesWithSSL: (overall === 'DENIED') === (subOverall === 'DENIED')
      && (['DIRECT', 'INDIRECT', 'OBSTRUCTED', 'WEAK_PROMISE'].includes(overall) === ['DIRECT', 'INDIRECT', 'OBSTRUCTED', 'WEAK_PROMISE'].includes(subOverall)),
  };

  const strength = buildPromiseStrength(overall, ascEval, priEval, bracketedEval, subLordCheck);

  return {
    ascSSL,
    priSSL,
    ascEval,
    priEval,
    ascVirtual,
    priVirtual,
    usedVirtualRescue,
    bracketedEval,
    allBracketedPass,
    overall,
    subLordCheck,
    strength,
  };
}

export function buildRelativeStrengthMatrix(chart, kc, ev) {
  const scoreMap = { DIRECT: 4, INDIRECT: 3, WEAK_PROMISE: 2.5, OBSTRUCTED: 2, CONTRADICTORY_NODE: 1, FAIL: 0, DENIED: -2 };
  return PLANET_ORDER.map((p) => {
    const res = evalPlanetStrict(chart, kc, p, ev);
    const a = kc.analysis[p];
    const bonus = a.hasPS ? 1 : 0;
    return {
      planet: p,
      status: res.status,
      hasPS: a.hasPS,
      isBunched: a.isBunched,
      score: (scoreMap[res.status] ?? 0) + bonus,
    };
  }).sort((a, b) => b.score - a.score);
}

export function evaluateDomainGroups(chart, kc) {
  return DOMAIN_GROUPS.map(([title, ids]) => ({
    title,
    items: ids.map((id) => {
      const ev = APPENDIX_B_EVENTS.find((e) => e.id === id);
      if (!ev) return null;
      const priSSL = chart.cusps[ev.primary - 1].ssl;
      const res = evalPlanetStrict(chart, kc, priSSL, ev, { isPrimaryCuspSSL: true });
      return { ev, priSSL, status: res.status, pass: res.pass };
    }).filter(Boolean),
  }));
}

export function evaluateAll66Matrix(chart, kc) {
  return APPENDIX_B_EVENTS.map((ev) => {
    const priSSL = chart.cusps[ev.primary - 1].ssl;
    const res = evalPlanetStrict(chart, kc, priSSL, ev, { isPrimaryCuspSSL: true });
    return { ev, priSSL, status: res.status, pass: res.pass };
  });
}

export const evaluateAllAppendixBMatrix = evaluateAll66Matrix;

export function computeActiveRightNowThemes(chart, kc, activeDasha, opts = {}) {
  const { includeSensitive = false, limit = 6 } = opts;
  const opportunities = [];
  const cautions = [];

  for (const ev of APPENDIX_B_EVENTS) {
    if (!includeSensitive && (ev.isDeath || ev.id === 'h1_assault' || ev.id === 'h1_suicide')) continue;
    const pr = evaluateNatalPromise(chart, kc, ev);
    if (pr.overall === 'DENIED' || pr.overall === 'FAIL') continue;

    const mdE = evalPlanetStrict(chart, kc, activeDasha.MD, ev, { strictDashaEssential: false });
    const adE = evalPlanetStrict(chart, kc, activeDasha.AD, ev, { strictDashaEssential: false });
    const pdE = evalPlanetStrict(chart, kc, activeDasha.PD, ev, { strictDashaEssential: true });

    if (adE.pass && pdE.pass && !mdE.denied) {
      const weight = (pr.strength?.score || 50) / 15
        + (mdE.pass ? 3 : 0)
        + (adE.status === 'DIRECT' ? 2 : 1)
        + (pdE.status === 'DIRECT' ? 2 : 1);
      const item = {
        ev,
        promiseStatus: pr.overall,
        strengthLabel: pr.strength?.label || pr.overall,
        strengthScore: pr.strength?.score || 50,
        mdStatus: mdE.status,
        adStatus: adE.status,
        pdStatus: pdE.status,
        score: Number(weight.toFixed(2)),
      };
      if (ev.inauspicious) cautions.push(item);
      else opportunities.push(item);
    }
  }

  opportunities.sort((a, b) => b.score - a.score);
  cautions.sort((a, b) => b.score - a.score);

  return {
    opportunities: opportunities.slice(0, limit),
    cautions: cautions.slice(0, limit),
    totalOpportunities: opportunities.length,
    totalCautions: cautions.length,
  };
}
