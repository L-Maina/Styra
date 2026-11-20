'use client';
import { useEffect, useRef, useState, type ComponentProps, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { duration, ease } from '@/lib/motion';
import { base, tones, type Tone } from './ui';
import { SnipLoader } from './snip-loader';

export type FeedbackState = 'idle' | 'busy' | 'done';

const swap = {
  initial: { opacity: 0, scale: 0.7, filter: 'blur(3px)' },
  animate: { opacity: 1, scale: 1, filter: 'blur(0px)' },
  exit: { opacity: 0, scale: 0.7, filter: 'blur(3px)', transition: { duration: duration.fast * 0.8 } },
  transition: { duration: duration.fast, ease: ease.standard },
};

/** A short, optional haptic where the device supports it (Android). Never required to understand the result. */
function haptic(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {}
}

/**
 * The Magnetic Morph button (STYRA motion system, section 3).
 * Press: 0.97. Processing: the label fades and the button contracts into a circle in place, with the
 * orbit loader inside; it stays disabled so nothing is sent twice. Success (only after the server says
 * so): a check, then the button opens back out with `doneLabel` (for example "Changes saved").
 * Error: the loader stops and the label returns; the caller shows the reason inline.
 * The fill is a layer inside the button, so the morph never moves the layout around it.
 */
export function FeedbackButton({
  onAction,
  state: controlled,
  doneLabel,
  tone = 'primary',
  children,
  className,
  disabled,
  ...rest
}: Omit<ComponentProps<'button'>, 'onClick'> & { tone?: Tone; onAction?: () => Promise<boolean | void>; state?: FeedbackState; doneLabel?: string }) {
  const [own, setOwn] = useState<FeedbackState>('idle');
  const [h, setH] = useState(48);
  const ref = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const state = controlled ?? own;
  const prev = useRef(state);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  useEffect(() => {
    if (prev.current !== 'done' && state === 'done') haptic([8, 40, 12]);
    prev.current = state;
  }, [state]);

  async function run() {
    if (!onAction || state !== 'idle') return;
    if (ref.current) setH(ref.current.offsetHeight);
    haptic(6);
    setOwn('busy');
    const ok = (await onAction().catch(() => false)) !== false;
    if (!ok) return setOwn('idle');
    setOwn('done');
    timer.current = setTimeout(() => setOwn('idle'), doneLabel ? 1800 : 1200);
  }

  const contracted = state === 'busy';
  return (
    <button
      ref={ref}
      {...rest}
      onPointerDown={() => ref.current && setH(ref.current.offsetHeight)}
      onClick={onAction ? run : undefined}
      disabled={disabled || state !== 'idle'}
      aria-busy={state === 'busy'}
      aria-live="polite"
      className={cn(base, 'morph relative isolate disabled:opacity-100', tones[tone].replace(/\bbg-\S+|\bshadow-\S+|\bhover:bg-\S+/g, ''), className, disabled && state === 'idle' && 'opacity-50')}
      style={{ '--bh': `${h}px` } as CSSProperties}
    >
      {/* The fill: contracts to a circle while working, opens back out when done. */}
      <span aria-hidden className={cn('morph-fill absolute inset-0 -z-10 rounded-[inherit]', tones[tone].match(/\bbg-\S+|\bshadow-\S+|\bsheen\b/g)?.join(' '), contracted && 'is-contracted')} />
      <span className={cn('inline-flex items-center justify-center gap-2 transition-opacity duration-[var(--duration-fast)]', state === 'idle' ? 'opacity-100' : 'opacity-0')}>{children}</span>
      <AnimatePresence>
        {state === 'busy' && (
          <motion.span key="busy" className="absolute inset-0 grid place-items-center" {...swap}>
            <SnipLoader size={22} />
          </motion.span>
        )}
        {state === 'done' && (
          <motion.span key="done" className="absolute inset-0 flex items-center justify-center gap-2" {...swap}>
            <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <motion.path d="M5 12.5l4.2 4.2L19 7" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.28, ease: ease.standard, delay: 0.05 }} />
            </svg>
            {doneLabel && (
              <motion.span initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: duration.base, delay: 0.15, ease: ease.standard }}>
                {doneLabel}
              </motion.span>
            )}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
