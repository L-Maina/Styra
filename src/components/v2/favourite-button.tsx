'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import { t } from '@/core/copy';
import { cn } from '@/lib/utils';

/**
 * Save a business. The heart fills with a small spring and a ring of sparks; un-saving reverses it.
 * Optimistic: it changes at once and rolls back if the server says no. Signed-out people go to sign in.
 */
export function FavouriteButton({ slug, initial, signedIn, className }: { slug: string; initial: boolean; signedIn: boolean; className?: string }) {
  const router = useRouter();
  const [saved, setSaved] = useState(initial);
  const [burst, setBurst] = useState(0);
  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!signedIn) return router.push(`/signin?next=/b/${slug}`);
    const next = !saved;
    setSaved(next);
    if (next) setBurst((b) => b + 1);
    try {
      navigator.vibrate?.(next ? 8 : 4);
    } catch {}
    const res = await fetch(`/api/v2/favourites/${slug}`, { method: next ? 'PUT' : 'DELETE' }).catch(() => null);
    if (!res?.ok) setSaved(!next);
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={saved ? t('saved.remove') : t('saved.add')}
      className={cn('glass glass-bar press relative grid size-11 place-items-center rounded-full', className)}
    >
      <motion.span animate={saved ? { scale: [1, 1.28, 0.92, 1] } : { scale: [1, 0.85, 1] }} transition={{ duration: 0.38, ease: [0.34, 1.4, 0.64, 1] }} key={String(saved)} className="grid place-items-center">
        <Heart aria-hidden className={cn('size-5 transition-colors duration-200', saved ? 'fill-[var(--primary)] text-[var(--primary)]' : '')} />
      </motion.span>
      <AnimatePresence>
        {burst > 0 && saved && (
          <motion.span key={burst} aria-hidden className="pointer-events-none absolute inset-0">
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <motion.i
                key={a}
                className="absolute left-1/2 top-1/2 size-1 rounded-full bg-[var(--primary)]"
                initial={{ x: '-50%', y: '-50%', opacity: 1, scale: 1 }}
                animate={{ x: `calc(-50% + ${Math.cos((a * Math.PI) / 180) * 18}px)`, y: `calc(-50% + ${Math.sin((a * Math.PI) / 180) * 18}px)`, opacity: 0, scale: 0.4 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
              />
            ))}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
