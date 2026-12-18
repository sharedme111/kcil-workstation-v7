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

  const c8All = new Set([...kc.analysis[c8SSL].inv, ...kc.analysis[c8SSL].com, ...kc.analysis[c8SSL].end]);
  const ascAll = new Set([...kc.analysis[ascSSL].inv, ...kc.analysis[ascSSL].com, ...kc.analysis[ascSSL].end]);
  const c8Links8and12 = c8All.has(8) && c8All.has(12);
  const ascLinks8and12 = ascAll.has(8) && ascAll.has(12);
  // v7.7 Fix (Kalamsa Ch. 14 p. 354 Ayrton Senna): Include 8th Cusp violent sign (e.g. Leo) alongside 8th SSL & 8th SSL Star Lord!
  const c8CuspViolent = Boolean(SIGNS[chart.cusps[7].signIdx]?.violent);
  const c8sslViolent = Boolean(SIGNS[chart.planets[c8SSL].signIdx]?.violent);
  const c8sslStl = chart.planets[c8SSL].stl;
  const c8sslStlViolent = kc.expandNode(c8sslStl).some((p) => Boolean(SIGNS[chart.planets[p].signIdx]?.violent));
  const c8Violent = c8CuspViolent || c8sslViolent || c8sslStlViolent;
  const unnaturalDeathFlag = c8Links8and12 && ascLinks8and12 && c8Violent;

  const checkSuicideCusp = (p) => {
    const a = kc.analysis[p];
    const has1and8 = (a.inv.includes(1) && (a.inv.includes(8) || a.com.includes(8)))
      || (a.inv.includes(8) && (a.inv.includes(1) || a.com.includes(1)));
    const hasMarakaBadhaka = (a.com.includes(2) || a.com.includes(7) || a.com.includes(8)) && a.com.includes(lonSets.badhaka);
    const essOk = a.end.includes(8) || a.end.includes(2) || a.end.includes(7) || a.end.includes(lonSets.badhaka);
    return has1and8 && hasMarakaBadhaka && essOk;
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
  const bloodDiseaseFlag = (h5Active.has(6) && h5Active.has(8)) || (h11Active.has(6) && h11Active.has(8));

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
  const c6or8Has6812 = (c6Sick.pass && hasStrictCancerCusp(c6SSL)) || (c8Sick.pass && hasStrictCancerCusp(c8SSL));
  const activeChain = [ascSSL, chart.planets[ascSSL].stl, c6SSL, c8SSL];
  const hasActiveRaOrJu = activeChain.includes('Ra') || activeChain.includes('Ju');
  const cancerFlag = ascSick.pass && ascHas6812 && c6or8Has6812 && hasActiveRaOrJu;

  const c9Inv = new Set(kc.analysis[c9SSL].inv);
  const organTransplantFlag = (ascSick.pass || c6Sick.pass) && (c9Inv.has(6) || c9Inv.has(8) || c9Inv.has(12));

  const ascEnd = new Set(kc.analysis[ascSSL].end);
  const congenitalDefectFlag = kc.analysis[ascSSL].inv.includes(12)
    && (ascEnd.has(6) || ascEnd.has(8) || ascEnd.has(12))
    && !ascEnd.has(5) && !ascEnd.has(11);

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
  return SERVICE_MATTER_SPECS.map((spec) => {
    const cuspSSL = chart.cusps[spec.cusp - 1].ssl;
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

  const highRisk = (ascCheck.hit || c12Check.hit) && c10Star12;
  const moderateRisk = ascCheck.hit || c12Check.hit || (c12Strict.pass && c10Star12);

  return {
    ascCheck,
    c12Check,
    c10SSL,
    c10Star12,
    c12StrictStatus: c12Strict.status,
    verdict: highRisk ? 'HIGH_RISK' : moderateRisk ? 'MODERATE' : 'CLEAR',
    label: highRisk
      ? 'HIGH RAID / GOVT SCRUTINY RISK (Asc/12th 12→8 or 1→12 + 10th star→12)'
      : moderateRisk
        ? 'MODERATE SCRUTINY INDICATOR'
        : 'CLEAR (No strict YTH Ch.4 Raid signature)',
  };
}
