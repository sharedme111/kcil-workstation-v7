import { DEFAULT_DASHA_YEAR_DAYS, SIGNS, getLongevityHouseSets } from '../ephemeris/constants.js';
import {
  BODY_PART_BY_HOUSE, CAUSE_OF_DEATH_BY_PLANET, DISEASE_MODIFIER_BY_PLANET,
  GOLDEN_RULE_6_OFFSETS, PLACE_OF_DEATH_BY_HOUSE, SERVICE_MATTER_SPECS,
} from '../data/domainTables.js';
import { housesOf } from './interlinks.js';
import { evalPlanetStrict } from './promise.js';
import { computeDashaAt } from './dasha.js';

export function relativeHouseFrom(baseCusp, relOffset) {
  return ((baseCusp - 1 + relOffset - 1) % 12) + 1;
}

export function houseDistance(baseCusp, targetHouse) {
  return ((targetHouse - baseCusp + 12) % 12) + 1;
}

export function buildGoldenRule6Matrix(chart, kc) {
  const rows = [];
  for (let x = 1; x <= 12; x++) {
    const cusp = chart.cusps[x - 1];
    const ssl = cusp.ssl;
    const favHouses = GOLDEN_RULE_6_OFFSETS.favourable.map((o) => relativeHouseFrom(x, o));
    const neuHouses = GOLDEN_RULE_6_OFFSETS.neutral.map((o) => relativeHouseFrom(x, o));
    const advHouses = GOLDEN_RULE_6_OFFSETS.unfavourable.map((o) => relativeHouseFrom(x, o));

    const favSet = new Set(favHouses);
    const neuSet = new Set(neuHouses);
    const advSet = new Set(advHouses);

    const a = kc.analysis[ssl];
    const inv = a.inv;
    const com = a.com;
    const end = a.end;

    const comFav = com.filter((h) => favSet.has(h));
    const comNeu = com.filter((h) => neuSet.has(h));
    const comAdv = com.filter((h) => advSet.has(h));
    const endFav = end.filter((h) => favSet.has(h));
    const endAdv = end.filter((h) => advSet.has(h));

    let verdict = 'NEUTRAL';
    if (x === 1) {
      verdict = 'ASCENDANT';
    } else if (comFav.length > 0 && comAdv.length === 0 && endFav.length > 0) verdict = 'DIRECT';
    else if (comFav.length > 0 && endFav.length > 0) verdict = 'OBSTRUCTED';
    else if (comFav.length === 0 && comAdv.length > 0) verdict = 'DENIED';
    else if (comFav.length > 0) verdict = 'INDIRECT';
    else if (comNeu.length > 0) verdict = 'NEUTRAL';
    else verdict = 'FAIL';

    const allLinked = new Set([...inv, ...com, ...end]);
    const cells = Array.from({ length: 12 }, (_, idx) => {
      const h = idx + 1;
      const dist = houseDistance(x, h);
      const polarity = GOLDEN_RULE_6_OFFSETS.favourable.includes(dist)
        ? 'FAV'
        : GOLDEN_RULE_6_OFFSETS.neutral.includes(dist)
          ? 'NEU'
          : 'ADV';
      return {
        targetHouse: h,
        dist,
        polarity,
        active: allLinked.has(h),
        activeInInv: inv.includes(h),
        activeInCom: com.includes(h),
        activeInEnd: end.includes(h),
      };
    });

    rows.push({
      cusp: x,
      ssl,
      hasPS: a.hasPS,
      favHouses,
      neuHouses,
      advHouses,
      inv,
      com,
      end,
      comFav,
      comNeu,
      comAdv,
      endFav,
      endAdv,
      verdict,
      cells,
    });
  }
  return rows;
}

export function evaluateLongevityAndDeath(chart, kc, dashaYearDays = DEFAULT_DASHA_YEAR_DAYS) {
  const ascSignIdx = chart.cusps[0].signIdx;
  const lonSets = getLongevityHouseSets(ascSignIdx);
  const ascSSL = chart.cusps[0].ssl;
  const c3SSL = chart.cusps[2].ssl;
  const c8SSL = chart.cusps[7].ssl;

  const lifeEv1 = { primary: 1, supporting: lonSets.life.filter((h) => h !== 1), negation: [...lonSets.maraka, 12] };
  const lifeEv3 = { primary: 3, supporting: lonSets.life.filter((h) => h !== 3), negation: [...lonSets.maraka, 12] };
  const lifeEv8 = { primary: 8, supporting: lonSets.life.filter((h) => h !== 8), negation: [...lonSets.maraka, 12] };
  const deathEv = {
    primary: 8,
    supporting: [...lonSets.maraka, 12],
    negation: lonSets.life.filter((h) => h !== 8),
    usesBadhaka: false,
    isDeath: true,
    inauspicious: true,
  };

  const ascLife = evalPlanetStrict(chart, kc, ascSSL, lifeEv1, { isPrimaryCuspSSL: true });
  const c3Life = evalPlanetStrict(chart, kc, c3SSL, lifeEv3, { isPrimaryCuspSSL: true });
  const c8Life = evalPlanetStrict(chart, kc, c8SSL, lifeEv8, { isPrimaryCuspSSL: true });

  const ascDeath = evalPlanetStrict(chart, kc, ascSSL, { ...deathEv, primary: 1 }, { isPrimaryCuspSSL: true });
  const c3Death = evalPlanetStrict(chart, kc, c3SSL, { ...deathEv, primary: 3 }, { isPrimaryCuspSSL: true });
  const c8Death = evalPlanetStrict(chart, kc, c8SSL, deathEv, { isPrimaryCuspSSL: true });

  const lifePassCount = [ascLife.pass, c3Life.pass, c8Life.pass].filter(Boolean).length;
  const deathCount = [
    ascLife.denied || ascDeath.pass,
    c3Life.denied || c3Death.pass,
    c8Life.denied || c8Death.pass,
  ].filter(Boolean).length;

  // v7.7 BUG-04 Fix (YTH Ch. 6 p. 394; Kalamsa Ch. 3 p. 47):
  // Mixed significators (both longevity & Maraka) = MEDIUM (33-66 yrs); SHORT (<=33 yrs) requires Maraka/Badhaka WITHOUT life support!
  let tier = 'MEDIUM (33–66 yrs)';
  let tierStatus = 'OBSTRUCTED';
  if (lifePassCount === 3 && deathCount === 0) {
    tier = 'LONG (>66 yrs)';
    tierStatus = 'DIRECT';
  } else if (lifePassCount === 0 && deathCount >= 2) {
    tier = 'SHORT (≤33 yrs)';
    tierStatus = 'DENIED';
  } else if (lifePassCount >= 2 && deathCount === 0) {
    tier = 'LONG (>66 yrs)';
    tierStatus = 'INDIRECT';
  }

  const birthDasha = computeDashaAt(chart.utcMs, chart.planets.Mo.deg, chart.utcMs, dashaYearDays);
  const ascCoRulers = new Set([chart.cusps[0].rl, chart.cusps[0].stl, chart.cusps[0].sl, chart.cusps[0].ssl]);
  const c8CoRulers = new Set([chart.cusps[7].rl, chart.cusps[7].stl, chart.cusps[7].sl, chart.cusps[7].ssl]);
  const birthLords = [birthDasha.MD, birthDasha.AD, birthDasha.PD];
  const jointCoRulerCount = birthLords.filter((l) => ascCoRulers.has(l) || c8CoRulers.has(l)).length;
  const birthMarakaCount = birthLords.filter((l) => evalPlanetStrict(chart, kc, l, deathEv).pass).length;
  const infantMortalityRisk = tier.startsWith('SHORT') && jointCoRulerCount >= 2 && birthMarakaCount >= 2;

  // v7.9 BUG-02 Fix (YTH Ch. 6 p. 395 & Kalamsa Ch. 14 p. 354):
  // Require C8 SSL to actively link 8 & 12 in inv+com (not merely passive end) AND commit to {8, 12} or >=2 Maraka/Badhaka houses
  // (eliminates false positives on Jackie Kennedy natural lymphoma & surviving Bath Elder Twin, while passing Bath Younger, Senna & Trivandrum!)
  const c8A = kc.analysis[c8SSL];
  const ascA = kc.analysis[ascSSL];
  const c8All = new Set([...c8A.inv, ...c8A.com, ...c8A.end]);
  const ascAll = new Set([...ascA.inv, ...ascA.com, ...ascA.end]);
  const c8Com = new Set(c8A.com);
  const c8ComMarakaHits = lonSets.maraka.filter((h) => c8Com.has(h)).length;
  const c8CommitsFatal = c8Com.has(8) || c8Com.has(12) || c8ComMarakaHits >= 2;
  // Per YTH Ch. 6 p. 395: Unnatural death promise checks C8 SSL signifying 8th & 12th house
  // separately from longevity tier (e.g., Bath Elder Twin promises unnatural death yet survives due to medium life).
  const c8Links8and12 = c8All.has(8) && c8All.has(12);
  const ascLinks8and12 = ascAll.has(8) && ascAll.has(12);

  const c8CuspViolent = Boolean(SIGNS[chart.cusps[7].signIdx]?.violent);
  const c8sslViolent = Boolean(SIGNS[chart.planets[c8SSL].signIdx]?.violent);
  const c8sslStl = chart.planets[c8SSL].stl;
  const c8sslStlViolent = kc.expandNode(c8sslStl).some((p) => Boolean(SIGNS[chart.planets[p].signIdx]?.violent));
  const c8Violent = c8sslViolent || c8sslStlViolent || (c8CuspViolent && (c8Com.has(8) || c8Com.has(12)));
  const unnaturalDeathFlag = c8Links8and12 && ascLinks8and12 && c8Violent;

  // v7.9 BUG-11 Fix (Key to Learn L9 pp. 75-77):
  // Evaluate each identity of Ra/Ke independently & implement ALL 3 Conditions (a/b: 1&8 -> Maraka+Badhaka; c: 1 -> 2&7 or 8+Badhaka)
  const checkSuicideIdentity = (idp) => {
    const a = kc.analysis[idp];
    const inv = a.inv;
    const com = a.com;
    const end = a.end;
    const condAB = ((inv.includes(1) && (inv.includes(8) || com.includes(8)))
      || (inv.includes(8) && (inv.includes(1) || com.includes(1))))
      && (com.includes(2) || com.includes(7) || com.includes(8))
      && com.includes(lonSets.badhaka);
    const condC = inv.includes(1)
      && ((com.includes(2) && com.includes(7)) || (com.includes(8) && com.includes(lonSets.badhaka)));
    const essOk = end.includes(8) || end.includes(2) || end.includes(7) || end.includes(lonSets.badhaka);
    return (condAB || condC) && essOk;
  };
  const checkSuicideCusp = (p) => {
    const ids = kc.expandNode(p);
    // Per B1 L9 p. 76 (Fig 9): Node-as-Node takes precedence when checking Cusp SSL suicide promise
    return checkSuicideIdentity(ids[0]) || (ids.length > 1 && ids.slice(1).every(checkSuicideIdentity));
  };
  const suicidePromise = checkSuicideCusp(ascSSL) && checkSuicideCusp(c8SSL);
  const suicideAttemptFlag = kc.analysis[ascSSL].inv.includes(12) && kc.analysis[ascSSL].com.includes(8);

  const deathPlanets = Array.from(new Set([c8SSL, c8sslStl, chart.planets[c8SSL].sl]));
  const causeModes = deathPlanets.map((p) => ({
    planet: p,
    mode: CAUSE_OF_DEATH_BY_PLANET[p]?.mode || '',
  }));

  const c8StlHousesSet = new Set();
  kc.expandNode(c8sslStl).forEach((b) => housesOf(kc, b, 'star').forEach((h) => c8StlHousesSet.add(h)));
  const c8StlHouses = Array.from(c8StlHousesSet).sort((a, b) => a - b);
  const placeHints = (c8StlHouses.length ? c8StlHouses : [chart.planets[c8sslStl].bhava]).map((h) => ({
    house: h,
    place: PLACE_OF_DEATH_BY_HOUSE[h] || '',
  }));

  return {
    modality: lonSets.modality,
    badhaka: lonSets.badhaka,
    lifeHouses: lonSets.life,
    marakaHouses: lonSets.maraka,
    ascSSL,
    c3SSL,
    c8SSL,
    ascLife,
    c3Life,
    c8Life,
    ascDeath,
    c3Death,
    c8Death,
    tier,
    tierStatus,
    birthDasha: `${birthDasha.MD}-${birthDasha.AD}-${birthDasha.PD}`,
    jointCoRulerCount,
    birthMarakaCount,
    infantMortalityRisk,
    c8Violent,
    c8sslViolent,
    c8sslStlViolent,
    c8Links8and12,
    c8CommitsFatal,
    ascLinks8and12,
    unnaturalDeathFlag,
    suicidePromise,
    suicideAttemptFlag,
    causeModes,
    placeHints,
  };
}

export function evaluateDiseaseDiagnostics(chart, kc) {
  const ascSSL = chart.cusps[0].ssl;
  const c5SSL = chart.cusps[4].ssl;
  const c6SSL = chart.cusps[5].ssl;
  const c8SSL = chart.cusps[7].ssl;
  const c9SSL = chart.cusps[8].ssl;
  const c11SSL = chart.cusps[10].ssl;

  const sickEv = { primary: 6, supporting: [1, 8, 12], negation: [5, 9, 11], inauspicious: true };
  const ascSick = evalPlanetStrict(chart, kc, ascSSL, { ...sickEv, primary: 1, supporting: [6, 8, 12] }, { isPrimaryCuspSSL: true });
  const c6Sick = evalPlanetStrict(chart, kc, c6SSL, sickEv, { isPrimaryCuspSSL: true });

  const involvedPlanets = Array.from(new Set([
    ...kc.expandNode(ascSSL), ...kc.expandNode(chart.planets[ascSSL].stl), ...kc.expandNode(kc.analysis[ascSSL].effectiveSub),
    ...kc.expandNode(c6SSL), ...kc.expandNode(chart.planets[c6SSL].stl), ...kc.expandNode(kc.analysis[c6SSL].effectiveSub),
  ]));

  const activeModifiers = involvedPlanets.map((p) => ({
    planet: p,
    ...(DISEASE_MODIFIER_BY_PLANET[p] || { tag: 'GENERAL', label: p, detail: '' }),
  }));

  const h5Active = new Set([...kc.analysis[c5SSL].inv, ...kc.analysis[c5SSL].com]);
  const h11Active = new Set([...kc.analysis[c11SSL].inv, ...kc.analysis[c11SSL].com]);
  // Kalamsa Ch. 9 p. 215: Blood-cell disease when 5th or 11th cusp SSL links with 6/8 cusps
  const bloodDiseaseFlag = ((h5Active.has(6) || h5Active.has(8)) && (h11Active.has(6) || h11Active.has(8)))
    || (h5Active.has(6) && h5Active.has(8))
    || (h11Active.has(6) && h11Active.has(8));

  // v7.7 BUG-05 Fix (Kalamsa Ch. 9 p. 215; YTH Ch. 4 p. 197):
  // Require BOTH Asc SSL & (6th or 8th SSL) to have 6+8+12 AND actively commit to {6,8,12} WITHOUT 5/9/11 cure rescue!
  const c8Sick = evalPlanetStrict(chart, kc, c8SSL, { ...sickEv, primary: 8, supporting: [1, 6, 12] }, { isPrimaryCuspSSL: true });
  const hasStrictCancerCusp = (p) => {
    const a = kc.analysis[p];
    const all = new Set([...a.inv, ...a.com, ...a.end]);
    const has6812 = all.has(6) && all.has(8) && all.has(12);
    const comHits6812 = a.com.some((h) => h === 6 || h === 8 || h === 12);
    const comHasRescue = a.com.some((h) => h === 5 || h === 9 || h === 11);
    return has6812 && comHits6812 && !comHasRescue;
  };
  const ascAll = new Set([...kc.analysis[ascSSL].inv, ...kc.analysis[ascSSL].com, ...kc.analysis[ascSSL].end]);
  const ascHas6812 = hasStrictCancerCusp(ascSSL);
  const c6StrictCancer = c6Sick.pass && hasStrictCancerCusp(c6SSL);
  const c8StrictCancer = c8Sick.pass && hasStrictCancerCusp(c8SSL);
  const c6or8Has6812 = c6StrictCancer || c8StrictCancer;
  const activeChainSet = new Set([
    ...kc.expandNode(ascSSL),
    ...kc.expandNode(chart.planets[ascSSL].stl),
    ...(c6StrictCancer ? [...kc.expandNode(c6SSL), ...kc.expandNode(chart.planets[c6SSL].stl)] : []),
    ...(c8StrictCancer ? [...kc.expandNode(c8SSL), ...kc.expandNode(chart.planets[c8SSL].stl)] : []),
  ]);
  const hasActiveRaOrJu = activeChainSet.has('Ra') || activeChainSet.has('Ju');
  const cancerFlag = ascSick.pass && ascHas6812 && c6or8Has6812 && hasActiveRaOrJu;

  // Kalamsa Ch. 9 p. 206: Organ removal if Ascendant SSL is also linked with 3 or 9 along with 6, 8, and 12
  const organTransplantFlag = ascHas6812 && (ascAll.has(3) || ascAll.has(9));

  // Kalamsa Ch. 9 p. 208: Permanent defect if 6th or 12th cusp SSL links to {6,8,12} via Star lord and Asc (1) via Sub lord
  const c12SSL = chart.cusps[11].ssl;
  const hasPermanentDefectCusp = (p) => {
    const a = kc.analysis[p];
    const starHits6812 = a.inv.includes(6) || a.inv.includes(8) || a.inv.includes(12);
    return starHits6812 && a.com.includes(1);
  };
  const congenitalDefectFlag = hasPermanentDefectCusp(c6SSL) || hasPermanentDefectCusp(c12SSL);

  const hasMars = involvedPlanets.includes('Ma');
  const surgeryFlag = hasMars && (ascAll.has(8) || ascAll.has(12)) && (ascSick.pass || c6Sick.pass);
  const chronicFlag = involvedPlanets.includes('Sa') && (ascSick.pass || c6Sick.pass);
  const undiagnosedFlag = (involvedPlanets.includes('Ra') || involvedPlanets.includes('Ke')) && (ascSick.pass || c6Sick.pass);

  const ascSubRegions = kc.analysis[ascSSL].com;
  const bodyHouses = Array.from(new Set(ascSubRegions.length ? ascSubRegions : [...kc.analysis[c6SSL].inv, ...kc.analysis[c6SSL].com])).sort((a, b) => a - b);
  const vulnerableRegions = bodyHouses.slice(0, 6).map((h) => ({
    house: h,
    region: BODY_PART_BY_HOUSE[h] || '',
  }));

  return {
    ascSSL,
    c6SSL,
    c8SSL,
    c9SSL,
    c5SSL,
    c11SSL,
    ascSick,
    c6Sick,
    activeModifiers,
    bloodDiseaseFlag,
    cancerFlag,
    organTransplantFlag,
    congenitalDefectFlag,
    surgeryFlag,
    chronicFlag,
    undiagnosedFlag,
    vulnerableRegions,
  };
}

export function evaluateServiceMatters(chart, kc) {
  const fav10 = new Set(GOLDEN_RULE_6_OFFSETS.favourable.map((o) => relativeHouseFrom(10, o)));
  const linkMatch = (planet, starSet, subSet, negSet = new Set()) => {
    const a = kc.analysis[planet];
    const starHit = starSet.some((h) => a.inv.includes(h));
    const subHit = subSet.some((h) => a.com.includes(h));
    const pureNeg = !subHit && Array.from(negSet).some((h) => a.com.includes(h));
    return { planet, starHit, subHit, pureNeg, pass: starHit && subHit, endFav10: a.end.some((h) => fav10.has(h)) };
  };

  return SERVICE_MATTER_SPECS.map((spec) => {
    const cuspSSL = chart.cusps[spec.cusp - 1].ssl;
    if (spec.mode === 'transfer_a') {
      const c10 = linkMatch(chart.cusps[9].ssl, [10], [2, 3, 11, 12], new Set(spec.negation));
      const c11 = linkMatch(chart.cusps[10].ssl, [11], [2, 3, 12], new Set(spec.negation));
      const pass = c10.pass || c11.pass;
      const denied = c10.pureNeg && c11.pureNeg;
      const status = pass ? ((c10.pureNeg || c11.pureNeg) ? 'OBSTRUCTED' : 'DIRECT') : (denied ? 'DENIED' : 'FAIL');
      return { ...spec, cuspSSL, status, pass, denied, detail: { c10, c11 } };
    }
    if (spec.mode === 'transfer_b') {
      const c10 = linkMatch(chart.cusps[9].ssl, [6, 10], [3, 12], new Set(spec.negation));
      const c6 = linkMatch(chart.cusps[5].ssl, [6, 10], [3, 12], new Set(spec.negation));
      const pass = c10.pass || c6.pass;
      const denied = c10.pureNeg && c6.pureNeg;
      const status = pass ? 'DIRECT' : (denied ? 'DENIED' : 'FAIL');
      return { ...spec, cuspSSL, status, pass, denied, detail: { c10, c6 } };
    }
    if (spec.mode === 'transfer_c') {
      const c10 = linkMatch(chart.cusps[9].ssl, [6, 10], [3, 8, 12], new Set(spec.negation));
      const c6 = linkMatch(chart.cusps[5].ssl, [6, 10], [3, 8, 12], new Set(spec.negation));
      const pass = c10.pass || c6.pass;
      const denied = c10.pureNeg && c6.pureNeg;
      const status = pass ? 'DIRECT' : (denied ? 'DENIED' : 'FAIL');
      return { ...spec, cuspSSL, status, pass, denied, detail: { c10, c6 } };
    }
    if (spec.mode === 'suspension') {
      // Kalamsa p. 252: Asc (1→8,9), 10th (10→9), and 11th (8→9) SSLs + SSL-of-SSL not favourable to 10th
      const c1 = linkMatch(chart.cusps[0].ssl, [1], [8, 9]);
      const c10 = linkMatch(chart.cusps[9].ssl, [10], [9]);
      const c11 = linkMatch(chart.cusps[10].ssl, [8], [9]);
      const allThree = c1.pass && c10.pass && c11.pass;
      const sslUnfav10 = !c1.endFav10 && !c10.endFav10 && !c11.endFav10;
      const pass = allThree;
      const status = allThree ? (sslUnfav10 ? 'DIRECT' : 'OBSTRUCTED') : 'FAIL';
      return { ...spec, cuspSSL, status, pass, denied: false, detail: { c1, c10, c11, sslUnfav10 } };
    }
    if (spec.mode === 'job_change') {
      // Kalamsa pp. 253-254: Leave (1,5,9) & Join (2,6,10) without putting 5/9 in negation
      const c6 = kc.analysis[chart.cusps[5].ssl];
      const c10 = kc.analysis[chart.cusps[9].ssl];
      const hasLeave = [1, 5, 9].some((h) => c6.inv.includes(h) || c6.com.includes(h) || c10.inv.includes(h) || c10.com.includes(h));
      const hasJoin = [2, 6, 10].some((h) => c6.inv.includes(h) || c6.com.includes(h) || c10.inv.includes(h) || c10.com.includes(h));
      const beneficial = ((c6.inv.includes(6) || c6.inv.includes(10)) && (c6.com.includes(2) || c6.com.includes(11)))
        || ((c10.inv.includes(6) || c10.inv.includes(10)) && (c10.com.includes(2) || c10.com.includes(11)));
      const pass = hasLeave && hasJoin;
      const status = pass ? (beneficial ? 'DIRECT' : 'INDIRECT') : 'FAIL';
      return { ...spec, cuspSSL, status, pass, denied: false, detail: { hasLeave, hasJoin, beneficial } };
    }
    const res = evalPlanetStrict(chart, kc, cuspSSL, spec, { isPrimaryCuspSSL: true });
    return {
      ...spec,
      cuspSSL,
      status: res.status,
      pass: res.pass,
      denied: res.denied,
    };
  });
}

export function evaluateRaidRuleD15(chart, kc) {
  const ascSSL = chart.cusps[0].ssl;
  const c12SSL = chart.cusps[11].ssl;
  const c10SSL = chart.cusps[9].ssl;
  const fav12 = new Set([12, 2, 4, 8, 10]);

  const checkRaidCusp = (p) => {
    const a = kc.analysis[p];
    const star12 = a.inv.includes(12);
    const sub8 = a.com.includes(8);
    const star1 = a.inv.includes(1);
    const sub12 = a.com.includes(12);
    const row1 = star12 && sub8;
    const row2 = star1 && sub12;
    const endFav12 = a.end.some((h) => fav12.has(h));
    return {
      planet: p,
      star12,
      sub8,
      star1,
      sub12,
      row1,
      row2,
      endFav12,
      hit: row1 || row2,
      inv: a.inv,
      com: a.com,
    };
  };

  const ascCheck = checkRaidCusp(ascSSL);
  const c12Check = checkRaidCusp(c12SSL);
  const c10Star12 = kc.analysis[c10SSL].inv.includes(12);

  const raidEv = { primary: 12, supporting: [8, 10], negation: [5, 11], inauspicious: true };
  const c12Strict = evalPlanetStrict(chart, kc, c12SSL, raidEv, { isPrimaryCuspSSL: true });

  // YTH Ch. 4 p. 143: Both Ascendant & 12th cusp SSLs must match (12→8 or 1→12) AND have SSL in favourable cusps to 12th, plus 10th Star→12
  const highRisk = ascCheck.hit && c12Check.hit && ascCheck.endFav12 && c12Check.endFav12 && c10Star12;
  const moderateRisk = (ascCheck.hit && ascCheck.endFav12) || (c12Check.hit && c12Check.endFav12) || (c12Strict.pass && c10Star12);

  return {
    ascCheck,
    c12Check,
    c10SSL,
    c10Star12,
    c12StrictStatus: c12Strict.status,
    verdict: highRisk ? 'HIGH_RISK' : moderateRisk ? 'MODERATE' : 'CLEAR',
    label: highRisk
      ? 'HIGH RAID / GOVT SCRUTINY RISK (Asc & 12th 12→8 or 1→12, SSL fav 12 + 10th star→12)'
      : moderateRisk
        ? 'MODERATE SCRUTINY INDICATOR'
        : 'CLEAR (No strict YTH Ch.4 Raid signature)',
  };
}
