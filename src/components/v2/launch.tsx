'use client';
import { useEffect, useState } from 'react';
import { t } from '@/core/copy';

const KEY = 'styra.v2.launched';
/** Runs before first paint: a repeat visit in this session, or reduced motion, never shows the splash. */
export const launchGuard = `try{if(sessionStorage.getItem('${KEY}')||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.dataset.v2Launched='1'}catch(e){}`;

export const TOP = 'M71 31C71 31.825 70.952 32.64 70.86 33.44C69.856 26.131 63.585 20.5 56 20.5C47.716 20.5 41 27.216 41 35.5C41 38.562 41.917 41.41 43.492 43.783C41.991 45.354 41.053 47.467 41.002 49.8C40.915 49.817 40.829 49.836 40.743 49.855C33.787 46.433 29 39.276 29 31C29 19.402 38.402 10 50 10C61.598 10 71 19.402 71 31Z';
export const BOTTOM = 'M71 69C71 80.598 61.598 90 50 90C38.402 90 29 80.598 29 69C29 68.175 29.048 67.36 29.14 66.56C30.144 73.869 36.415 79.5 44 79.5C52.284 79.5 59 72.784 59 64.5C59 61.438 58.083 58.59 56.508 56.217C58.047 54.606 58.995 52.424 59 50.021C66.095 53.391 71 60.623 71 69Z';
/** When the splash lifts (seconds after first paint). The CSS timeline in globals.css matches it. */
const LIFT = 3.05;

/**
 * The launch moment. Once per session, no skip, and pure CSS so it paints with the first byte of HTML
 * while the app loads underneath (no waiting for JavaScript). The beats, all in globals.css (.l-*):
 * 1. a violet pivot ignites in a soft halo;
 * 2. the two blades sweep in along arcs from opposite corners and lock into the S, with a shockwave;
 * 3. the S spins once and opens into scissors;
 * 4. the scissors snip three times; each snip cuts the light behind into a new colour (violet, blue,
 *    amber) with a soft bloom at the pivot. No lines, no trails;
 * 5. the blades close back into the S, a liquid sheen sweeps across it, and the motto rises word by word;
 * 6. the mark flies up and lands on the logo in the top bar as the splash dissolves (JavaScript sets the
 *    target; without it the splash simply fades at the same moment).
 * Freeze any moment for review with `?launch=1.8` (seconds). Reduced motion never shows it.
 */
export function LaunchSplash() {
  const [gone, setGone] = useState(false);
  const [lift, setLift] = useState<React.CSSProperties | null>(null);
  const [at, setAt] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const freeze = new URLSearchParams(location.search).get('launch');
    if (freeze) {
      delete root.dataset.v2Launched;
      const f = setTimeout(() => setAt(freeze), 0);
      return () => clearTimeout(f);
    }
    if (root.dataset.v2Launched) {
      const g = setTimeout(() => setGone(true), 0);
      return () => clearTimeout(g);
    }
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {}
    const started = performance.now();
    const wait = Math.max(0, LIFT * 1000 - started);
    const id = setTimeout(() => {
      const a = document.querySelector('[data-brand-anchor] img')?.getBoundingClientRect();
      const mark = document.querySelector('.l-mark')?.getBoundingClientRect();
      if (a && mark) {
        setLift({
          '--lx': `${a.left + a.height / 2 - (mark.left + mark.width / 2)}px`,
          '--ly': `${a.top + a.height / 2 - (mark.top + mark.height / 2)}px`,
          '--ls': `${(a.height * 1.1) / mark.height}`,
        } as React.CSSProperties);
      } else setLift({});
      setTimeout(() => setGone(true), 650);
    }, wait);
    return () => clearTimeout(id);
  }, []);

  if (gone) return null;
  const words = t('brand.motto').split(' ');
  return (
    <div className={`v2-splash${lift ? ' is-lifting' : ''}`} data-at={at ?? undefined} style={{ ...(lift ?? {}), ...(at ? ({ '--at': `${at}s` } as React.CSSProperties) : {}) }} aria-hidden>
      <div className="l-halo l-halo-violet" />
      <div className="l-halo l-halo-blue" />
      <div className="l-halo l-halo-amber" />
      <div className="l-bloom" />
      <div className="l-stack">
        <svg viewBox="0 0 100 100" className="l-mark">
          <defs>
            <linearGradient id="spiral-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E3C3DA" />
              <stop offset="100%" stopColor="#B07AA0" />
            </linearGradient>
            <linearGradient id="sheen-g" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0.85" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <clipPath id="blades-clip">
              <path d={TOP} />
              <path d={BOTTOM} />
            </clipPath>
          </defs>
          <g className="l-spin">
            <g className="l-top-in">
              <path className="l-top" d={TOP} />
            </g>
            <g className="l-bot-in">
              <path className="l-bot" d={BOTTOM} />
            </g>
            <circle className="l-pivot" cx="50" cy="50" r="5.5" />
          </g>
          {/* Liquid sheen across the closed S, clipped to the blades. */}
          <g clipPath="url(#blades-clip)">
            <rect className="l-sheen" x="-20" y="0" width="16" height="100" fill="url(#sheen-g)" />
          </g>
        </svg>
        <p className="l-motto">
          {words.map((w, i) => (
            <span key={i}>
              <span style={{ '--d': `${2.05 + i * 0.09}s` } as React.CSSProperties}>{w}</span>
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}
