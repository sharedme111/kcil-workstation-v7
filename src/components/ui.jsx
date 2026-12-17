import React from 'react';
import { BookOpen, Download, HelpCircle, Trash2, Upload, X } from 'lucide-react';
import { PLANET_ORDER } from '../ephemeris/constants.js';
import { KCIL_GLOSSARY } from '../data/guidance.js';

export function getThemeTokens(darkMode) {
  return {
    bgCls: darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900',
    cardCls: darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
    subCardCls: darkMode ? 'bg-slate-800/60 border-slate-700/70' : 'bg-slate-50 border-slate-200',
    inputCls: darkMode ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900',
    btnSoftCls: darkMode ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200' : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700',
    mutedCls: darkMode ? 'text-slate-400' : 'text-slate-500',
  };
}

export function StatusBadge({ status, dark = false }) {
  const lightMap = {
    PASS: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    DIRECT: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    INDIRECT: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    OBSTRUCTED: 'bg-amber-100 text-amber-800 border-amber-300',
    CONTRADICTORY_NODE: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300',
    DENIED: 'bg-rose-100 text-rose-800 border-rose-300',
    FAIL: 'bg-slate-100 text-slate-600 border-slate-300',
  };
  const darkMap = {
    PASS: 'bg-emerald-950/70 text-emerald-300 border-emerald-700',
    DIRECT: 'bg-emerald-950/70 text-emerald-300 border-emerald-700',
    INDIRECT: 'bg-indigo-950/70 text-indigo-300 border-indigo-700',
    OBSTRUCTED: 'bg-amber-950/70 text-amber-300 border-amber-700',
    CONTRADICTORY_NODE: 'bg-fuchsia-950/70 text-fuchsia-300 border-fuchsia-700',
    DENIED: 'bg-rose-950/70 text-rose-300 border-rose-700',
    FAIL: 'bg-slate-800 text-slate-300 border-slate-600',
  };
  const tips = {
    PASS: 'All required KCIL gates satisfied.',
    DIRECT: 'Star Lord involves Primary cusp; Sub commits to Supporting; SSL confirms.',
    INDIRECT: 'Star Lord involves Supporting cusp; Sub commits to Primary; SSL confirms.',
    OBSTRUCTED: 'Promised, but Sub Lord also links to derived adverse cusps (effort/delay).',
    CONTRADICTORY_NODE: 'G1 Rule: Rahu/Ketu 3-planet branches split between Positive and Denied.',
    DENIED: 'D3 Rule: Linkage hits derived adverse cusps without Primary/Supporting commitment.',
    FAIL: 'Required KCIL condition not met (or D2 Essential SSL / D9 Repetition failed).',
  };
  const cls = (dark ? darkMap : lightMap)[status] || (dark ? darkMap.FAIL : lightMap.FAIL);
  return (
    <span title={tips[status] || status} className={`px-2 py-0.5 rounded text-[11px] font-bold border inline-block ${cls}`}>
      {status}
    </span>
  );
}

export function GuideBanner({ darkMode, title, children }) {
  return (
    <div className={`p-3.5 rounded-2xl border text-xs flex items-start gap-3 ${darkMode ? 'bg-indigo-950/30 border-indigo-800/60' : 'bg-indigo-50/70 border-indigo-200'}`}>
      <HelpCircle className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
      <div>
        {title && <b>{title}: </b>}
        {children}
      </div>
    </div>
  );
}

export function GlossaryModal({ show, onClose, search, setSearch, darkMode }) {
  if (!show) return null;
  const { cardCls, subCardCls, inputCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);
  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`w-full max-w-2xl rounded-2xl border shadow-2xl p-5 space-y-3 max-h-[85vh] overflow-y-auto ${cardCls}`}>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold flex items-center gap-2"><BookOpen className="w-4 h-4 text-indigo-500" /> Learn S.P. Khullar KCIL (v7.0 Strict Rules)</h2>
          <button type="button" onClick={onClose} className={`p-1 rounded-lg border ${btnSoftCls}`}><X className="w-4 h-4" /></button>
        </div>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search glossary (PS, SSL, Denial, Transit, Repetition, BTR)..." className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
        <div className="space-y-2 text-xs">
          {KCIL_GLOSSARY.filter((g) => `${g.term} ${g.def}`.toLowerCase().includes(search.toLowerCase())).map((g) => (
            <div key={g.term} className={`p-3 rounded-xl border ${subCardCls}`}>
              <div className="font-bold text-indigo-500">{g.term}</div>
              <div className={`mt-0.5 ${mutedCls}`}>{g.def}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SavedChartsDrawer({ show, onClose, savedCharts, onLoad, onDelete, onImport, darkMode }) {
  if (!show) return null;
  const { cardCls, subCardCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
      <div className={`w-full max-w-md h-full p-5 border-l space-y-3 overflow-y-auto ${cardCls}`}>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold">Saved Charts Library</h2>
          <button type="button" onClick={onClose} className={`p-1 rounded-lg border ${btnSoftCls}`}><X className="w-4 h-4" /></button>
        </div>
        <div className="flex gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              const blob = new Blob([JSON.stringify(savedCharts, null, 2)], { type: 'application/json' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = 'khullar_kcil_charts.json';
              a.click();
            }}
            className={`px-3 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1 ${btnSoftCls}`}
          >
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
          <label className={`px-3 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${btnSoftCls}`}>
            <Upload className="w-3.5 h-3.5" /> Import JSON
            <input type="file" accept=".json" className="hidden" onChange={onImport} />
          </label>
        </div>
        <div className="space-y-2 text-xs">
          {savedCharts.length === 0 ? (
            <div className={`p-4 rounded-xl border text-center ${subCardCls}`}>No saved charts yet. Click the Save icon in the top bar.</div>
          ) : savedCharts.map((item) => (
            <div key={item.id} className={`p-3 rounded-xl border flex items-center justify-between ${subCardCls}`}>
              <div>
                <div className="font-bold">{item.data.name}</div>
                <div className={mutedCls}>{item.data.dob} {item.data.tob} • {item.data.place}</div>
              </div>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => onLoad(item.data)} className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold">Load</button>
                <button type="button" onClick={() => onDelete(item.id)} className="p-1 text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ManualOverrideDrawer({ show, onClose, chart, draft, setDraft, onApply, onClear, darkMode }) {
  if (!show) return null;
  const { cardCls, inputCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
      <div className={`w-full max-w-md h-full p-5 border-l space-y-3 overflow-y-auto text-xs ${cardCls}`}>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold">Manual Sidereal Longitude Override (0–360°)</h2>
          <button type="button" onClick={onClose} className={`p-1 rounded-lg border ${btnSoftCls}`}><X className="w-4 h-4" /></button>
        </div>
        <p className={mutedCls}>Enter exact decimal sidereal degrees (0–360°) from True Astrology Software / KTAS to override any planet or cusp.</p>
        <div className="font-bold pt-1">Planets</div>
        <div className="grid grid-cols-3 gap-2">
          {PLANET_ORDER.map((p) => (
            <label key={p} className="space-y-0.5">
              <span className="font-bold">{p}</span>
              <input
                type="number"
                step="0.0001"
                placeholder={chart.planets[p].deg.toFixed(4)}
                value={draft.planets[p] ?? ''}
                onChange={(e) => setDraft((d) => ({ ...d, planets: { ...d.planets, [p]: e.target.value } }))}
                className={`w-full px-2 py-1 rounded-lg border font-mono ${inputCls}`}
              />
            </label>
          ))}
        </div>
        <div className="font-bold pt-2">12 Cusps</div>
        <div className="grid grid-cols-3 gap-2">
          {chart.cusps.map((c, idx) => (
            <label key={c.cusp} className="space-y-0.5">
              <span className="font-bold">H{c.cusp}</span>
              <input
                type="number"
                step="0.0001"
                placeholder={c.deg.toFixed(4)}
                value={draft.cusps?.[idx] ?? ''}
                onChange={(e) => setDraft((d) => ({ ...d, cusps: { ...(d.cusps || {}), [idx]: e.target.value } }))}
                className={`w-full px-2 py-1 rounded-lg border font-mono ${inputCls}`}
              />
            </label>
          ))}
        </div>
        <div className="flex gap-2 pt-2">
          <button type="button" onClick={onApply} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold">Apply Overrides</button>
          <button type="button" onClick={onClear} className={`px-3 py-1.5 rounded-lg border font-bold ${btnSoftCls}`}>Clear</button>
        </div>
      </div>
    </div>
  );
}
