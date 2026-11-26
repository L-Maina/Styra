'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Clock, Search, SlidersHorizontal, X } from 'lucide-react';
import { t } from '@/core/copy';
import { formatMoney } from '@/core/money';
import { cn } from '@/lib/utils';
import { Glass } from './glass';

const CATS = ['BARBER', 'BRAIDS', 'HAIR', 'NAILS', 'SPA', 'MASSAGE', 'MAKEUP'] as const;
const PRICES = [100000, 200000, 500000] as const; // minor units
const SORTS = ['rating', 'price', 'new'] as const;

/**
 * Search with its filters folded into it. The capsule holds the query and a filter button; the button
 * opens a glass panel (growing from the button) with category, open now, price and sort. Every choice
 * lives in the URL of /explore, so results are shareable. A count on the button shows what's on.
 */
export function SearchCapsule({ defaultValue }: { defaultValue?: string }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  const category = sp.get('category');
  const openNow = sp.get('open') === '1';
  const maxPrice = sp.get('maxPrice');
  const sort = sp.get('sort') ?? 'rating';
  const count = [category, openNow || null, maxPrice, sort !== 'rating' ? sort : null].filter(Boolean).length;

  // Apply a change: on Explore, replace in place; elsewhere, go to Explore with it.
  function apply(patch: Record<string, string | null>) {
    const next = new URLSearchParams(path === '/explore' ? sp.toString() : '');
    for (const [k, v] of Object.entries(patch)) (v === null ? next.delete(k) : next.set(k, v));
    const url = `/explore${next.size ? `?${next}` : ''}`;
    if (path === '/explore') router.replace(url, { scroll: false });
    else router.push(url);
  }

  // Close on Escape and on a tap outside.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onDown = (e: PointerEvent) => wrap.current && !wrap.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const chip = (on: boolean) =>
    cn('press inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[15px] font-semibold transition-colors', on ? 'bg-primary text-primary-foreground' : 'bg-foreground/[0.07] hover:bg-foreground/[0.12]');

  return (
    <div ref={wrap}>
      <form
        action="/explore"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          const q = String(new FormData(e.currentTarget).get('q') ?? '').trim();
          setOpen(false);
          apply({ q: q || null });
        }}
      >
        <Glass className="glass-bar flex h-14 items-center gap-3 rounded-full pl-5 pr-1.5">
          <Search aria-hidden className="size-5 shrink-0" />
          <label htmlFor="q" className="sr-only">
            {t('browse.searchLabel')}
          </label>
          <input
            id="q"
            name="q"
            type="search"
            enterKeyHint="search"
            defaultValue={defaultValue}
            placeholder={t('browse.searchPlaceholder')}
            className="h-full min-w-0 flex-1 bg-transparent text-[17px] text-foreground outline-none placeholder:text-foreground/60"
          />
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={count ? `${t('browse.filters')}, ${count}` : t('browse.filters')}
            onClick={() => setOpen((o) => !o)}
            className={cn('press relative grid size-11 shrink-0 place-items-center rounded-full transition-colors', open || count ? 'bg-primary text-primary-foreground' : 'hover:bg-foreground/[0.08]')}
          >
            <motion.span animate={{ rotate: open ? 90 : 0 }} transition={{ duration: 0.2 }} className="grid place-items-center">
              {open ? <X aria-hidden className="size-5" /> : <SlidersHorizontal aria-hidden className="size-5" />}
            </motion.span>
            {count > 0 && !open && (
              <span aria-hidden className="absolute -right-0.5 -top-0.5 grid min-w-[18px] place-items-center rounded-full bg-foreground px-1 text-[11px] font-bold leading-[18px] text-background tabular-nums">
                {count}
              </span>
            )}
          </button>
        </Glass>
      </form>

      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            key="panel"
            className="overflow-hidden"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0, transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
            transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
          >
            <motion.div initial={{ scale: 0.97, y: -6 }} animate={{ scale: 1, y: 0 }} transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }} style={{ transformOrigin: 'top right' }} className="pt-2">
            <Glass className="space-y-5 rounded-[28px] p-4 sm:p-5">
              <fieldset>
                <legend className="mb-2 text-[13px] font-semibold text-muted-foreground">{t('browse.categories')}</legend>
                <div className="flex flex-wrap gap-2">
                  {CATS.map((c) => (
                    <button key={c} type="button" aria-pressed={category === c} onClick={() => apply({ category: category === c ? null : c })} className={chip(category === c)}>
                      {t(`browse.category.${c}` as never)}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-[13px] font-semibold text-muted-foreground">{t('browse.when')}</legend>
                <button type="button" aria-pressed={openNow} onClick={() => apply({ open: openNow ? null : '1' })} className={chip(openNow)}>
                  <Clock aria-hidden className="size-4" />
                  {t('browse.openNow')}
                </button>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-[13px] font-semibold text-muted-foreground">{t('browse.price')}</legend>
                <div className="flex flex-wrap gap-2">
                  {PRICES.map((p) => {
                    const on = maxPrice === String(p);
                    return (
                      <button key={p} type="button" aria-pressed={on} onClick={() => apply({ maxPrice: on ? null : String(p) })} className={chip(on)}>
                        {t('browse.under', { price: formatMoney(BigInt(p)) })}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-[13px] font-semibold text-muted-foreground">{t('browse.sortBy')}</legend>
                <div className="flex flex-wrap gap-2">
                  {SORTS.map((s) => {
                    const on = sort === s;
                    return (
                      <button key={s} type="button" aria-pressed={on} onClick={() => apply({ sort: s === 'rating' ? null : s })} className={chip(on)}>
                        {on && <Check aria-hidden className="size-4" />}
                        {t(`browse.sort.${s}` as never)}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              {count > 0 && (
                <div className="flex justify-between border-t border-[var(--hairline)] pt-4">
                  <button type="button" onClick={() => apply({ category: null, open: null, maxPrice: null, sort: null })} className="press min-h-11 rounded-full px-2 text-[15px] font-semibold text-link">
                    {t('actions.clearFilters')}
                  </button>
                  <button type="button" onClick={() => setOpen(false)} className="press min-h-11 rounded-full bg-foreground px-5 text-[15px] font-semibold text-background">
                    {t('browse.done')}
                  </button>
                </div>
              )}
            </Glass>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
