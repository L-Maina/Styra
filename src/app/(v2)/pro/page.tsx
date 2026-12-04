import Link from 'next/link';
import { BadgeCheck } from 'lucide-react';
import { MarkUpdatesSeen } from '@/components/v2/unread-badge';
import { redirect } from 'next/navigation';
import { t } from '@/core/copy';
import { DISPLAY_TIME_ZONE, formatDateTime, formatTime } from '@/core/format';
import type { BookingStatus as Status } from '@/core/statuses';
import { BookingStatus } from '@/components/v2/booking-bits';
import { EmptyState, Money, Section } from '@/components/v2/ui';
import { currentUser } from '@/lib/v2/session';
import { getDb } from '@/server/db-pool';
import { listProviderBookings } from '@/server/services/bookings';
import { getOwnBusiness } from '@/server/services/pro';
import { feeRates, proStats } from '@/server/services/pro-insights';
import { formatMoney } from '@/core/money';
import { formatRating } from '@/core/format';
import { AppError } from '@/core/errors';
import { BookingRowActions } from './booking-row-actions';
import { CopyLink } from './copy-link';
import { OWN_LINK_PARAM, OWN_LINK_VALUE } from '@/lib/own-link';
import { SetupForm } from './setup-form';
import type { BookingDto } from '@/contracts/booking';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

function Row({ b, timeOnly }: { b: BookingDto; timeOnly?: boolean }) {
  return (
    <li className="rounded-3xl glass glass-bar p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[17px] font-semibold tabular-nums">{timeOnly ? formatTime(new Date(b.startAt)) : formatDateTime(new Date(b.startAt))}</p>
          <p className="text-[15px]">
            {b.service.name} · {b.customer.name}
          </p>
        </div>
        <Money minor={b.priceMinor} className="text-[17px] font-semibold" />
      </div>
      <div className="mt-2">
        <BookingStatus status={b.status as Status} viewer="PROVIDER" />
      </div>
      <BookingRowActions id={b.id} actions={b.actions} />
    </li>
  );
}

export default async function ProHome() {
  const user = await currentUser();
  if (!user) redirect('/signin?next=/pro');
  const db = getDb();
  let business: Record<string, unknown> | null = null;
  try {
    business = await getOwnBusiness(db, user);
  } catch (e) {
    if (!(e instanceof AppError && e.code === 'NO_BUSINESS')) throw e;
  }
  if (!business) {
    return (
      <div className="mx-auto max-w-xl space-y-6 pt-4">
        <h1 className="font-[family-name:var(--font-syne)] text-[34px] font-bold uppercase leading-none">{t('pro.setupTitle')}</h1>
        <p className="text-[17px]">{t('pro.setupLead')}</p>
        <SetupForm />
      </div>
    );
  }
  const [items, stats, fees] = await Promise.all([listProviderBookings(db, user), proStats(db, user), feeRates(db, user)]);
  const ownLink = `/b/${String(business.slug)}?${OWN_LINK_PARAM}=${OWN_LINK_VALUE}`;
  const todayKey = new Date().toLocaleDateString('en-CA', { timeZone: DISPLAY_TIME_ZONE });
  const isToday = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: DISPLAY_TIME_ZONE }) === todayKey;
  const open = items.filter((b) => ['PENDING', 'CONFIRMED', 'COMPLETED', 'NO_SHOW', 'DISPUTED'].includes(b.status));
  const today = open.filter((b) => isToday(b.startAt));
  const upcoming = open.filter((b) => !isToday(b.startAt) && new Date(b.startAt) > new Date());
  const toMarkDone = open.filter((b) => b.actions.includes('complete'));
  const doneIds = new Set(toMarkDone.map((b) => b.id));
  const tiles = [
    { label: t('pro.statToday'), value: String(stats.today) },
    { label: t('pro.statUpcoming'), value: String(stats.upcoming) },
    { label: t('pro.statWeek'), value: String(stats.thisWeek) },
    { label: t('pro.statEarned'), value: formatMoney(BigInt(stats.earnedThisMonthMinor)) },
    { label: t('pro.statCustomers'), value: String(stats.customers) },
    { label: t('pro.statRating'), value: formatRating(stats.rating.avg, stats.rating.count, null) },
  ];
  return (
    <div className="space-y-8">
      <MarkUpdatesSeen />
      <div className="space-y-3">
        <h1 className="font-[family-name:var(--font-syne)] text-[30px] font-bold uppercase leading-none">{String(business.name)}</h1>
      </div>
      {business.verification_status !== 'VERIFIED' && (
        <Link href="/pro/verification" className="glass glass-bar press flex items-center gap-3 rounded-3xl p-4">
          <BadgeCheck aria-hidden className="size-6 shrink-0 text-link" />
          <span className="flex-1 text-[15px] font-semibold">{business.verification_status === 'SUBMITTED' ? t('verify.submittedBody') : t('verify.banner')}</span>
          {business.verification_status !== 'SUBMITTED' && <span className="rounded-full bg-primary px-3 py-1.5 text-[13px] font-semibold text-primary-foreground">{t('verify.bannerAction')}</span>}
        </Link>
      )}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map((tile) => (
          <li key={tile.label} className="glass glass-bar rounded-3xl p-4">
            <p className="text-[13px] font-semibold text-muted-foreground">{tile.label}</p>
            <p className={cn('mt-1 font-bold tabular-nums tracking-[-0.01em]', /\d/.test(tile.value) ? 'truncate text-[24px]' : 'text-[17px] leading-snug')}>{tile.value}</p>
          </li>
        ))}
      </ul>
      {stats.topServices.length > 0 && (
        <p className="text-[15px] text-muted-foreground">
          {t('pro.topServices')}: {stats.topServices.map((s) => `${s.name} (${s.count})`).join(' · ')}
        </p>
      )}
      {toMarkDone.length > 0 && (
        <Section title={t('pro.needsDone')}>
          <p className="-mt-2 text-[15px] text-muted-foreground">{t('pro.needsDoneLead')}</p>
          <ul className="space-y-3">{toMarkDone.map((b) => <Row key={b.id} b={b} />)}</ul>
        </Section>
      )}
      <Section title={t('pro.today')}>
        {today.filter((b) => !doneIds.has(b.id)).length ? (
          <ul className="space-y-3">{today.filter((b) => !doneIds.has(b.id)).map((b) => <Row key={b.id} b={b} timeOnly />)}</ul>
        ) : (
          <EmptyState title={t('empty.providerDayTitle')} body={t('empty.providerDayBody')} action={<CopyLink path={ownLink} />} />
        )}
      </Section>
      {upcoming.length > 0 && (
        <Section title={t('pro.upcoming')}>
          <ul className="space-y-3">{upcoming.map((b) => <Row key={b.id} b={b} />)}</ul>
        </Section>
      )}
      <Section title={t('pro.ownLinkTitle')}>
        <div className="rounded-3xl border border-border bg-card p-4">
          <p className="text-[15px] text-muted-foreground">
            {t('pro.ownLinkLead', { own: fees.ownLinkBps / 100, normal: fees.normalBps / 100 })}
          </p>
          <div className="mt-3">
            <CopyLink path={ownLink} showUrl />
          </div>
        </div>
      </Section>
    </div>
  );
}
