import { describe, expect, it } from 'vitest';
import { PAGES, routeOf } from '../lib/route';

describe('routeOf: real paths to the website pages', () => {
  it('knows every page, including /how-it-works (what used to sit below the mic on home)', () => {
    for (const path of ['/', '/how-it-works', '/problem', '/why-voice', '/who-its-for', '/demo', '/demo-video']) {
      expect(routeOf(path)).toBe(path);
    }
  });

  it('ignores trailing slashes', () => {
    expect(routeOf('/how-it-works/')).toBe('/how-it-works');
    expect(routeOf('/problem//')).toBe('/problem');
    expect(routeOf('')).toBe('/');
  });

  it('sends unknown paths home instead of a blank page', () => {
    expect(routeOf('/no-such-page')).toBe('/');
    expect(routeOf('/How-It-Works')).toBe('/');
  });

  it('lists /how-it-works first in the site menu, labelled with an existing translated key', () => {
    expect(PAGES[0]).toEqual(['/how-it-works', 'nav.how']);
    expect(new Set(PAGES.map(([p]) => p)).size).toBe(PAGES.length);
  });
});
