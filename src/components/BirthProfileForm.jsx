import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle, ArrowRight, Check, ChevronDown, ChevronUp, MapPin, RotateCcw, Search, Sliders, Sparkles, X,
} from 'lucide-react';
import { CITY_PRESETS, TIMEZONE_PRESETS } from '../ephemeris/constants.js';
import { searchCities } from '../data/cities.js';
import { detectDstAmbiguity, resolveTzOffsetHours } from '../ephemeris/swissWasm.js';
import {
  parseCoordinateInput, parseFlexibleTimeInput, validateBirthForm,
} from '../engine/uxHelpers.js';
import { getThemeTokens } from './ui.jsx';

export default function BirthProfileForm({
  birth, setBirth, originalDob, originalTob, todayStr,
  ayanMode, setAyanMode, dashaYearDays, setDashaYearDays,
  onFormValidationChange, onDone, onOpenEasyBtr, onOpenHorary, notify, simpleMode = false, darkMode,
}) {
  const { subCardCls, inputCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);

  // Raw string buffers prevent empty-input -> 0 ("Null Island") bugs & allow typing "2:30 PM" or "23N01'21""
  const [tobRaw, setTobRaw] = useState(birth.tob || '');
  const [latRaw, setLatRaw] = useState(String(birth.lat ?? ''));
  const [lonRaw, setLonRaw] = useState(String(birth.lon ?? ''));
  const [tzOverrideRaw, setTzOverrideRaw] = useState(birth.tzOverride ?? '');
  const [cityQuery, setCityQuery] = useState(birth.place || '');
  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const cityWrapRef = useRef(null);

  // Sync raw input buffers whenever external actions (Undo, Load Preset, Nudge ±1s, Apply BTR) change `birth`
  useEffect(() => {
    setTobRaw(birth.tob || '');
  }, [birth.tob]);
  useEffect(() => {
    setLatRaw(String(birth.lat ?? ''));
  }, [birth.lat]);
  useEffect(() => {
    setLonRaw(String(birth.lon ?? ''));
  }, [birth.lon]);
  useEffect(() => {
    setTzOverrideRaw(birth.tzOverride ?? '');
  }, [birth.tzOverride]);
  useEffect(() => {
    setCityQuery(birth.place || '');
  }, [birth.place]);

  // Close city combobox dropdown on outside click
  useEffect(() => {
    if (!cityMenuOpen) return undefined;
    const onDocClick = (e) => {
      if (cityWrapRef.current && !cityWrapRef.current.contains(e.target)) {
        setCityMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [cityMenuOpen]);

  const validation = useMemo(
    () => validateBirthForm(birth, { tob: tobRaw, lat: latRaw, lon: lonRaw, tzOverride: tzOverrideRaw }, todayStr),
    [birth, tobRaw, latRaw, lonRaw, tzOverrideRaw, todayStr]
  );

  useEffect(() => {
    if (onFormValidationChange) onFormValidationChange(validation);
  }, [validation, onFormValidationChange]);

  // Auto-expand Advanced drawer if user has a coordinate/timezone error or pre-1950 date
  useEffect(() => {
    if (validation.errors.lat || validation.errors.lon || validation.errors.tzOverride || validation.warnings.pre1950) {
      setAdvancedOpen(true);
    }
  }, [validation.errors.lat, validation.errors.lon, validation.errors.tzOverride, validation.warnings.pre1950]);

  const matchedCityPreset = useMemo(
    () => CITY_PRESETS.find((c) => c.name.toLowerCase() === (birth.place || '').trim().toLowerCase()),
    [birth.place]
  );

  const filteredCities = useMemo(() => searchCities(cityQuery, 45), [cityQuery]);

  const effectiveOffset = useMemo(() => {
    if (!validation.valid) return null;
    return resolveTzOffsetHours(
      birth.dob,
      validation.parsed.tob || birth.tob,
      birth.tzName,
      tzOverrideRaw,
      validation.parsed.lon ?? Number(birth.lon)
    );
  }, [validation, birth.dob, birth.tob, birth.tzName, tzOverrideRaw, birth.lon]);

  const dstCheck = useMemo(() => {
    if (!validation.valid) return { hasIssue: false };
    return detectDstAmbiguity(
      birth.dob,
      validation.parsed.tob || birth.tob,
      birth.tzName,
      tzOverrideRaw,
      validation.parsed.lon ?? Number(birth.lon)
    );
  }, [validation, birth.dob, birth.tob, birth.tzName, tzOverrideRaw, birth.lon]);

  const handleTobChange = (val) => {
    setTobRaw(val);
    const parsed = parseFlexibleTimeInput(val);
    if (parsed) {
      setBirth((b) => ({ ...b, tob: parsed }));
    }
  };

  const handleTobBlur = () => {
    const parsed = parseFlexibleTimeInput(tobRaw);
    if (parsed) {
      setTobRaw(parsed);
      setBirth((b) => ({ ...b, tob: parsed }));
    }
  };

  const handleCoordChange = (axis, val) => {
    if (axis === 'lat') setLatRaw(val);
    else setLonRaw(val);
    const res = parseCoordinateInput(val, axis);
    if (res.valid) {
      setBirth((b) => ({ ...b, [axis]: res.value }));
    }
  };

  const handleCoordBlur = (axis) => {
    const raw = axis === 'lat' ? latRaw : lonRaw;
    const res = parseCoordinateInput(raw, axis);
    if (res.valid) {
      if (axis === 'lat') setLatRaw(String(res.value));
      else setLonRaw(String(res.value));
      setBirth((b) => ({ ...b, [axis]: res.value }));
    }
  };

  const handleTzOverrideChange = (val) => {
    setTzOverrideRaw(val);
    const trimmed = val.trim();
    if (trimmed === '') {
      setBirth((b) => ({ ...b, tzOverride: '' }));
      return;
    }
    const num = Number(trimmed);
    if (Number.isFinite(num) && num >= -12 && num <= 14) {
      setBirth((b) => ({ ...b, tzOverride: trimmed }));
    }
  };

  const selectCity = (city) => {
    setCityQuery(city.name);
    setLatRaw(String(city.lat));
    setLonRaw(String(city.lon));
    setTzOverrideRaw('');
    setCityMenuOpen(false);
    setBirth((b) => ({
      ...b,
      place: city.name,
      lat: city.lat,
      lon: city.lon,
      tzName: city.tzName,
      tzOverride: '',
    }));
  };

  const formatOffsetBadge = (off) => {
    if (off === null || off === undefined || Number.isNaN(off)) return '';
    const sign = off >= 0 ? '+' : '-';
    const abs = Math.abs(off);
    const hrs = Math.floor(abs);
    const mins = Math.round((abs - hrs) * 60);
    return `UTC${sign}${hrs}:${String(mins).padStart(2, '0')}`;
  };

  const bookPresetValue = ayanMode === 'hourly' && dashaYearDays === 365.25
    ? 'yth2'
    : (ayanMode === 'daily' && dashaYearDays === 365.2422 ? 'classic' : 'custom');

  return (
    <div className={`mt-3 pt-3 border-t space-y-3 text-xs ${darkMode ? 'border-slate-800' : 'border-slate-200'}`}>
      {/* PRIMARY 4 ESSENTIAL FIELDS + OPTIONAL NAME */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-start">
        {/* 1. Date of Birth (Required) */}
        <div className="lg:col-span-3 space-y-1">
          <div className="flex items-center justify-between">
            <label htmlFor="birth-dob" className={`font-bold ${mutedCls}`}>
              Date of Birth <span className="text-rose-500">*</span>
            </label>
            {validation.errors.dob && originalDob && (
              <button
                type="button"
                onClick={() => setBirth((b) => ({ ...b, dob: originalDob }))}
                className="text-[10px] font-bold text-indigo-500 hover:underline inline-flex items-center gap-0.5"
              >
                <RotateCcw className="w-2.5 h-2.5" /> Restore {originalDob}
              </button>
            )}
          </div>
          <input
            id="birth-dob"
            type="date"
            value={birth.dob || ''}
            aria-invalid={Boolean(validation.errors.dob)}
            onChange={(e) => setBirth((b) => ({ ...b, dob: e.target.value }))}
            className={`w-full px-2.5 py-1.5 rounded-lg border ${
              validation.errors.dob ? 'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300' : inputCls
            }`}
          />
          {validation.errors.dob && (
            <p className="text-[10px] font-bold text-rose-500">{validation.errors.dob}</p>
          )}
          {!validation.errors.dob && validation.warnings.futureDate && (
            <p className="text-[10px] text-amber-600 dark:text-amber-300">{validation.warnings.futureDate}</p>
          )}
        </div>

        {/* 2. Time of Birth (Forgiving 12h/24h parser + Approx/Unknown helper) */}
        <div className="lg:col-span-3 space-y-1">
          <div className="flex items-center justify-between gap-1">
            <label htmlFor="birth-tob" className={`font-bold ${mutedCls}`}>
              Time of Birth <span className="text-rose-500">*</span>
            </label>
            <label className="inline-flex items-center gap-1 text-[10px] font-semibold cursor-pointer select-none">
              <input
                type="checkbox"
                checked={Boolean(birth.isApproxTime)}
                onChange={(e) => setBirth((b) => ({ ...b, isApproxTime: e.target.checked }))}
                className="rounded border-slate-400"
              />
              <span className={mutedCls}>{simpleMode ? 'Approximate?' : 'Approx?'}</span>
            </label>
          </div>
          <div className="flex gap-1">
            <input
              id="birth-tob"
              type="text"
              placeholder="e.g. 2:30 PM or 14:30:15"
              value={tobRaw}
              aria-invalid={Boolean(validation.errors.tob)}
              onChange={(e) => handleTobChange(e.target.value)}
              onBlur={handleTobBlur}
              className={`w-full px-2.5 py-1.5 rounded-lg border font-mono ${
                validation.errors.tob ? 'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300' : inputCls
              }`}
            />
            {validation.errors.tob && originalTob && (
              <button
                type="button"
                title={`Restore ${originalTob}`}
                onClick={() => { setTobRaw(originalTob); setBirth((b) => ({ ...b, tob: originalTob })); }}
                className={`px-2 py-1 rounded-lg border font-bold ${btnSoftCls}`}
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>
          {validation.errors.tob ? (
            <p className="text-[10px] font-bold text-rose-500">{validation.errors.tob}</p>
          ) : validation.warnings.roundedTime ? (
            <div className="flex items-center justify-between gap-1 text-[10px] text-amber-600 dark:text-amber-300">
              <span>Rounded / approx time</span>
              {onOpenEasyBtr && (
                <button type="button" onClick={onOpenEasyBtr} className="font-bold text-indigo-500 hover:underline">
                  {simpleMode ? 'Help narrow time →' : 'Rectify in Easy BTR →'}
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between text-[10px]">
              <span className={mutedCls}>Accepts 24h or AM/PM</span>
              {onOpenHorary && (
                <button type="button" onClick={onOpenHorary} className="text-indigo-500 hover:underline font-semibold">
                  {simpleMode ? 'Unknown time?' : 'Unknown? Horary'}
                </button>
              )}
            </div>
          )}
        </div>

        {/* 3. Gender (1-click Segmented Control) */}
        <div className="lg:col-span-2 space-y-1">
          <span className={`block font-bold ${mutedCls}`}>
            Gender <span className="text-rose-500">*</span>
          </span>
          <div className={`grid grid-cols-2 rounded-lg border p-0.5 ${darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-300 bg-slate-100'}`}>
            {[
              ['M', 'Male'],
              ['F', 'Female'],
            ].map(([code, lbl]) => {
              const active = birth.gender === code;
              return (
                <button
                  key={code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setBirth((b) => ({ ...b, gender: code }))}
                  className={`py-1 rounded-md font-bold text-[11px] transition ${
                    active ? 'bg-indigo-600 text-white shadow-sm' : (darkMode ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900')
                  }`}
                >
                  {lbl}
                </button>
              );
            })}
          </div>
          <p className={`text-[10px] ${mutedCls}`}>{simpleMode ? 'Helps check birth-time accuracy' : 'Used in BTR Gate 3'}</p>
        </div>

        {/* 4. Searchable Birth Place Combobox + Custom City Support */}
        <div ref={cityWrapRef} className="lg:col-span-2 space-y-1 relative">
          <div className="flex items-center justify-between">
            <label htmlFor="birth-place" className={`font-bold ${mutedCls}`}>
              Birth Place <span className="text-rose-500">*</span>
            </label>
            {!matchedCityPreset && (
              <button
                type="button"
                onClick={() => setAdvancedOpen(true)}
                className="text-[10px] font-bold text-indigo-500 hover:underline"
              >
                Custom coords
              </button>
            )}
          </div>
          <div className="relative">
            <Search className="w-3 h-3 absolute left-2.5 top-2.5 opacity-50 pointer-events-none" />
            <input
              id="birth-place"
              type="text"
              placeholder="Search 160+ cities (e.g. Jaipur, London)..."
              value={cityQuery}
              onFocus={() => setCityMenuOpen(true)}
              onChange={(e) => {
                const v = e.target.value;
                setCityQuery(v);
                setCityMenuOpen(true);
                setBirth((b) => ({ ...b, place: v }));
              }}
              className={`w-full pl-7 pr-6 py-1.5 rounded-lg border ${inputCls}`}
            />
            {cityQuery && (
              <button
                type="button"
                aria-label="Clear city search"
                onClick={() => { setCityQuery(''); setCityMenuOpen(true); }}
                className="absolute right-2 top-2 opacity-50 hover:opacity-100"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {cityMenuOpen && (
            <div className={`absolute z-30 left-0 right-0 mt-1 max-h-52 overflow-y-auto rounded-xl border shadow-xl ${darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
              {filteredCities.map((c) => {
                const isSel = c.name === birth.place;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => selectCity(c)}
                    className={`w-full px-2.5 py-1.5 text-left flex items-center justify-between gap-1 text-[11px] hover:bg-indigo-500/10 ${isSel ? 'bg-indigo-500/15 font-bold text-indigo-500' : ''}`}
                  >
                    <span className="truncate">{c.name}</span>
                    <span className="text-[9px] font-mono opacity-60 shrink-0">{c.tzName.split('/').pop()}</span>
                  </button>
                );
              })}
              {cityQuery.trim() && !matchedCityPreset && (
                <button
                  type="button"
                  onClick={() => { setCityMenuOpen(false); setAdvancedOpen(true); }}
                  className={`w-full px-2.5 py-2 text-left text-[11px] border-t font-bold text-indigo-500 hover:bg-indigo-500/10 ${darkMode ? 'border-slate-700' : 'border-slate-200'}`}
                >
                  Use "{cityQuery.trim()}" &amp; enter Lat/Lon →
                </button>
              )}
            </div>
          )}
          <p className={`text-[10px] truncate ${mutedCls}`}>
            {Number(birth.lat).toFixed(2)}°, {Number(birth.lon).toFixed(2)}°
          </p>
        </div>

        {/* 5. Name (Optional — Reduced Friction!) */}
        <div className="lg:col-span-2 space-y-1">
          <label htmlFor="birth-name" className={`block font-bold ${mutedCls}`}>
            Name <span className="font-normal opacity-70">(optional)</span>
          </label>
          <input
            id="birth-name"
            type="text"
            placeholder={birth.dob ? `Chart (${birth.dob})` : 'Client name'}
            value={birth.name || ''}
            onChange={(e) => setBirth((b) => ({ ...b, name: e.target.value }))}
            className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
          />
          <p className={`text-[10px] ${mutedCls}`}>Auto-named if blank</p>
        </div>
      </div>

      {/* DST GAP / OVERLAP NOTICE (Edge Case #5) */}
      {dstCheck.hasIssue && (
        <div className="rounded-xl border border-amber-500/60 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{dstCheck.message}</span>
        </div>
      )}

      {/* COLLAPSIBLE ADVANCED DRAWER: Coordinates, Timezone & Book Edition Settings */}
      <div className={`rounded-xl border ${subCardCls}`}>
        <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setAdvancedOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 font-bold text-[11px] text-left"
          >
            <Sliders className="w-3.5 h-3.5 text-indigo-500" />
            <span>Coordinates, Timezone &amp; Book Settings</span>
            {advancedOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <div className={`flex flex-wrap items-center gap-1.5 font-mono text-[10px] ${mutedCls}`}>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3 h-3 text-indigo-500" />
              {Number(birth.lat).toFixed(4)}, {Number(birth.lon).toFixed(4)}
            </span>
            <span>•</span>
            <span>
              {birth.tzName}{effectiveOffset !== null ? ` (${formatOffsetBadge(effectiveOffset)})` : ''}
            </span>
            <span>•</span>
            <span>{ayanMode === 'hourly' ? 'Hourly' : 'Daily'} / {dashaYearDays}d</span>
          </div>
        </div>

        {advancedOpen && (
          <div className={`px-3 pb-3 pt-2 border-t grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 ${darkMode ? 'border-slate-700/80' : 'border-slate-200'}`}>
            {/* Latitude & Longitude (Text + inputMode="decimal" + DMS support, never resets to 0!) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className={`font-bold ${mutedCls}`}>Latitude / Longitude</span>
                {matchedCityPreset && (
                  <button
                    type="button"
                    onClick={() => selectCity(matchedCityPreset)}
                    className="text-[10px] text-indigo-500 font-bold hover:underline"
                  >
                    Reset city
                  </button>
                )}
              </div>
              <div className="flex gap-1">
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="Lat (e.g. 23.02 or 23N01)"
                  aria-label="Latitude"
                  aria-invalid={Boolean(validation.errors.lat)}
                  value={latRaw}
                  onChange={(e) => handleCoordChange('lat', e.target.value)}
                  onBlur={() => handleCoordBlur('lat')}
                  className={`w-1/2 px-2 py-1.5 rounded-lg border font-mono ${
                    validation.errors.lat ? 'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300' : inputCls
                  }`}
                />
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="Lon (e.g. 72.57 or 72E34)"
                  aria-label="Longitude"
                  aria-invalid={Boolean(validation.errors.lon)}
                  value={lonRaw}
                  onChange={(e) => handleCoordChange('lon', e.target.value)}
                  onBlur={() => handleCoordBlur('lon')}
                  className={`w-1/2 px-2 py-1.5 rounded-lg border font-mono ${
                    validation.errors.lon ? 'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300' : inputCls
                  }`}
                />
              </div>
              {(validation.errors.lat || validation.errors.lon) && (
                <p className="text-[10px] font-bold text-rose-500">{validation.errors.lat || validation.errors.lon}</p>
              )}
              {!validation.errors.lat && validation.warnings.polarLat && (
                <p className="text-[10px] text-amber-600 dark:text-amber-300">{validation.warnings.polarLat}</p>
              )}
            </div>

            {/* Timezone & Manual UTC Offset (step="any" text input for Nepal 5.75 / LMT) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className={`font-bold ${mutedCls}`}>Timezone &amp; UTC Offset</span>
                {tzOverrideRaw !== '' && (
                  <button
                    type="button"
                    onClick={() => { setTzOverrideRaw(''); setBirth((b) => ({ ...b, tzOverride: '' })); }}
                    className="text-[10px] text-indigo-500 font-bold hover:underline"
                  >
                    Auto DST
                  </button>
                )}
              </div>
              <div className="flex gap-1">
                <select
                  aria-label="Timezone"
                  value={birth.tzName || 'Asia/Kolkata'}
                  onChange={(e) => {
                    setTzOverrideRaw('');
                    setBirth((b) => ({ ...b, tzName: e.target.value, tzOverride: '' }));
                  }}
                  className={`w-2/3 px-2 py-1.5 rounded-lg border ${inputCls}`}
                >
                  {birth.tzName && !TIMEZONE_PRESETS.some((t) => t.tz === birth.tzName) && (
                    <option value={birth.tzName}>{birth.tzName} (Custom)</option>
                  )}
                  {TIMEZONE_PRESETS.map((t) => <option key={t.tz} value={t.tz}>{t.label}</option>)}
                </select>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="UTC±h"
                  aria-label="Manual UTC offset in hours"
                  aria-invalid={Boolean(validation.errors.tzOverride)}
                  title="Optional manual UTC offset in hours (e.g. 5.5, 5.75, -5)"
                  value={tzOverrideRaw}
                  onChange={(e) => handleTzOverrideChange(e.target.value)}
                  className={`w-1/3 px-2 py-1.5 rounded-lg border font-mono ${
                    validation.errors.tzOverride ? 'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300' : inputCls
                  }`}
                />
              </div>
              {validation.errors.tzOverride ? (
                <p className="text-[10px] font-bold text-rose-500">{validation.errors.tzOverride}</p>
              ) : (
                <p className={`text-[10px] font-mono ${mutedCls}`}>
                  Effective: {effectiveOffset !== null ? formatOffsetBadge(effectiveOffset) : '—'}
                  {birth.tzName === 'Asia/Kolkata' && birth.dob >= '1942-09-01' && birth.dob <= '1945-10-15' && !tzOverrideRaw ? ' (WWII War Time)' : ''}
                </p>
              )}
            </div>

            {/* Book Edition Preset */}
            <label className="space-y-1">
              <span className={`font-bold ${mutedCls}`}>Book Edition Preset</span>
              <select
                value={bookPresetValue}
                onChange={(e) => {
                  if (e.target.value === 'yth2') {
                    setAyanMode('hourly');
                    setDashaYearDays(365.25);
                    if (notify) notify('Applied YTH 2nd Ed. / True Astrology v4.3 preset (Hourly + 365.25d).');
                  } else if (e.target.value === 'classic') {
                    setAyanMode('daily');
                    setDashaYearDays(365.2422);
                    if (notify) notify('Applied Key to Learn / Kalamsa Classic preset (Daily + 365.2422d).');
                  }
                }}
                className={`w-full px-2 py-1.5 rounded-lg border ${inputCls}`}
              >
                <option value="yth2">YTH 2nd Ed. / True Astrology (Hourly + 365.25d)</option>
                <option value="classic">Key to Learn / Kalamsa Classic (Daily + 365.2422d)</option>
                <option value="custom">Custom (Fine-Tune Right)</option>
              </select>
            </label>

            {/* Ayanamsa & Dasha Year Fine-Tune */}
            <div className="space-y-1">
              <span className={`font-bold ${mutedCls}`}>Ayanamsa &amp; Dasha Year</span>
              <div className="flex gap-1">
                <select
                  aria-label="Khullar Ayanamsa mode"
                  value={ayanMode}
                  onChange={(e) => setAyanMode(e.target.value)}
                  className={`w-1/2 px-2 py-1.5 rounded-lg border ${inputCls}`}
                >
                  <option value="hourly">Hourly (B2)</option>
                  <option value="daily">Daily (B3)</option>
                </select>
                <select
                  aria-label="Dasha Year Length"
                  value={dashaYearDays}
                  onChange={(e) => setDashaYearDays(Number(e.target.value))}
                  className={`w-1/2 px-2 py-1.5 rounded-lg border ${inputCls}`}
                >
                  <option value={365.2422}>365.2422d</option>
                  <option value={365.25}>365.25d</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* CLEAR FOOTER ACTION BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className={`text-[11px] ${mutedCls}`}>
          {!validation.valid ? (
            <span className="font-bold text-rose-500">
              Fix {validation.errorCount} highlighted field{validation.errorCount > 1 ? 's' : ''} to update chart calculations.
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
              <Check className="w-3.5 h-3.5" /> Ready — chart &amp; draft update automatically
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(birth.isApproxTime || validation.warnings.roundedTime) && onOpenEasyBtr && (
            <button
              type="button"
              disabled={!validation.valid}
              onClick={onOpenEasyBtr}
              className="px-3 py-1.5 rounded-xl border border-indigo-500/50 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 font-bold inline-flex items-center gap-1 hover:bg-indigo-500/20 disabled:opacity-40"
            >
              <Sparkles className="w-3.5 h-3.5" /> {simpleMode ? 'Narrow Approximate Time' : 'Rectify Approx Time'} <ArrowRight className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            disabled={!validation.valid}
            onClick={onDone}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-bold inline-flex items-center gap-1"
          >
            {simpleMode ? 'Save & View My Summary' : 'Done & Close Form'}
          </button>
        </div>
      </div>
    </div>
  );
}
