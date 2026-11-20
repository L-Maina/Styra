'use client';
import { motion, useReducedMotion } from 'framer-motion';
import { t } from '@/core/copy';
import { ease } from '@/lib/motion';
import { BOTTOM, TOP } from './launch';

/** The spiral from the launch mark, shortened: it unspools from the pivot after the snip. */
const UNSPOOL =
  'M50 50 C52 47 56 47 58 50 C61 54 58 60 52 61 C44 62 39 55 41 47 C43 38 53 34 61 38 C71 43 72 57 64 65 C55 74 39 72 33 61 C26 49 31 33 45 28 C59 23 74 31 78 45 C82 60 74 76 59 81';

type Tone = 'success' | 'welcome';

/**
 * The Styra success moment, used instead of a generic tick or confetti. The S is two scissor blades: they
 * wind up, snip shut, and cut a ribbon of light whose halves fly apart in arcs. The spiral unspools from
 * the violet pivot, the pivot pulses once into a ring, and the words are cut into view left to right.
 * It only plays for a result the server has confirmed. Reduced motion: the final frame, no movement.
 */
export function StyraMoment({ title, detail, tone = 'success', size = 168 }: { title: string; detail?: string; tone?: Tone; size?: number }) {
  const reduce = useReducedMotion();
  const play = !reduce;
  const T0 = 0.05; // wind-up start
  const SNAP = 0.42; // the snip lands
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center text-center">
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden className="overflow-visible">
        <defs>
          <linearGradient id="moment-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E99A82" />
            <stop offset="100%" stopColor="#C86D51" />
          </linearGradient>
          <radialGradient id="moment-halo">
            <stop offset="0%" stopColor="#E99A82" stopOpacity="0.55" />
            <stop offset="60%" stopColor="#C86D51" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#C86D51" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Halo breathes in as the mark arrives. */}
        <motion.circle cx="50" cy="50" r="48" fill="url(#moment-halo)" initial={play ? { scale: 0.4, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.7, ease: ease.spring }} style={{ transformBox: 'view-box' }} />

        {/* The ribbon: a line of light across the blades, cut at the snip; halves fly apart in arcs. */}
        {play && (
          <>
            <motion.path d="M4 50 H50" stroke="url(#moment-g)" strokeWidth="2.2" strokeLinecap="round" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: [0, 1, 1], opacity: [0, 1, 0], x: [0, 0, -16], y: [0, 0, 10], rotate: [0, 0, -18] }} transition={{ duration: 1, times: [0, SNAP, 1], ease: ease.standard }} style={{ transformBox: 'view-box' }} />
            <motion.path d="M50 50 H96" stroke="url(#moment-g)" strokeWidth="2.2" strokeLinecap="round" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: [0, 1, 1], opacity: [0, 1, 0], x: [0, 0, 16], y: [0, 0, -10], rotate: [0, 0, 18] }} transition={{ duration: 1, times: [0, SNAP, 1], ease: ease.standard }} style={{ transformBox: 'view-box' }} />
            {/* Six short sparks at the cut: restrained, not confetti. */}
            {[0, 60, 120, 180, 240, 300].map((a, i) => (
              <motion.line
                key={a}
                x1="50"
                y1="50"
                x2="50"
                y2="44"
                stroke={i % 2 ? '#C86D51' : 'var(--glow)'}
                strokeWidth="1.6"
                strokeLinecap="round"
                transform={`rotate(${a} 50 50)`}
                initial={{ opacity: 0, pathLength: 0 }}
                animate={{ opacity: [0, 1, 0], pathLength: [0, 1, 1], y: [0, -6, -14] }}
                transition={{ duration: 0.55, delay: SNAP, ease: ease.standard }}
              />
            ))}
            {/* The spiral unspools from the pivot. */}
            <motion.path d={UNSPOOL} fill="none" stroke="url(#moment-g)" strokeWidth="1.6" strokeLinecap="round" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: [0, 1, 1, 0.35] }} transition={{ duration: 1.1, delay: SNAP + 0.12, ease: ease.standard }} />
          </>
        )}

        {/* The blades: arrive, open wide (wind-up), snip shut, settle with a little follow-through. */}
        <motion.g initial={play ? { scale: 0.5, opacity: 0, rotate: -20 } : false} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ duration: 0.5, ease: ease.spring }} style={{ transformBox: 'view-box' }}>
          <motion.path d={TOP} className="fill-foreground" style={{ transformBox: 'view-box' }} animate={play ? { rotate: [0, -34, 3, 0] } : undefined} transition={{ duration: 0.75, times: [0, SNAP - 0.05, SNAP + 0.08, 1], delay: T0, ease: ease.standard }} />
          <motion.path d={BOTTOM} className="fill-foreground" style={{ transformBox: 'view-box' }} animate={play ? { rotate: [0, 34, -3, 0] } : undefined} transition={{ duration: 0.75, times: [0, SNAP - 0.05, SNAP + 0.08, 1], delay: T0, ease: ease.standard }} />
          {/* Pivot: pulses at the snip, then a ring confirms the result. */}
          <motion.circle cx="50" cy="50" r="6" fill="url(#moment-g)" style={{ transformBox: 'view-box' }} animate={play ? { scale: [1, 1, 1.6, 1] } : undefined} transition={{ duration: 0.6, times: [0, 0.55, 0.75, 1], delay: T0 }} />
          {play && (
            <motion.circle cx="50" cy="50" r="10" fill="none" stroke={tone === 'welcome' ? 'var(--glow)' : 'var(--success)'} strokeWidth="1.5" style={{ transformBox: 'view-box' }} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: [0.6, 2.4], opacity: [0, 0.9, 0] }} transition={{ duration: 0.9, delay: SNAP + 0.1, ease: ease.standard }} />
          )}
        </motion.g>
      </svg>

      {/* Words are cut into view by a mask wipe, as if the blade just opened the paper. */}
      <motion.p
        className="moment-title mt-4 font-[family-name:var(--font-syne)] text-[clamp(24px,5vw,32px)] font-bold leading-tight tracking-[-0.01em]"
        initial={play ? ({ '--m': '100%', y: 6 } as never) : false}
        animate={{ '--m': '0%', y: 0 } as never}
        transition={{ duration: 0.7, delay: SNAP + 0.15, ease: ease.standard }}
      >
        {title}
      </motion.p>
      {detail && (
        <motion.p className="mt-2 max-w-[36ch] text-[17px] text-muted-foreground" initial={play ? { opacity: 0, y: 8 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: SNAP + 0.4, ease: ease.spring }}>
          {detail}
        </motion.p>
      )}
      {tone === 'welcome' && (
        <motion.p className="mt-5 text-[15px] font-semibold text-muted-foreground" initial={play ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: SNAP + 0.6 }}>
          {t('brand.motto')}
        </motion.p>
      )}
    </div>
  );
}
