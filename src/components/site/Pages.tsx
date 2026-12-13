import { useEffect, type ReactNode } from 'react';
import { LANG_NAMES, t } from '../../lib/i18n';
import { link, PAGES, type Route } from '../../lib/route';
import { LANGS, type Lang } from '../../lib/types';
import { BetaTag, isBetaLang } from '../LanguagePicker';
import { HowToVideo } from './HowToVideo';
import { BankIcon, CheckIcon, ClockIcon, DocIcon, LockIcon, MicIcon, PhoneIcon, PlayIcon, ShareIcon, ShieldIcon, SpeakerIcon, UserIcon } from '../Icons';

/*
 * The website's content pages. They explain the product to judges, partners and families;
 * the tool itself (home page) is fully translated, these pages are in English for now and
 * say so in the visitor's language.
 */

const wrap = 'mx-auto w-full max-w-[1280px] px-4 lg:px-8';
const h2 = 'text-balance font-display text-2xl font-bold leading-tight tracking-[-0.015em] text-ink-900 sm:text-3xl';
const body = 'text-base leading-relaxed text-slate-700';

/** the English content pages (/how-it-works is drawn by App: its language wall switches the app language) */
export type ContentRoute = Exclude<Route, '/' | '/how-it-works'>;

const TITLES: Record<ContentRoute, string> = {
  '/problem': 'The problem',
  '/why-voice': 'Why voice',
  '/who-its-for': 'Who it’s for',
  '/demo': 'Try the demo',
  '/demo-video': 'Demo video',
};

function PageHero({ lang, kicker, title, lead, children }: { lang: Lang; kicker: string; title: string; lead: string; children?: ReactNode }) {
  return (
    <section className="bg-ink-900 text-white" aria-labelledby="page-title">
      <div className={`${wrap} py-10 sm:py-14 lg:py-16`}>
        <p className="text-sm font-semibold text-slate-300">{kicker}</p>
        <h1 id="page-title" className="mt-2 max-w-[22ch] text-balance font-display text-3xl font-extrabold leading-[1.08] tracking-[-0.02em] text-white sm:text-4xl lg:text-5xl">
          {title}
        </h1>
        <p className="mt-4 max-w-[62ch] text-pretty text-base leading-relaxed text-slate-300">{lead}</p>
        {lang !== 'en' && (
          <p lang={lang} className="mt-4 inline-flex rounded-full border border-white/15 px-3 py-1 text-sm text-slate-300" data-testid="en-only">
            {t(lang, 'page.enOnly')}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}

function Block({ id, title, children, tone = 'page' }: { id: string; title: string; children: ReactNode; tone?: 'page' | 'white' }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`scroll-mt-20 py-10 sm:py-14 ${tone === 'white' ? 'border-y border-slate-200 bg-white' : ''}`}>
      <div className={`${wrap} grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16`}>
        <h2 id={`${id}-title`} className={h2}>
          {title}
        </h2>
        <div className="min-w-0 space-y-4">{children}</div>
      </div>
    </section>
  );
}

function Points({ items }: { items: Array<[string, string, typeof MicIcon?]> }) {
  return (
    <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
      {items.map(([title, text, Icon]) => (
        <li key={title} className="flex gap-3">
          {Icon ? <Icon size={20} className="mt-1 shrink-0 text-brand-600" /> : <span className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-brand-600" aria-hidden />}
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold leading-snug text-ink-900">{title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function NextSteps({ lang, current }: { lang: Lang; current: Route }) {
  return (
    <nav aria-label="More pages" className="border-t border-slate-200 bg-white">
      <div className={`${wrap} flex flex-wrap items-center gap-3 py-8`}>
        <a
          {...link('/')}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
        >
          <MicIcon size={18} /> {t(lang, 'home.title')}
        </a>
        {PAGES.filter(([p]) => p !== current).map(([p, key]) => (
          <a
            key={p}
            {...link(p)}
            className="inline-flex min-h-[48px] items-center rounded-xl border border-slate-300 px-4 text-sm font-semibold text-ink-900 hover:border-brand-600 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
          >
            {t(lang, key)}
          </a>
        ))}
      </div>
    </nav>
  );
}

// ---------------------------------------------------------------- the problem

function ProblemPage({ lang }: { lang: Lang }) {
  const stats: Array<[string, string]> = [
    ['24 lakh+', 'financial-fraud complaints on the national cybercrime portal in 2025'],
    ['₹22,495 cr', 'reported lost to financial fraud in 2025'],
    ['~6,600', 'complaints every day, on average'],
    ['₹11,158 cr', 'saved through 1930 across 32.80 lakh complaints (till 30 June 2026)'],
  ];
  return (
    <>
      <PageHero
        lang={lang}
        kicker="The problem"
        title="Stolen money can often be saved, but only in the first minutes."
        lead="When a UPI or fake bank-call fraud happens, the money is usually moved on fast. The 1930 helpline can get banks to hold what is left, but only if the victim reports quickly and with exact details. Panic makes that very hard."
      />
      <Block id="golden-hour" title="The golden hour">
        <p className={body}>
          Fraudsters move stolen money onward, often through several accounts, soon after it leaves the victim's account. A complaint on 1930 or cybercrime.gov.in flags the transaction to the banks in the
          chain, which can then put a hold on money that has not moved yet.
        </p>
        <p className={body}>The sooner that complaint arrives, and the more exact it is, the more can be held. After a few hours, much of it is usually gone.</p>
      </Block>
      <Block id="numbers" title="By the numbers" tone="white">
        <dl className="grid gap-4 sm:grid-cols-2">
          {stats.map(([v, l]) => (
            <div key={l} className="flex flex-col-reverse rounded-2xl border border-slate-200 p-5">
              <dt className="mt-1 text-sm leading-snug text-slate-700">{l}</dt>
              <dd className="nums font-display text-3xl font-extrabold leading-none tracking-[-0.02em] text-ink-900">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs leading-snug text-slate-700">{t(lang, 'stats.source')}</p>
        <p className={body}>The second number is the hopeful one: fast reporting works. Saathi exists to make more reports fast and complete.</p>
      </Block>
      <Block id="call" title="What goes wrong on the call">
        <Points
          items={[
            ['The UTR is buried in an SMS', '1930 asks for the transaction reference (UTR). It sits inside a long bank SMS that a frightened person cannot find.', HashLike],
            ['The fraudster’s ID is forgotten', 'The UPI ID or phone number was on screen for a few seconds, or in a call log nobody thinks to check.', UserIcon],
            ['Time and amount get mixed up', 'Several debits, rounded amounts and “a little while ago” slow the officer down.', ClockIcon],
            ['The online form is in English', 'cybercrime.gov.in asks for structured fields in English, which many victims cannot fill alone.', DocIcon],
          ]}
        />
      </Block>
      <Block id="who-hurts" title="Who it hits hardest" tone="white">
        <p className={body}>
          Older people, first-time smartphone users and people who think in Hindi, Telugu, Tamil or another Indian language more than in English. They are targeted most, often alone when it happens, and least
          able to navigate a form while the clock runs.
        </p>
      </Block>
      <Block id="change" title="What Saathi changes">
        <p className={body}>
          Saathi does the structuring before the call. It listens to the story in the victim's own language, picks out the amount, bank, time, fraud type, the fraudster's number or UPI ID and the UTR, asks only
          for what is missing, and hands over a ready complaint, a script for the 1930 call and a letter for the bank.
        </p>
        <p className="rounded-2xl border border-warn-500/40 bg-warn-50 p-4 text-sm font-semibold leading-relaxed text-ink-900">
          Saathi does not replace 1930 or cybercrime.gov.in and cannot freeze money. It prepares the details so the official report succeeds the first time.
        </p>
      </Block>
      <NextSteps lang={lang} current="/problem" />
    </>
  );
}

function HashLike({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className={className} aria-hidden focusable={false}>
      <path d="M9 4 7 20M17 4l-2 16M4.5 9h15M3.5 15h15" />
    </svg>
  );
}

// ---------------------------------------------------------------- why voice

function WhyVoicePage({ lang }: { lang: Lang }) {
  return (
    <>
      <PageHero
        lang={lang}
        kicker="Why voice"
        title="People in panic talk. They don’t fill forms."
        lead="Saathi is built around speaking, in the language a person thinks in. One long, messy sentence already holds most of a complaint; Saathi's job is to pull it apart."
      />
      <Block id="panic" title="Panic and typing don’t mix">
        <p className={body}>
          Shaking hands, a small keyboard, an English form and a ticking clock: typing is the slowest way to report a fraud. Speaking is the fastest. “Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat
          gaye” already contains the bank, the time, the fraud type and the amount.
        </p>
      </Block>
      <Block id="phone-call" title="Reporting is already a phone call" tone="white">
        <p className={body}>
          The 1930 helpline is a voice call. Saathi prepares what to say, in short lines, and can read it out. The full-screen call coach shows one line at a time in large text, and reads the UTR and phone numbers
          digit by digit, so the call goes right on speakerphone.
        </p>
      </Block>
      <Block id="languages" title="Your language, mixed speech too">
        <Points
          items={[
            ['11 languages', `${LANGS.map((l) => LANG_NAMES[l]).join(' · ')}.`, MicIcon],
            ['Mixed speech', 'Hinglish and other code-mixed speech works: “khate se 24,999 kat gaye”, “25 vela poyindi”.', SpeakerIcon],
            ['Numbers as words', '“Pachchees hazaar”, “ఇరవై ఐదు వేలు”, “ಇಪ್ಪತ್ತೈದು ಸಾವಿರ” and “1.5 lakh” become exact amounts.', HashLike],
            ['Answers out loud', 'Replies are spoken in the same language, and every message can be replayed.', PlayIcon],
          ]}
        />
      </Block>
      <Block id="how-voice-works" title="How the voice works" tone="white">
        <Points
          items={[
            ['No key, no account', 'Speech recognition runs in the browser (Chrome, Edge, Android Chrome). Saathi works with no API keys at all.', CheckIcon],
            ['Better Indian voices, optional', 'With a Sarvam AI key on the server, Saathi uses Indian-language speech-to-text and voices; if that fails it falls back to the browser silently.', SpeakerIcon],
            ['Typing always works', 'If the mic is blocked, unsupported or offline, the same flow works by typing. After the first visit it works without internet.', DocIcon],
            ['Large text and read-aloud', 'A text-size control, read-aloud everywhere, and a call coach for the call itself.', ClockIcon],
          ]}
        />
      </Block>
      <Block id="voice-safety" title="Safe by design">
        <p className={body}>
          Saathi never asks for an OTP, PIN, CVV or password. If someone says or pastes one anyway, it is hidden on screen and left out of the complaint, the script, the letter and anything shared.
        </p>
      </Block>
      <NextSteps lang={lang} current="/why-voice" />
    </>
  );
}

// ---------------------------------------------------------------- who it's for

function WhoPage({ lang }: { lang: Lang }) {
  return (
    <>
      <PageHero
        lang={lang}
        kicker="Who it’s for"
        title="For the person who was just cheated, and everyone who helps them."
        lead="Saathi is free for the people it serves. It is designed to be put in front of them by the organisations they already trust."
      />
      <Block id="victims" title="People who were just cheated">
        <Points
          items={[
            ['Older people', 'Big text, a big mic, one question at a time, and answers read aloud.', UserIcon],
            ['People who think in their own language', '11 Indian languages, mixed speech, and a complaint that comes out in the English the portal needs.', MicIcon],
            ['First-time smartphone users', 'No app to install, no account, no sign-up. A link or a QR code is enough.', PhoneIcon],
            ['Small traders and gig workers on UPI', 'Collect-request, QR and “sent by mistake” scams are covered, with the steps to protect the account first.', BankIcon],
          ]}
        />
      </Block>
      <Block id="families" title="Families and helpers" tone="white">
        <p className={body}>
          Often a son or daughter in another city makes the 1930 call. “Send to family” shares the script and the complaint on WhatsApp or the phone's share sheet, with OTP and card numbers removed, so someone they
          trust can call for them.
        </p>
      </Block>
      <Block id="partners" title="Organisations that can bring Saathi to people">
        <p className={body}>These are the groups we plan to pilot with. None of them is a partner yet.</p>
        <Points
          items={[
            ['Banks', 'QR posters in branches, a link in fraud-alert SMS and customer-awareness campaigns, so customers prepare their complaint before calling.', BankIcon],
            ['State cyber cells and police helpdesks', 'A QR code at the front desk so complainants arrive with every detail ready.', ShieldIcon],
            ['NGOs and senior-citizen associations', 'Awareness sessions where people practise with the sample in their language.', UserIcon],
            ['UPI apps and telecom operators', 'A link from in-app “report fraud” flows; approved integrations later.', ShareIcon],
          ]}
        />
      </Block>
      <Block id="pilot" title="How a pilot works" tone="white">
        <ol className="space-y-3">
          {[
            'Share a link or print a QR code. Nothing to install, nothing to configure.',
            'People use it in their language. Everything stays on their phone; Saathi stores nothing on a server.',
            'We measure two things: time to a complete complaint, and the share of 1930 calls with all details on the first try.',
            'Collect feedback in local languages and have native speakers review the translations.',
          ].map((s, i) => (
            <li key={s} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 font-display font-bold text-white" aria-hidden>
                {i + 1}
              </span>
              <span className={`${body} min-w-0 pt-0.5`}>{s}</span>
            </li>
          ))}
        </ol>
      </Block>
      <Block id="cost" title="What it costs">
        <p className={body}>
          Nothing for the people who use it. Saathi runs in the browser with no API keys. The optional Sarvam AI layer (Indian-language voices, speech-to-text, translation) is pay-per-use on the server and can be
          switched off; the app keeps working without it.
        </p>
      </Block>
      <NextSteps lang={lang} current="/who-its-for" />
    </>
  );
}

// ---------------------------------------------------------------- demo

function DemoPage({ lang }: { lang: Lang }) {
  const steps: Array<[string, string, typeof MicIcon]> = [
    ['The story is heard', 'The sample story plays as if spoken: a fake SBI call, an OTP shared, ₹24,999 gone.', MicIcon],
    ['The checklist fills itself', 'Amount, bank, time and fraud type are picked out and ticked off.', CheckIcon],
    ['One short question', 'Saathi asks only for what is missing: the fraudster’s number.', SpeakerIcon],
    ['The bank SMS is pasted', 'The UTR and account number are read out of a real-looking debit SMS.', DocIcon],
    ['A ready complaint', 'The golden-hour timer, Call 1930, the call script and coach, the complaint, the bank letter and Send to family.', PhoneIcon],
  ];
  return (
    <>
      <PageHero
        lang={lang}
        kicker="Try the demo"
        title="See a fraud story become a ready complaint in about 30 seconds."
        lead="No microphone needed. Pick a language and Saathi plays the whole flow with a sample story and a sample bank SMS. Nothing you see is sent anywhere."
      />
      <section aria-labelledby="watch-title" className="bg-ink-900 pb-12">
        <div className={`${wrap} grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:items-center lg:gap-12`}>
          <div>
            <h2 id="watch-title" className="font-display text-2xl font-bold leading-tight text-white sm:text-3xl">
              Watch how to use it
            </h2>
            <p className="mt-2 text-base leading-relaxed text-slate-300">A two-minute walkthrough with captions: speak, prepare the complaint, call 1930.</p>
            <a {...link('/demo-video')} className="mt-3 inline-flex min-h-[44px] items-center text-sm font-semibold text-white underline underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
              Chapters and details
            </a>
          </div>
          <HowToVideo />
        </div>
      </section>
      <Block id="samples" title="Pick a language">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="demo-samples">
          {LANGS.map((l) => (
            <li key={l}>
              {/* a full page load: the sample starts from ?sample= on load */}
              <a
                href={`/?sample=${l}`}
                data-testid={`demo-sample-${l}`}
                className="flex min-h-[64px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 shadow-card transition hover:border-brand-600 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
              >
                <span lang={l} className="lang-name text-lg font-semibold text-ink-900">
                  {LANG_NAMES[l]}
                  {isBetaLang(l) && <BetaTag lang="en" className="text-slate-600" />}
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
                  <PlayIcon size={16} /> Run sample
                </span>
              </a>
            </li>
          ))}
        </ul>
      </Block>
      <Block id="what-youll-see" title="What you’ll see" tone="white">
        <ol className="space-y-4">
          {steps.map(([title, text, Icon], i) => (
            <li key={title} className="flex gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 font-display font-bold text-white" aria-hidden>
                {i + 1}
              </span>
              <div className="min-w-0">
                <h3 className="flex items-center gap-2 font-display text-base font-bold leading-snug text-ink-900">
                  <Icon size={18} className="shrink-0 text-brand-600" /> <span className="sr-only">{i + 1}. </span>
                  {title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-700">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Block>
      <Block id="sample-sms" title="The sample bank SMS">
        <p className={body}>Copy this into Saathi when it asks for the debit SMS, or paste your own (an OTP inside it is hidden automatically).</p>
        <pre className="overflow-x-auto whitespace-pre-wrap rounded-2xl bg-ink-900 p-4 text-sm leading-relaxed text-slate-200 [overflow-wrap:anywhere]">
          Dear UPI user A/C X4821 debited by 24999.00 on date 27Nov26 trf to RAKESH SHARMA Refno 633112345678. If not u? call 1800111109. -SBI
        </pre>
      </Block>
      <Block id="try-yourself" title="Try it yourself" tone="white">
        <Points
          items={[
            ['Speak your own story', 'Tap the mic on the home page and describe what happened, in any order.', MicIcon],
            ['Try another problem', '“My phone was stolen and someone did UPI transactions” gets one prioritised list for both.', ShieldIcon],
            ['Test the safety net', 'Type “OTP 482913”: the number is hidden and never reaches the complaint.', LockIcon],
            ['Go offline', 'Turn on airplane mode and reload: typing and the complaint builder still work.', CheckIcon],
          ]}
        />
      </Block>
      <NextSteps lang={lang} current="/demo" />
    </>
  );
}

// ---------------------------------------------------------------- demo video

function DemoVideoPage({ lang }: { lang: Lang }) {
  // chapter times match docs/video/saathi-how-to-use.srt (scripts/record-howto.mjs)
  const chapters: Array<[string, string, string]> = [
    ['0:11', 'Open Saathi', 'Any phone or computer. No app, no sign-up.'],
    ['0:23', 'Pick your language', 'Eleven Indian languages, switched with one tap.'],
    ['0:29', 'Say what happened', 'Tap the mic and tell the story in your own words.'],
    ['0:37', 'What to do first', 'Saathi answers with the steps that protect your account, then how to report.'],
    ['0:44', 'Prepare the complaint', 'The amount, bank, time and fraud type are already picked out.'],
    ['0:57', 'One question at a time', 'Only what is missing: here, the fraudster’s number.'],
    ['1:03', 'Paste the bank SMS', 'The UTR number is found automatically.'],
    ['1:18', 'Your complaint is ready', 'The golden-hour timer and the Call 1930 button.'],
    ['1:34', 'On the call', 'The script and the call coach: one line at a time, numbers digit by digit.'],
    ['1:50', 'Family, portal, bank', 'Send to family, the complaint for cybercrime.gov.in and the bank letter.'],
    ['2:04', 'After the call', 'Save the acknowledgement number and follow the next steps.'],
    ['2:11', 'OTPs stay hidden', 'Saathi never asks for an OTP or PIN and hides one if you type it.'],
    ['2:21', 'Learn more', 'The problem, why voice, who it’s for and a demo in every language.'],
  ];
  return (
    <>
      <PageHero
        lang={lang}
        kicker="Demo video"
        title="How to use Saathi, in under three minutes."
        lead="From a fraud story told in your own words to a complaint, a 1930 call script and a bank letter. With a spoken guide and captions, so it works with or without sound."
      />
      <section aria-label="Video" className="bg-ink-900 pb-12">
        <div className={wrap}>
          <HowToVideo />
          <p className="mt-3 text-sm text-slate-400">
            Recorded on the real site in offline mode (no AI keys). The microphone is simulated for the recording; everything else is the app as you will use it.
          </p>
        </div>
      </section>
      <Block id="chapters" title="Chapters">
        <ol className="divide-y divide-slate-200 border-y border-slate-200">
          {chapters.map(([time, title, text]) => (
            <li key={time} className="grid grid-cols-[4rem_minmax(0,1fr)] gap-3 py-4">
              <span className="nums font-display text-base font-bold text-brand-700">{time}</span>
              <div className="min-w-0">
                <h3 className="font-display text-base font-bold leading-snug text-ink-900">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-700">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Block>
      <NextSteps lang={lang} current="/demo-video" />
    </>
  );
}

const PAGE_COMPONENTS: Record<ContentRoute, (p: { lang: Lang }) => JSX.Element> = {
  '/problem': ProblemPage,
  '/why-voice': WhyVoicePage,
  '/who-its-for': WhoPage,
  '/demo': DemoPage,
  '/demo-video': DemoVideoPage,
};

export function ContentPage({ route, lang }: { route: ContentRoute; lang: Lang }) {
  useEffect(() => {
    document.title = `${TITLES[route]} · Saathi`;
    return () => {
      document.title = 'Saathi · Report UPI and bank-call fraud in the golden hour';
    };
  }, [route]);
  const Page = PAGE_COMPONENTS[route];
  return (
    <div className="flex flex-1 flex-col" data-testid={`page-${route.slice(1)}`}>
      <Page lang={lang} />
    </div>
  );
}
