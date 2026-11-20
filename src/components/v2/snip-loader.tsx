'use client';
import { motion } from 'framer-motion';
import { t } from '@/core/copy';
import { ease } from '@/lib/motion';
import { CORE, CRESCENT_LOWER, CRESCENT_UPPER } from './logo-geometry';

/** A square box around the symbol in the lockup's coordinates (centre -90.107, 50). */
const SYMBOL_BOX = '-152.607 -12.5 125 125';

/**
 * The orbit loader (STYRA motion system, sections 3 and 4): the logo's two crescents orbit the
 * terracotta core while the core breathes. Real logo geometry. `pace` is 'work' (about 1.2 s a turn,
 * buttons and pages) or 'search' (about 2.8 s, finding specialists). Reduced motion: still mark, the
 * core fades gently instead (global rules).
 */
export function SnipLoader({ size = 28, label, className = '', pace = 'work' }: { size?: number; label?: string; className?: string; pace?: 'work' | 'search' }) {
  return (
    <span role="status" aria-label={label ?? t('system.loading')} className={`inline-grid place-items-center ${className}`}>
      <svg viewBox={SYMBOL_BOX} width={size} height={size} aria-hidden className={`orbit-loader ${pace === 'search' ? 'is-search' : ''}`}>
        <g className="orbit-ring">
          <path d={CRESCENT_UPPER} fill="currentColor" />
          <path d={CRESCENT_LOWER} fill="currentColor" />
        </g>
        <path className="orbit-core" d={CORE} />
      </svg>
    </span>
  );
}
export const OrbitLoader = SnipLoader;

export type StepState = 'todo' | 'active' | 'done';

/** "Checking your time", "Holding your slot", ... each step snips while active and settles into a check. */
export function ProgressSteps({ steps }: { steps: { label: string; state: StepState }[] }) {
  return (
    <ol className="space-y-3 rounded-2xl bg-[var(--surface-1)] p-4" aria-live="polite">
      {steps.map((s) => (
        <li key={s.label} className={`flex items-center gap-3 text-[17px] transition-opacity ${s.state === 'todo' ? 'opacity-40' : 'opacity-100'}`}>
          <span className="grid size-7 place-items-center">
            {s.state === 'active' ? (
              <SnipLoader size={26} label={s.label} />
            ) : s.state === 'done' ? (
              <svg viewBox="0 0 24 24" className="size-6 text-[var(--success)]" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <motion.path d="M5 12.5l4.2 4.2L19 7" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, ease: ease.standard }} />
              </svg>
            ) : (
              <span aria-hidden className="size-2 rounded-full bg-foreground/40" />
            )}
          </span>
          <span className={s.state === 'active' ? 'font-semibold' : ''}>{s.state === 'active' ? `${s.label}…` : s.label}</span>
        </li>
      ))}
    </ol>
  );
}
