import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, BookOpen, ChevronDown, ChevronUp, Compass, Copy, FolderOpen,
  Heart, HelpCircle, Info, Layers, Moon, Plus, Printer, RotateCcw, Save, Shield,
  Sliders, Sparkles, Sun, Target,
} from 'lucide-react';
import {
  BOOK_REFERENCE_CHARTS, CITY_PRESETS, DEFAULT_DASHA_YEAR_DAYS,
  STORAGE_KEY_CHARTS, STORAGE_KEY_THEME, toSignDMS,
} from './ephemeris/constants.js';
import { castChart } from './ephemeris/cusps.js';
import { formatDateInTimezone, getSwissStatus, initSwissEph, isSwissEphReady, retrySwissEph, shiftDateTime } from './ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from './data/appendixB.js';
import { analyzeKhullarChart } from './engine/interlinks.js';
import { evaluateNatalPromise } from './engine/promise.js';
import { computeDashaAt } from './engine/dasha.js';
import { castProgressedChart, evaluateProgressedLock, evaluateStage2ErasInRange } from './engine/progression.js';
import { rankEventWindows } from './engine/timingRanker.js';
import { sweepDailyLagna, sweepStage5And6 } from './engine/transit.js';
import { computeLiveRulingPlanets, evaluateBtrGates, runMultiEventCalibrationSweep } from './engine/btr.js';
import {
  clearActiveDraft, countManualOverrides, createBlankBirthProfile, formatChartDisplayName,
  formatFriendlyDate, formatFriendlyDateRange, formatPlanetChain, getDefaultTimingRange,
  getEventWindowRange, getPlainStatusLabel, hasUnsavedChanges, isValidDateStr, isValidTimeStr,
  loadActiveDraft, needsPre1950LmtWarning, normalizeDateInput, normalizeTimeInput, saveActiveDraft, upsertSavedChart,
} from './engine/uxHelpers.js';
import {
  GlossaryModal, ManualOverrideDrawer, SavedChartsDrawer, getThemeTokens,
} from './components/ui.jsx';
import BirthProfileForm from './components/BirthProfileForm.jsx';
import WelcomeOnboardingCard from './components/WelcomeOnboardingCard.jsx';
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

  // v7.11 UX Autosave Hydration: Restore unsaved working draft automatically on reload
  const initialDraft = useMemo(() => loadActiveDraft(), []);
  const [birth, setBirth] = useState(() => initialDraft?.birth || BOOK_REFERENCE_CHARTS[0].data);
  const [originalDob, setOriginalDob] = useState(() => initialDraft?.originalDob || BOOK_REFERENCE_CHARTS[0].data.dob);
  const [originalTob, setOriginalTob] = useState(() => initialDraft?.originalTob || BOOK_REFERENCE_CHARTS[0].data.tob);
  const [restoredDraftBanner, setRestoredDraftBanner] = useState(() => {
    if (!initialDraft?.birth) return null;
    const def = BOOK_REFERENCE_CHARTS[0].data;
    const isSameDefault = initialDraft.birth.dob === def.dob && initialDraft.birth.tob === def.tob && initialDraft.birth.name === def.name;
    return isSameDefault ? null : { savedAt: initialDraft.savedAt, label: formatChartDisplayName(initialDraft.birth) };
  });
  const [autosaveState, setAutosaveState] = useState({ status: 'idle', time: '', error: null });
  const [formValidation, setFormValidation] = useState({ valid: true, errorCount: 0, errors: {}, warnings: {} });
  const undoSnapshotRef = useRef(null);
  const toastTimerRef = useRef(null);
  const [judgmentLoc, setJudgmentLoc] = useState(() => initialPrefs.judgmentLoc || {
    place: CITY_PRESETS[1].name, lat: CITY_PRESETS[1].lat, lon: CITY_PRESETS[1].lon, tzName: CITY_PRESETS[1].tzName, tzOverride: '',
  });
  const [practitionerMode, setPractitionerMode] = useState(false);
  const [viewMode, setViewMode] = useState(() => (initialPrefs.viewMode === 'pro' ? 'pro' : 'simple'));
  const simpleMode = viewMode === 'simple';
  const [ayanMode, setAyanMode] = useState(() => initialPrefs.ayanMode || 'hourly');
  const [dashaYearDays, setDashaYearDays] = useState(() => initialPrefs.dashaYearDays || DEFAULT_DASHA_YEAR_DAYS);
  const [rotateHouse, setRotateHouse] = useState(1);
  const [manualOverrides, setManualOverrides] = useState(null);
  const [targetEventLoc, setTargetEventLoc] = useState(null);
  const [showManualDrawer, setShowManualDrawer] = useState(false);
  const [manualDraft, setManualDraft] = useState({ cusps: {}, planets: {} });

  const [activeWorkspace, setActiveWorkspace] = useState('overview');
  const [timingSub, setTimingSub] = useState('finder');
  const [natalSub, setNatalSub] = useState('chart');
  const [progSub, setProgSub] = useState('progressed');
  const [btrSub, setBtrSub] = useState('gates');
  const [mthSub, setMthSub] = useState('match');

  const [editBirthOpen, setEditBirthOpen] = useState(false);
  const [hasUserEdited, setHasUserEdited] = useState(false);
  const [guideMode, setGuideMode] = useState(() => (initialPrefs.guideMode !== undefined ? Boolean(initialPrefs.guideMode) : true));
  const [showGlossary, setShowGlossary] = useState(false);
  const [glossarySearch, setGlossarySearch] = useState('');
  const openLearn = useCallback((term = '') => { setGlossarySearch(term); setShowGlossary(true); }, []);
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);
  const [savedCharts, setSavedCharts] = useState(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY_CHARTS) || '[]'); } catch { return []; }
  });
  const [showWelcome, setShowWelcome] = useState(() => {
    if (initialPrefs.welcomeDismissed) return false;
    if (initialDraft?.birth) return false;
    try {
      const existing = JSON.parse(localStorage.getItem(STORAGE_KEY_CHARTS) || '[]');
      return !Array.isArray(existing) || existing.length === 0;
    } catch {
      return true;
    }
  });
  const [toast, setToast] = useState(null);
  const notify = useCallback((msg, opts = {}) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ msg, canUndo: Boolean(opts.canUndo) });
    toastTimerRef.current = setTimeout(() => setToast(null), opts.canUndo ? 6000 : 3200);
  }, []);

  const handleUndo = useCallback(() => {
    const snap = undoSnapshotRef.current;
    if (!snap) return;
    setBirth(snap.birth);
    setOriginalDob(snap.originalDob);
    setOriginalTob(snap.originalTob);
    setRotateHouse(snap.rotateHouse || 1);
    setManualOverrides(snap.manualOverrides ?? null);
    undoSnapshotRef.current = null;
    setToast(null);
    notify(`Restored "${formatChartDisplayName(snap.birth)}".`);
  }, [notify]);

  // Persist user preferences cleanly so reloads keep judgment city, guide mode, ayanamsa & dasha year
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PREFS, JSON.stringify({
        judgmentLoc, guideMode, ayanMode, dashaYearDays, viewMode, welcomeDismissed: !showWelcome,
      }));
    } catch { /* noop */ }
  }, [judgmentLoc, guideMode, ayanMode, dashaYearDays, viewMode, showWelcome]);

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
  // v8.1 Fix: Dynamic default timing range (Today -> Today + 3 Years), never hardcoded past dates!
  const defaultTimingRange = useMemo(() => getDefaultTimingRange(todayStr, 3), [todayStr]);
  const [finderStart, setFinderStart] = useState(() => defaultTimingRange.start);
  const [finderEnd, setFinderEnd] = useState(() => defaultTimingRange.end);
  const [finderSelectedWinId, setFinderSelectedWinId] = useState(null);
  const [finderDayRows, setFinderDayRows] = useState([]);
  const [finderSelectedDay, setFinderSelectedDay] = useState(null);
  const [finderLagnaRows, setFinderLagnaRows] = useState([]);
  const [finderSookshmaRows, setFinderSookshmaRows] = useState([]);
  const [finderScanMeta, setFinderScanMeta] = useState(null);
  const [timingEventLoc, setTimingEventLoc] = useState(null);
  const [useLiveRPsInTiming, setUseLiveRPsInTiming] = useState(false);
  const [lagnaStepMin, setLagnaStepMin] = useState(2);
  const [calibPreset, setCalibPreset] = useState('coarse');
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
    setFinderSookshmaRows([]);
    setFinderScanMeta(null);
    setFinderSelectedWinId(null);
  }, [birth.dob, birth.tob, birth.lat, birth.lon, birth.tzName, birth.tzOverride, selectedEventId, finderStart, finderEnd, ayanMode, dashaYearDays, rotateHouse, timingEventLoc, useLiveRPsInTiming]);

  // Clear stale BTR calibration table when switching charts
  useEffect(() => {
    setCalibRows([]);
  }, [birth.dob, birth.lat, birth.lon, birth.tzName, birth.tzOverride, birth.gender]);

  // v7.11 Debounced 600ms Draft Autosave (with graceful storage-full/private-mode recovery)
  useEffect(() => {
    if (!isValidDateStr(birth.dob) || !isValidTimeStr(birth.tob)) return undefined;
    const timer = setTimeout(() => {
      const res = saveActiveDraft({ birth, originalDob, originalTob });
      if (res.ok) {
        const hhmm = new Date().toTimeString().slice(0, 5);
        setAutosaveState({ status: 'saved', time: hhmm, error: null });
      } else {
        setAutosaveState({ status: 'error', time: '', error: res.error });
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [birth, originalDob, originalTob]);

  const captureUndoSnapshot = useCallback(() => {
    undoSnapshotRef.current = { birth, originalDob, originalTob, rotateHouse, manualOverrides };
  }, [birth, originalDob, originalTob, rotateHouse, manualOverrides]);

  const loadBirthProfile = useCallback((profileData, label) => {
    captureUndoSnapshot();
    setBirth(profileData);
    setOriginalDob(profileData.dob);
    setOriginalTob(profileData.tob);
    setRotateHouse(1);
    setRestoredDraftBanner(null);
    setShowWelcome(false);
    setHasUserEdited(false);
    // Smart timing window: if loading a historical chart (e.g. 1929 Jackie / 1960 Senna), align range to its first stored event!
    const firstEv = profileData?.events?.[0];
    if (firstEv?.date && firstEv.date < '2015-01-01') {
      const r = getEventWindowRange(firstEv.date, 2);
      setFinderStart(r.start);
      setFinderEnd(r.end);
    } else {
      const r = getDefaultTimingRange(todayStr, 3);
      setFinderStart(r.start);
      setFinderEnd(r.end);
    }
    if (label) notify(`Loaded ${label}`, { canUndo: true });
  }, [captureUndoSnapshot, todayStr, notify]);

  const handleNewChart = useCallback(() => {
    captureUndoSnapshot();
    const fresh = createBlankBirthProfile(judgmentLoc || CITY_PRESETS[1]);
    setBirth(fresh);
    setOriginalDob(fresh.dob);
    setOriginalTob(fresh.tob);
    setRotateHouse(1);
    setRestoredDraftBanner(null);
    setShowWelcome(false);
    setHasUserEdited(true);
    setEditBirthOpen(true);
    const r = getDefaultTimingRange(todayStr, 3);
    setFinderStart(r.start);
    setFinderEnd(r.end);
    notify('Started new chart using your default city.', { canUndo: true });
  }, [captureUndoSnapshot, judgmentLoc, todayStr, notify]);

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

  // v8.1 Exit Safety Guard: Warn gently before leaving page if user edited a chart without saving to Library
  useEffect(() => {
    if (!hasUserEdited || !unsavedDirty) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasUserEdited, unsavedDirty]);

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

  const liveRP = useMemo(
    () => computeLiveRulingPlanets(judgmentLoc || safeBirthForCast, rpNow, ayanMode),
    [judgmentLoc, safeBirthForCast, rpNow, ayanMode]
  );

  const finderRankResult = useMemo(
    () => rankEventWindows(chart, kc, safeBirthForCast, selectedEvent, finderStart, finderEnd, {
      ayanMode,
      dashaYearDays,
      eventLoc: timingEventLoc,
      liveRPs: liveRP,
      useLiveRPs: useLiveRPsInTiming,
    }),
    [chart, kc, safeBirthForCast, selectedEvent, finderStart, finderEnd, ayanMode, dashaYearDays, timingEventLoc, liveRP, useLiveRPsInTiming]
  );
  const stage2Eras = useMemo(
    () => finderRankResult.eras || evaluateStage2ErasInRange(chart, kc, finderStart, finderEnd, selectedEvent),
    [finderRankResult, chart, kc, finderStart, finderEnd, selectedEvent]
  );
  const finderWindows = finderRankResult.windows;
  const activeWin = useMemo(
    () => finderWindows.find((w) => w.id === finderSelectedWinId) || finderWindows[0] || null,
    [finderWindows, finderSelectedWinId]
  );
  const stage4Data = useMemo(
    () => activeWin?.stage4 || evaluateProgressedLock(chart, kc, safeBirthForCast, activeWin, selectedEvent, 365.25, timingEventLoc),
    [chart, kc, safeBirthForCast, activeWin, selectedEvent, timingEventLoc]
  );

  const handleRunStage5And6 = useCallback((win) => {
    if (!win || isScanningTiming) return;
    setFinderSelectedWinId(win.id);
    setIsScanningTiming(true);
    setTimeout(() => {
      try {
        const { hits, lagnaHits, sookshmaWindows, scannedDays, totalWindowDays, totalQualifyingDays } = sweepStage5And6(
          chart, kc, safeBirthForCast, win, selectedEvent, {
            ayanMode,
            dashaYearDays,
            eventLoc: timingEventLoc,
            liveRPs: liveRP,
            useLiveRPs: useLiveRPsInTiming,
            stepMin: lagnaStepMin,
          }
        );
        setFinderDayRows(hits);
        setFinderSelectedDay(hits[0]?.date || win.startStr);
        setFinderLagnaRows(lagnaHits);
        setFinderSookshmaRows(sookshmaWindows || []);
        setFinderScanMeta({ scannedDays, totalWindowDays, totalQualifyingDays });
        notify(`Stage 5–6 complete: ${hits.length} of ${totalQualifyingDays} qualifying day(s), ${lagnaHits.length} bounded Lagna slot(s).`);
      } finally {
        setIsScanningTiming(false);
      }
    }, 20);
  }, [chart, kc, safeBirthForCast, selectedEvent, ayanMode, dashaYearDays, timingEventLoc, liveRP, useLiveRPsInTiming, lagnaStepMin, isScanningTiming, notify]);

  const handleSelectStage5Day = useCallback((dateStr, stepOverride = null) => {
    if (!dateStr) return;
    setFinderSelectedDay(dateStr);
    const lagnaHits = sweepDailyLagna(chart, kc, safeBirthForCast, dateStr, selectedEvent, {
      ayanMode,
      dashaYearDays,
      eventLoc: timingEventLoc,
      liveRPs: liveRP,
      useLiveRPs: useLiveRPsInTiming,
      stepMin: stepOverride || lagnaStepMin,
    });
    setFinderLagnaRows(lagnaHits);
  }, [chart, kc, safeBirthForCast, selectedEvent, ayanMode, dashaYearDays, timingEventLoc, liveRP, useLiveRPsInTiming, lagnaStepMin]);

  // Seamless jump from any date/slot straight into Progression & Transit Inspector
  const handleInspectDate = useCallback((dateStr, timeStr = '12:00:00', sub = 'transit') => {
    setTargetDate(dateStr);
    setTargetTime(timeStr);
    setTargetEventLoc(timingEventLoc || null);
    setProgSub(sub);
    setActiveWorkspace('progressed');
  }, [timingEventLoc]);

  const handleFindDates = useCallback((evId) => {
    setSelectedEventId(evId);
    setActiveWorkspace('timing');
    setTimingSub('finder');
  }, []);

  const handleRunCalibration = useCallback(() => {
    if (isSweepingBtr) return;
    const presetCfg = calibPreset === 'fine'
      ? { rangeSec: 15, stepSec: 1, label: '±15s (1s Prana)' }
      : calibPreset === 'medium'
        ? { rangeSec: 60, stepSec: 5, label: '±60s (5s step)' }
        : { rangeSec: 120, stepSec: 15, label: '±2m (15s step)' };
    setIsSweepingBtr(true);
    setTimeout(() => {
      try {
        const rows = runMultiEventCalibrationSweep(safeBirthForCast, {
          ayanMode,
          dashaYearDays,
          rangeSec: presetCfg.rangeSec,
          stepSec: presetCfg.stepSec,
        });
        setCalibRows(rows);
        notify(`5-Clock Multi-Event ${presetCfg.label} calibration sweep completed.`);
      } finally {
        setIsSweepingBtr(false);
      }
    }, 20);
  }, [safeBirthForCast, ayanMode, dashaYearDays, calibPreset, isSweepingBtr, notify]);

  const handleSaveChart = () => {
    if (!formValidation.valid) {
      setEditBirthOpen(true);
      notify(`Fix ${formValidation.errorCount} highlighted field(s) before saving.`);
      return;
    }
    const normalized = {
      ...safeBirthForCast,
      name: formatChartDisplayName(safeBirthForCast),
    };
    const { next, entry, updated } = upsertSavedChart(savedCharts, normalized);
    setBirth(entry.data);
    setOriginalDob(entry.data.dob);
    setOriginalTob(entry.data.tob);
    setSavedCharts(next);
    setHasUserEdited(false);
    try { localStorage.setItem(STORAGE_KEY_CHARTS, JSON.stringify(next)); } catch { /* noop */ }
    notify(updated ? `Updated "${entry.data.name}" in library.` : `Saved "${entry.data.name}" locally.`);
  };

  const handleCopySummary = () => {
    const displayName = formatChartDisplayName(birth);
    const txt = `S.P. Khullar KCIL v8.1.1 | ${displayName} (${birth.dob} ${birth.tob} ${birth.place})\nEngine: ${chart.engine} | Ayanamsa: ${chart.ayanDMS}\nAsc: ${toSignDMS(chart.cusps[0].deg)} (${chart.cusps[0].rl}-${chart.cusps[0].stl}-${chart.cusps[0].sl}-${chart.cusps[0].ssl})\nEvent: ${selectedEvent.name} -> ${natalPromise.overall}\nBTR L13 Gates: ${btrIntegrity.score}/5`;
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
                S.P. Khullar KCIL Workstation v8.1.1
              </h1>
              <p className={`text-[11px] flex flex-wrap items-center gap-1.5 ${mutedCls}`}>
                {simpleMode ? (
                  <>
                    <span>Plain-English Life &amp; Timing Guide</span>
                    <span className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${chart.usingSwiss ? 'bg-emerald-500/15 text-emerald-600' : 'bg-amber-500/15 text-amber-600'}`}>
                      {chart.usingSwiss ? 'High Precision Active' : 'Loading Precision Engine...'}
                    </span>
                  </>
                ) : (
                  <>
                    <span>Strict Book Engine • <b>{chart.engine}</b></span>
                    <span
                      title={`swisseph-wasm v${getSwissStatus().packageVersion} (SwissEph ${getSwissStatus().version})`}
                      className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${chart.usingSwiss ? 'bg-emerald-500/15 text-emerald-600' : 'bg-amber-500/15 text-amber-600'}`}
                    >
                      {chart.usingSwiss ? 'swisseph-wasm 1.1 Active' : 'Analytical Fallback'}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {/* v8.1 Simple / Pro Mode Switch */}
            <div className={`inline-flex rounded-lg border p-0.5 ${darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-300 bg-slate-100'}`} role="group" aria-label="Experience Mode">
              <button
                type="button"
                onClick={() => {
                  setViewMode('simple');
                  if (!['overview', 'timing', 'btr'].includes(activeWorkspace)) setActiveWorkspace('overview');
                }}
                className={`px-2 py-1 rounded-md font-bold text-[11px] transition ${simpleMode ? 'bg-indigo-600 text-white shadow-sm' : (darkMode ? 'text-slate-300' : 'text-slate-600')}`}
              >
                Simple
              </button>
              <button
                type="button"
                onClick={() => setViewMode('pro')}
                className={`px-2 py-1 rounded-md font-bold text-[11px] transition ${!simpleMode ? 'bg-indigo-600 text-white shadow-sm' : (darkMode ? 'text-slate-300' : 'text-slate-600')}`}
              >
                Pro
              </button>
            </div>
            {!simpleMode && (
              <button type="button" onClick={() => setGuideMode((v) => !v)} className={`px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 ${guideMode ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}>
                <HelpCircle className="w-3.5 h-3.5" /> Guide: {guideMode ? 'ON' : 'OFF'}
              </button>
            )}
            <button type="button" onClick={() => openLearn('')} className={`px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 ${btnSoftCls}`}>
              <BookOpen className="w-3.5 h-3.5" /> <span className="hidden sm:inline">{simpleMode ? 'Help & Guide' : 'Learn KCIL'}</span>
            </button>
            {!simpleMode && (
              <button
                type="button"
                onClick={() => setShowManualDrawer(true)}
                className={`px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 ${overrideCount > 0 ? 'bg-amber-500/15 border-amber-500 text-amber-600 dark:text-amber-300' : btnSoftCls}`}
                title="Manual True Astrology D-M-S Override"
              >
                <Sliders className="w-3.5 h-3.5" /> <span className="hidden md:inline">Override{overrideCount > 0 ? ` (${overrideCount})` : ''}</span>
              </button>
            )}
            <button type="button" onClick={handleNewChart} aria-label="Create New Blank Chart" className={`px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 ${btnSoftCls}`} title="Start a New Blank Chart">
              <Plus className="w-3.5 h-3.5" /> <span className="hidden sm:inline">New Chart</span>
            </button>
            <button
              type="button"
              onClick={handleSaveChart}
              aria-label="Save Chart"
              className={`relative px-2.5 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1 ${unsavedDirty && hasUserEdited ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300' : btnSoftCls}`}
              title={unsavedDirty ? 'Save Chart to Browser Library' : 'Chart Saved'}
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{unsavedDirty && hasUserEdited ? 'Save*' : 'Save'}</span>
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

        {/* 3 STREAMLINED BEGINNER TABS (Simple Mode) OR ALL 6 PRO TABS */}
        <div className="max-w-7xl mx-auto px-3 sm:px-5 flex overflow-x-auto items-center gap-1 pb-2 text-xs font-bold">
          {(simpleMode
            ? [
                ['overview', 'My Summary', Sparkles],
                ['timing', 'When Will It Happen?', Target],
                ['btr', 'Check My Birth Time', Shield],
              ]
            : [
                ['overview', 'Smart Overview', Sparkles],
                ['timing', 'Exact Timing', Target],
                ['natal', 'Natal & Domains', Layers],
                ['progressed', 'Progression & Transit', Activity],
                ['btr', 'Rectification (BTR)', Shield],
                ['mth', 'Match, Twins & Horary', Heart],
              ]
          ).map(([id, label, Icon]) => (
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
          {simpleMode && (
            <button
              type="button"
              onClick={() => setViewMode('pro')}
              className={`ml-auto px-2.5 py-1.5 rounded-xl whitespace-nowrap text-[11px] font-semibold transition ${darkMode ? 'text-indigo-300 hover:bg-slate-800' : 'text-indigo-600 hover:bg-indigo-50'}`}
            >
              + All 6 Pro Tabs (Charts, Match &amp; Horary) →
            </button>
          )}
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-xl flex items-center gap-2.5">
          <Info className="w-4 h-4 shrink-0" />
          <span>{typeof toast === 'string' ? toast : toast.msg}</span>
          {toast.canUndo && (
            <button
              type="button"
              onClick={handleUndo}
              className="px-2 py-0.5 rounded-lg bg-white/20 hover:bg-white/30 text-white font-extrabold"
            >
              Undo
            </button>
          )}
        </div>
      )}

      {/* v7.7 Stage 2: Clean Printable Client Consultation Report (visible only when printing / Save as PDF) */}
      <section className="hidden print:block p-6 text-black bg-white space-y-4 text-xs">
        <div className="border-b-2 border-slate-900 pb-2 flex justify-between items-baseline">
          <div>
            <h1 className="text-lg font-extrabold">S.P. Khullar KCIL Consultation Report (v8.1.1)</h1>
            <p className="text-[11px]">Engine: {chart.engine} • Ayanamsa: {chart.ayanDMS} ({ayanMode}) • Dasha Year: {dashaYearDays}d</p>
          </div>
          <div className="text-right font-mono text-[11px]">Generated: {todayStr}</div>
        </div>
        <div className="grid grid-cols-2 gap-3 border rounded p-3">
          <div><b>Name:</b> {formatChartDisplayName(birth)} ({birth.gender === 'M' ? 'Male' : 'Female'})</div>
          <div><b>Birth Date &amp; Time:</b> {formatFriendlyDate(birth.dob)} at {birth.tob}</div>
          <div><b>Birth Place:</b> {birth.place}</div>
          <div><b>Birth-Time Confidence:</b> {btrIntegrity.score}/5 checks passed</div>
          <div className="col-span-2"><b>Active Planetary Cycle ({formatFriendlyDate(todayStr)}):</b> {formatPlanetChain([liveNow.d.MD, liveNow.d.AD, liveNow.d.PD])}</div>
        </div>
        <div className="border rounded p-3 space-y-1.5">
          <div className="font-bold text-sm">Topic Checked: {selectedEvent.name} — Verdict: {getPlainStatusLabel(natalPromise.overall)} ({natalPromise.overall})</div>
          <p>{natalPromise.strength?.summary}</p>
          {finderWindows.length > 0 && (
            <div className="pt-1">
              <b>Top Predicted Date Windows ({formatFriendlyDateRange(finderStart, finderEnd)}):</b>
              <ul className="list-disc pl-4 mt-1 space-y-0.5">
                {finderWindows.slice(0, 6).map((w) => (
                  <li key={w.id}>
                    <b>{formatFriendlyDateRange(w.startStr, w.endStr)}</b> — {w.convergenceScore}% Match ({formatPlanetChain([w.md, w.ad, w.pd])})
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="border rounded p-3 text-[10px] font-mono space-y-0.5">
          <div className="font-bold">Technical KCIL Appendix</div>
          <div>Ascendant: {toSignDMS(chart.cusps[0].deg)} ({chart.cusps[0].rl}-{chart.cusps[0].stl}-{chart.cusps[0].sl}-{chart.cusps[0].ssl}, Arc {chart.cusps[0].ssArcPct}%) | BTR G1–G5: {btrIntegrity.g1 ? '✓' : '✗'}{btrIntegrity.g2 ? '✓' : '✗'}{btrIntegrity.g3 ? '✓' : '✗'}{btrIntegrity.g4 ? '✓' : '✗'}{btrIntegrity.g5 ? '✓' : '✗'}</div>
          <div>Asc SSL ({natalPromise.ascSSL}): {natalPromise.ascEval.status} • H{selectedEvent.primary} SSL ({natalPromise.priSSL}): {natalPromise.priEval.status} • 5-Level Dasha: {liveNow.d.MD}-{liveNow.d.AD}-{liveNow.d.PD}-{liveNow.d.SD}-{liveNow.d.PrD}</div>
        </div>
      </section>

      <main className="print:hidden max-w-7xl mx-auto px-3 sm:px-5 pt-4 space-y-4">
        {/* v7.7 Stage 1 Guardrail Banners: Analytical Fallback / Moshier, Pre-1950 LMT, & SwissEph 1800-2400 Range */}
        {showWelcome && (
          <WelcomeOnboardingCard
            onEnterOwnDetails={() => handleNewChart()}
            onApproxTimeHelp={() => {
              setShowWelcome(false);
              setActiveWorkspace('btr');
              setBtrSub('easy');
            }}
            onExploreSample={() => setShowWelcome(false)}
            darkMode={darkMode}
          />
        )}

        {restoredDraftBanner && (
          <div className="rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-3.5 py-2 text-xs text-indigo-800 dark:text-indigo-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              <b>Draft Restored:</b> Resumed your autosaved chart for <b>{restoredDraftBanner.label}</b>.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRestoredDraftBanner(null)}
                className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold text-[11px]"
              >
                Keep Draft
              </button>
              <button
                type="button"
                onClick={() => {
                  clearActiveDraft();
                  loadBirthProfile(BOOK_REFERENCE_CHARTS[0].data, BOOK_REFERENCE_CHARTS[0].label);
                }}
                className={`px-2.5 py-1 rounded-lg border font-bold text-[11px] ${btnSoftCls}`}
              >
                Discard &amp; Load Default
              </button>
            </div>
          </div>
        )}

        {(!chart.usingSwiss || chart.usedMoshier) && (
          <div className="rounded-xl border border-amber-500/60 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              {simpleMode
                ? <><b>High-Precision Calculator Notice:</b> The high-precision astronomy engine is still loading (or using a backup estimate). Tap <b>Retry</b> if this message stays visible.</>
                : <><b>Ephemeris Precision Warning:</b> {chart.usedMoshier ? 'SwissEph fell back to Moshier mode.' : 'Analytical Keplerian fallback active (swisseph-wasm 1.1 not loaded).'} Sub-Sub (SSL) &amp; Prana (SSSS) BTR claims require full SWIEPH precision.</>}
            </span>
            {!chart.usingSwiss && (
              <button
                type="button"
                onClick={() => {
                  retrySwissEph().then((swe) => {
                    if (swe) { setSwissLoaded(true); notify('High-precision astronomy engine active.'); }
                    else notify('Engine retry failed; backup estimator remains active.');
                  });
                }}
                className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold text-[11px] hover:bg-amber-700"
              >
                {simpleMode ? 'Retry' : 'Retry WASM'}
              </button>
            )}
          </div>
        )}
        {needsPre1950LmtWarning(birth.dob, birth.tzName, birth.tzOverride) && (
          <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              {simpleMode
                ? <><b>Older Birth Year Notice ({birth.dob}):</b> Before 1950, many cities used local sun time instead of modern timezones. Tap <b>Use Local Sun Time</b> for higher accuracy.</>
                : <><b>Historical Pre-1950 Timezone Notice ({birth.dob}):</b> Browser timezone databases may use a capital city’s LMT instead of <b>{birth.place}</b>’s longitude ({Number(birth.lon).toFixed(2)}°). Use Local Mean Time (LMT) or a manual UTC offset.</>}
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

        {/* STREAMLINED BIRTH PROFILE BAR + 4-FIELD PRIMARY FORM (v7.11 UX) */}
        <section className={`rounded-2xl border p-3 shadow-sm ${cardCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-sm">{formatChartDisplayName(birth)} ({birth.gender})</span>
              <span className={`font-mono ${mutedCls}`}>{safeBirthForCast.dob} <b>{safeBirthForCast.tob}</b> • {birth.place} ({birth.tzOverride !== '' && birth.tzOverride !== undefined ? `UTC${Number(birth.tzOverride) >= 0 ? '+' : ''}${birth.tzOverride}` : birth.tzName})</span>
              {!formValidation.valid ? (
                <span className="px-2 py-0.5 rounded-md font-bold bg-rose-500/15 text-rose-600 dark:text-rose-300">
                  Paused ({formValidation.errorCount} field error{formValidation.errorCount > 1 ? 's' : ''})
                </span>
              ) : !simpleMode ? (
                <span className="px-2 py-0.5 rounded-md font-bold bg-indigo-500/10 text-indigo-500">
                  Asc: {toSignDMS(chart.cusps[0].deg)} ({chart.cusps[0].rl}-{chart.cusps[0].stl}-{chart.cusps[0].sl}-{chart.cusps[0].ssl})
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-md font-bold bg-indigo-500/10 text-indigo-500">
                  Rising Sign: {chart.cusps[0].sign}
                </span>
              )}
              <button
                type="button"
                onClick={() => { setActiveWorkspace('btr'); if (simpleMode) setBtrSub('easy'); }}
                title="Check or verify birth-time accuracy"
                className={`px-2 py-0.5 rounded-md font-bold transition hover:opacity-80 ${btrIntegrity.score >= 4 ? 'bg-emerald-500/15 text-emerald-600' : 'bg-amber-500/15 text-amber-600'}`}
              >
                {simpleMode ? `Time Accuracy: ${btrIntegrity.score}/5` : `BTR ${btrIntegrity.score}/5`}
              </button>
              {autosaveState.status === 'error' ? (
                <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-300 font-bold text-[10px]" title="Export JSON from Saved Charts to back up">
                  Autosave paused ({autosaveState.error})
                </span>
              ) : !unsavedDirty ? (
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 font-semibold text-[10px]">Saved</span>
              ) : autosaveState.status === 'saved' ? (
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-medium ${mutedCls}`}>Draft autosaved • {autosaveState.time}</span>
              ) : null}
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
              {!simpleMode && (
                <>
                  <select
                    aria-label="Load Book Reference Chart"
                    value=""
                    onChange={(e) => {
                      const ref = BOOK_REFERENCE_CHARTS.find((c) => c.id === e.target.value);
                      if (ref) loadBirthProfile(ref.data, ref.label);
                    }}
                    className={`px-2 py-1 rounded-lg border text-[11px] font-semibold max-w-[148px] ${inputCls}`}
                  >
                    <option value="">Book Charts...</option>
                    {BOOK_REFERENCE_CHARTS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                  {[-60, -10, -1, 1, 10, 60].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => {
                        setHasUserEdited(true);
                        setBirth((b) => { const sh = shiftDateTime(b.dob, b.tob, sec); return { ...b, dob: sh.dob, tob: sh.tob }; });
                      }}
                      className={`px-2 py-1 rounded-lg border font-mono text-[11px] font-bold ${btnSoftCls}`}
                    >
                      {sec > 0 ? `+${sec === 60 ? '1m' : `${sec}s`}` : `${sec === -60 ? '-1m' : `${sec}s`}`}
                    </button>
                  ))}
                </>
              )}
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
              <button
                type="button"
                onClick={() => setEditBirthOpen((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border font-bold inline-flex items-center gap-1 ${
                  !formValidation.valid ? 'border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-300' : btnSoftCls
                }`}
              >
                Edit Profile {editBirthOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {editBirthOpen && (
            <BirthProfileForm
              birth={birth}
              setBirth={(updater) => { setHasUserEdited(true); setBirth(updater); }}
              originalDob={originalDob}
              originalTob={originalTob}
              todayStr={todayStr}
              ayanMode={ayanMode}
              setAyanMode={setAyanMode}
              dashaYearDays={dashaYearDays}
              setDashaYearDays={setDashaYearDays}
              onFormValidationChange={setFormValidation}
              onDone={() => setEditBirthOpen(false)}
              onOpenEasyBtr={() => { setEditBirthOpen(false); setActiveWorkspace('btr'); setBtrSub('easy'); }}
              onOpenHorary={() => { setEditBirthOpen(false); setViewMode('pro'); setActiveWorkspace('mth'); setMthSub('horary'); }}
              notify={notify}
              simpleMode={simpleMode}
              darkMode={darkMode}
            />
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
            simpleMode={simpleMode}
            smartQuery={smartQuery}
            setSmartQuery={setSmartQuery}
            onFindDates={handleFindDates}
            onOpenBtr={() => { setActiveWorkspace('btr'); if (simpleMode) setBtrSub('easy'); }}
            onOpenHorary={() => { setViewMode('pro'); setActiveWorkspace('mth'); setMthSub('horary'); }}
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
            simpleMode={simpleMode}
            rotateHouse={rotateHouse}
            setRotateHouse={setRotateHouse}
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
            finderRankResult={finderRankResult}
            finderWindows={finderWindows}
            activeWin={activeWin}
            stage4Data={stage4Data}
            finderDayRows={finderDayRows}
            finderSelectedDay={finderSelectedDay}
            finderLagnaRows={finderLagnaRows}
            finderSookshmaRows={finderSookshmaRows}
            finderScanMeta={finderScanMeta}
            timingEventLoc={timingEventLoc}
            setTimingEventLoc={setTimingEventLoc}
            useLiveRPsInTiming={useLiveRPsInTiming}
            setUseLiveRPsInTiming={setUseLiveRPsInTiming}
            liveRP={liveRP}
            lagnaStepMin={lagnaStepMin}
            setLagnaStepMin={setLagnaStepMin}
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
            rotateHouse={rotateHouse}
            setRotateHouse={setRotateHouse}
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
            targetEventLoc={targetEventLoc}
            setTargetEventLoc={setTargetEventLoc}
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
            simpleMode={simpleMode}
            btrSub={btrSub}
            setBtrSub={setBtrSub}
            judgmentLoc={judgmentLoc}
            setJudgmentLoc={setJudgmentLoc}
            rpNow={rpNow}
            setRpNow={setRpNow}
            calibRows={calibRows}
            isSweepingBtr={isSweepingBtr}
            onRunCalibration={handleRunCalibration}
            calibPreset={calibPreset}
            setCalibPreset={setCalibPreset}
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
        onClear={() => { captureUndoSnapshot(); setManualOverrides(null); setManualDraft({ cusps: {}, planets: {} }); setShowManualDrawer(false); notify('Overrides cleared.', { canUndo: true }); }}
        darkMode={darkMode}
      />
    </div>
  );
}
