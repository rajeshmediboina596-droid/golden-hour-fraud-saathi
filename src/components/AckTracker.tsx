import { useState } from 'react';
import { t, type StrKey } from '../lib/i18n';
import { loadAck, loadSteps, saveAck, saveSteps } from '../lib/storage';
import type { Lang } from '../lib/types';
import { CheckIcon } from './Icons';

const STEPS: StrKey[] = ['ack.step1', 'ack.step2', 'ack.step3', 'ack.step4'];

export function AckTracker({ lang, onAckChange }: { lang: Lang; onAckChange: (ack: string) => void }) {
  const [ack, setAck] = useState(loadAck);
  const [draft, setDraft] = useState(ack);
  const [steps, setSteps] = useState<boolean[]>(() => {
    const s = loadSteps();
    return STEPS.map((_, i) => s[i] ?? false);
  });

  const commit = () => {
    saveAck(draft);
    const v = loadAck();
    setAck(v);
    setDraft(v);
    onAckChange(v);
  };

  return (
    <section aria-labelledby="ack-title" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card" data-testid="ack-tracker">
      <h2 id="ack-title" className="mb-2 text-lg font-bold text-ink-900">
        {t(lang, 'ack.title')}
      </h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          commit();
        }}
      >
        <label htmlFor="ack-input" className="mb-1 block text-[15px] font-semibold text-slate-700">
          {t(lang, 'ack.label')}
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            id="ack-input"
            data-testid="ack-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            // a number typed but never "saved" (the person switched to the dialer) is kept anyway
            onBlur={() => draft.trim() && draft !== ack && commit()}
            placeholder={t(lang, 'ack.placeholder')}
            inputMode="numeric"
            autoComplete="off"
            className="h-12 min-w-[11rem] flex-1 rounded-xl border border-slate-300 px-3 text-base text-ink-900 placeholder:text-slate-500 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
          {/* max-w-full: on a 320 px phone with large text a long label (Malayalam) wraps instead of widening the page */}
          <button type="submit" data-testid="ack-save" className="min-h-[48px] max-w-full shrink-0 rounded-xl bg-brand-600 px-4 font-semibold text-white hover:bg-brand-700">
            {t(lang, 'ack.save')}
          </button>
        </div>
        {ack && (
          <div className="mt-2 rounded-xl border border-ok-600/25 bg-ok-50 px-3 py-2" data-testid="ack-saved">
            <p className="flex items-center gap-1.5 text-[14px] font-semibold text-ok-700">
              <CheckIcon size={16} className="shrink-0" /> {t(lang, 'ack.saved')}
            </p>
            <p className="nums mt-0.5 break-all font-mono text-[18px] font-semibold text-ink-900">{ack}</p>
          </div>
        )}
      </form>
      <h3 className="mb-2 mt-4 text-base font-bold text-ink-900">{t(lang, 'ack.next')}</h3>
      <ul className="space-y-2">
        {STEPS.map((k, i) => (
          <li key={k}>
            <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl p-2 hover:bg-slate-50">
              <input
                type="checkbox"
                checked={steps[i]}
                data-testid={`step-${i}`}
                onChange={(e) => {
                  const next = steps.map((v, j) => (j === i ? e.target.checked : v));
                  setSteps(next);
                  saveSteps(next);
                }}
                className="mt-1 h-5 w-5 shrink-0 accent-green-600"
              />
              <span className={`text-[15px] ${steps[i] ? 'text-slate-700 line-through' : 'text-ink-900'}`}>{t(lang, k)}</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
