import type { ChatMessage } from '../lib/flow';
import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { AlertIcon, ShieldIcon, SpeakerIcon } from './Icons';

export function messageText(m: ChatMessage, lang: Lang): string {
  return m.key ? t(lang, m.key, m.params) : (m.text ?? '');
}

interface Props {
  message: ChatMessage;
  lang: Lang;
  onReplay?: (text: string) => void;
}

export function ChatBubble({ message, lang, onReplay }: Props) {
  const text = messageText(message, lang);
  if (message.role === 'user') {
    return (
      <div className="flex justify-end motion-safe:animate-rise" data-testid="bubble-user">
        <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-brand-600 px-4 py-2.5 text-base text-white shadow-sm">{text}</p>
      </div>
    );
  }
  const warn = message.tone === 'warn';
  return (
    <div className="flex items-end gap-2 motion-safe:animate-rise" data-testid="bubble-assistant" data-key={message.key}>
      <span className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-brand-100" aria-hidden>
        <ShieldIcon size={18} />
      </span>
      <div
        className={`max-w-[85%] rounded-2xl rounded-bl-md border px-4 py-2.5 text-base shadow-sm ${
          warn ? 'border-warn-500/50 bg-warn-50 text-navy-900' : 'border-slate-200 bg-white text-navy-900'
        }`}
      >
        <div className="flex items-start gap-2">
          {warn && <AlertIcon size={18} className="mt-1 shrink-0 text-warn-700" />}
          <p className="whitespace-pre-wrap break-words">{text}</p>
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
