import { Search } from 'lucide-react';
import { t } from '@/core/copy';
import { formatDateTime } from '@/core/format';
import { bookingStatusLabel } from '@/core/copy';
import { Money } from '@/components/v2/ui';
import { getDb } from '@/server/db-pool';
import { listAllBookings } from '@/server/services/admin';
import { requireAdminPage } from '../admin-guard';

export const dynamic = 'force-dynamic';

export default async function AdminBookings({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdminPage('/admin/bookings');
  const { q } = await searchParams;
  const items = await listAllBookings(getDb(), q);
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('admin.bookingsTitle')}</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{t('admin.bookingsLead')}</p>
      </header>
      <form role="search" className="glass glass-bar flex h-14 items-center gap-3 rounded-full pl-5 pr-2">
        <Search aria-hidden className="size-5 shrink-0" />
        <input name="q" defaultValue={q} type="search" aria-label={t('admin.searchBookings')} placeholder={t('admin.searchBookings')} className="h-full min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-foreground/60" />
      </form>
      <ul className="glass glass-bar divide-y divide-[var(--hairline)] overflow-hidden rounded-3xl">
        {items.map((b) => (
          <li key={b.code} className="flex items-start justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="text-[17px] font-semibold">{b.business} · {b.service}</p>
              <p className="text-[13px] text-muted-foreground tabular-nums">
                {b.code} · {b.customer} · {formatDateTime(new Date(b.startAt))}
              </p>
              <p className="mt-1 text-[13px] font-semibold">{bookingStatusLabel(b.status as never, 'CUSTOMER')}</p>
            </div>
            <Money minor={b.priceMinor} className="text-[17px] font-semibold" />
          </li>
        ))}
      </ul>
    </div>
  );
}
