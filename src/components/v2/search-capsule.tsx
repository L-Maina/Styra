'use client';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
 * opens a glass pop-up (growing from the button, above the page, so nothing jumps) with category, open
 * now, price and sort. Every choice lives in the URL of /explore, so results are shareable. A clear-glass
 * count on the button shows what's on.
 */
export function SearchCapsule({ defaultValue }: { defaultValue?: string }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<{ top: number; left: number; width: number } | null>(null);

  const category = sp.get('category');
  const openNow = sp.get('open') === '1';
  const maxPrice = sp.get('maxPrice');
  const sort = sp.get('sort') ?? 'rating';
  const count = [category, openNow || null, maxPrice, sort !== 'rating' ? sort : null].filter(Boolean).length;

  // Apply a change: on Explore, replace in place; elsewhere, go to Explore with it.
  function apply(patch: Record<string, string | null>) {
    const next = new URLSearchParams(path === '/explore' ? sp.toString() : '');
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    const url = `/explore${next.size ? `?${next}` : ''}`;
    if (path === '/explore') router.replace(url, { scroll: false });
    else router.push(url);
  }

  // The pop-up is portalled to <body> (so no parent clips it) and follows the capsule as the page moves.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = wrap.current?.getBoundingClientRect();
      if (r) setAnchor({ top: r.bottom + 8, left: r.left, width: r.width });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, { passive: true });
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place);
    };
  }, [open]);

  // Close on Escape and on a tap outside.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (wrap.current?.contains(target) || panel.current?.contains(target)) return;
      setOpen(false);
    };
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
    <div ref={wrap} className="relative">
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
              <span aria-hidden className="count-glass absolute -right-1 -top-1 grid min-w-[19px] place-items-center rounded-full px-1 text-[11px] font-bold leading-[19px] tabular-nums">
                {count}
              </span>
            )}
          </button>
        </Glass>
      </form>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && anchor && (
              <>
                <motion.div key="dim" aria-hidden className="fixed inset-0 z-40 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.16 } }} />
                <motion.div
                  ref={panel}
                  id={panelId}
                  key="panel"
                  role="dialog"
                  aria-label={t('browse.filters')}
                  className="fixed z-50 max-h-[calc(100dvh-var(--panel-top)-6.5rem)] overflow-y-auto overscroll-contain rounded-[28px] [scrollbar-width:none]"
                  style={{ top: anchor.top, left: anchor.left, width: anchor.width, transformOrigin: 'top right', ['--panel-top' as string]: `${anchor.top}px` }}
                  initial={{ opacity: 0, scale: 0.95, y: -6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, y: -4, transition: { duration: 0.16 } }}
                  transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
                >
                  <Glass className="popover-glass space-y-5 rounded-[28px] p-4 sm:p-5">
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
              </>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
