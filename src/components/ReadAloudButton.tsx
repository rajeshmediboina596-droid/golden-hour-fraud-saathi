import { useEffect, useState } from 'react';
import { t } from '../lib/i18n';
import { canSpeak, hasVoice, serverVoiceOn, speak, stopSpeaking } from '../lib/speech';
import { SPEECH_LOCALE, type Lang } from '../lib/types';
import { SpeakerIcon, StopIcon } from './Icons';

export function ReadAloudButton({ lang, text, speechLang, testId, label }: { lang: Lang; text: string; speechLang?: Lang; testId?: string; label?: string }) {
  const [playing, setPlaying] = useState(false);
  const [noVoice, setNoVoice] = useState(false);
  useEffect(() => () => stopSpeaking(), []);
  if (!canSpeak()) return null;
  const locale = SPEECH_LOCALE[speechLang ?? lang];
  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        data-testid={testId}
        onClick={() => {
          if (playing) {
            stopSpeaking();
            setPlaying(false);
            return;
          }
          // Sarvam speaks every Indian language; only the device voice can be missing
          setNoVoice(!serverVoiceOn() && !hasVoice(locale));
          setPlaying(true);
          speak(text, locale, { onEnd: () => setPlaying(false) });
        }}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-[15px] font-semibold text-navy-900 hover:border-brand-600 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
      >
        {playing ? <StopIcon size={18} /> : <SpeakerIcon size={18} />}
        {playing ? t(lang, 'btn.stopReading') : (label ?? t(lang, 'btn.readAloud'))}
      </button>
      {noVoice && playing && <span className="mt-1 text-xs text-slate-700">{t(lang, 'voice.missing')}</span>}
    </span>
  );
}
