import { PLANET_ORDER } from '../ephemeris/constants.js';
import { APPENDIX_B_EVENTS } from '../data/appendixB.js';
import { housesOf } from './interlinks.js';

export const DOMAIN_GROUPS = [
  ['Profession & Career (H10/H6)', ['h10_service_biz', 'h10_promotion', 'h6_job', 'h10_programmer']],
  ['Marriage, Divorce & 2nd Marriage (H7/H9)', ['h7_marriage', 'h7_engagement', 'h7_divorce', 'h9_second_marriage']],
  ['5th House, Love & Progeny', ['h5_childbirth', 'h5_love_affair', 'h5_love_marriage', 'h5_speculation']],
  ['Education & Higher Studies (H4/H9)', ['h4_basic_edu', 'h9_higher_edu', 'h9_teaching', 'h6_competition']],
  ['Loan, Competition & Raid (H6/H7/H12)', ['h7_bank_loan', 'h6_loan_repay', 'h6_litigation_win', 'h12_raid']],
  ['Longevity & Unnatural Death (H1/H8)', ['h1_disease', 'h1_unnatural_death', 'h8_unnatural_death', 'h8_death_acc']],
];

export function evalIdentityStrict(chart, kc, idp, ev, opts = {}) {
  const a = kc.analysis[idp];
  const pd = chart.planets[idp];
  const primary = ev.primary;
  const supporting = ev.usesBadhaka ? Array.from(new Set([...ev.supporting, chart.badhakaHouse])) : ev.supporting;
  const relPos = new Set([primary, ...supporting]);
  const negSet = new Set((ev.negation || []).filter((h) => !relPos.has(h)));

  // G1 (P0): Non-Merged 3-Branch Rahu/Ketu Inside Star, Sub, and SSL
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
        const comNeg = com.filter((h) => negSet.has(h));
        const endPos = end.filter((h) => relPos.has(h));
        const endNeg = end.filter((h) => negSet.has(h));

        const direct = invSet.has(primary) && comPos.length > 0;
        const indirect = supporting.some((h) => invSet.has(h)) && comSet.has(primary);
        const necessary = direct || indirect;

        // D9 (P1): Same-Planet Repetition requires ALL relevant houses
        const allH = new Set([...inv, ...com, ...end]);
        const hasAllRel = Array.from(relPos).every((h) => allH.has(h));
        const repFail = Boolean(opts.requireAllRelevant) && necessary && !hasAllRel;

        // D2 (P0): Strict Essential SSL Condition (Key to Learn L14 Note 2)
        const endPureNeg = endNeg.length > 0 && endPos.length === 0;
        const essential = endPos.length > 0 && !endPureNeg;

        // D3 (P0): Strict Linkage-Based Denial (Kalamsa Ch. 10 / L8 — no physical occupancy denial)
        const linkageDenied = (invPos.length === 0 && comPos.length === 0 && comNeg.length > 0)
          || (comPos.length === 0 && comNeg.length > 0)
          || endPureNeg;

        let status = 'FAIL';
        if (linkageDenied) status = 'DENIED';
        else if (repFail) status = 'FAIL';
        else if (necessary && essential && comNeg.length === 0) status = direct ? 'DIRECT' : 'INDIRECT';
        else if (necessary && essential) status = 'OBSTRUCTED';

        branches.push({
          tag: `${stB}/${suB}/${ssB}`,
          status,
          direct,
          indirect,
          necessary,
          essential,
          repFail,
          invPos,
          comPos,
          comNeg,
          endPos,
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
  if (best.repFail) notes.push(`D9 Repetition: lacks all [${Array.from(relPos).join(',')}]`);
  if (best.necessary && !best.essential) notes.push(`D2 Essential Fail: SSL ${pd.ssl} hits zero relevant cusps`);
  if (status === 'DENIED') notes.push(`D3 Linkage Denial: adverse [${best.comNeg.concat(best.endNeg).join(',')}]`);

  return {
    identity: idp,
    status,
    pass: status === 'DIRECT' || status === 'INDIRECT' || status === 'OBSTRUCTED',
    denied: status === 'DENIED',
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
  // D8 (P2): Lesson 12 Cases 2-4 — Node running in the period of a represented planet aligns with that representative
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
  const selfDenied = opts.isPrimaryCuspSSL && profiles[0]?.denied;

  let status = 'FAIL';
  if (selfDenied || allDenied) status = 'DENIED';
  else if (opts.markeshAll3) status = allPass ? (anyObstructed ? 'OBSTRUCTED' : 'DIRECT') : 'FAIL';
  else if (anyContra) status = 'CONTRADICTORY_NODE';
  else if (anyDirect) status = 'DIRECT';
  else if (anyIndirect) status = 'INDIRECT';
  else if (anyObstructed) status = 'OBSTRUCTED';

  return {
    planet,
    status,
    pass: status === 'DIRECT' || status === 'INDIRECT' || status === 'OBSTRUCTED',
    denied: status === 'DENIED',
    alignedRep: (planet === 'Ra' || planet === 'Ke') && opts.alignWithRep && ids.includes(opts.alignWithRep) ? opts.alignWithRep : null,
    profiles,
  };
}

// Stage 1: Natal Promise Gate + D7 Bracketed Cusp Enforcement (Appendix B Note)
export function evaluateNatalPromise(chart, kc, ev) {
  const ascSSL = chart.cusps[0].ssl;
  const priSSL = chart.cusps[ev.primary - 1].ssl;
  const ascEval = evalPlanetStrict(chart, kc, ascSSL, ev);
  const priEval = evalPlanetStrict(chart, kc, priSSL, ev, { isPrimaryCuspSSL: true });

  // D7 Fix: Evaluate bracketed cusps (which Appendix B states play a significant role alongside the Primary cusp)
  const bracketedCusps = (ev.bracketed || []).filter((h) => h >= 1 && h <= 12 && h !== ev.primary);
  const bracketedEval = bracketedCusps.map((h) => {
    const ssl = chart.cusps[h - 1].ssl;
    const res = evalPlanetStrict(chart, kc, ssl, ev);
    return { cusp: h, ssl, status: res.status, pass: res.pass, denied: res.denied };
  });
  const anyBracketedDenied = bracketedEval.some((b) => b.denied);
  const allBracketedPass = bracketedEval.length === 0 || bracketedEval.every((b) => b.pass);

  let overall = 'FAIL';
  if (priEval.denied || ascEval.denied) overall = 'DENIED';
  else if (priEval.status === 'CONTRADICTORY_NODE') overall = 'CONTRADICTORY_NODE';
  else if (priEval.pass && ascEval.pass) {
    overall = anyBracketedDenied ? 'OBSTRUCTED' : priEval.status;
  } else if (priEval.pass) {
    overall = 'OBSTRUCTED';
  }

  return {
    ascSSL,
    priSSL,
    ascEval,
    priEval,
    bracketedEval,
    allBracketedPass,
    overall,
  };
}

export function buildRelativeStrengthMatrix(chart, kc, ev) {
  const scoreMap = { DIRECT: 4, INDIRECT: 3, OBSTRUCTED: 2, CONTRADICTORY_NODE: 1, FAIL: 0, DENIED: -2 };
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
