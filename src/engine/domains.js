import { DEFAULT_DASHA_YEAR_DAYS, PLANET_ORDER, SIGNS, getLongevityHouseSets } from '../ephemeris/constants.js';
import {
  BODY_PART_BY_HOUSE, CAUSE_OF_DEATH_BY_PLANET, DISEASE_MODIFIER_BY_PLANET,
  GOLDEN_RULE_6_OFFSETS, PLACE_OF_DEATH_BY_HOUSE, SERVICE_MATTER_SPECS,
} from '../data/domainTables.js';
import { housesOf } from './interlinks.js';
import { evalPlanetStrict } from './promise.js';
import { computeDashaAt } from './dasha.js';

// Helper: relative house number from cusp X (1-based: rel=1 is X itself, rel=4 is 4th from X)
export function relativeHouseFrom(baseCusp, relOffset) {
  return ((baseCusp - 1 + relOffset - 1) % 12) + 1;
}

// Helper: distance from baseCusp to targetHouse (1..12)
export function houseDistance(baseCusp, targetHouse) {
  return ((targetHouse - baseCusp + 12) % 12) + 1;
}

// =========================================================================
// 1. GOLDEN RULE 6 DYNAMIC 12×12 CUSP-TO-CUSP MATRIX (Key to Learn L8)
// Relative to any involved cusp X:
//   Favourable   = 1, 3, 5, 9, 11 from X
//   Neutral      = 2, 6, 10 from X
//   Unfavourable = 4, 7, 8, 12 from X
// =========================================================================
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
    if (comFav.length > 0 && comAdv.length === 0 && endFav.length > 0) verdict = 'DIRECT';
    else if (comFav.length > 0 && endFav.length > 0) verdict = 'OBSTRUCTED';
    else if (comFav.length === 0 && comAdv.length > 0) verdict = 'DENIED';
    else if (comFav.length > 0) verdict = 'INDIRECT';
    else if (comNeu.length > 0) verdict = 'NEUTRAL';
    else verdict = 'FAIL';

    // 12-cell row showing whether ssl commits/ends to target house h and its Rule 6 polarity relative to X
    const allLinked = new Set([...inv, ...com, ...end]);
    const cells = Array.from({ length: 12 }, (_, idx) => {
      const h = idx + 1;
      const dist = houseDistance(x, h);
      const polarity = GOLDEN_RULE_6_OFFSETS.favourable.includes(dist)
        ? 'FAV'
        : GOLDEN_RULE_6_OFFSETS.neutral.includes(dist)
          ? 'NEU'
          : 'ADV';
      const activeInCom = com.includes(h);
      const activeInInv = inv.includes(h);
      const activeInEnd = end.includes(h);
      return {
        targetHouse: h,
        dist,
        polarity,
        active: allLinked.has(h),
        activeInInv,
        activeInCom,
        activeInEnd,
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

// =========================================================================
// 2. 3-TIER LONGEVITY CLASSIFIER, INFANT MORTALITY & CAUSE/PLACE OF DEATH
//    (Kalamsa Ch. 3 & 6; Your True Horoscope Ch. 6; Key to Learn App. A)
// =========================================================================
export function evaluateLongevityAndDeath(chart, kc, dashaYearDays = DEFAULT_DASHA_YEAR_DAYS) {
  const ascSignIdx = chart.cusps[0].signIdx;
  const lonSets = getLongevityHouseSets(ascSignIdx); // { modality, badhaka, life, maraka }
  const ascSSL = chart.cusps[0].ssl;
  const c8SSL = chart.cusps[7].ssl;

  const lifeEv = {
    primary: 1,
    supporting: lonSets.life.filter((h) => h !== 1),
    negation: [...lonSets.maraka, 12],
  };
  const deathEv = {
    primary: 8,
    supporting: [...lonSets.maraka, 12],
    negation: lonSets.life.filter((h) => h !== 8),
    usesBadhaka: false,
    isDeath: true,
    inauspicious: true,
  };

  const ascLife = evalPlanetStrict(chart, kc, ascSSL, lifeEv);
  const c8Life = evalPlanetStrict(chart, kc, c8SSL, { ...lifeEv, primary: 8, supporting: lonSets.life.filter((h) => h !== 8) });
  const ascDeath = evalPlanetStrict(chart, kc, ascSSL, { ...deathEv, primary: 1 });
  const c8Death = evalPlanetStrict(chart, kc, c8SSL, deathEv);

  // 3-Tier Classification (Kalamsa Ch. 6):
  // - Long (70+ yrs): Both Asc-SSL and 8th-SSL favour life-giving houses and neither is denied/strong death
  // - Short (<36 yrs): Both Asc-SSL and 8th-SSL link strongly to Maraka/Badhaka/12 without life support
  // - Medium (36-70 yrs): Mixed / partial support
  let tier = 'MEDIUM (36–70 yrs)';
  let tierStatus = 'OBSTRUCTED';
  if (ascLife.pass && c8Life.pass && !ascDeath.pass) {
    tier = 'LONG (70+ yrs)';
    tierStatus = 'DIRECT';
  } else if ((ascLife.denied || ascDeath.pass) && (c8Life.denied || c8Death.pass)) {
    tier = 'SHORT (<36 yrs)';
    tierStatus = 'DENIED';
  } else if (ascLife.pass && !c8Death.pass) {
    tier = 'LONG-MEDIUM (60–75+ yrs)';
    tierStatus = 'INDIRECT';
  }

  // Infant Mortality Rule (Kalamsa Ch. 6 / YTH Ch. 6):
  // Born in MD / AD / PD of joint co-rulers of Asc & 8th cusp strongly linked to Maraka/Badhaka/12
  const birthDasha = computeDashaAt(chart.utcMs, chart.planets.Mo.deg, chart.utcMs, dashaYearDays);
  const ascCoRulers = new Set([chart.cusps[0].rl, chart.cusps[0].stl, chart.cusps[0].sl, chart.cusps[0].ssl]);
  const c8CoRulers = new Set([chart.cusps[7].rl, chart.cusps[7].stl, chart.cusps[7].sl, chart.cusps[7].ssl]);
  const birthLords = [birthDasha.MD, birthDasha.AD, birthDasha.PD];
  const jointCoRulerCount = birthLords.filter((l) => ascCoRulers.has(l) || c8CoRulers.has(l)).length;
  const birthMarakaCount = birthLords.filter((l) => evalPlanetStrict(chart, kc, l, deathEv).pass).length;
  const infantMortalityRisk = tier.startsWith('SHORT') && jointCoRulerCount >= 2 && birthMarakaCount >= 2;

  // Unnatural / Violent Death Check (Kalamsa Ch. 6)
  const c8Violent = Boolean(SIGNS[chart.cusps[7].signIdx]?.violent);
  const c8sslViolent = Boolean(SIGNS[chart.planets[c8SSL].signIdx]?.violent);
  const unnaturalDeathFlag = c8Violent && c8sslViolent && c8Death.pass;

  // Cause & Place of Death Lookup (Kalamsa Ch. 3 & 6)
  const deathPlanets = Array.from(new Set([c8SSL, chart.planets[c8SSL].stl, chart.planets[c8SSL].sl]));
  const causeModes = deathPlanets.map((p) => ({
    planet: p,
    mode: CAUSE_OF_DEATH_BY_PLANET[p]?.mode || '',
  }));

  const c8SubHouses = Array.from(housesOf(kc, c8SSL, 'sub')).sort((a, b) => a - b);
  const placeHints = (c8SubHouses.length ? c8SubHouses : [chart.planets[c8SSL].bhava]).map((h) => ({
    house: h,
    place: PLACE_OF_DEATH_BY_HOUSE[h] || '',
  }));

  return {
    modality: lonSets.modality,
    badhaka: lonSets.badhaka,
    lifeHouses: lonSets.life,
    marakaHouses: lonSets.maraka,
    ascSSL,
    c8SSL,
    ascLife,
    c8Life,
    ascDeath,
    c8Death,
    tier,
    tierStatus,
    birthDasha: `${birthDasha.MD}-${birthDasha.AD}-${birthDasha.PD}`,
    jointCoRulerCount,
    birthMarakaCount,
    infantMortalityRisk,
    c8Violent,
    c8sslViolent,
    unnaturalDeathFlag,
    causeModes,
    placeHints,
  };
}

// =========================================================================
// 3. MEDICAL & DISEASE MODIFIERS (Kalamsa Ch. 9)
//    Saturn=Chronic, Mars=Acute/Surgery, Mercury=Complicated, Ra/Ke=Undiagnosed
//    Blood Disease: 5th/11th SSL -> 6 & 8
//    Cancer Risk: Asc-SSL -> 6 + 8 + 12 simultaneously with Ra/Ju involvement
// =========================================================================
export function evaluateDiseaseDiagnostics(chart, kc) {
  const ascSSL = chart.cusps[0].ssl;
  const c6SSL = chart.cusps[5].ssl;
  const c5SSL = chart.cusps[4].ssl;
  const c11SSL = chart.cusps[10].ssl;

  const sickEv = { primary: 6, supporting: [1, 8, 12], negation: [5, 9, 11], inauspicious: true };
  const ascSick = evalPlanetStrict(chart, kc, ascSSL, { ...sickEv, primary: 1, supporting: [6, 8, 12] });
  const c6Sick = evalPlanetStrict(chart, kc, c6SSL, sickEv);

  // Collect planets driving the 1st and 6th cusps' interlink chains
  const involvedPlanets = Array.from(new Set([
    ascSSL, chart.planets[ascSSL].stl, chart.planets[ascSSL].sl,
    c6SSL, chart.planets[c6SSL].stl, chart.planets[c6SSL].sl,
  ]));

  const activeModifiers = involvedPlanets.map((p) => ({
    planet: p,
    ...(DISEASE_MODIFIER_BY_PLANET[p] || { tag: 'GENERAL', label: p, detail: '' }),
  }));

  // Fix #9 — Tighter Kalamsa Ch. 9 Clinical Signatures (eliminates false-positive alerts on healthy Ascendants):
  // (a) Blood Disease: 5th or 11th SSL links actively in Inv/Com to BOTH 6 and 8 (not passive end alone)
  const h5Active = new Set([...kc.analysis[c5SSL].inv, ...kc.analysis[c5SSL].com]);
  const h11Active = new Set([...kc.analysis[c11SSL].inv, ...kc.analysis[c11SSL].com]);
  const bloodDiseaseFlag = (h5Active.has(6) && h5Active.has(8)) || (h11Active.has(6) && h11Active.has(8));

  // (b) Cancer Signature: Asc-SSL actively passes disease (ascSick.pass) AND links simultaneously to 6 + 8 + 12
  //     WITH Ra or Ju active in [ascSSL, stl, sl, ssl] (excluding passive sign lord rl!)
  const ascAll = new Set([...kc.analysis[ascSSL].inv, ...kc.analysis[ascSSL].com, ...kc.analysis[ascSSL].end]);
  const ascHas6812 = ascAll.has(6) && ascAll.has(8) && ascAll.has(12);
  const ascActiveChain = [ascSSL, chart.planets[ascSSL].stl, chart.planets[ascSSL].sl, chart.planets[ascSSL].ssl];
  const hasActiveRaOrJu = ascActiveChain.includes('Ra') || ascActiveChain.includes('Ju');
  const cancerFlag = ascSick.pass && ascHas6812 && hasActiveRaOrJu;

  // (c) Surgery / Acute Trauma Signature: Mars in 1st/6th chain + 8 & 12 linkage
  const hasMars = involvedPlanets.includes('Ma');
  const surgeryFlag = hasMars && (ascAll.has(8) || ascAll.has(12)) && (ascSick.pass || c6Sick.pass);

  // (d) Chronic / Undiagnosed flags
  const chronicFlag = involvedPlanets.includes('Sa') && (ascSick.pass || c6Sick.pass);
  const undiagnosedFlag = (involvedPlanets.includes('Ra') || involvedPlanets.includes('Ke')) && (ascSick.pass || c6Sick.pass);

  // Vulnerable Body Regions from 6th SSL & Asc SSL involved houses
  const bodyHouses = Array.from(new Set([...kc.analysis[c6SSL].inv, ...kc.analysis[c6SSL].com])).sort((a, b) => a - b);
  const vulnerableRegions = bodyHouses.slice(0, 5).map((h) => ({
    house: h,
    region: BODY_PART_BY_HOUSE[h] || '',
  }));

  return {
    ascSSL,
    c6SSL,
    c5SSL,
    c11SSL,
    ascSick,
    c6Sick,
    activeModifiers,
    bloodDiseaseFlag,
    cancerFlag,
    surgeryFlag,
    chronicFlag,
    undiagnosedFlag,
    vulnerableRegions,
  };
}

// =========================================================================
// 4. SERVICE-MATTER TABLES (Kalamsa Ch. 11 — 9 Scenarios)
// =========================================================================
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

// =========================================================================
// 5. D15 FIX — RAID SUSCEPTIBILITY RULE (Your True Horoscope Ch. 4)
//    Book rule: Asc-SSL & 12th-SSL (star -> 12, sub -> 8)
//    + 10th-SSL (star -> 12) for Government Agency involvement
//    (Fixes prior bug that erroneously tested the 7th cusp!)
// =========================================================================
export function evaluateRaidRuleD15(chart, kc) {
  const ascSSL = chart.cusps[0].ssl;
  const c12SSL = chart.cusps[11].ssl;
  const c10SSL = chart.cusps[9].ssl;

  const checkStar12Sub8 = (p) => {
    const a = kc.analysis[p];
    const star12 = a.inv.includes(12);
    const sub8 = a.com.includes(8);
    return { planet: p, star12, sub8, hit: star12 && sub8, inv: a.inv, com: a.com };
  };

  const ascCheck = checkStar12Sub8(ascSSL);
  const c12Check = checkStar12Sub8(c12SSL);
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
    verdict: highRisk ? 'DENIED' : moderateRisk ? 'OBSTRUCTED' : 'PASS',
    label: highRisk
      ? 'HIGH RAID / GOVT SCRUTINY RISK (Asc/12th star→12, sub→8 + 10th star→12)'
      : moderateRisk
        ? 'MODERATE SCRUTINY INDICATOR'
        : 'CLEAR (No strict YTH Ch.4 Raid signature)',
  };
}
