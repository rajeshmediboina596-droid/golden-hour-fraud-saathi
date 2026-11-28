import { useState } from 'react';
import { copyText } from '../lib/clipboard';
import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { CheckIcon, CopyIcon } from './Icons';

interface Props {
  lang: Lang;
  text: string;
  label?: string;
  variant?: 'primary' | 'ghost';
  testId?: string;
  className?: string;
}

export function CopyButton({ lang, text, label, variant = 'ghost', testId, className = '' }: Props) {
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle');
  const onClick = async () => {
    const ok = await copyText(text);
    setState(ok ? 'ok' : 'fail');
    window.setTimeout(() => setState('idle'), 2200);
  };
  const styles =
    variant === 'primary'
      ? 'bg-brand-600 text-white hover:bg-brand-700 shadow-card'
      : 'border border-slate-300 bg-white text-navy-900 hover:border-brand-600 hover:bg-brand-50';
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      data-copied={state === 'ok'}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 ${styles} ${className}`}
    >
      {state === 'ok' ? <CheckIcon size={18} className="shrink-0" /> : <CopyIcon size={18} className="shrink-0" />}
      <span aria-live="polite" className="min-w-0 [overflow-wrap:anywhere]">{state === 'ok' ? t(lang, 'btn.copied') : state === 'fail' ? t(lang, 'btn.copyFailed') : (label ?? t(lang, 'btn.copy'))}</span>
    </button>
  );
}
