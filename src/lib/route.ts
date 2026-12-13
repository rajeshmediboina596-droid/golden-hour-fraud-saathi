import { useEffect, useState, type MouseEvent } from 'react';
import type { StrKey } from './i18n';

/**
 * A tiny router for the website's pages (no dependency): real paths with the History API.
 * Express already answers every path with index.html; vercel.json does the same on Vercel.
 */
export type Route = '/' | '/how-it-works' | '/problem' | '/why-voice' | '/who-its-for' | '/demo' | '/demo-video';

export const PAGES: Array<[Exclude<Route, '/'>, StrKey]> = [
  // everything the home page used to show below the mic: golden hour, stats, steps, features, languages, safety, FAQ
  ['/how-it-works', 'nav.how'],
  ['/problem', 'page.problem'],
  ['/why-voice', 'page.whyVoice'],
  ['/who-its-for', 'page.who'],
  ['/demo', 'page.demo'],
  ['/demo-video', 'page.video'],
];

const KNOWN = new Set<string>(['/', ...PAGES.map(([p]) => p)]);

export function routeOf(pathname: string): Route {
  const p = pathname.replace(/\/+$/, '') || '/';
  return (KNOWN.has(p) ? p : '/') as Route;
}

const EVENT = 'saathi:navigate';

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => routeOf(location.pathname));
  useEffect(() => {
    const sync = () => setRoute(routeOf(location.pathname));
    window.addEventListener('popstate', sync);
    window.addEventListener(EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(EVENT, sync);
    };
  }, []);
  return route;
}

export function navigate(to: string): void {
  const [path, hash] = to.split('#');
  if (location.pathname !== path) history.pushState({}, '', to);
  window.dispatchEvent(new Event(EVENT));
  if (hash) requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView());
  else window.scrollTo(0, 0);
}

/** <a {...link('/problem')}>: a real link (works without JS, opens in a new tab) that navigates in place on a plain click. */
export function link(to: string) {
  return {
    href: to,
    onClick: (e: MouseEvent<HTMLAnchorElement>) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      navigate(to);
    },
  };
}
