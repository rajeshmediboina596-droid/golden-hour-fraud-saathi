import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { t } from '../../lib/i18n';
import { link, PAGES, type Route } from '../../lib/route';
import type { Lang } from '../../lib/types';
import { CloseIcon, MuteIcon, PhoneIcon, ShieldIcon, SpeakerIcon } from '../Icons';
import { LanguagePicker } from '../LanguagePicker';
import { TextSizeToggle } from '../TextSizeToggle';


interface Props {
  lang: Lang;
  onLang: (l: Lang) => void;
  sound: boolean;
  onSound: () => void;
  scale: number;
  onScale: (v: number) => void;
  /** show the page links */
  nav: boolean;
  /** the page being shown (marked in the links) */
  route: Route;
  /** progress strip under the bar on the complaint screens */
  strip?: ReactNode;
}

function MenuIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden focusable={false}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

/** The site bar: brand, section links (desktop), sound / text size / language, Call 1930, and a menu on phones. */
export function SiteHeader({ lang, onLang, sound, onSound, scale, onScale, nav, route, strip }: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // a new page closes the menu
  useEffect(() => {
    setOpen(false);
  }, [route]);

  // Desktop links that don't fit next to the controls (long labels in some languages) move into the
  // menu, instead of squeezing the text-size button and pushing "Call 1930" off the screen.
  const barRef = useRef<HTMLDivElement>(null);
  const brandRef = useRef<HTMLAnchorElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const toolsRef = useRef<HTMLDivElement>(null);
  const [crowded, setCrowded] = useState(false);
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!nav || !bar || typeof ResizeObserver === 'undefined') return;
    const check = () => {
      const links = navRef.current;
      const tools = toolsRef.current;
      if (!links || !tools || getComputedStyle(links).display === 'none') return setCrowded(false);
      const cs = getComputedStyle(bar);
      const room = bar.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      // the tools' own width, without the menu button (it only shows when crowded)
      const toolsW = [...tools.children].reduce((w, el) => (el.getAttribute('data-testid') === 'menu-toggle' ? w : w + (el as HTMLElement).offsetWidth + 6), 0);
      const need = (brandRef.current?.offsetWidth ?? 0) + 16 + links.scrollWidth + toolsW + 16;
      setCrowded(need > room);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(bar);
    if (navRef.current) ro.observe(navRef.current);
    return () => ro.disconnect();
  }, [nav, lang, scale]);

  const iconBtn =
    'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink-900 text-white" data-testid="site-header">
      <div ref={barRef} className="mx-auto flex h-16 w-full max-w-6xl items-center gap-0.5 px-2 min-[360px]:gap-1 min-[360px]:px-3 min-[390px]:gap-1.5 sm:px-4 lg:gap-2 lg:px-8">
        <a ref={brandRef} {...link('/')} className="flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-xl pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white" aria-label="Saathi">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-inner" aria-hidden>
            <ShieldIcon size={22} />
          </span>
          <span className="hidden min-[420px]:block">
            <span className="block font-display text-[20px] font-bold leading-none tracking-[-0.01em]">Saathi</span>
            <span className="mt-0.5 hidden text-[12px] leading-tight text-brand-100 xl:block">{t(lang, 'app.tagline')}</span>
          </span>
        </a>

        {nav && (
          <nav
            ref={navRef}
            aria-label={t(lang, 'nav.menu')}
            aria-hidden={crowded || undefined}
            className={`ml-4 hidden items-center xl:flex ${crowded ? 'pointer-events-none invisible absolute' : ''}`}
          >
            {PAGES.map(([id, key]) => (
              <a
                key={id}
                {...link(id)}
                aria-current={route === id ? 'page' : undefined}
                className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-lg px-3 text-[15px] font-semibold text-stone-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white aria-[current=page]:bg-white/10 aria-[current=page]:text-white"
              >
                {t(lang, key)}
              </a>
            ))}
          </nav>
        )}

        <div ref={toolsRef} className="ml-auto flex shrink-0 items-center gap-0.5 min-[360px]:gap-1 lg:gap-1.5">
          <button
            type="button"
            onClick={onSound}
            aria-pressed={sound}
            aria-label={sound ? t(lang, 'sound.on') : t(lang, 'sound.off')}
            title={sound ? t(lang, 'sound.on') : t(lang, 'sound.off')}
            className={iconBtn}
            data-testid="sound-toggle"
          >
            {sound ? <SpeakerIcon size={22} /> : <MuteIcon size={22} />}
          </button>
          <TextSizeToggle lang={lang} scale={scale} onChange={onScale} />
          <LanguagePicker lang={lang} onChange={onLang} variant="compact" />
          <a
            href="tel:1930"
            data-testid="header-call-1930"
            className="ml-1 hidden min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-danger-600 px-4 text-[15px] font-bold text-white transition hover:bg-danger-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-danger-600/40 lg:inline-flex"
          >
            <PhoneIcon size={18} /> {t(lang, 'btn.call1930')}
          </a>
          {nav && (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="site-menu"
              aria-label={open ? t(lang, 'nav.close') : t(lang, 'nav.menu')}
              className={`${iconBtn} ${crowded ? '' : 'xl:hidden'}`}
              data-testid="menu-toggle"
            >
              {open ? <CloseIcon size={22} /> : <MenuIcon />}
            </button>
          )}
        </div>
      </div>

      {nav && open && (
        <nav id="site-menu" aria-label={t(lang, 'nav.menu')} className={`border-t border-white/10 bg-ink-900 ${crowded ? '' : 'xl:hidden'}`} data-testid="site-menu">
          <ul className="mx-auto max-w-6xl px-3 py-2 sm:px-4">
            {([['/', 'page.home'], ...PAGES] as const).map(([id, key]) => (
              <li key={id}>
                <a
                  {...link(id)}
                  aria-current={route === id ? 'page' : undefined}
                  onClickCapture={() => setOpen(false)}
                  className="flex min-h-[52px] items-center rounded-xl px-3 text-[17px] font-semibold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white aria-[current=page]:bg-white/10 aria-[current=page]:text-amber-200"
                >
                  {t(lang, key)}
                </a>
              </li>
            ))}
            <li className="py-2">
              <a
                href="tel:1930"
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-danger-600 px-4 text-[17px] font-bold text-white hover:bg-danger-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-danger-600/40"
              >
                <PhoneIcon size={20} /> {t(lang, 'btn.call1930')}
              </a>
            </li>
          </ul>
        </nav>
      )}
      {strip}
    </header>
  );
}
