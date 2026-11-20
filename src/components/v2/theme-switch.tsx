'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';
import { animate, motion, useMotionValue, useTransform, type MotionValue } from 'framer-motion';
import { flushSync } from 'react-dom';
import { t } from '@/core/copy';
import { cn } from '@/lib/utils';

const TRACK = 64;
const KNOB = 28;
const PAD = 3;
const TRAVEL = TRACK - KNOB - PAD * 2;

const subscribe = () => () => {};
const useMounted = () => useSyncExternalStore(subscribe, () => true, () => false);

/**
 * Switches between graphite (dark) and ivory (light). The new theme grows in a circle from the point you
 * touched (View Transitions), with every other transition switched off for that frame so nothing flickers.
 * The knob can be dragged: it stretches 12 % while moving and resists past either end.
 */
export function ThemeSwitch({ className }: { className?: string }) {
  const mounted = useMounted();
  const { resolvedTheme, setTheme } = useTheme();
  const dark = mounted ? resolvedTheme !== 'light' : true;
  const x = useMotionValue(dark ? TRAVEL : 0);
  const night = useTransform(x, [0, TRAVEL], [0, 1]);
  const moonX = useTransform(night, [0, 1], [22, 13.2]);
  const sunFill = useTransform(night, [0, 1], ['#E9A23B', '#F5F3EF']);
  const raysOpacity = useTransform(night, [0, 0.5], [1, 0]);
  const raysScale = useTransform(night, [0, 0.5], [1, 0.6]);
  const dragged = useRef(false);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    const c = animate(x, dark ? TRAVEL : 0, { type: 'spring', stiffness: 520, damping: 34 });
    return () => c.stop();
  }, [dark, x]);

  function switchTo(next: 'light' | 'dark', origin?: { x: number; y: number }) {
    const root = document.documentElement;
    const reduce = root.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    if (!doc.startViewTransition || reduce) return setTheme(next);
    const at = origin ?? { x: innerWidth - 40, y: 40 };
    root.style.setProperty('--vt-x', `${at.x}px`);
    root.style.setProperty('--vt-y', `${at.y}px`);
    root.dataset.themeSwitching = '';
    const vt = doc.startViewTransition(() => flushSync(() => setTheme(next)));
    vt.ready.finally(() => setTimeout(() => delete root.dataset.themeSwitching, 700));
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={t('settings.darkMode')}
      onClick={(e) => {
        if (dragged.current) return void (dragged.current = false);
        switchTo(dark ? 'light' : 'dark', e.detail ? { x: e.clientX, y: e.clientY } : undefined);
      }}
      className={cn('theme-switch press relative h-[34px] shrink-0 rounded-full', className)}
      style={{ width: TRACK }}
    >
      {/* Track: day sky with a warm glow, night sky with stars that light up one after another. */}
      <span aria-hidden className="absolute inset-0 overflow-hidden rounded-full">
        <span className="absolute inset-0 bg-[linear-gradient(135deg,#F6E7D8,#EDC9A8)]" />
        <motion.span className="absolute inset-0 bg-[linear-gradient(135deg,#121110,#2A211C)]" style={{ opacity: night }} />
        {[
          [14, 9, 0],
          [22, 20, 1],
          [9, 22, 2],
          [28, 11, 3],
        ].map(([l, tp, i]) => (
          <Star key={i} night={night} left={l} top={tp} i={i} />
        ))}
      </span>
      <motion.span
        aria-hidden
        drag="x"
        dragConstraints={{ left: 0, right: TRAVEL }}
        dragElastic={0.18}
        dragMomentum={false}
        onDragStart={() => {
          dragged.current = true;
          setMoving(true);
        }}
        onDragEnd={(_, info) => {
          setMoving(false);
          const goDark = x.get() > TRAVEL / 2 || info.velocity.x > 300;
          if (goDark !== dark) switchTo(goDark ? 'dark' : 'light', { x: info.point.x - scrollX, y: info.point.y - scrollY });
          else void animate(x, dark ? TRAVEL : 0, { type: 'spring', stiffness: 520, damping: 34 });
        }}
        animate={{ scaleX: moving ? 1.12 * 1.3 : 1, scaleY: moving ? 1.3 : 1 }}
        transition={{ type: 'spring', stiffness: 600, damping: 32 }}
        className={cn('theme-knob absolute grid place-items-center rounded-full', moving && 'is-drop')}
        style={{ x, left: PAD, top: PAD, width: KNOB, height: KNOB }}
      >
        {/* Sun becomes a moon: a shadow disc slides over it. */}
        <svg viewBox="0 0 20 20" className="size-4">
          <defs>
            <mask id="moon-cut">
              <rect width="20" height="20" fill="#fff" />
              <motion.circle r="4.6" cy="7.2" fill="#000" style={{ cx: moonX }} />
            </mask>
          </defs>
          <motion.circle cx="10" cy="10" r="5.2" mask="url(#moon-cut)" style={{ fill: sunFill }} />
          <motion.g style={{ opacity: raysOpacity, scale: raysScale }} stroke="#E9A23B" strokeWidth="1.6" strokeLinecap="round">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <line key={a} x1="10" y1="1.6" x2="10" y2="3" transform={`rotate(${a} 10 10)`} />
            ))}
          </motion.g>
        </svg>
      </motion.span>
    </button>
  );
}

function Star({ night, left, top, i }: { night: MotionValue<number>; left: number; top: number; i: number }) {
  const opacity = useTransform(night, [0.4 + i * 0.12, 0.6 + i * 0.12], [0, 1]);
  return <motion.i className="absolute size-[3px] rounded-full bg-white" style={{ left, top, opacity }} />;
}

/** Appearance choice for settings: follow the device, or always light or dark. */
export function AppearancePicker() {
  const mounted = useMounted();
  const { theme, setTheme } = useTheme();
  const options = [
    { id: 'system', label: t('settings.themeSystem') },
    { id: 'light', label: t('settings.themeLight') },
    { id: 'dark', label: t('settings.themeDark') },
  ];
  return (
    <div role="radiogroup" aria-label={t('settings.appearance')} className="relative grid grid-cols-3 rounded-2xl bg-[var(--surface-2)] p-1">
      {options.map((o) => {
        const on = mounted && theme === o.id;
        return (
          <button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => setTheme(o.id)} className="press relative min-h-11 rounded-xl text-[15px] font-semibold">
            {on && <motion.span layoutId="appearance-pill" className="absolute inset-0 rounded-xl bg-primary shadow-[inset_0_1px_0_rgb(255_255_255/0.3)]" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
            <span className={on ? "relative text-primary-foreground" : "relative"}>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
