import { VerifiedMark } from '@/components/v2/verified-mark';
import { FavouriteButton } from '@/components/v2/favourite-button';
import { favouriteSlugs } from '@/server/services/favourites';
import { BackLink } from '@/components/v2/back-link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ChevronDown, MapPin, Phone, Star } from 'lucide-react';
import { t } from '@/core/copy';
import { formatDate, formatDuration, formatPhone, formatRating } from '@/core/format';
import { AppError } from '@/core/errors';
import { BusinessAvatar, BusinessCover } from '@/components/v2/business-media';
import { FadeUp, ParallaxCover } from '@/components/v2/motion';
import { Money, Section } from '@/components/v2/ui';
import { currentUser } from '@/lib/v2/session';
import { getDb } from '@/server/db-pool';
import { availableMethods } from '@/server/payments/provider';
import { getBusinessPage } from '@/server/services/discovery';
import { BookingFlow } from './booking-flow';
import { StaffAvatar } from '@/components/v2/business-media';
import { Gallery } from './gallery';
import { MessageBusinessButton } from '@/components/v2/message-button';

export const dynamic = 'force-dynamic';

/** "08:00" -> "8:00 am" (wall time, no time zone shift). */
const wall = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};

async function load(slug: string) {
  try {
    return await getBusinessPage(getDb(), slug);
  } catch (e) {
    if (e instanceof AppError && e.code === 'NOT_FOUND') notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const b = await load((await params).slug);
  return { title: `${b.name} · Styra`, description: b.description ?? t('brand.metaDescription') };
}

export default async function BusinessPage({ params }: { params: Promise<{ slug: string }> }) {
  const b = await load((await params).slug);
  const user = await currentUser();
  const hoursByDay = [1, 2, 3, 4, 5, 6, 0].map((d) => ({ day: d, ranges: b.hours.filter((h) => h.weekday === d) }));
  return (
    <div className="pb-28">
      <div className="relative -mx-4 -mt-24 md:mx-0 md:mt-0">
        <div className="absolute left-4 top-24 z-10 md:left-4 md:top-4">
          <BackLink fallback="/explore" />
        </div>
        <ParallaxCover className="h-[46dvh] min-h-[300px] w-full md:h-[400px] md:rounded-[32px]">
          <BusinessCover name={b.name} category={b.category} coverUrl={b.coverUrl} size="hero" className="h-full w-full" sizes="100vw" priority />
        </ParallaxCover>
      </div>
      <FadeUp delay={0.1}>
      <header className="relative space-y-2 pt-6">
        <BusinessAvatar name={b.name} category={b.category} logoUrl={b.logoUrl} className="-mt-16 mb-2 size-20 rounded-3xl shadow-lg ring-4 ring-background" />
        <div className="flex items-start justify-between gap-3">
          <h1 className="font-[family-name:var(--font-syne)] text-[34px] font-bold uppercase leading-none tracking-[-0.015em] md:text-[48px]">{b.name}</h1>
          {(!user || user.role === 'CUSTOMER') && <FavouriteButton slug={b.slug} initial={user ? (await favouriteSlugs(getDb(), user)).has(b.slug) : false} signedIn={Boolean(user)} className="shrink-0" />}
        </div>
        {b.verified && <VerifiedMark label className="text-[15px]" />}
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]">
          <span className="flex items-center gap-1 tabular-nums">
            <Star aria-hidden className="size-4 fill-current" />
            {formatRating(b.rating.avg, b.rating.count, b.rating.since)}
          </span>
          <span className="text-muted-foreground">{t(`browse.category.${b.category}` as never)}</span>
          {b.address && (
            <span className="flex items-center gap-1 text-muted-foreground">
              <MapPin aria-hidden className="size-4" />
              {b.address}
            </span>
          )}
        </p>
        {b.description && <p className="max-w-2xl pt-2 text-[17px] leading-relaxed">{b.description}</p>}
      </header>
      </FadeUp>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          {user && user.role !== 'CUSTOMER' && (
            <p className="glass glass-bar rounded-2xl px-4 py-3 text-[15px] font-semibold">
              {t('business.customersOnly', { role: user.role === 'ADMIN' ? t('business.roleAdmin') : t('business.roleProvider') })}
            </p>
          )}
          <BookingFlow
            business={{ slug: b.slug, name: b.name, category: b.category }}
            services={b.services}
            signedIn={Boolean(user)}
            readOnly={Boolean(user && user.role !== 'CUSTOMER')}
            staff={b.staff}
            methods={availableMethods()}
          />
          <Section title={t('business.gallery')}>
            {b.gallery.length > 0 ? (
              <Gallery photos={b.gallery} name={b.name} />
            ) : (
              <p className="glass glass-bar mx-auto max-w-md rounded-2xl px-5 py-4 text-center text-[15px] font-semibold">{t('business.noPhotos', { name: b.name })}</p>
            )}
          </Section>
          <Section title={t('business.reviews')}>
            {b.reviews.length ? (
              <div className="space-y-3">
                <ul className="glass glass-bar divide-y divide-[var(--hairline)] overflow-hidden rounded-3xl">
                  {b.reviews.slice(0, 3).map((r, i) => (
                    <ReviewItem key={i} r={r} />
                  ))}
                </ul>
                {b.reviews.length > 3 && (
                  <details className="group reviews-more">
                    <summary className="glass glass-bar press flex min-h-12 cursor-pointer list-none items-center justify-center gap-2 rounded-full text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
                      <span className="group-open:hidden">{t('business.showAllReviews', { count: b.reviews.length })}</span>
                      <span className="hidden group-open:inline">{t('business.showFewerReviews')}</span>
                      <ChevronDown aria-hidden className="size-4 transition-transform duration-[var(--duration-base)] group-open:rotate-180" />
                    </summary>
                    <ul className="glass glass-bar mt-3 divide-y divide-[var(--hairline)] overflow-hidden rounded-3xl">
                      {b.reviews.slice(3).map((r, i) => (
                        <ReviewItem key={i} r={r} />
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            ) : (
              <p className="glass glass-bar rounded-2xl px-4 py-3 text-center text-[15px]">{t('business.noReviews')}</p>
            )}
          </Section>
        </div>
        <aside className="space-y-6">
          <Section title={t('business.hours')}>
            <dl className="divide-y divide-[var(--hairline)] rounded-3xl glass glass-bar px-4">
              {hoursByDay.map(({ day, ranges }) => (
                <div key={day} className="flex justify-between py-3 text-[15px]">
                  <dt>{t(`business.weekday.${day}` as never)}</dt>
                  <dd className="tabular-nums text-muted-foreground">{ranges.length ? ranges.map((r) => `${wall(r.start)} – ${wall(r.end)}`).join(', ') : t('business.closed')}</dd>
                </div>
              ))}
            </dl>
          </Section>
          {(!user || user.role === 'CUSTOMER') && <MessageBusinessButton slug={b.slug} signedIn={Boolean(user)} className="w-full" />}
          {b.phone && (
            <a href={`tel:${b.phone}`} className="press flex min-h-11 items-center gap-2 rounded-full border border-input px-5 text-[15px] font-semibold">
              <Phone aria-hidden className="size-4" />
              {t('actions.callBusiness')} · {formatPhone(b.phone)}
            </a>
          )}
          <Section title={t('business.staff')}>
            <ul className="flex flex-wrap gap-2">
              {b.staff.map((s) => (
                <li key={s.id} className="flex items-center gap-2 rounded-full glass glass-bar py-1 pl-1 pr-4 text-[15px] font-semibold">
                  <StaffAvatar name={s.name} photoUrl={s.photoUrl} className="size-9" />
                  {s.name}
                </li>
              ))}
            </ul>
          </Section>
        </aside>
      </div>
      {/* Services listed with duration for screen readers and no-JS: */}
      <noscript>
        <ul>
          {b.services.map((s) => (
            <li key={s.id}>
              {s.name} · {formatDuration(s.durationMin)} · <Money minor={s.priceMinor} />
            </li>
          ))}
        </ul>
      </noscript>
    </div>
  );
}

function ReviewItem({ r }: { r: { rating: number; comment: string | null; author: string; createdAt: string | null } }) {
  return (
    <li className="space-y-1 p-4">
      <p className="flex items-center justify-between gap-2 text-[15px] font-semibold">
        <span className="flex items-center gap-2">
          <span className="flex gap-0.5 text-[var(--vip)]" aria-label={`${r.rating} / 5`}>
            {[1, 2, 3, 4, 5].map((n) => <Star key={n} aria-hidden className={`size-3.5 ${n <= r.rating ? 'fill-current' : ''}`} />)}
          </span>
          {r.author}
        </span>
        {r.createdAt && <span className="text-[13px] font-normal text-muted-foreground">{formatDate(new Date(r.createdAt))}</span>}
      </p>
      {r.comment && <p className="text-[15px]">{r.comment}</p>}
    </li>
  );
}
