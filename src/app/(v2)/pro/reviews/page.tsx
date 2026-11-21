import { redirect } from 'next/navigation';
import { Star } from 'lucide-react';
import { t } from '@/core/copy';
import { formatDate, formatRating } from '@/core/format';
import { BackLink } from '@/components/v2/back-link';
import { Reveal, ROW_STEP } from '@/components/v2/motion';
import { EmptyState } from '@/components/v2/ui';
import { currentUser } from '@/lib/v2/session';
import { getDb } from '@/server/db-pool';
import { listOwnReviews, proStats } from '@/server/services/pro-insights';

export const dynamic = 'force-dynamic';

export default async function ReviewsPage() {
  const user = await currentUser();
  if (!user || user.role !== 'PROVIDER') redirect('/signin?next=/pro/reviews');
  const db = getDb();
  const [{ items, counts }, stats] = await Promise.all([listOwnReviews(db, user), proStats(db, user)]);
  const max = Math.max(1, ...counts.map((c) => c.count));
  return (
    <div className="space-y-8">
      <BackLink fallback="/pro" />
      <div className="space-y-3">
        <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('pro.reviewsTitle')}</h1>
        <p className="text-[15px] text-muted-foreground">{t('pro.reviewsLead')}</p>
      </div>
      {items.length === 0 ? (
        <EmptyState title={t('pro.reviewsTitle')} body={t('pro.noReviews')} />
      ) : (
        <>
          <section className="glass glass-bar flex flex-col gap-5 rounded-3xl p-5 sm:flex-row sm:items-center">
            <div className="text-center sm:w-40">
              <p className="text-[44px] font-bold leading-none tabular-nums">{stats.rating.avg.toFixed(1)}</p>
              <p className="mt-1 flex justify-center gap-0.5 text-[var(--vip)]" aria-label={formatRating(stats.rating.avg, stats.rating.count)}>
                {[1, 2, 3, 4, 5].map((s) => <Star key={s} aria-hidden className={`size-4 ${s <= Math.round(stats.rating.avg) ? 'fill-current' : ''}`} />)}
              </p>
              <p className="mt-1 text-[13px] text-muted-foreground">{t('pro.reviewsCount', { count: stats.rating.count })}</p>
            </div>
            <ul className="flex-1 space-y-1.5">
              {counts.map((c) => (
                <li key={c.star} className="flex items-center gap-3 text-[13px] tabular-nums">
                  <span className="w-3">{c.star}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-foreground/10">
                    <span className="block h-full rounded-full bg-[var(--vip)]" style={{ width: `${(c.count / max) * 100}%` }} />
                  </span>
                  <span className="w-6 text-right">{c.count}</span>
                </li>
              ))}
            </ul>
          </section>
          <ul className="space-y-3">
            {items.map((r, i) => (
              <Reveal as="li" key={r.id} index={i} step={ROW_STEP} className="glass glass-bar rounded-3xl p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="flex items-center gap-2 text-[15px] font-semibold">
                    <span className="flex gap-0.5 text-[var(--vip)]" aria-label={`${r.rating} / 5`}>
                      {[1, 2, 3, 4, 5].map((s) => <Star key={s} aria-hidden className={`size-3.5 ${s <= r.rating ? 'fill-current' : ''}`} />)}
                    </span>
                    {r.author}
                  </p>
                  <span className="text-[13px] text-muted-foreground">{formatDate(new Date(r.createdAt))}</span>
                </div>
                <p className="mt-1 text-[13px] text-muted-foreground">{r.service}</p>
                {r.comment && <p className="mt-2 text-[15px]">{r.comment}</p>}
              </Reveal>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
