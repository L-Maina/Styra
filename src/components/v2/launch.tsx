'use client';
import { useEffect, useState } from 'react';
import { CORE, CRESCENT_LOWER, CRESCENT_UPPER, LOGO_VIEWBOX, WORDMARK } from './logo-geometry';
import { LAUNCH_KEY as KEY } from './launch-guard';


/** The symbol's two blades in a 100×100 box (used by the small loaders). */
export const TOP = 'M71 31C71 31.825 70.952 32.64 70.86 33.44C69.856 26.131 63.585 20.5 56 20.5C47.716 20.5 41 27.216 41 35.5C41 38.562 41.917 41.41 43.492 43.783C41.991 45.354 41.053 47.467 41.002 49.8C40.915 49.817 40.829 49.836 40.743 49.855C33.787 46.433 29 39.276 29 31C29 19.402 38.402 10 50 10C61.598 10 71 19.402 71 31Z';
export const BOTTOM = 'M71 69C71 80.598 61.598 90 50 90C38.402 90 29 80.598 29 69C29 68.175 29.048 67.36 29.14 66.56C30.144 73.869 36.415 79.5 44 79.5C52.284 79.5 59 72.784 59 64.5C59 61.438 58.083 58.59 56.508 56.217C58.047 54.606 58.995 52.424 59 50.021C66.095 53.391 71 60.623 71 69Z';

/**
 * The Orbital Reveal (STYRA motion system, section 2). Real logo geometry, never redrawn:
 * the core sharpens in, the two crescents orbit out from behind it and settle into the S, the symbol
 * glides into place as the wordmark is unmasked, then the logo eases forward and the app shows through.
 * About 1.2 s, CSS only (globals.css, .or-*), so it plays from the first byte while the app loads below.
 */
export function LaunchSplash() {
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.launchAt) return; // frozen frame for review: stays on screen
    const seen = Boolean(root.dataset.v2Launched);
    if (!seen) {
      try {
        localStorage.setItem(KEY, '1');
      } catch {}
    }
    const id = setTimeout(() => setGone(true), seen ? 0 : Math.max(0, 1250 - performance.now()));
    return () => clearTimeout(id);
  }, []);

  if (gone) return null;
  return (
    <div className="v2-splash" aria-hidden>
      <div className="or-glow" />
      <svg viewBox={LOGO_VIEWBOX} className="or-logo">
        <g className="or-symbol">
          <path className="or-crescent" d={CRESCENT_UPPER} />
          <path className="or-crescent is-lower" d={CRESCENT_LOWER} />
          <path className="or-core" d={CORE} />
        </g>
        <path className="or-word" d={WORDMARK} />
      </svg>
    </div>
  );
}
