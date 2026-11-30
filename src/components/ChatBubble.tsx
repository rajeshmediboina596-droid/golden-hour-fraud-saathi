import type { ChatMessage } from '../lib/flow';
import { t, type StrKey } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { AlertIcon, ShieldIcon, SpeakerIcon } from './Icons';

export function messageText(m: ChatMessage, lang: Lang): string {
  // LLM replies are shown in the language they were written in; after a language switch, the i18n line
  if (m.text && m.aiLang && (m.aiLang === lang || !m.key)) return m.text;
  if (!m.key) return m.text ?? '';
  // a `field` param holds an i18n key ("fields.amount") so it follows the language too
  const params = m.params?.field ? { ...m.params, field: t(lang, m.params.field as StrKey) } : m.params;
  return t(lang, m.key, params);
}

interface Props {
  message: ChatMessage;
  lang: Lang;
  onReplay?: (text: string) => void;
  /** another assistant line follows directly: no avatar, tighter gap, so a run reads as one turn */
  grouped?: boolean;
}

export function ChatBubble({ message, lang, onReplay, grouped = false }: Props) {
  const text = messageText(message, lang);
  if (message.role === 'user') {
    return (
      <div className="flex justify-end motion-safe:animate-rise" data-testid="bubble-user">
        <p className="min-w-0 max-w-[85%] whitespace-pre-wrap [overflow-wrap:anywhere] rounded-2xl rounded-br-md bg-gradient-to-br from-brand-600 to-brand-700 px-4 py-2.5 text-[17px] leading-relaxed text-white shadow-sm">{text}</p>
      </div>
    );
  }
  const warn = message.tone === 'warn';
  return (
    <div
      className={`flex items-end gap-2 motion-safe:animate-rise ${grouped ? '-mb-1.5' : ''}`}
      data-testid="bubble-assistant"
      data-key={message.key}
      data-ai={message.aiLang ? '1' : undefined}
    >
      {grouped ? (
        <span className="w-8 shrink-0" aria-hidden />
      ) : (
        <span className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink-900 text-brand-100" aria-hidden>
          <ShieldIcon size={18} />
        </span>
      )}
      <div
        className={`min-w-0 max-w-[85%] rounded-2xl border px-4 py-2.5 text-base shadow-sm ${grouped ? '' : 'rounded-bl-md'} ${
          warn ? 'border-warn-500/50 bg-warn-50 text-ink-900' : 'border-slate-200 bg-white text-ink-900'
        }`}
      >
        <div className="flex items-start gap-2">
          {warn && <AlertIcon size={18} className="mt-1 shrink-0 text-warn-700" />}
          <p className="min-w-0 flex-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{text}</p>
          {onReplay && (
            <button
              type="button"
              onClick={() => onReplay(text)}
              className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-brand-700 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
              aria-label={t(lang, 'btn.replay')}
            >
              <SpeakerIcon size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Shown while the parser works, so the user knows they were heard. */
export function TypingBubble({ lang }: { lang: Lang }) {
  return (
    <div className="flex items-end gap-2 motion-safe:animate-rise" data-testid="typing-bubble">
      <span className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink-900 text-brand-100" aria-hidden>
        <ShieldIcon size={18} />
      </span>
      <div className="flex min-w-0 max-w-[85%] items-center gap-3 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <span className="flex shrink-0 gap-1" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-2 w-2 rounded-full bg-brand-600 motion-safe:animate-dot" style={{ animationDelay: `${i * 0.15}s` }} />
          ))}
        </span>
        <span className="min-w-0 text-[15px] text-slate-700 [overflow-wrap:anywhere]">{t(lang, 'chat.thinking')}</span>
      </div>
    </div>
  );
}
