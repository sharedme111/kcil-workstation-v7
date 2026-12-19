import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen, ChevronDown, Compass, Download, HelpCircle, Lightbulb,
  Plus, Search, Sparkles, Tag, Trash2, Upload, X,
} from 'lucide-react';
import { PLANET_ORDER } from '../ephemeris/constants.js';
import { APPENDIX_B_EVENTS } from '../data/appendixB.js';
import { getChartIdentityKey, getPlainStatusLabel, groupEventsByHouse } from '../engine/uxHelpers.js';
import {
  ABBREVIATION_CHEAT_SHEET, CONCEPT_CATEGORIES, GUIDE_CARDS, HOUSE_QUICK_MAP,
  KCIL_CONCEPTS, QUICK_START_STEPS, STATUS_GUIDE,
} from '../data/guidance.js';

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

export function StatusBadge({ status, dark = false, showPlain = false, plainOnly = false }) {
  const lightMap = {
    PASS: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    DIRECT: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    INDIRECT: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    CO_RULER_PASS: 'bg-cyan-100 text-cyan-800 border-cyan-300',
    SUPPORT: 'bg-sky-100 text-sky-800 border-sky-300',
    WEAK_PROMISE: 'bg-teal-100 text-teal-800 border-teal-300',
    OBSTRUCTED: 'bg-amber-100 text-amber-800 border-amber-300',
    MODERATE: 'bg-amber-100 text-amber-800 border-amber-300',
    CONTRADICTORY_NODE: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300',
    DENIED: 'bg-rose-100 text-rose-800 border-rose-300',
    HIGH_RISK: 'bg-rose-100 text-rose-800 border-rose-300',
    CLEAR: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    ASCENDANT: 'bg-sky-100 text-sky-800 border-sky-300',
    NEUTRAL: 'bg-slate-100 text-slate-700 border-slate-300',
    FAIL: 'bg-slate-100 text-slate-600 border-slate-300',
  };
  const darkMap = {
    PASS: 'bg-emerald-950/70 text-emerald-300 border-emerald-700',
    DIRECT: 'bg-emerald-950/70 text-emerald-300 border-emerald-700',
    INDIRECT: 'bg-indigo-950/70 text-indigo-300 border-indigo-700',
    CO_RULER_PASS: 'bg-cyan-950/70 text-cyan-300 border-cyan-700',
    SUPPORT: 'bg-sky-950/70 text-sky-300 border-sky-700',
    WEAK_PROMISE: 'bg-teal-950/70 text-teal-300 border-teal-700',
    OBSTRUCTED: 'bg-amber-950/70 text-amber-300 border-amber-700',
    MODERATE: 'bg-amber-950/70 text-amber-300 border-amber-700',
    CONTRADICTORY_NODE: 'bg-fuchsia-950/70 text-fuchsia-300 border-fuchsia-700',
    DENIED: 'bg-rose-950/70 text-rose-300 border-rose-700',
    HIGH_RISK: 'bg-rose-950/70 text-rose-300 border-rose-700',
    CLEAR: 'bg-emerald-950/70 text-emerald-300 border-emerald-700',
    ASCENDANT: 'bg-sky-950/70 text-sky-300 border-sky-700',
    NEUTRAL: 'bg-slate-800 text-slate-200 border-slate-600',
    FAIL: 'bg-slate-800 text-slate-300 border-slate-600',
  };
  const info = STATUS_GUIDE[status];
  const plainShort = getPlainStatusLabel(status);
  const tip = info ? `${plainShort} (${status}): ${info.meaning} ${info.action}` : status;
  const cls = (dark ? darkMap : lightMap)[status] || (dark ? darkMap.FAIL : lightMap.FAIL);
  return (
    <span title={tip} className={`px-2 py-0.5 rounded text-[11px] font-bold border inline-block cursor-help ${cls}`}>
      {plainOnly ? plainShort : `${status}${showPlain && info ? ` · ${plainShort}` : ''}`}
    </span>
  );
}

export function InfoTip({ label, tip, className = '' }) {
  return (
    <span title={tip} className={`inline-flex items-center gap-0.5 cursor-help underline decoration-dotted underline-offset-2 ${className}`}>
      {label}
    </span>
  );
}


// Reusable Searchable & House-Grouped 133-Event Combobox (replaces unsearchable flat <select> everywhere!)
export function EventPicker({ value, onChange, darkMode = false, compact = false, simpleMode = false, placeholder = 'Search 133 topics (e.g. marriage, job, house)...' }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { cardCls, inputCls, mutedCls } = getThemeTokens(darkMode);

  const selected = useMemo(
    () => APPENDIX_B_EVENTS.find((e) => e.id === value) || APPENDIX_B_EVENTS[0],
    [value]
  );

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = !q
      ? APPENDIX_B_EVENTS
      : APPENDIX_B_EVENTS.filter((e) => e.name.toLowerCase().includes(q) || `h${e.house}`.includes(q) || e.id.toLowerCase().includes(q));
    return groupEventsByHouse(list);
  }, [query]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Select life event topic"
        className={`w-full ${compact ? 'px-2.5 py-1.5 rounded-lg' : 'px-3 py-2 rounded-xl'} border text-left font-semibold flex items-center justify-between gap-2 ${inputCls}`}
      >
        <span className="truncate">
          {simpleMode ? selected.name : `H${selected.house} — ${selected.name}`}
          {!compact && !simpleMode && <span className={`ml-1.5 font-normal text-[11px] ${mutedCls}`}>[Pri:{selected.primary} | Sup:{selected.supporting.join(',')}]</span>}
        </span>
        <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
      </button>

      {open && (
        <>
          <div onClick={() => setOpen(false)} className="fixed inset-0 z-40" />
          <div className={`absolute left-0 right-0 mt-1 z-50 min-w-[260px] rounded-xl border shadow-2xl overflow-hidden ${cardCls}`}>
            <div className={`p-2 border-b ${darkMode ? 'border-slate-800' : 'border-slate-200'}`}>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={placeholder}
                  className={`w-full pl-8 pr-7 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear topic filter"
                    className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
            <div className="max-h-64 overflow-y-auto p-1.5 space-y-1.5 text-xs">
              {grouped.length === 0 ? (
                <div className={`p-3 text-center ${mutedCls}`}>No topics matched "{query}".</div>
              ) : grouped.map((grp) => (
                <div key={grp.house}>
                  <div className={`px-2 py-1 text-[10px] font-extrabold uppercase tracking-wide ${mutedCls}`}>
                    {simpleMode ? grp.label.replace(/^H\d+\s*—\s*/, '') : grp.label}
                  </div>
                  {grp.items.map((ev) => {
                    const active = ev.id === value;
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => { onChange(ev.id); setOpen(false); setQuery(''); }}
                        className={`w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 transition ${
                          active
                            ? 'bg-indigo-600 text-white font-bold'
                            : (darkMode ? 'hover:bg-slate-800' : 'hover:bg-indigo-50')
                        }`}
                      >
                        <span className="truncate">{ev.name}</span>
                        {!simpleMode && (
                          <span className={`text-[10px] font-mono shrink-0 ${active ? 'text-indigo-100' : mutedCls}`}>
                            P{ev.primary} [{ev.supporting.join(',')}]
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function GuideBanner({ darkMode, cardKey, title, children, onOpenLearn }) {
  const card = cardKey ? GUIDE_CARDS[cardKey] : null;
  const mutedCls = darkMode ? 'text-slate-300' : 'text-slate-700';
  const chipCls = darkMode
    ? 'bg-indigo-950/80 hover:bg-indigo-900 border-indigo-700 text-indigo-200'
    : 'bg-white hover:bg-indigo-100 border-indigo-200 text-indigo-700';

  if (card) {
    return (
      <div className={`p-3.5 rounded-2xl border text-xs space-y-2 ${darkMode ? 'bg-indigo-950/25 border-indigo-800/60' : 'bg-indigo-50/70 border-indigo-200'}`}>
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div className="flex items-start gap-2">
            <Lightbulb className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
            <div>
              <div className="font-extrabold text-indigo-600 dark:text-indigo-300">{card.headline}</div>
              <p className={`mt-0.5 leading-relaxed ${mutedCls}`}>{card.whatItMeans}</p>
            </div>
          </div>
          {onOpenLearn && (
            <button
              type="button"
              onClick={() => onOpenLearn('')}
              className="shrink-0 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-1"
            >
              <BookOpen className="w-3 h-3" /> Learn KCIL
            </button>
          )}
        </div>
        {card.howToRead?.length > 0 && (
          <ul className={`pl-6 space-y-1 list-disc ${mutedCls}`}>
            {card.howToRead.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ul>
        )}
        {card.keyTerms?.length > 0 && onOpenLearn && (
          <div className="pl-6 pt-0.5 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold opacity-75">Explain terms here:</span>
            {card.keyTerms.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => onOpenLearn(term)}
                className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold transition ${chipCls}`}
              >
                {term}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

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
  const [modalTab, setModalTab] = useState('start'); // 'start' | 'concepts' | 'shorthand'
  const [category, setCategory] = useState('ALL');

  // If opened with a specific concept search (e.g. from a GuideBanner chip), jump directly to All Concepts!
  useEffect(() => {
    if (show && search && search.trim().length > 0) {
      setModalTab('concepts');
      setCategory('ALL');
    }
  }, [show, search]);

  useEffect(() => {
    if (!show) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [show, onClose]);

  const filteredConcepts = useMemo(() => {
    const q = (search || '').trim().toLowerCase();
    return KCIL_CONCEPTS.filter((c) => {
      if (category !== 'ALL' && c.category !== category) return false;
      if (!q) return true;
      return `${c.term} ${c.tag} ${c.simple} ${c.analogy} ${c.howAppUses} ${c.example}`.toLowerCase().includes(q);
    });
  }, [search, category]);

  const filteredAbbr = useMemo(() => {
    const q = (search || '').trim().toLowerCase();
    if (!q) return ABBREVIATION_CHEAT_SHEET;
    return ABBREVIATION_CHEAT_SHEET.filter((a) => `${a.code} ${a.meaning}`.toLowerCase().includes(q));
  }, [search]);

  if (!show) return null;
  const { cardCls, subCardCls, inputCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);

  return (
    <div onClick={onClose} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-4xl rounded-2xl border shadow-2xl flex flex-col max-h-[90vh] ${cardCls}`}>
        {/* Modal Header */}
        <div className={`px-5 py-4 border-b flex items-center justify-between gap-2 ${darkMode ? 'border-slate-800' : 'border-slate-200'}`}>
          <div>
            <h2 className="text-base font-extrabold flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-500" /> Learn S.P. Khullar KCIL — Simple Beginner’s Guide
            </h2>
            <p className={`text-xs mt-0.5 ${mutedCls}`}>
              Every concept, rule, badge, and shorthand used in this workstation explained in plain everyday English ({KCIL_CONCEPTS.length} concepts).
            </p>
          </div>
          <button type="button" onClick={onClose} className={`p-1.5 rounded-lg border ${btnSoftCls}`} aria-label="Close Learn KCIL">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Tabs + Global Search */}
        <div className={`px-5 py-3 border-b space-y-2.5 ${darkMode ? 'border-slate-800' : 'border-slate-200'}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <div className="flex flex-wrap gap-1.5">
              {[
                ['start', 'Start Here (60-Sec Big Picture)', Compass],
                ['concepts', `All ${KCIL_CONCEPTS.length} Concepts Simply Explained`, Sparkles],
                ['shorthand', 'Shorthand & Labels (A–Z)', Tag],
              ].map(([id, lbl, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setModalTab(id)}
                  className={`px-3 py-1.5 rounded-xl border inline-flex items-center gap-1.5 ${modalTab === id ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}
                >
                  <Icon className="w-3.5 h-3.5" /> {lbl}
                </button>
              ))}
            </div>
            {search && (
              <button type="button" onClick={() => setSearch('')} className="text-indigo-500 hover:underline">
                Clear filter
              </button>
            )}
          </div>

          {modalTab !== 'start' && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search any term, badge, or question (e.g. PS, SSL, Bunching, Rahu, Transit, BTR, Longevity, Disease, Horary)..."
                className={`w-full pl-8 pr-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />
            </div>
          )}

          {modalTab === 'concepts' && (
            <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
              {CONCEPT_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`px-2.5 py-1 rounded-full border ${category === cat.id ? 'bg-indigo-600 text-white border-indigo-600' : btnSoftCls}`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-xs">
          {modalTab === 'start' && (
            <>
              {/* 1. How KCIL Works in 3 Sentences */}
              <div className={`p-4 rounded-2xl border space-y-2.5 ${subCardCls}`}>
                <h3 className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">How S.P. Khullar’s KCIL Works (In 60 Seconds)</h3>
                <p className="leading-relaxed">
                  Traditional astrology looks at broad signs and aspects. <b>S.P. Khullar’s Cuspal Interlinks (KCIL)</b> zooms in with a microscope: every house starting point (cusp) and every planet has a <b>Sub-Sub Lord (SSL)</b> that acts as the final decision-maker.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  <div className={`p-3 rounded-xl border ${cardCls}`}>
                    <div className="font-extrabold text-indigo-500">1. Star Lord = Involvement</div>
                    <div className={`mt-1 ${mutedCls}`}>What life topic gets triggered? (Like pitching an idea.)</div>
                  </div>
                  <div className={`p-3 rounded-xl border ${cardCls}`}>
                    <div className="font-extrabold text-indigo-500">2. Sub Lord = Commitment</div>
                    <div className={`mt-1 ${mutedCls}`}>Does it commit to supportive or opposing houses? (Signing the deal.)</div>
                  </div>
                  <div className={`p-3 rounded-xl border ${cardCls}`}>
                    <div className="font-extrabold text-indigo-500">3. Sub-Sub Lord (SSL) = End Result</div>
                    <div className={`mt-1 ${mutedCls}`}>Does the final outcome actually succeed? (Payment clearing.)</div>
                  </div>
                </div>
              </div>

              {/* 2. The 4-Step Workflow */}
              <div className="space-y-2">
                <h3 className="text-sm font-extrabold">How to Use This Workstation (4 Simple Steps)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {QUICK_START_STEPS.map((s) => (
                    <div key={s.step} className={`p-3 rounded-xl border space-y-1 ${subCardCls}`}>
                      <div className="font-extrabold text-indigo-500">Step {s.step}: {s.title}</div>
                      <div className="font-semibold">{s.short}</div>
                      <div className={`text-[11px] leading-relaxed ${mutedCls}`}>{s.detail}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Status Badge Decoder */}
              <div className="space-y-2">
                <h3 className="text-sm font-extrabold">What Every Colored Badge Means</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Object.entries(STATUS_GUIDE).map(([code, info]) => (
                    <div key={code} className={`p-2.5 rounded-xl border space-y-1 ${subCardCls}`}>
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge status={code} dark={darkMode} />
                        <span className="font-bold">{info.plain}</span>
                      </div>
                      <div className={`text-[11px] ${mutedCls}`}>{info.meaning}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4. 12 Houses Cheat Sheet */}
              <div className="space-y-2">
                <h3 className="text-sm font-extrabold">The 12 Houses — Quick Reference Map</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {HOUSE_QUICK_MAP.map((h) => (
                    <div key={h.house} className={`p-2.5 rounded-xl border ${subCardCls}`}>
                      <div className="font-bold text-indigo-500">{h.label}</div>
                      <div className={`text-[11px] mt-0.5 ${mutedCls}`}>{h.topics}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setModalTab('concepts')}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" /> Explore All {KCIL_CONCEPTS.length} Concepts Step-by-Step
                </button>
              </div>
            </>
          )}

          {modalTab === 'concepts' && (
            <div className="space-y-3">
              {filteredConcepts.length === 0 ? (
                <div className={`p-6 rounded-xl border text-center ${subCardCls}`}>
                  No concepts matched "{search}". Try clearing the search filter or picking another category.
                </div>
              ) : (
                filteredConcepts.map((c) => (
                  <div key={c.term} className={`p-4 rounded-2xl border space-y-2 ${subCardCls}`}>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">{c.term}</div>
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${cardCls}`}>{c.tag}</span>
                    </div>
                    <div className="leading-relaxed">
                      <b>In Simple Words:</b> {c.simple}
                    </div>
                    <div className={`p-2.5 rounded-xl border ${cardCls}`}>
                      <span className="font-bold text-amber-600 dark:text-amber-400">Everyday Analogy:</span>{' '}
                      <span className={mutedCls}>{c.analogy}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                      <div><b>Where Used in App:</b> <span className={mutedCls}>{c.howAppUses}</span></div>
                      <div><b>Example:</b> <span className={mutedCls}>{c.example}</span></div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {modalTab === 'shorthand' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredAbbr.map((item) => (
                <div key={item.code} className={`p-3 rounded-xl border space-y-0.5 ${subCardCls}`}>
                  <div className="font-mono font-extrabold text-indigo-500">{item.code}</div>
                  <div className={mutedCls}>{item.meaning}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function SavedChartsDrawer({ show, onClose, savedCharts, currentBirth, onLoad, onNewChart, onDelete, onImport, darkMode }) {
  useEffect(() => {
    if (!show) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [show, onClose]);
  if (!show) return null;
  const { cardCls, subCardCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);
  return (
    <div onClick={onClose} className="fixed inset-0 z-50 bg-black/50 flex justify-end">
      <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-md h-full p-5 border-l space-y-3 overflow-y-auto ${cardCls}`}>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold">Saved Charts Library</h2>
          <button type="button" onClick={onClose} className={`p-1 rounded-lg border ${btnSoftCls}`}><X className="w-4 h-4" /></button>
        </div>
        <div className={`p-2.5 rounded-xl border text-[11px] leading-snug ${subCardCls}`}>
          <b>Private Browser Storage:</b> Saved charts stay only on this browser and device. Use <b>Export JSON</b> below to keep a backup or move your charts to another device.
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {onNewChart && (
            <button
              type="button"
              onClick={() => { onNewChart(); onClose(); }}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> New Blank Chart
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const blob = new Blob([JSON.stringify(savedCharts, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'khullar_kcil_charts.json';
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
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
          ) : savedCharts.map((item) => {
            const isActive = currentBirth && getChartIdentityKey(currentBirth) === getChartIdentityKey(item.data);
            return (
            <div key={item.id} className={`p-3 rounded-xl border flex items-center justify-between ${isActive ? 'border-indigo-500 bg-indigo-500/10' : subCardCls}`}>
              <div>
                <div className="font-bold flex items-center gap-1.5">
                  {item.data.name} ({item.data.gender})
                  {isActive && <span className="px-1.5 py-0.5 rounded bg-indigo-600 text-white text-[9px]">OPEN</span>}
                </div>
                <div className={mutedCls}>{item.data.dob} {item.data.tob} • {item.data.place}</div>
              </div>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => onLoad(item.data)} className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold">Load</button>
                <button type="button" onClick={() => onDelete(item.id)} aria-label={`Delete ${item.data.name}`} className="p-1 text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function ManualOverrideDrawer({ show, onClose, chart, draft, setDraft, onApply, onClear, darkMode }) {
  useEffect(() => {
    if (!show) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [show, onClose]);
  if (!show) return null;
  const { cardCls, inputCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);
  return (
    <div onClick={onClose} className="fixed inset-0 z-50 bg-black/50 flex justify-end">
      <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-md h-full p-5 border-l space-y-3 overflow-y-auto text-xs ${cardCls}`}>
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


// v7.7 Stage 2: "Show the Work" Collapsible Chain Inspector
// Displays exact Star/PS -> Sub -> SSL houses, 3-identity Rahu/Ketu profiles, and PS / Bunching / Virtual SSL / Node Bhava Proxy pills!
export function ChainInspector({ label, planet, evalResult, chart, kc, virtualList = [], darkMode = false }) {
  const [open, setOpen] = useState(false);
  const { subCardCls, mutedCls } = getThemeTokens(darkMode);
  if (!planet || !kc?.analysis?.[planet]) return null;
  const a = kc.analysis[planet];
  const pd = chart?.planets?.[planet];
  const hasNodeProxy = (a.bhavasEffective?.length || 0) > 1;
  const virtualPassList = (virtualList || []).filter((v) => v.pass);

  return (
    <div className={`rounded-xl border p-2.5 text-[11px] ${subCardCls}`}>
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-bold">{label} ({planet})</span>
          {a.hasPS && <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-500 font-bold text-[10px]">PS</span>}
          {a.isBunched && <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-300 font-bold text-[10px]">Bunched→{a.effectiveSub}</span>}
          {hasNodeProxy && <span className="px-1.5 py-0.5 rounded bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300 font-bold text-[10px]">Ra/Ke Proxy Bh:[{a.bhavasEffective.join(',')}]</span>}
          {virtualPassList.length > 0 && <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 font-bold text-[10px]">Virtual SSL: {virtualPassList.map((v) => v.planet).join(',')}</span>}
        </div>
        <div className="flex items-center gap-1.5">
          {evalResult && <StatusBadge status={evalResult.status} dark={darkMode} />}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="text-[10px] font-bold text-indigo-500 hover:underline"
          >
            {open ? 'Hide Chain' : 'Show Work'}
          </button>
        </div>
      </div>

      <div className={`mt-1 font-mono text-[10px] ${mutedCls}`}>
        Inv:[{a.inv.join(',')}] • Com:[{a.com.join(',')}] • End:[{a.end.join(',')}]
      </div>

      {open && pd && (
        <div className={`mt-2 pt-2 border-t space-y-1.5 font-mono text-[10px] ${darkMode ? 'border-slate-700' : 'border-slate-200'}`}>
          <div>
            <b>Planetary Chain:</b> Sign:{pd.rl} → Star:<b>{pd.stl}</b> → Sub:<b>{pd.sl}</b>{a.isBunched ? ` (eff ${a.effectiveSub})` : ''} → SSL:<b>{pd.ssl}</b> • Bhava H{pd.bhava}
          </div>
          {a.hasPS && a.psReasons?.length > 0 && (
            <div className="text-indigo-500"><b>PS Trigger:</b> {a.psReasons.join(' | ')}</div>
          )}
          {evalResult?.profiles?.length > 0 && (
            <div className="space-y-1">
              <div className="font-bold opacity-80">Evaluated Identity Profile(s):</div>
              {evalResult.profiles.map((pr, idx) => (
                <div key={`${pr.identity}-${idx}`} className={`p-1.5 rounded border ${darkMode ? 'border-slate-700 bg-slate-900/50' : 'border-slate-200 bg-white'}`}>
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span><b>As {pr.identity}</b>: Inv+[{pr.invPos.join(',')}] → Com+[{pr.comPos.join(',')}] {pr.comNeg.length ? `Com-[${pr.comNeg.join(',')}]` : ''} → End+[{pr.endPos.join(',')}]</span>
                    <StatusBadge status={pr.status} dark={darkMode} />
                  </div>
                  {pr.notes?.length > 0 && <div className="text-[9px] opacity-80 mt-0.5">{pr.notes.join(' • ')}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
