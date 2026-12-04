'use client';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef, type ReactNode } from 'react';
import { distance, duration, ease, stagger } from '@/lib/motion';

/**
 * Rises in on first paint. Pure CSS (`.reveal` in globals.css), so server-rendered content is visible
 * without waiting for JavaScript or for the reader to scroll to it. The first six siblings stagger
 * (cards 60 ms, list rows 30 ms); the rest arrive with the sixth.
 */
export const ROW_STEP = 0.03;

export function Reveal({ children, index = 0, step = stagger.step, className, as = 'div' }: { children: ReactNode; index?: number; step?: number; className?: string; as?: 'div' | 'li' | 'section' }) {
  const Tag = as;
  return (
    <Tag className={className ? `reveal ${className}` : 'reveal'} style={{ animationDelay: `${Math.round(Math.min(index, stagger.max) * step * 1000)}ms` }}>
      {children}
    </Tag>
  );
}

/** The motto, set in display type, rises word by word on first paint (CSS `.rise-word`, no JavaScript). */
export function RisingWords({ text, className }: { text: string; className?: string }) {
  const words = text.split(' ');
  return (
    <span className={className} aria-label={text} role="text">
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <span className="rise-word inline-block" style={{ animationDelay: `${Math.round((0.08 + i * stagger.step * 1.4) * 1000)}ms` }}>
            {w}
            {i < words.length - 1 ? ' ' : ''}
          </span>
        </span>
      ))}
    </span>
  );
}

/** Fades and rises after the hero words land (CSS `.fade-up`, so it shows without waiting for JavaScript). */
export function FadeUp({ children, delay = 0.35, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <div className={className ? `fade-up ${className}` : 'fade-up'} style={{ animationDelay: `${Math.round(delay * 1000)}ms` }}>
      {children}
    </div>
  );
}

/** Business cover: drifts slower than the page and gently zooms as it leaves (parallax), content layer only. */
export function ParallaxCover({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '25%']);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const opacity = useTransform(scrollYProgress, [0, 1], [1, 0.35]);
  return (
    <div ref={ref} className={`overflow-hidden ${className ?? ''}`}>
      <motion.div style={{ y, scale, opacity }} className="h-full w-full will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}
