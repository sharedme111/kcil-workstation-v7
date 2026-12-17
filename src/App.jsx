import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, BookOpen, ChevronDown, ChevronUp, Compass, Copy, FolderOpen,
  Heart, HelpCircle, Info, Layers, Moon, Printer, Save, Shield, Sliders,
  Sparkles, Sun, Target,
} from 'lucide-react';
import {
  BOOK_REFERENCE_CHARTS, CITY_PRESETS, DEFAULT_DASHA_YEAR_DAYS,
  STORAGE_KEY_CHARTS, STORAGE_KEY_THEME, toSignDMS,
} from './ephemeris/constants.js';
import { castChart } from './ephemeris/cusps.js';
import { formatDateInTimezone, initSwissEph, isSwissEphReady, shiftTimeStr } from './ephemeris/swissWasm.js';
import { APPENDIX_B_EVENTS } from './data/appendixB.js';
import { analyzeKhullarChart } from './engine/interlinks.js';
import { evaluateNatalPromise } from './engine/promise.js';
import { computeDashaAt, enumerateQualifyingWindows } from './engine/dasha.js';
import { castProgressedChart, evaluateProgressedLock } from './engine/progression.js';
import { sweepStage5And6 } from './engine/transit.js';
import { evaluateBtrGates, runMultiEventCalibrationSweep } from './engine/btr.js';
import {
  GlossaryModal, ManualOverrideDrawer, SavedChartsDrawer, getThemeTokens,
} from './components/ui.jsx';
import OverviewTab from './components/OverviewTab.jsx';
import TimingTab from './components/TimingTab.jsx';
import NatalDomainsTab from './components/NatalDomainsTab.jsx';
import ProgressionTransitTab from './components/ProgressionTransitTab.jsx';
import BtrTab from './components/BtrTab.jsx';
import MatchHoraryTab from './components/MatchHoraryTab.jsx';

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEY_THEME) === 'dark'; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY_THEME, darkMode ? 'dark' : 'light'); } catch { /* noop */ }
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
  const [judgmentLoc, setJudgmentLoc] = useState(() => ({
    place: CITY_PRESETS[1].name, lat: CITY_PRESETS[1].lat, lon: CITY_PRESETS[1].lon, tzName: CITY_PRESETS[1].tzName, tzOverride: '',
  })); // Default: Ahmedabad, India (Astrologer Judgment Location)
  const [practitionerMode, setPractitionerMode] = useState(false); // Ethical opt-in for sensitive death/cancer alerts
  const [ayanMode, setAyanMode] = useState('hourly');
  const [dashaYearDays, setDashaYearDays] = useState(DEFAULT_DASHA_YEAR_DAYS);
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
  const [guideMode, setGuideMode] = useState(true);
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

  const [smartQuery, setSmartQuery] = useState('');
  const [selectedEventId, setSelectedEventId] = useState('h7_marriage');
  const selectedEvent = useMemo(
    () => APPENDIX_B_EVENTS.find((e) => e.id === selectedEventId) || APPENDIX_B_EVENTS[0],
    [selectedEventId]
  );
  const [chartStyle, setChartStyle] = useState('north');
  const [expandedNodes, setExpandedNodes] = useState({});

  const todayStr = useMemo(() => formatDateInTimezone(new Date(), judgmentLoc.tzName, judgmentLoc.tzOverride).dob, [judgmentLoc]);
  const [targetDate, setTargetDate] = useState(todayStr);
  const [targetTime, setTargetTime] = useState('12:00:00');
  const [finderStart, setFinderStart] = useState('2025-01-01');
  const [finderEnd, setFinderEnd] = useState('2028-12-31');
  const [finderSelectedWinId, setFinderSelectedWinId] = useState(null);
  const [finderDayRows, setFinderDayRows] = useState([]);
  const [finderLagnaRows, setFinderLagnaRows] = useState([]);
  const [finderScanMeta, setFinderScanMeta] = useState(null);
  const [blindEventIds, setBlindEventIds] = useState(['h7_marriage', 'h10_promotion', 'h9_foreign_travel', 'h7_divorce']);

  const [rpNow, setRpNow] = useState(() => new Date());
  const [calibRows, setCalibRows] = useState([]);
  const [newEvLabel, setNewEvLabel] = useState('');
  const [newEvDate, setNewEvDate] = useState('2024-01-01');
  const [newEvId, setNewEvId] = useState('h7_marriage');

  const [partnerBirth, setPartnerBirth] = useState(BOOK_REFERENCE_CHARTS[1].data);
  const [horaryNum, setHoraryNum] = useState(108);
  const [horaryMode, setHoraryMode] = useState('number');

  // Cast chart (re-evaluates automatically once swisseph-wasm finishes loading)
  const chart = useMemo(
    () => castChart(birth, { ayanMode, rotateHouse, manualOverrides, useSwiss: swissLoaded }),
    [birth, ayanMode, rotateHouse, manualOverrides, swissLoaded]
  );
  const kc = useMemo(() => analyzeKhullarChart(chart), [chart]);
  const natalPromise = useMemo(() => evaluateNatalPromise(chart, kc, selectedEvent), [chart, kc, selectedEvent]);
  const btrIntegrity = useMemo(
    () => evaluateBtrGates(chart, kc, birth.gender, birth.tob, dashaYearDays),
    [chart, kc, birth.gender, birth.tob, dashaYearDays]
  );

  const liveNow = useMemo(() => {
    const d = computeDashaAt(chart.utcMs, chart.planets.Mo.deg, Date.now(), dashaYearDays);
    const pr = castProgressedChart(chart, birth, todayStr, '12:00:00', selectedEvent.primary, dashaYearDays);
    return { d, pr };
  }, [chart, birth, todayStr, selectedEvent.primary, dashaYearDays]);

  const finderWindows = useMemo(
    () => enumerateQualifyingWindows(chart, kc, selectedEvent, finderStart, finderEnd, dashaYearDays, 40),
    [chart, kc, selectedEvent, finderStart, finderEnd, dashaYearDays]
  );
  const activeWin = useMemo(
    () => finderWindows.find((w) => w.id === finderSelectedWinId) || finderWindows[0] || null,
    [finderWindows, finderSelectedWinId]
  );
  const stage4Data = useMemo(
    () => evaluateProgressedLock(chart, kc, birth, activeWin, selectedEvent, dashaYearDays),
    [chart, kc, birth, activeWin, selectedEvent, dashaYearDays]
  );

  const handleRunStage5And6 = useCallback((win) => {
    if (!win) return;
    setFinderSelectedWinId(win.id);
    const { hits, lagnaHits, scannedDays, totalWindowDays } = sweepStage5And6(chart, kc, birth, win, selectedEvent, { ayanMode, dashaYearDays });
    setFinderDayRows(hits);
    setFinderLagnaRows(lagnaHits);
    setFinderScanMeta({ scannedDays, totalWindowDays });
    notify(`Stage 5–6 complete: ${hits.length} transit day(s), ${lagnaHits.length} Lagna slot(s).`);
  }, [chart, kc, birth, selectedEvent, ayanMode, dashaYearDays, notify]);

  const handleRunCalibration = useCallback(() => {
    const rows = runMultiEventCalibrationSweep(birth, { ayanMode, dashaYearDays });
    setCalibRows(rows);
    notify('5-Clock Multi-Event ±2m calibration sweep completed.');
  }, [birth, ayanMode, dashaYearDays, notify]);

  const handleSaveChart = () => {
    const next = [{ id: Date.now(), savedAt: new Date().toISOString().slice(0, 10), data: birth }, ...savedCharts.filter((c) => c.data.name !== birth.name)];
    setSavedCharts(next);
    try { localStorage.setItem(STORAGE_KEY_CHARTS, JSON.stringify(next)); } catch { /* noop */ }
    notify(`Saved "${birth.name}" locally.`);
  };

  const handleCopySummary = () => {
    const txt = `S.P. Khullar KCIL v7.3 | ${birth.name} (${birth.dob} ${birth.tob} ${birth.place})\nEngine: ${chart.engine} | Ayanamsa: ${chart.ayanDMS}\nAsc: ${toSignDMS(chart.cusps[0].deg)} (${chart.cusps[0].rl}-${chart.cusps[0].stl}-${chart.cusps[0].sl}-${chart.cusps[0].ssl})\nEvent: ${selectedEvent.name} -> ${natalPromise.overall}\nBTR L13 Gates: ${btrIntegrity.score}/5`;
    navigator.clipboard?.writeText(txt);
    notify('KCIL summary copied to clipboard.');
  };

  const { bgCls, cardCls, inputCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);

  return (
    <div className={`min-h-screen transition-colors ${bgCls} pb-12`}>
      {/* TOP NAVIGATION HEADER */}
      <header className={`sticky top-0 z-40 border-b backdrop-blur-md ${darkMode ? 'bg-slate-950/90 border-slate-800' : 'bg-white/90 border-slate-200'}`}>
        <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight leading-tight">
                S.P. Khullar KCIL Workstation v7.3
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
            <button type="button" onClick={() => setShowManualDrawer(true)} className={`px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 ${btnSoftCls}`} title="Manual True Astrology D-M-S Override">
              <Sliders className="w-3.5 h-3.5" /> <span className="hidden md:inline">Override</span>
            </button>
            <button type="button" onClick={handleSaveChart} className={`p-1.5 rounded-lg border ${btnSoftCls}`} title="Save Chart"><Save className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => setShowSavedDrawer(true)} className={`p-1.5 rounded-lg border ${btnSoftCls}`} title="Saved Charts Library"><FolderOpen className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={handleCopySummary} className={`p-1.5 rounded-lg border ${btnSoftCls}`} title="Copy Summary"><Copy className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => window.print()} className={`p-1.5 rounded-lg border ${btnSoftCls}`} title="Print"><Printer className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => setDarkMode((v) => !v)} className={`p-1.5 rounded-lg border ${btnSoftCls}`} title="Toggle Theme">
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

      <main className="max-w-7xl mx-auto px-3 sm:px-5 pt-4 space-y-4">
        {/* COMPACT COLLAPSIBLE BIRTH PROFILE BAR */}
        <section className={`rounded-2xl border p-3 shadow-sm ${cardCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-sm">{birth.name} ({birth.gender})</span>
              <span className={`font-mono ${mutedCls}`}>{birth.dob} {birth.tob} • {birth.place}</span>
              <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-500 font-bold">
                Asc: {toSignDMS(chart.cusps[0].deg)} ({chart.cusps[0].rl}-{chart.cusps[0].stl}-{chart.cusps[0].sl}-{chart.cusps[0].ssl})
              </span>
              <span className={`px-2 py-0.5 rounded-md font-bold ${btrIntegrity.score >= 4 ? 'bg-emerald-500/15 text-emerald-600' : 'bg-amber-500/15 text-amber-600'}`}>
                BTR {btrIntegrity.score}/5
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[-60, -10, -1, 1, 10, 60].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setBirth((b) => ({ ...b, tob: shiftTimeStr(b.tob, sec) }))}
                  className={`px-2 py-1 rounded-lg border font-mono text-[11px] font-bold ${btnSoftCls}`}
                >
                  {sec > 0 ? `+${sec === 60 ? '1m' : `${sec}s`}` : `${sec === -60 ? '-1m' : `${sec}s`}`}
                </button>
              ))}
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
                    if (ref) { setBirth(ref.data); notify(`Loaded ${ref.label}`); }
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
                  <input type="date" value={birth.dob} onChange={(e) => setBirth({ ...birth, dob: e.target.value })} className={`w-full px-2 py-1.5 rounded-lg border ${inputCls}`} />
                  <input value={birth.tob} onChange={(e) => setBirth({ ...birth, tob: e.target.value })} className={`w-28 px-2 py-1.5 rounded-lg border font-mono ${inputCls}`} />
                </div>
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
                <span className={`font-bold ${mutedCls}`}>Khullar Ayanamsa</span>
                <select value={ayanMode} onChange={(e) => setAyanMode(e.target.value)} className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}>
                  <option value="hourly">Khullar Hourly (0.0000″ KTAS)</option>
                  <option value="daily">Khullar Daily (Book)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className={`font-bold ${mutedCls}`}>Dasha Year (D10)</span>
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
            onFindDates={(evId) => { setSelectedEventId(evId); setActiveWorkspace('timing'); setTimingSub('finder'); }}
            guideMode={guideMode}
            onOpenLearn={openLearn}
            darkMode={darkMode}
          />
        )}

        {activeWorkspace === 'timing' && (
          <TimingTab
            chart={chart}
            kc={kc}
            birth={birth}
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
            finderWindows={finderWindows}
            activeWin={activeWin}
            stage4Data={stage4Data}
            finderDayRows={finderDayRows}
            finderLagnaRows={finderLagnaRows}
            finderScanMeta={finderScanMeta}
            onRunStage5And6={handleRunStage5And6}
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
            guideMode={guideMode}
            onOpenLearn={openLearn}
            darkMode={darkMode}
          />
        )}

        {activeWorkspace === 'progressed' && (
          <ProgressionTransitTab
            chart={chart}
            kc={kc}
            birth={birth}
            ayanMode={ayanMode}
            dashaYearDays={dashaYearDays}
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
            ayanMode={ayanMode}
            btrIntegrity={btrIntegrity}
            btrSub={btrSub}
            setBtrSub={setBtrSub}
            judgmentLoc={judgmentLoc}
            setJudgmentLoc={setJudgmentLoc}
            rpNow={rpNow}
            setRpNow={setRpNow}
            calibRows={calibRows}
            onRunCalibration={handleRunCalibration}
            newEvLabel={newEvLabel}
            setNewEvLabel={setNewEvLabel}
            newEvDate={newEvDate}
            setNewEvDate={setNewEvDate}
            newEvId={newEvId}
            setNewEvId={setNewEvId}
            onApplyTime={(tob) => { setBirth((b) => ({ ...b, tob })); notify(`Applied ${tob}`); }}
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
        onLoad={(data) => { setBirth(data); setShowSavedDrawer(false); notify(`Loaded ${data.name}`); }}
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
              setSavedCharts(parsed);
              localStorage.setItem(STORAGE_KEY_CHARTS, JSON.stringify(parsed));
              notify(`Imported ${parsed.length} chart(s).`);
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
