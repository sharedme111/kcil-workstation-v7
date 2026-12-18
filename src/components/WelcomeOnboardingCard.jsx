import React from 'react';
import { ArrowRight, Calendar, Clock, Sparkles, UserPlus } from 'lucide-react';
import { getThemeTokens } from './ui.jsx';

export default function WelcomeOnboardingCard({
  onEnterOwnDetails,
  onApproxTimeHelp,
  onExploreSample,
  darkMode,
}) {
  const { cardCls, subCardCls, btnSoftCls, mutedCls } = getThemeTokens(darkMode);

  return (
    <section className={`rounded-2xl border p-5 shadow-md space-y-4 ${darkMode ? 'bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-900 border-indigo-700/60' : 'bg-gradient-to-br from-indigo-50 via-white to-white border-indigo-200'}`}>
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[11px] font-bold">
          <Sparkles className="w-3 h-3" /> Welcome — No Astrology Knowledge Needed
        </div>
        <h2 className="text-base sm:text-lg font-extrabold tracking-tight">
          Find out what your birth chart supports — and the clearest windows when it can happen
        </h2>
        <p className={`text-xs max-w-2xl leading-relaxed ${mutedCls}`}>
          Right now you are previewing a sample chart so you can see how the app works. Enter your own birth date, time, and city to get your personal summary in plain English—you can switch to <b>Pro Mode</b> anytime for full astrology tables.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
        <button
          type="button"
          onClick={onEnterOwnDetails}
          className="p-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-left space-y-1 shadow-sm transition"
        >
          <div className="font-extrabold flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5"><UserPlus className="w-4 h-4" /> Enter My Birth Details</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </div>
          <p className="text-[11px] text-indigo-100 leading-snug">
            Just 4 simple fields: birth date, birth time (AM/PM works), gender, and birth city.
          </p>
        </button>

        <button
          type="button"
          onClick={onApproxTimeHelp}
          className={`p-3.5 rounded-xl border text-left space-y-1 transition hover:border-indigo-500 ${cardCls}`}
        >
          <div className="font-extrabold flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5"><Clock className="w-4 h-4 text-indigo-500" /> Approximate Birth Time?</span>
            <ArrowRight className="w-4 h-4 text-indigo-500 shrink-0" />
          </div>
          <p className={`text-[11px] leading-snug ${mutedCls}`}>
            Only know your birth time within ±15 minutes? Use simple family facts to narrow it down first.
          </p>
        </button>

        <button
          type="button"
          onClick={onExploreSample}
          className={`p-3.5 rounded-xl border text-left space-y-1 transition hover:border-indigo-500 ${subCardCls}`}
        >
          <div className="font-extrabold flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5"><Calendar className="w-4 h-4 text-emerald-500" /> Explore Sample Chart First</span>
            <ArrowRight className="w-4 h-4 text-emerald-500 shrink-0" />
          </div>
          <p className={`text-[11px] leading-snug ${mutedCls}`}>
            Keep browsing the pre-loaded sample profile to see how life summaries and date ranges look.
          </p>
        </button>
      </div>
    </section>
  );
}
