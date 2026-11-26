'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Check, Clock, SlidersHorizontal, X } from 'lucide-react';
import { t } from '@/core/copy';
import { formatMoney } from '@/core/money';
import { cn } from '@/lib/utils';

const PRICES = [100000, 200000] as const; // KSh 1,000 and KSh 2,000, in minor units
const SORTS = ['rating', 'price', 'new'] as const;

/** Explore filters as glass chips; each one updates the URL so results are shareable and survive a refresh. */
export function FilterBar() {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) (v === null ? next.delete(k) : next.set(k, v));
    router.replace(`${path}${next.size ? `?${next}` : ''}`, { scroll: false });
  };
  const open = sp.get('open') === '1';
  const maxPrice = sp.get('maxPrice');
  const sort = (sp.get('sort') ?? 'rating') as (typeof SORTS)[number];
  const active = open || Boolean(maxPrice) || sort !== 'rating';
  const chip = (on: boolean) => cn('press relative inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[15px] font-semibold', on ? 'text-primary-foreground' : 'glass glass-bar');
  const pill = <motion.span layoutId={undefined} className="absolute inset-0 -z-10 rounded-full bg-primary" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 520, damping: 32 }} />;
  return (
    <div role="toolbar" aria-label={t('browse.filters')} className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <SlidersHorizontal aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      <button type="button" aria-pressed={open} onClick={() => set({ open: open ? null : '1' })} className={chip(open)}>
        {open && pill}
        <Clock aria-hidden className="size-4" />
        {t('browse.openNow')}
      </button>
      {PRICES.map((p) => {
        const on = maxPrice === String(p);
        return (
          <button key={p} type="button" aria-pressed={on} onClick={() => set({ maxPrice: on ? null : String(p) })} className={chip(on)}>
            {on && pill}
            {t('browse.under', { price: formatMoney(BigInt(p)) })}
          </button>
        );
      })}
      <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-[var(--hairline)]" />
      {SORTS.map((s) => {
        const on = sort === s;
        return (
          <button key={s} type="button" aria-pressed={on} onClick={() => set({ sort: s === 'rating' ? null : s })} className={chip(on)}>
            {on && pill}
            {on && <Check aria-hidden className="size-4" />}
            {t(`browse.sort.${s}` as never)}
          </button>
        );
      })}
      {active && (
        <button type="button" onClick={() => set({ open: null, maxPrice: null, sort: null })} className="press inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-3 text-[15px] font-semibold text-link">
          <X aria-hidden className="size-4" />
          {t('actions.clearFilters')}
        </button>
      )}
    </div>
  );
}
