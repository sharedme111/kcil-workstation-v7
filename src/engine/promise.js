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

        const directSupport = invSet.has(primary) && supporting.some((h) => comSet.has(h));
        const directRelFav = invSet.has(primary) && !directSupport && !comSet.has(primary)
          && comFavRel.length > 0 && comNeg.length === 0;
        const selfPrimaryLink = invSet.has(primary) && comSet.has(primary) && !directSupport;
        const indirect = supporting.some((h) => invSet.has(h)) && comSet.has(primary);
        const necessary = directSupport || directRelFav || indirect || selfPrimaryLink;

        const allH = new Set([...inv, ...com, ...end]);
        const hasAllRel = Array.from(relPos).every((h) => allH.has(h));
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

  const hasPass = branches.some((b) => b.status === 'DIRECT' || b.status === 'INDIRECT' || b.status === 'OBSTRUCTED');
  const hasDenied = branches.some((b) => b.status === 'DENIED');
  const contradictory = branches.length > 1 && hasPass && hasDenied;

  const rank = { DIRECT: 5, INDIRECT: 4, OBSTRUCTED: 3, FAIL: 1, DENIED: 0 };
  const best = [...branches].sort((x, y) => (rank[y.status] ?? 0) - (rank[x.status] ?? 0))[0];
  const status = contradictory ? 'CONTRADICTORY_NODE' : best.status;

  const notes = [];
  if (contradictory) notes.push(`G1 Split: branches diverge (${best.status} vs DENIED)`);
  if (best.directRelFav) notes.push(`R-14 Non-negating favourable Sub (${best.comPos.join(',')} = 1/3/5/9/11 from H${primary})`);
  if (best.selfPrimaryLink && !best.direct) notes.push(`Self-primary link (${primary}→${primary}; lacks supporting cusps)`);
  if (best.repFail) notes.push(`D9 Repetition: lacks all [${Array.from(relPos).join(',')}]`);
  if (best.adverseEndOnly) notes.push(`Adverse End-Result SSL (${pd.ssl} → [${best.endNeg.join(',')}]): occurs with troubled end / D2 fail`);
  else if (best.necessary && !best.essential) notes.push(`D2 Essential Fail: SSL ${pd.ssl} hits zero relevant cusps`);
  if (status === 'DENIED') notes.push(`D3 Linkage Denial: Sub commits to adverse [${best.comNeg.join(',')}] without positive support`);

  return {
    identity: idp,
    status,
    pass: status === 'DIRECT' || status === 'INDIRECT' || status === 'OBSTRUCTED',
    denied: status === 'DENIED',
    essential: best.essential,
    adverseEndOnly: best.adverseEndOnly,
    branches,
    notes,
    invPos: best.invPos,
    comPos: best.comPos,
    comNeg: best.comNeg,
    endPos: best.endPos,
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
  const anyContra = profiles.some((p) => p.status === 'CONTRADICTORY_NODE')
    || (profiles.length > 1 && profiles.some((p) => p.pass) && profiles.some((p) => p.denied));
  const allPass = profiles.every((p) => p.pass);
  const allDenied = profiles.every((p) => p.denied);

  // v7.6 R-13 (Key to Learn Lesson 9 pp. 74, 76):
  // If Ra/Ke is Cusp SSL and Node-as-Node passes while a rep denies -> WEAK_PROMISE (pass: true; Node takes precedence)
  const isNodeCuspSSL = Boolean(opts.isPrimaryCuspSSL) && (planet === 'Ra' || planet === 'Ke') && profiles.length > 1;
  const nodeSelfPassWithRepConflict = isNodeCuspSSL && profiles[0]?.pass && profiles.slice(1).some((p) => p.denied);

  let status = 'FAIL';
  if (allDenied) status = 'DENIED';
  else if (opts.markeshAll3) status = allPass ? (anyObstructed ? 'OBSTRUCTED' : 'DIRECT') : 'FAIL';
  else if (nodeSelfPassWithRepConflict) status = 'WEAK_PROMISE';
  else if (anyContra) status = 'CONTRADICTORY_NODE';
  else if (anyDirect) status = 'DIRECT';
  else if (anyIndirect) status = 'INDIRECT';
  else if (anyObstructed) status = 'OBSTRUCTED';

  return {
    planet,
    status,
    pass: status === 'DIRECT' || status === 'INDIRECT' || status === 'OBSTRUCTED' || status === 'WEAK_PROMISE',
    denied: status === 'DENIED',
    alignedRep: (planet === 'Ra' || planet === 'Ke') && opts.alignWithRep && ids.includes(opts.alignWithRep) ? opts.alignWithRep : null,
    profiles,
  };
}

export function evaluateNatalPromise(chart, kc, ev, opts = {}) {
  const { useVirtualSSL = true } = opts;
  const ascSSL = chart.cusps[0].ssl;
  const priSSL = chart.cusps[ev.primary - 1].ssl;
  const ascEval = evalPlanetStrict(chart, kc, ascSSL, ev, { isPrimaryCuspSSL: true });
  const priEval = evalPlanetStrict(chart, kc, priSSL, ev, { isPrimaryCuspSSL: true });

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

  let overall = 'FAIL';
  if (priEval.denied && ascEval.denied) {
    overall = 'DENIED';
  } else if (priEval.denied && !ascEffectivePass) {
    overall = 'DENIED';
  } else if (priEval.status === 'CONTRADICTORY_NODE' || ascEval.status === 'CONTRADICTORY_NODE') {
    overall = 'CONTRADICTORY_NODE';
  } else if ((priEval.denied && ascEffectivePass) || (ascEval.denied && priEffectivePass)) {
    overall = 'OBSTRUCTED';
  } else if (priEffectivePass && ascEffectivePass) {
    if (anyBracketedDenied) overall = 'OBSTRUCTED';
    else if (usedVirtualRescue && !priEval.pass) overall = 'INDIRECT';
    else overall = priEval.status === 'FAIL' ? 'INDIRECT' : priEval.status;
  } else if (priEffectivePass) {
    overall = 'OBSTRUCTED';
  }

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

    const mdE = evalPlanetStrict(chart, kc, activeDasha.MD, ev, { strictDashaEssential: true });
    const adE = evalPlanetStrict(chart, kc, activeDasha.AD, ev, { strictDashaEssential: true });
    const pdE = evalPlanetStrict(chart, kc, activeDasha.PD, ev, { strictDashaEssential: true });

    if (adE.pass && pdE.pass && !mdE.denied) {
      const weight = (pr.overall === 'DIRECT' ? 4 : pr.overall === 'INDIRECT' ? 3 : 2)
        + (mdE.pass ? 3 : 0)
        + (adE.status === 'DIRECT' ? 2 : 1)
        + (pdE.status === 'DIRECT' ? 2 : 1);
      const item = {
        ev,
        promiseStatus: pr.overall,
        mdStatus: mdE.status,
        adStatus: adE.status,
        pdStatus: pdE.status,
        score: weight,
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
