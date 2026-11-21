import { MarkUpdatesSeen } from '@/components/v2/unread-badge';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { t } from '@/core/copy';
import { formatDateTime } from '@/core/format';
import type { BookingStatus as Status } from '@/core/statuses';
import { BookingStatus } from '@/components/v2/booking-bits';
import { Reveal, ROW_STEP } from '@/components/v2/motion';
import { ButtonLink, EmptyState, Money, Section } from '@/components/v2/ui';
import { keepCustomerSide } from '@/lib/v2/session';
import { getDb } from '@/server/db-pool';
import { listMyBookings } from '@/server/services/bookings';
import type { BookingDto } from '@/contracts/booking';

export const dynamic = 'force-dynamic';
const ACTIVE = new Set(['PENDING', 'CONFIRMED', 'COMPLETED', 'NO_SHOW', 'DISPUTED']);

function BookingList({ list }: { list: BookingDto[] }) {
  return (
    <ul className="space-y-3">
      {list.map((b, i) => (
        <Reveal as="li" key={b.code} index={i} step={ROW_STEP}>
          <Link href={`/bookings/${b.code}`} className="glass glass-bar press block rounded-3xl p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[17px] font-semibold">{b.business.name}</p>
                <p className="text-[15px] text-muted-foreground">{b.service.name}</p>
                <p className="text-[15px] tabular-nums">{formatDateTime(new Date(b.startAt))}</p>
              </div>
              <Money minor={b.priceMinor} className="text-[17px] font-semibold" />
            </div>
            <div className="mt-3">
              <BookingStatus status={b.status as Status} />
            </div>
          </Link>
        </Reveal>
      ))}
    </ul>
  );
}

export default async function Bookings() {
  const user = await keepCustomerSide();
  if (!user) redirect('/signin?next=/bookings');
  const items = await listMyBookings(getDb(), user);
  const upcoming = items.filter((b) => ACTIVE.has(b.status)).reverse();
  const past = items.filter((b) => !ACTIVE.has(b.status));
  return (
    <div className="space-y-10">
      <MarkUpdatesSeen />
      <h1 className="text-[28px] font-semibold font-sans normal-case tracking-[-0.01em]">{t('nav.bookings')}</h1>
      {items.length === 0 ? (
        <EmptyState title={t('empty.bookingsTitle')} body={t('empty.bookingsBody')} action={<ButtonLink href="/explore">{t('actions.browse')}</ButtonLink>} />
      ) : (
        <>
          {upcoming.length > 0 && (
            <Section title={t('pro.upcoming')}>
              <BookingList list={upcoming} />
            </Section>
          )}
          {past.length > 0 && (
            <Section title={t('pro.past')}>
              <BookingList list={past} />
            </Section>
          )}
        </>
      )}
    </div>
  );
}
