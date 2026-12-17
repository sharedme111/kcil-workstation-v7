import { DASHA_SEQ, DASHA_YRS, DEFAULT_DASHA_YEAR_DAYS, getMsPerYear, norm360 } from '../ephemeris/constants.js';
import { evalPlanetStrict } from './promise.js';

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

export function enumerateAntaraWindows(birthUtcMs, moonDeg, startDate, endDate, yearDays = DEFAULT_DASHA_YEAR_DAYS) {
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
                startStr: new Date(Math.max(pdCursor, sMs)).toISOString().slice(0, 10),
                endStr: new Date(Math.min(pdEnd, eMs)).toISOString().slice(0, 10),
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

/**
 * Rule 10 Sequential Dasha Screening + D8 Lesson 12 Node Alignment + D9 Same-Planet Repetition + Markesh Support
 */
export function enumerateQualifyingWindows(chart, kc, ev, startDate, endDate, yearDays = DEFAULT_DASHA_YEAR_DAYS, limit = 40) {
  const all = enumerateAntaraWindows(chart.utcMs, chart.planets.Mo.deg, startDate, endDate, yearDays);
  const out = [];
  for (const w of all) {
    const tripleSelf = w.md === w.ad && w.ad === w.pd && (w.md === 'Ra' || w.md === 'Ke');
    const repMDAD = w.md === w.ad;
    const repADPD = w.ad === w.pd;

    // D8 (P2): Lesson 12 Cases 2-4 — Node sub-period in a represented parent planet's period aligns with that parent
    const adAlignRep = (!tripleSelf && (w.ad === 'Ra' || w.ad === 'Ke') && kc.nodeReps(w.ad).includes(w.md)) ? w.md : null;
    const pdAlignRep = (!tripleSelf && (w.pd === 'Ra' || w.pd === 'Ke') && kc.nodeReps(w.pd).includes(w.ad))
      ? w.ad
      : (!tripleSelf && (w.pd === 'Ra' || w.pd === 'Ke') && kc.nodeReps(w.pd).includes(w.md))
        ? w.md
        : null;

    const mE = evalPlanetStrict(chart, kc, w.md, ev, { isTripleNodeSelf: tripleSelf, markeshAll3: ev.isDeath, requireAllRelevant: repMDAD, strictDashaEssential: true });
    const aE = evalPlanetStrict(chart, kc, w.ad, ev, { isTripleNodeSelf: tripleSelf, alignWithRep: adAlignRep, requireAllRelevant: repMDAD || repADPD, strictDashaEssential: true });
    const pE = evalPlanetStrict(chart, kc, w.pd, ev, { isTripleNodeSelf: tripleSelf, alignWithRep: pdAlignRep, requireAllRelevant: repADPD, strictDashaEssential: true });

    const seqPass = ev.freq === 'rare'
      ? (mE.pass && aE.pass && pE.pass)
      : ev.freq === 'moderate'
        ? (!mE.denied && aE.pass && pE.pass)
        : (!mE.denied && !aE.denied && pE.pass);
    if (seqPass) {
      out.push({
        ...w,
        mStatus: mE.status,
        aStatus: aE.status,
        pStatus: pE.status,
        adAligned: adAlignRep,
        pdAligned: pdAlignRep,
      });
    }
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * Markesh 4-Criteria Diagnostic (Kalamsa Ch. 13 / Your True Horoscope Ch. 5)
 */
export function evaluateMarkeshCriteria(chart, kc, planet, deathEvent) {
  const res = evalPlanetStrict(chart, kc, planet, deathEvent, { markeshAll3: true });
  const a = kc.analysis[planet];
  const allH = new Set([...a.inv, ...a.com, ...a.end]);
  const hasMaraka = [2, 7, 12, 8, chart.badhakaHouse].some((h) => allH.has(h));
  const lacksRescue = !a.com.includes(5) && !a.com.includes(11);
  const allIdentitiesPass = res.pass;
  const violentSign = ['Ari', 'Tau', 'Leo', 'Sco', 'Sag', 'Cap'].includes(
    ['Ari', 'Tau', 'Gem', 'Can', 'Leo', 'Vir', 'Lib', 'Sco', 'Sag', 'Cap', 'Aqu', 'Pis'][chart.planets[planet].signIdx]
  );
  return {
    planet,
    hasMaraka,
    lacksRescue,
    allIdentitiesPass,
    violentSign,
    qualified: res.pass && hasMaraka,
    status: res.status,
  };
}
