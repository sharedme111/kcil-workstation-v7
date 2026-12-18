import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, BookOpen, ChevronDown, ChevronUp, Compass, Copy, FolderOpen,
  Heart, HelpCircle, Info, Layers, Moon, Plus, Printer, RotateCcw, Save, Shield,
  Sliders, Sparkles, Sun, Target,
} from 'lucide-react';
import {
  BOOK_REFERENCE_CHARTS, CITY_PRESETS, DEFAULT_DASHA_YEAR_DAYS,
  STORAGE_KEY_CHARTS, STORAGE_KEY_THEME, TIMEZONE_PRESETS, toSignDMS,
} from './ephemeris/constants.js';
import { castChart } from './ephemeris/cusps.js';
import { formatDateInTimezone, initSwissEph, isSwissEphReady, shiftDateTime } from './ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from './data/appendixB.js';
import { analyzeKhullarChart } from './engine/interlinks.js';
import { evaluateNatalPromise } from './engine/promise.js';
import { computeDashaAt, enumerateQualifyingWindows } from './engine/dasha.js';
import { castProgressedChart, evaluateProgressedLock, evaluateStage2ErasInRange } from './engine/progression.js';
import { sweepDailyLagna, sweepStage5And6 } from './engine/transit.js';
import { evaluateBtrGates, runMultiEventCalibrationSweep } from './engine/btr.js';
import {
  countManualOverrides, createBlankBirthProfile, hasUnsavedChanges,
  isValidDateStr, isValidTimeStr, normalizeDateInput, normalizeTimeInput, upsertSavedChart,
} from './engine/uxHelpers.js';
import {
  GlossaryModal, ManualOverrideDrawer, SavedChartsDrawer, getThemeTokens,
} from './components/ui.jsx';
import OverviewTab from './components/OverviewTab.jsx';
import TimingTab from './components/TimingTab.jsx';
import NatalDomainsTab from './components/NatalDomainsTab.jsx';
import ProgressionTransitTab from './components/ProgressionTransitTab.jsx';
import BtrTab from './components/BtrTab.jsx';
import MatchHoraryTab from './components/MatchHoraryTab.jsx';

const STORAGE_KEY_PREFS = 'khullar_kcil_prefs_v74';

function loadSavedPrefs() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_PREFS) || '{}') || {};
  } catch {
    return {};
  }
}

export default function App() {
  const initialPrefs = useMemo(() => loadSavedPrefs(), []);

  const [darkMode, setDarkMode] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEY_THEME) === 'dark'; } catch { return false; }
  });
  // v7.9.1 V-03 Fix: Sync Tailwind darkMode: 'class' on <html> so all dark:* utilities render properly
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_THEME, darkMode ? 'dark' : 'light');
      document.documentElement.classList.toggle('dark', darkMode);
    } catch { /* noop */ }
  }, [darkMode]);

  const [swissLoaded, setSwissLoaded] = useState(() => isSwissEphReady());
  useEffect(() => {
    let active = true;
    initSwissEph().then((swe) => {
      if (active && swe) setSwissLoaded(true);
    });
    return () => { active = false; };
  }, []);

  const [birth, setBirth] = useState(BOOK_REFERENCE_CHARTS[0].data);
  const [originalDob, setOriginalDob] = useState(BOOK_REFERENCE_CHARTS[0].data.dob);
  const [originalTob, setOriginalTob] = useState(BOOK_REFERENCE_CHARTS[0].data.tob);
  const [judgmentLoc, setJudgmentLoc] = useState(() => initialPrefs.judgmentLoc || {
    place: CITY_PRESETS[1].name, lat: CITY_PRESETS[1].lat, lon: CITY_PRESETS[1].lon, tzName: CITY_PRESETS[1].tzName, tzOverride: '',
  });
  const [practitionerMode, setPractitionerMode] = useState(false);
  const [ayanMode, setAyanMode] = useState(() => initialPrefs.ayanMode || 'hourly');
  const [dashaYearDays, setDashaYearDays] = useState(() => initialPrefs.dashaYearDays || DEFAULT_DASHA_YEAR_DAYS);
  const [rotateHouse, setRotateHouse] = useState(1);
  const [manualOverrides, setManualOverrides] = useState(null);
  const [showManualDrawer, setShowManualDrawer] = useState(false);
  const [manualDraft, setManualDraft] = useState({ cusps: {}, planets: {} });

  const [activeWorkspace, setActiveWorkspace] = useState('overview');
  const [timingSub, setTimingSub] = useState('finder');
  const [natalSub, setNatalSub] = useState('chart');
  const [progSub, setProgSub] = useState('progressed');
  const [btrSub, setBtrSub] = useState('gates');
  const [mthSub, setMthSub] = useState('match');

  const [editBirthOpen, setEditBirthOpen] = useState(false);
  const [guideMode, setGuideMode] = useState(() => (initialPrefs.guideMode !== undefined ? Boolean(initialPrefs.guideMode) : true));
  const [showGlossary, setShowGlossary] = useState(false);
  const [glossarySearch, setGlossarySearch] = useState('');
  const openLearn = useCallback((term = '') => { setGlossarySearch(term); setShowGlossary(true); }, []);
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);
  const [savedCharts, setSavedCharts] = useState(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY_CHARTS) || '[]'); } catch { return []; }
  });
  const [toast, setToast] = useState(null);
  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }, []);

  // Persist user preferences cleanly so reloads keep judgment city, guide mode, ayanamsa & dasha year
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PREFS, JSON.stringify({
        judgmentLoc, guideMode, ayanMode, dashaYearDays,
      }));
    } catch { /* noop */ }
  }, [judgmentLoc, guideMode, ayanMode, dashaYearDays]);

  const [smartQuery, setSmartQuery] = useState('');
  const [selectedEventId, setSelectedEventId] = useState('h7_marriage');
  const selectedEvent = useMemo(
    () => APPENDIX_B_EVENTS.find((e) => e.id === selectedEventId) || APPENDIX_B_EVENTS[0],
    [selectedEventId]
  );
  const [chartStyle, setChartStyle] = useState('north');
  const [expandedNodes, setExpandedNodes] = useState({});

  const todayStr = useMemo(
    () => formatDateInTimezone(new Date(), judgmentLoc.tzName, judgmentLoc.tzOverride).dob,
    [judgmentLoc]
  );
  const [targetDate, setTargetDate] = useState(todayStr);
  const [targetTime, setTargetTime] = useState('12:00:00');
  const [finderStart, setFinderStart] = useState('2025-01-01');
  const [finderEnd, setFinderEnd] = useState('2028-12-31');
  const [finderSelectedWinId, setFinderSelectedWinId] = useState(null);
  const [finderDayRows, setFinderDayRows] = useState([]);
  const [finderSelectedDay, setFinderSelectedDay] = useState(null);
  const [finderLagnaRows, setFinderLagnaRows] = useState([]);
  const [finderScanMeta, setFinderScanMeta] = useState(null);
  const [isScanningTiming, setIsScanningTiming] = useState(false);
  const [isSweepingBtr, setIsSweepingBtr] = useState(false);
  const [blindEventIds, setBlindEventIds] = useState(['h7_marriage', 'h10_promotion', 'h9_foreign_travel', 'h7_divorce']);

  const [rpNow, setRpNow] = useState(() => new Date());
  const [calibRows, setCalibRows] = useState([]);
  const [newEvLabel, setNewEvLabel] = useState('');
  const [newEvDate, setNewEvDate] = useState('2024-01-01');
  const [newEvId, setNewEvId] = useState('h7_marriage');

  const [partnerBirth, setPartnerBirth] = useState(BOOK_REFERENCE_CHARTS[1].data);
  const [horaryNum, setHoraryNum] = useState(108);
  const [horaryMode, setHoraryMode] = useState('number');

  // Product Engineering Fix #1: Never display stale Stage 5-6 results after chart, event, or date-range changes!
  useEffect(() => {
    setFinderDayRows([]);
    setFinderSelectedDay(null);
    setFinderLagnaRows([]);
    setFinderScanMeta(null);
    setFinderSelectedWinId(null);
  }, [birth.dob, birth.tob, birth.lat, birth.lon, birth.tzName, birth.tzOverride, selectedEventId, finderStart, finderEnd, ayanMode, dashaYearDays, rotateHouse]);

  // Clear stale BTR calibration table when switching charts
  useEffect(() => {
    setCalibRows([]);
  }, [birth.dob, birth.lat, birth.lon, birth.tzName, birth.tzOverride, birth.gender]);

  const loadBirthProfile = useCallback((profileData, label) => {
    setBirth(profileData);
    setOriginalDob(profileData.dob);
    setOriginalTob(profileData.tob);
    setRotateHouse(1);
    if (label) notify(`Loaded ${label}`);
  }, [notify]);

  const handleNewChart = useCallback(() => {
    const fresh = createBlankBirthProfile(CITY_PRESETS[1]);
    setBirth(fresh);
    setOriginalDob(fresh.dob);
    setOriginalTob(fresh.tob);
    setRotateHouse(1);
    setEditBirthOpen(true);
    notify('Created new blank chart (0 stored events). Enter birth details below.');
  }, [notify]);

  const birthDobValid = useMemo(() => isValidDateStr(birth.dob), [birth.dob]);
  const birthTobValid = useMemo(() => isValidTimeStr(birth.tob), [birth.tob]);
  const safeBirthForCast = useMemo(
    () => ({
      ...birth,
      dob: birthDobValid ? birth.dob : normalizeDateInput(birth.dob, originalDob || '2000-01-01'),
      tob: birthTobValid ? birth.tob : normalizeTimeInput(birth.tob, originalTob || '12:00:00'),
    }),
    [birth, birthDobValid, birthTobValid, originalDob, originalTob]
  );
  const unsavedDirty = useMemo(() => hasUnsavedChanges(savedCharts, birth), [savedCharts, birth]);

  const overrideCount = useMemo(() => countManualOverrides(manualOverrides), [manualOverrides]);

  // Cast chart (re-evaluates automatically once swisseph-wasm finishes loading)
  const chart = useMemo(
    () => castChart(safeBirthForCast, { ayanMode, rotateHouse, manualOverrides, useSwiss: swissLoaded }),
    [safeBirthForCast, ayanMode, rotateHouse, manualOverrides, swissLoaded]
  );
  const kc = useMemo(() => analyzeKhullarChart(chart), [chart]);
  const natalPromise = useMemo(() => evaluateNatalPromise(chart, kc, selectedEvent), [chart, kc, selectedEvent]);
  const btrIntegrity = useMemo(
    () => evaluateBtrGates(chart, kc, safeBirthForCast.gender, safeBirthForCast.tob, dashaYearDays),
    [chart, kc, safeBirthForCast.gender, safeBirthForCast.tob, dashaYearDays]
  );

  const liveNow = useMemo(() => {
    const d = computeDashaAt(chart.utcMs, chart.planets.Mo.deg, Date.now(), dashaYearDays);
    const pr = castProgressedChart(chart, safeBirthForCast, todayStr, '12:00:00', selectedEvent.primary, dashaYearDays);
    return { d, pr };
  }, [chart, safeBirthForCast, todayStr, selectedEvent.primary, dashaYearDays]);

  const stage2Eras = useMemo(
    () => evaluateStage2ErasInRange(chart, kc, finderStart, finderEnd, selectedEvent, dashaYearDays),
    [chart, kc, finderStart, finderEnd, selectedEvent, dashaYearDays]
  );

  const finderWindows = useMemo(
    () => enumerateQualifyingWindows(chart, kc, selectedEvent, finderStart, finderEnd, dashaYearDays, 40),
    [chart, kc, selectedEvent, finderStart, finderEnd, dashaYearDays]
  );
  const activeWin = useMemo(
    () => finderWindows.find((w) => w.id === finderSelectedWinId) || finderWindows[0] || null,
    [finderWindows, finderSelectedWinId]
  );
  const stage4Data = useMemo(
    () => evaluateProgressedLock(chart, kc, safeBirthForCast, activeWin, selectedEvent, dashaYearDays),
    [chart, kc, safeBirthForCast, activeWin, selectedEvent, dashaYearDays]
  );

  const handleRunStage5And6 = useCallback((win) => {
    if (!win || isScanningTiming) return;
    setFinderSelectedWinId(win.id);
    setIsScanningTiming(true);
    setTimeout(() => {
      try {
        const { hits, lagnaHits, scannedDays, totalWindowDays } = sweepStage5And6(
          chart, kc, safeBirthForCast, win, selectedEvent, { ayanMode, dashaYearDays }
        );
        setFinderDayRows(hits);
        setFinderSelectedDay(hits[0]?.date || win.startStr);
        setFinderLagnaRows(lagnaHits);
        setFinderScanMeta({ scannedDays, totalWindowDays });
        notify(`Stage 5–6 complete: ${hits.length} transit day(s), ${lagnaHits.length} Lagna slot(s).`);
      } finally {
        setIsScanningTiming(false);
      }
    }, 20);
  }, [chart, kc, safeBirthForCast, selectedEvent, ayanMode, dashaYearDays, isScanningTiming, notify]);

  // UX Fix #2: Clicking ANY qualifying day in Stage 5 immediately sweeps Stage 6 24-Hr Lagna for THAT exact day!
  const handleSelectStage5Day = useCallback((dateStr) => {
    if (!dateStr) return;
    setFinderSelectedDay(dateStr);
    const lagnaHits = sweepDailyLagna(chart, kc, safeBirthForCast, dateStr, selectedEvent, { ayanMode, dashaYearDays });
    setFinderLagnaRows(lagnaHits);
  }, [chart, kc, safeBirthForCast, selectedEvent, ayanMode, dashaYearDays]);

  // Seamless jump from any date/slot straight into Progression & Transit Inspector
  const handleInspectDate = useCallback((dateStr, timeStr = '12:00:00', sub = 'transit') => {
    setTargetDate(dateStr);
    setTargetTime(timeStr);
    setProgSub(sub);
    setActiveWorkspace('progressed');
  }, []);

  const handleFindDates = useCallback((evId) => {
    setSelectedEventId(evId);
    setActiveWorkspace('timing');
    setTimingSub('finder');
  }, []);

  const handleRunCalibration = useCallback(() => {
    if (isSweepingBtr) return;
    setIsSweepingBtr(true);
    setTimeout(() => {
      try {
        const rows = runMultiEventCalibrationSweep(safeBirthForCast, { ayanMode, dashaYearDays });
        setCalibRows(rows);
        notify('5-Clock Multi-Event ±2m calibration sweep completed.');
      } finally {
        setIsSweepingBtr(false);
      }
    }, 20);
  }, [safeBirthForCast, ayanMode, dashaYearDays, isSweepingBtr, notify]);

  const handleSaveChart = () => {
    const normalized = safeBirthForCast;
    const { next, entry, updated } = upsertSavedChart(savedCharts, normalized);
    setBirth(entry.data);
    setOriginalDob(entry.data.dob);
    setOriginalTob(entry.data.tob);
    setSavedCharts(next);
    try { localStorage.setItem(STORAGE_KEY_CHARTS, JSON.stringify(next)); } catch { /* noop */ }
    notify(updated ? `Updated "${entry.data.name}" in library.` : `Saved "${entry.data.name}" locally.`);
  };

  const handleCopySummary = () => {
    const txt = `S.P. Khullar KCIL v7.10 | ${birth.name} (${birth.dob} ${birth.tob} ${birth.place})\nEngine: ${chart.engine} | Ayanamsa: ${chart.ayanDMS}\nAsc: ${toSignDMS(chart.cusps[0].deg)} (${chart.cusps[0].rl}-${chart.cusps[0].stl}-${chart.cusps[0].sl}-${chart.cusps[0].ssl})\nEvent: ${selectedEvent.name} -> ${natalPromise.overall}\nBTR L13 Gates: ${btrIntegrity.score}/5`;
    navigator.clipboard?.writeText(txt);
    notify('KCIL summary copied to clipboard.');
  };

  const { bgCls, cardCls, inputCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);
  const tobModified = birth.tob !== originalTob || birth.dob !== originalDob;

  return (
    <div className={`min-h-screen transition-colors ${bgCls} pb-12`}>
      {/* TOP NAVIGATION HEADER */}
      <header className={`print:hidden sticky top-0 z-40 border-b backdrop-blur-md ${darkMode ? 'bg-slate-950/90 border-slate-800' : 'bg-white/90 border-slate-200'}`}>
        <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight leading-tight">
                S.P. Khullar KCIL Workstation v7.10
              </h1>
              <p className={`text-[11px] flex flex-wrap items-center gap-1.5 ${mutedCls}`}>
                <span>Strict Book Engine • <b>{chart.engine}</b></span>
                <span className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${chart.usingSwiss ? 'bg-emerald-500/15 text-emerald-600' : 'bg-amber-500/15 text-amber-600'}`}>
                  {chart.usingSwiss ? 'WASM Precision Active' : 'Analytical Fallback'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button type="button" onClick={() => setGuideMode((v) => !v)} className={`px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 ${guideMode ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}>
              <HelpCircle className="w-3.5 h-3.5" /> Guide: {guideMode ? 'ON' : 'OFF'}
            </button>
            <button type="button" onClick={() => openLearn('')} className={`px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 ${btnSoftCls}`}>
              <BookOpen className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Learn KCIL</span>
            </button>
            <button
              type="button"
              onClick={() => setShowManualDrawer(true)}
              className={`px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 ${overrideCount > 0 ? 'bg-amber-500/15 border-amber-500 text-amber-600 dark:text-amber-300' : btnSoftCls}`}
              title="Manual True Astrology D-M-S Override"
            >
              <Sliders className="w-3.5 h-3.5" /> <span className="hidden md:inline">Override{overrideCount > 0 ? ` (${overrideCount})` : ''}</span>
            </button>
            <button type="button" onClick={handleNewChart} aria-label="Create New Blank Chart" className={`px-2 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 ${btnSoftCls}`} title="Start a New Blank Chart">
              <Plus className="w-3.5 h-3.5" /> <span className="hidden lg:inline">New</span>
            </button>
            <button type="button" onClick={handleSaveChart} aria-label="Save Chart" className={`relative p-1.5 rounded-lg border ${btnSoftCls}`} title={unsavedDirty ? 'Save Chart (unsaved changes)' : 'Chart Saved'}>
              <Save className="w-3.5 h-3.5" />
              {unsavedDirty && <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-500" />}
            </button>
            <button type="button" onClick={() => setShowSavedDrawer(true)} aria-label="Open Saved Charts Library" className={`p-1.5 rounded-lg border ${btnSoftCls}`} title="Saved Charts Library"><FolderOpen className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={handleCopySummary} aria-label="Copy KCIL Summary" className={`p-1.5 rounded-lg border ${btnSoftCls}`} title="Copy Summary"><Copy className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => window.print()} aria-label="Print Report" className={`p-1.5 rounded-lg border ${btnSoftCls}`} title="Print"><Printer className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => setDarkMode((v) => !v)} aria-label="Toggle Light or Dark Theme" className={`p-1.5 rounded-lg border ${btnSoftCls}`} title="Toggle Theme">
              {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-600" />}
            </button>
          </div>
        </div>

        {/* 6 STREAMLINED WORKSPACE TABS */}
        <div className="max-w-7xl mx-auto px-3 sm:px-5 flex overflow-x-auto gap-1 pb-2 text-xs font-bold">
          {[
            ['overview', 'Smart Overview', Sparkles],
            ['timing', 'Exact Timing', Target],
            ['natal', 'Natal & Domains', Layers],
            ['progressed', 'Progression & Transit', Activity],
            ['btr', 'Rectification (BTR)', Shield],
            ['mth', 'Match, Twins & Horary', Heart],
          ].map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveWorkspace(id)}
              className={`px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap transition ${
                activeWorkspace === id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : (darkMode ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100')
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-xl flex items-center gap-2">
          <Info className="w-4 h-4" /> {toast}
        </div>
      )}

      {/* v7.7 Stage 2: Clean Printable Client Consultation Report (visible only when printing / Save as PDF) */}
      <section className="hidden print:block p-6 text-black bg-white space-y-4 text-xs">
        <div className="border-b-2 border-slate-900 pb-2 flex justify-between items-baseline">
          <div>
            <h1 className="text-lg font-extrabold">S.P. Khullar KCIL Consultation Report (v7.10)</h1>
            <p className="text-[11px]">Engine: {chart.engine} • Ayanamsa: {chart.ayanDMS} ({ayanMode}) • Dasha Year: {dashaYearDays}d</p>
          </div>
          <div className="text-right font-mono text-[11px]">Generated: {todayStr}</div>
        </div>
        <div className="grid grid-cols-2 gap-3 border rounded p-3">
          <div><b>Native:</b> {birth.name} ({birth.gender})</div>
          <div><b>DOB / TOB:</b> {birth.dob} {birth.tob}</div>
          <div><b>Place:</b> {birth.place} ({birth.lat}, {birth.lon})</div>
          <div><b>Ascendant:</b> {toSignDMS(chart.cusps[0].deg)} ({chart.cusps[0].rl}-{chart.cusps[0].stl}-{chart.cusps[0].sl}-{chart.cusps[0].ssl}, Arc {chart.cusps[0].ssArcPct}%)</div>
          <div><b>BTR Gates (L13):</b> {btrIntegrity.score}/5 (G1:{btrIntegrity.g1 ? '✓' : '✗'} G2:{btrIntegrity.g2 ? '✓' : '✗'} G3:{btrIntegrity.g3 ? '✓' : '✗'} G4:{btrIntegrity.g4 ? '✓' : '✗'} G5:{btrIntegrity.g5 ? '✓' : '✗'})</div>
          <div><b>Current Dasha ({todayStr}):</b> {liveNow.MD}-{liveNow.AD}-{liveNow.PD}-{liveNow.SD}-{liveNow.PrD}</div>
        </div>
        <div className="border rounded p-3 space-y-1">
          <div className="font-bold text-sm">Primary Query: {selectedEvent.name} → Verdict: {natalPromise.overall}</div>
          <div className="font-mono">Asc SSL ({natalPromise.ascSSL}): {natalPromise.ascEval.status} • H{selectedEvent.primary} SSL ({natalPromise.priSSL}): {natalPromise.priEval.status}</div>
          {finderWindows.length > 0 && (
            <div className="pt-1">
              <b>Top Qualifying MD–AD–PD Windows ({finderStart} to {finderEnd}):</b>
              <ul className="list-disc pl-4 mt-1 font-mono">
                {finderWindows.slice(0, 8).map((w) => (
                  <li key={w.id}>{w.startStr} → {w.endStr}: {w.md}-{w.ad}-{w.pd} ({w.mStatus}/{w.aStatus}/{w.pStatus})</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <main className="print:hidden max-w-7xl mx-auto px-3 sm:px-5 pt-4 space-y-4">
        {/* v7.7 Stage 1 Guardrail Banners: Analytical Fallback / Moshier, Pre-1950 LMT, & SwissEph 1800-2400 Range */}
        {(!chart.usingSwiss || chart.usedMoshier) && (
          <div className="rounded-xl border border-amber-500/60 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              <b>Ephemeris Precision Warning:</b> {chart.usedMoshier ? 'SwissEph fell back to Moshier mode.' : 'Analytical Keplerian fallback active (swisseph-wasm not loaded).'} Sub-Sub (SSL) &amp; Prana (SSSS) BTR claims require full SWIEPH precision.
            </span>
          </div>
        )}
        {birth.dob && birth.dob < '1950-01-01' && (birth.tzOverride === '' || birth.tzOverride === undefined) && birth.tzName !== 'LMT' && (
          <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              <b>Historical Pre-1950 Timezone Notice ({birth.dob}):</b> Browser timezone databases may use a capital city’s LMT instead of <b>{birth.place}</b>’s longitude ({Number(birth.lon).toFixed(2)}°). Use Local Mean Time (LMT) or a manual UTC offset.
            </span>
            <button
              type="button"
              onClick={() => { setBirth((b) => ({ ...b, tzName: 'LMT', tzOverride: '' })); notify(`Switched to Local Mean Time (UTC${Number(birth.lon) >= 0 ? '+' : ''}${(Number(birth.lon) / 15).toFixed(4)}h)`); }}
              className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold text-[11px] hover:bg-amber-700"
            >
              Use LMT (Lon/15)
            </button>
          </div>
        )}
        {chart.outOfSwiephRange && (
          <div className="rounded-xl border border-rose-500/50 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-700 dark:text-rose-200">
            <b>Date Range Guard:</b> {birth.dob} lies outside the bundled SwissEph `.se1` range (1800–2400 AD); verify longitudes externally.
          </div>
        )}

        {/* COMPACT COLLAPSIBLE BIRTH PROFILE BAR */}
        <section className={`rounded-2xl border p-3 shadow-sm ${cardCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-sm">{birth.name} ({birth.gender})</span>
              <span className={`font-mono ${mutedCls}`}>{birth.dob} <b>{birth.tob}</b> • {birth.place} ({birth.tzOverride !== '' && birth.tzOverride !== undefined ? `UTC${Number(birth.tzOverride) >= 0 ? '+' : ''}${birth.tzOverride}` : birth.tzName})</span>
              <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-500 font-bold">
                Asc: {toSignDMS(chart.cusps[0].deg)} ({chart.cusps[0].rl}-{chart.cusps[0].stl}-{chart.cusps[0].sl}-{chart.cusps[0].ssl})
              </span>
              <button
                type="button"
                onClick={() => setActiveWorkspace('btr')}
                title="Open Birth Time Rectification (BTR)"
                className={`px-2 py-0.5 rounded-md font-bold transition hover:opacity-80 ${btrIntegrity.score >= 4 ? 'bg-emerald-500/15 text-emerald-600' : 'bg-amber-500/15 text-amber-600'}`}
              >
                BTR {btrIntegrity.score}/5
              </button>
              {rotateHouse !== 1 && (
                <button
                  type="button"
                  onClick={() => { setRotateHouse(1); notify('Chart rotation reset to House 1.'); }}
                  title="Click to reset chart rotation back to House 1"
                  className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-300 font-bold inline-flex items-center gap-1"
                >
                  Rotated H{rotateHouse} ×
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[-60, -10, -1, 1, 10, 60].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setBirth((b) => { const sh = shiftDateTime(b.dob, b.tob, sec); return { ...b, dob: sh.dob, tob: sh.tob }; })}
                  className={`px-2 py-1 rounded-lg border font-mono text-[11px] font-bold ${btnSoftCls}`}
                >
                  {sec > 0 ? `+${sec === 60 ? '1m' : `${sec}s`}` : `${sec === -60 ? '-1m' : `${sec}s`}`}
                </button>
              ))}
              {tobModified && (
                <button
                  type="button"
                  onClick={() => { setBirth((b) => ({ ...b, dob: originalDob, tob: originalTob })); notify(`Restored birth date/time ${originalDob} ${originalTob}`); }}
                  title={`Restore original birth date & time (${originalDob} ${originalTob})`}
                  className="px-2 py-1 rounded-lg border border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-300 font-bold text-[11px] inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> {birth.dob !== originalDob ? `${originalDob} ` : ''}{originalTob}
                </button>
              )}
              <button type="button" onClick={() => setEditBirthOpen((v) => !v)} className={`px-2.5 py-1 rounded-lg border font-bold inline-flex items-center gap-1 ${btnSoftCls}`}>
                Edit Profile {editBirthOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {editBirthOpen && (
            <div className={`mt-3 pt-3 border-t grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 text-xs ${darkMode ? 'border-slate-800' : 'border-slate-200'}`}>
              <label className="space-y-1">
                <span className={`font-bold ${mutedCls}`}>Reference Chart Preset</span>
                <select
                  value=""
                  onChange={(e) => {
                    const ref = BOOK_REFERENCE_CHARTS.find((c) => c.id === e.target.value);
                    if (ref) loadBirthProfile(ref.data, ref.label);
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                >
                  <option value="">Load Book Reference Chart...</option>
                  {BOOK_REFERENCE_CHARTS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className={`font-bold ${mutedCls}`}>Name &amp; Gender</span>
                <div className="flex gap-1">
                  <input value={birth.name} onChange={(e) => setBirth({ ...birth, name: e.target.value })} className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`} />
                  <select value={birth.gender} onChange={(e) => setBirth({ ...birth, gender: e.target.value })} className={`px-2 py-1.5 rounded-lg border ${inputCls}`}>
                    <option value="M">M</option>
                    <option value="F">F</option>
                  </select>
                </div>
              </label>
              <label className="space-y-1">
                <span className={`font-bold ${mutedCls}`}>Date &amp; Time (HH:MM:SS)</span>
                <div className="flex gap-1">
                  <input type="date" value={birth.dob} onChange={(e) => setBirth({ ...birth, dob: e.target.value })} className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`} />
                  <input
                    value={birth.tob}
                    onChange={(e) => setBirth({ ...birth, tob: e.target.value })}
                    onBlur={() => { if (isValidTimeStr(birth.tob)) setBirth((b) => ({ ...b, tob: normalizeTimeInput(b.tob) })); }}
                    className={`w-28 px-2 py-1.5 rounded-lg border font-mono ${birthTobValid ? inputCls : 'border-rose-500 bg-rose-500/10 text-rose-600'}`}
                  />
                </div>
                {!birthTobValid && <span className="text-[10px] font-bold text-rose-500">Use 24-hr HH:MM:SS (e.g. 14:30:00)</span>}
              </label>
              <label className="space-y-1">
                <span className={`font-bold ${mutedCls}`}>City Preset</span>
                <select
                  value=""
                  onChange={(e) => {
                    const c = CITY_PRESETS.find((x) => x.name === e.target.value);
                    if (c) setBirth((b) => ({ ...b, place: c.name, lat: c.lat, lon: c.lon, tzName: c.tzName, tzOverride: '' }));
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                >
                  <option value="">Select City...</option>
                  {CITY_PRESETS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className={`font-bold ${mutedCls}`}>Latitude / Longitude</span>
                <div className="flex gap-1">
                  <input type="number" step="0.0001" value={birth.lat} onChange={(e) => setBirth({ ...birth, lat: Number(e.target.value) })} className={`w-1/2 px-2 py-1.5 rounded-lg border ${inputCls}`} />
                  <input type="number" step="0.0001" value={birth.lon} onChange={(e) => setBirth({ ...birth, lon: Number(e.target.value) })} className={`w-1/2 px-2 py-1.5 rounded-lg border ${inputCls}`} />
                </div>
              </label>
              <label className="space-y-1">
                <span className={`font-bold ${mutedCls}`}>Timezone &amp; Optional UTC Offset</span>
                <div className="flex gap-1">
                  <select
                    value={birth.tzName || 'Asia/Kolkata'}
                    onChange={(e) => setBirth({ ...birth, tzName: e.target.value, tzOverride: '' })}
                    className={`w-2/3 px-2 py-1.5 rounded-lg border ${inputCls}`}
                  >
                    {birth.tzName && !TIMEZONE_PRESETS.some((t) => t.tz === birth.tzName) && (
                      <option value={birth.tzName}>{birth.tzName} (Custom)</option>
                    )}
                    {TIMEZONE_PRESETS.map((t) => <option key={t.tz} value={t.tz}>{t.label}</option>)}
                  </select>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="UTC±h"
                    title="Optional manual UTC offset in hours (e.g. 5.5 for IST, -5 for EST, 4 for Dubai)"
                    value={birth.tzOverride ?? ''}
                    onChange={(e) => setBirth({ ...birth, tzOverride: e.target.value })}
                    className={`w-1/3 px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
              </label>
              <label className="space-y-1">
                <span className={`font-bold ${mutedCls}`}>Book Edition Preset</span>
                <select
                  value={ayanMode === 'hourly' && dashaYearDays === 365.25 ? 'yth2' : (ayanMode === 'daily' && dashaYearDays === 365.2422 ? 'classic' : 'custom')}
                  onChange={(e) => {
                    if (e.target.value === 'yth2') {
                      setAyanMode('hourly');
                      setDashaYearDays(365.25);
                      notify('Applied YTH 2nd Ed. / True Astrology v4.3 preset (Hourly Ayanamsa + 365.25d).');
                    } else if (e.target.value === 'classic') {
                      setAyanMode('daily');
                      setDashaYearDays(365.2422);
                      notify('Applied Key to Learn / Kalamsa Classic preset (Daily Ayanamsa + 365.2422d).');
                    }
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                >
                  <option value="yth2">YTH 2nd Ed. / True Astrology (Hourly + 365.25d)</option>
                  <option value="classic">Key to Learn / Kalamsa Classic (Daily + 365.2422d)</option>
                  <option value="custom">Custom (Ayanamsa / Year Below)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className={`font-bold ${mutedCls}`}>Khullar Ayanamsa</span>
                <select value={ayanMode} onChange={(e) => setAyanMode(e.target.value)} className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}>
                  <option value="hourly">Khullar Hourly (B2 0″ Parity)</option>
                  <option value="daily">Khullar Daily (B3 Ch. 3 Formula)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className={`font-bold ${mutedCls}`}>Dasha Year Length</span>
                <select value={dashaYearDays} onChange={(e) => setDashaYearDays(Number(e.target.value))} className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}>
                  <option value={365.2422}>365.2422 d (Book Default)</option>
                  <option value={365.25}>365.25 d (KTAS Software)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className={`font-bold ${mutedCls}`}>Chart Rotation (1–12)</span>
                <select value={rotateHouse} onChange={(e) => setRotateHouse(Number(e.target.value))} className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}>
                  {Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>House {i + 1} as Ascendant</option>)}
                </select>
              </label>
            </div>
          )}
        </section>

        {activeWorkspace === 'overview' && (
          <OverviewTab
            birth={birth}
            chart={chart}
            kc={kc}
            btrIntegrity={btrIntegrity}
            liveNow={liveNow}
            todayStr={todayStr}
            practitionerMode={practitionerMode}
            smartQuery={smartQuery}
            setSmartQuery={setSmartQuery}
            onFindDates={handleFindDates}
            onOpenBtr={() => setActiveWorkspace('btr')}
            onOpenHorary={() => { setActiveWorkspace('mth'); setMthSub('horary'); }}
            guideMode={guideMode}
            onOpenLearn={openLearn}
            darkMode={darkMode}
          />
        )}

        {activeWorkspace === 'timing' && (
          <TimingTab
            chart={chart}
            kc={kc}
            birth={safeBirthForCast}
            btrIntegrity={btrIntegrity}
            todayStr={todayStr}
            ayanMode={ayanMode}
            dashaYearDays={dashaYearDays}
            timingSub={timingSub}
            setTimingSub={setTimingSub}
            selectedEventId={selectedEventId}
            setSelectedEventId={setSelectedEventId}
            selectedEvent={selectedEvent}
            natalPromise={natalPromise}
            finderStart={finderStart}
            setFinderStart={setFinderStart}
            finderEnd={finderEnd}
            setFinderEnd={setFinderEnd}
            stage2Eras={stage2Eras}
            finderWindows={finderWindows}
            activeWin={activeWin}
            stage4Data={stage4Data}
            finderDayRows={finderDayRows}
            finderSelectedDay={finderSelectedDay}
            finderLagnaRows={finderLagnaRows}
            finderScanMeta={finderScanMeta}
            isScanningTiming={isScanningTiming}
            onRunStage5And6={handleRunStage5And6}
            onSelectStage5Day={handleSelectStage5Day}
            onInspectDate={handleInspectDate}
            targetDate={targetDate}
            setTargetDate={setTargetDate}
            targetTime={targetTime}
            setTargetTime={setTargetTime}
            blindEventIds={blindEventIds}
            setBlindEventIds={setBlindEventIds}
            guideMode={guideMode}
            onOpenLearn={openLearn}
            darkMode={darkMode}
          />
        )}

        {activeWorkspace === 'natal' && (
          <NatalDomainsTab
            chart={chart}
            dashaYearDays={dashaYearDays}
            kc={kc}
            selectedEvent={selectedEvent}
            natalSub={natalSub}
            setNatalSub={setNatalSub}
            chartStyle={chartStyle}
            setChartStyle={setChartStyle}
            expandedNodes={expandedNodes}
            practitionerMode={practitionerMode}
            setPractitionerMode={setPractitionerMode}
            setExpandedNodes={setExpandedNodes}
            onFindDates={handleFindDates}
            guideMode={guideMode}
            onOpenLearn={openLearn}
            darkMode={darkMode}
          />
        )}

        {activeWorkspace === 'progressed' && (
          <ProgressionTransitTab
            chart={chart}
            kc={kc}
            birth={safeBirthForCast}
            todayStr={todayStr}
            ayanMode={ayanMode}
            dashaYearDays={dashaYearDays}
            selectedEventId={selectedEventId}
            setSelectedEventId={setSelectedEventId}
            selectedEvent={selectedEvent}
            progSub={progSub}
            setProgSub={setProgSub}
            targetDate={targetDate}
            setTargetDate={setTargetDate}
            targetTime={targetTime}
            setTargetTime={setTargetTime}
            guideMode={guideMode}
            onOpenLearn={openLearn}
            darkMode={darkMode}
          />
        )}

        {activeWorkspace === 'btr' && (
          <BtrTab
            birth={birth}
            setBirth={setBirth}
            chart={chart}
            kc={kc}
            ayanMode={ayanMode}
            dashaYearDays={dashaYearDays}
            btrIntegrity={btrIntegrity}
            btrSub={btrSub}
            setBtrSub={setBtrSub}
            judgmentLoc={judgmentLoc}
            setJudgmentLoc={setJudgmentLoc}
            rpNow={rpNow}
            setRpNow={setRpNow}
            calibRows={calibRows}
            isSweepingBtr={isSweepingBtr}
            onRunCalibration={handleRunCalibration}
            newEvLabel={newEvLabel}
            setNewEvLabel={setNewEvLabel}
            newEvDate={newEvDate}
            setNewEvDate={setNewEvDate}
            newEvId={newEvId}
            setNewEvId={setNewEvId}
            onApplyTime={(tob, dob) => { setBirth((b) => ({ ...b, dob: dob || b.dob, tob })); notify(`Applied rectified time ${dob ? `${dob} ` : ''}${tob}`); }}
            guideMode={guideMode}
            onOpenLearn={openLearn}
            darkMode={darkMode}
          />
        )}

        {activeWorkspace === 'mth' && (
          <MatchHoraryTab
            birth={birth}
            chart={chart}
            kc={kc}
            ayanMode={ayanMode}
            dashaYearDays={dashaYearDays}
            selectedEventId={selectedEventId}
            setSelectedEventId={setSelectedEventId}
            selectedEvent={selectedEvent}
            mthSub={mthSub}
            setMthSub={setMthSub}
            partnerBirth={partnerBirth}
            setPartnerBirth={setPartnerBirth}
            horaryMode={horaryMode}
            setHoraryMode={setHoraryMode}
            horaryNum={horaryNum}
            setHoraryNum={setHoraryNum}
            judgmentLoc={judgmentLoc}
            setJudgmentLoc={setJudgmentLoc}
            rpNow={rpNow}
            setRpNow={setRpNow}
            guideMode={guideMode}
            onOpenLearn={openLearn}
            darkMode={darkMode}
          />
        )}
      </main>

      <GlossaryModal
        show={showGlossary}
        onClose={() => setShowGlossary(false)}
        search={glossarySearch}
        setSearch={setGlossarySearch}
        darkMode={darkMode}
      />

      <SavedChartsDrawer
        show={showSavedDrawer}
        onClose={() => setShowSavedDrawer(false)}
        savedCharts={savedCharts}
        currentBirth={birth}
        onNewChart={handleNewChart}
        onLoad={(data) => { loadBirthProfile(data, data.name); setShowSavedDrawer(false); }}
        onDelete={(id) => {
          const next = savedCharts.filter((x) => x.id !== id);
          setSavedCharts(next);
          localStorage.setItem(STORAGE_KEY_CHARTS, JSON.stringify(next));
        }}
        onImport={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          f.text().then((txt) => {
            const parsed = JSON.parse(txt);
            if (Array.isArray(parsed)) {
              const valid = parsed.filter((x) => x?.data && isValidDateStr(x.data.dob) && isValidTimeStr(x.data.tob));
              if (valid.length === 0) {
                notify('No valid charts found in JSON file.');
                return;
              }
              setSavedCharts(valid);
              localStorage.setItem(STORAGE_KEY_CHARTS, JSON.stringify(valid));
              notify(`Imported ${valid.length} valid chart(s).`);
            }
          }).catch(() => notify('Invalid JSON file.'));
        }}
        darkMode={darkMode}
      />

      <ManualOverrideDrawer
        show={showManualDrawer}
        onClose={() => setShowManualDrawer(false)}
        chart={chart}
        draft={manualDraft}
        setDraft={setManualDraft}
        onApply={() => { setManualOverrides(manualDraft); setShowManualDrawer(false); notify('Manual overrides applied.'); }}
        onClear={() => { setManualOverrides(null); setManualDraft({ cusps: {}, planets: {} }); setShowManualDrawer(false); notify('Overrides cleared.'); }}
        darkMode={darkMode}
      />
    </div>
  );
}
