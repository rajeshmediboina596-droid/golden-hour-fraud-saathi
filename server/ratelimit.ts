import type { NextFunction, Request, Response } from 'express';

/**
 * In-memory abuse limits for /api/*. No personal data is kept: only a counter per client address, dropped
 * after its window. Limits are per server process; on Vercel each serverless instance counts on its own,
 * so there they are a best-effort brake, not a hard guarantee.
 */
export interface Limits {
  /** requests per client per minute, all /api routes except /api/health */
  perMinute: number;
  /** AI-backed requests per client per day (assist, chat, extract, stt, tts, translate) */
  perDay: number;
  /** AI-backed requests per day across all clients (protects the provider credit) */
  globalPerDay: number;
}

const num = (v: string | undefined, d: number): number => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : d;
};

export function limitsFromEnv(env: NodeJS.ProcessEnv = process.env): Limits {
  return {
    perMinute: num(env.RATE_LIMIT_PER_MINUTE, 60),
    perDay: num(env.AI_DAILY_CAP_PER_IP, 150),
    globalPerDay: num(env.AI_DAILY_CAP_GLOBAL, 5000),
  };
}

const AI_ROUTES = new Set(['/assist', '/chat', '/extract', '/stt', '/tts', '/translate']);
const MINUTE = 60_000;
const DAY = 86_400_000;
const MAX_CLIENTS = 20_000;

interface Counter {
  n: number;
  resetAt: number;
}

function hit(map: Map<string, Counter>, key: string, windowMs: number, now: number): Counter {
  let c = map.get(key);
  if (!c || c.resetAt <= now) {
    c = { n: 0, resetAt: now + windowMs };
    map.set(key, c);
  }
  c.n += 1;
  return c;
}

function prune(map: Map<string, Counter>, now: number): void {
  if (map.size < MAX_CLIENTS) return;
  for (const [k, c] of map) if (c.resetAt <= now) map.delete(k);
  // still full of live entries (an attack from many addresses): drop the oldest rather than grow
  while (map.size >= MAX_CLIENTS) map.delete(map.keys().next().value as string);
}

/** Same client, same key: IPv4-mapped IPv6 becomes IPv4, and any IPv6 address counts as its /64 network. */
export function clientKey(ip: string | undefined): string {
  if (!ip) return 'unknown';
  const v = ip.toLowerCase().replace(/^::ffff:/, '');
  if (!v.includes(':')) return v;
  const [head] = v.split('%');
  const [left, right = ''] = head.split('::');
  const l = left ? left.split(':') : [];
  const r = right ? right.split(':') : [];
  const groups = [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill('0'), ...r].map((g) => g.replace(/^0+(?=.)/, ''));
  return groups.slice(0, 4).join(':') + '::/64';
}

/** Express matches routes without case and without a trailing slash; the limiter must match them the same way. */
export const routeOf = (path: string): string => path.toLowerCase().replace(/\/+$/, '') || '/';

export function rateLimit(limits: Limits, clock: () => number = Date.now) {
  const minute = new Map<string, Counter>();
  const day = new Map<string, Counter>();
  let global: Counter = { n: 0, resetAt: 0 };

  const deny = (res: Response, retryMs: number, error: string): void => {
    res.setHeader('Retry-After', String(Math.max(1, Math.ceil(retryMs / 1000))));
    res.status(429).json({ error, aiAvailable: false, message: error });
  };

  return (req: Request, res: Response, next: NextFunction): void => {
    const route = routeOf(req.path);
    if (route === '/health') return next();
    const now = clock();
    const who = clientKey(req.ip);

    if (limits.perMinute > 0) {
      prune(minute, now);
      const m = hit(minute, who, MINUTE, now);
      if (m.n > limits.perMinute) return deny(res, m.resetAt - now, 'Too many requests. Please wait a minute.');
    }

    if (AI_ROUTES.has(route) && req.method === 'POST') {
      if (limits.perDay > 0) {
        prune(day, now);
        const d = hit(day, who, DAY, now);
        if (d.n > limits.perDay) return deny(res, d.resetAt - now, 'Daily AI limit reached. Typing and the offline guide still work.');
      }
      if (limits.globalPerDay > 0) {
        if (global.resetAt <= now) global = { n: 0, resetAt: now + DAY };
        global.n += 1;
        if (global.n > limits.globalPerDay) return deny(res, global.resetAt - now, 'Daily AI limit reached. Typing and the offline guide still work.');
      }
    }
    next();
  };
}
