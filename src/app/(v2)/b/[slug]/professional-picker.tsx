'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, ChevronLeft, Shuffle, Star } from 'lucide-react';
import { errorText, t } from '@/core/copy';
import { formatDate } from '@/core/format';
import { StaffAvatar } from '@/components/v2/business-media';
import { Button } from '@/components/v2/ui';
import { api } from '@/lib/v2/api';
import { duration, ease } from '@/lib/motion';
import { cn } from '@/lib/utils';

export interface Professional {
  id: string;
  name: string;
  title?: string | null;
  photoUrl?: string | null;
  rating?: { avg: number; count: number };
}

interface Profile extends Professional {
  business: { name: string; area: string };
  completed: number;
  clients: number;
  rating: { avg: number; count: number };
  reviews: { rating: number; comment: string | null; author: string; createdAt: string }[];
}

const rise = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: duration.base, ease: ease.standard } };

/** Small rating chip on an avatar: shown once someone has reviews. */
function RatingChip({ avg }: { avg: number }) {
  return (
    <span className="absolute -bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-[var(--hairline)] bg-[var(--surface-1)] px-1.5 py-0.5 text-[12px] font-semibold tabular-nums shadow-sm">
      <Star aria-hidden className="size-3 fill-current text-link" />
      {avg.toFixed(1)}
    </span>
  );
}

/**
 * Who does the service: "Anyone available" first, then each professional as a card with their photo,
 * role and rating. Tapping a card chooses them; "View profile" opens their profile.
 */
export function ProfessionalList({ staff, value, onChoose, onView }: { staff: Professional[]; value: string | null; onChoose: (id: string | null) => void; onView: (id: string) => void }) {
  const card = (on: boolean) =>
    cn('press flex w-full items-center gap-4 rounded-3xl border bg-[var(--surface-1)] p-4 text-left transition-colors', on ? 'border-primary ring-1 ring-primary' : 'border-[var(--hairline)] hover:border-input');
  const mark = (on: boolean) =>
    on ? (
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground" aria-label={t('booking.sheet.chosen')}>
        <Check aria-hidden className="size-4" strokeWidth={3} />
      </span>
    ) : (
      <span aria-hidden className="shrink-0 rounded-full border border-input px-3.5 py-1.5 text-[14px] font-semibold">{t('booking.sheet.choose')}</span>
    );
  return (
    <motion.ul {...rise} className="space-y-3">
      <li>
        <button type="button" aria-pressed={value === null} onClick={() => onChoose(null)} className={card(value === null)}>
          <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-primary/14 text-link">
            <Shuffle className="size-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[17px] font-semibold">{t('booking.sheet.anyoneTitle')}</span>
            <span className="block text-[14px] text-muted-foreground">{t('booking.sheet.anyoneBody')}</span>
          </span>
          {mark(value === null)}
        </button>
      </li>
      {staff.map((m) => {
        const on = value === m.id;
        return (
          <li key={m.id} className="relative">
            <button type="button" aria-pressed={on} onClick={() => onChoose(m.id)} className={card(on)}>
              <span className="relative shrink-0">
                <StaffAvatar name={m.name} photoUrl={m.photoUrl} className="size-14" />
                {m.rating && m.rating.count > 0 && <RatingChip avg={m.rating.avg} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[17px] font-semibold">{m.name}</span>
                {m.title && <span className="block truncate text-[14px] text-muted-foreground">{m.title}</span>}
                {/* Space for the View profile link, which sits over the card (a button can't hold a button). */}
                <span aria-hidden className="mt-1 block h-5" />
              </span>
              {mark(on)}
            </button>
            <button type="button" onClick={() => onView(m.id)} className="absolute bottom-4 left-[5.5rem] text-[14px] font-semibold text-link underline-offset-4 hover:underline">
              {t('booking.sheet.viewProfile')}
            </button>
          </li>
        );
      })}
    </motion.ul>
  );
}

/** One professional's profile inside the booking sheet, with "Book with …" to choose them. */
export function ProfessionalProfile({ slug, id, onBack, onChoose }: { slug: string; id: string; onBack: () => void; onChoose: (id: string) => void }) {
  const [p, setP] = useState<Profile | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    api<{ professional: Profile }>(`/businesses/${slug}/staff/${id}`)
      .then((d) => live && setP(d.professional))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [slug, id]);
  return (
    <motion.div {...rise}>
      <button type="button" onClick={onBack} className="press -ml-2 flex min-h-11 items-center gap-1 rounded-full pl-1 pr-3 text-[15px] font-semibold">
        <ChevronLeft aria-hidden className="size-5" />
        {t('booking.professional.back')}
      </button>
      {failed ? (
        <p className="mt-4 text-[15px] text-muted-foreground">{errorText('SERVER_ERROR')}</p>
      ) : !p ? (
        <div className="mt-4 flex flex-col items-center gap-3" role="status" aria-busy="true">
          <span className="skeleton size-28 rounded-full" />
          <span className="skeleton h-6 w-40" />
          <span className="skeleton h-4 w-28" />
        </div>
      ) : (
        <div className="mt-2">
          <div className="flex flex-col items-center text-center">
            <StaffAvatar name={p.name} photoUrl={p.photoUrl} className="size-28" />
            <h3 className="mt-3 text-[24px] font-semibold tracking-[-0.01em]">{p.name}</h3>
            {p.title && <p className="text-[15px]">{p.title}</p>}
            <p className="text-[14px] text-muted-foreground">{[p.business.name, p.business.area].filter(Boolean).join(' · ')}</p>
            {p.rating.count > 0 && (
              <p className="mt-1 flex items-center gap-1 text-[15px] font-semibold tabular-nums" aria-label={t('booking.professional.rating', { value: p.rating.avg.toFixed(1) })}>
                <Star aria-hidden className="size-4 fill-current text-link" />
                {p.rating.avg.toFixed(1)} <span className="font-normal text-muted-foreground">({p.rating.count})</span>
              </p>
            )}
          </div>
          <dl className="mt-5 divide-y divide-[var(--hairline)] rounded-2xl bg-[var(--surface-1)] px-4">
            <div className="flex items-center justify-between py-3 text-[15px]">
              <dt>{t('booking.professional.completed')}</dt>
              <dd className="font-semibold tabular-nums">{p.completed}</dd>
            </div>
            <div className="flex items-center justify-between py-3 text-[15px]">
              <dt>{t('booking.professional.clients')}</dt>
              <dd className="font-semibold tabular-nums">{p.clients}</dd>
            </div>
          </dl>
          <h4 className="mt-6 text-[17px] font-semibold">{t('booking.professional.reviews')}</h4>
          {p.reviews.length ? (
            <ul className="mt-2 space-y-2">
              {p.reviews.map((r, i) => (
                <li key={i} className="rounded-2xl bg-[var(--surface-1)] p-4">
                  <p className="flex items-center justify-between text-[14px]">
                    <span className="font-semibold">{r.author}</span>
                    <span className="flex items-center gap-1 tabular-nums text-muted-foreground">
                      <Star aria-hidden className="size-3.5 fill-current text-link" />
                      {r.rating} · {formatDate(new Date(r.createdAt))}
                    </span>
                  </p>
                  {r.comment && <p className="mt-1 text-[15px]">{r.comment}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[15px] text-muted-foreground">{t('booking.professional.noReviews', { name: p.name.split(' ')[0] })}</p>
          )}
          <Button onClick={() => onChoose(p.id)} className="mt-6 min-h-[52px] w-full text-[17px]">
            {t('booking.professional.bookWith', { name: p.name.split(' ')[0] })}
          </Button>
        </div>
      )}
    </motion.div>
  );
}
