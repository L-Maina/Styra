import Link from 'next/link';
import { t } from '@/core/copy';
import { formatRating } from '@/core/format';
import { StatusPill } from '@/components/v2/ui';
import { getDb } from '@/server/db-pool';
import { listAllBusinesses } from '@/server/services/admin';
import { ApproveButton } from '../approve-button';
import { requireAdminPage } from '../admin-guard';
import { StatusButton } from '../status-button';

export const dynamic = 'force-dynamic';
const tone = { ACTIVE: 'good', PENDING_REVIEW: 'attention', SUSPENDED: 'warning', DRAFT: 'neutral' } as const;

export default async function AdminBusinesses() {
  await requireAdminPage('/admin/businesses');
  const items = await listAllBusinesses(getDb());
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('admin.businessesTitle')}</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{t('admin.businessesLead')}</p>
      </header>
      <ul className="space-y-3">
        {items.map((b) => (
          <li key={b.id} className="glass glass-bar flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2">
                <Link href={`/b/${b.slug}`} className="text-[17px] font-semibold underline-offset-4 hover:underline">{b.name}</Link>
                <StatusPill tone={tone[b.status as keyof typeof tone] ?? 'neutral'}>{t(`admin.status.${b.status}` as never)}</StatusPill>
              </p>
              <p className="text-[13px] text-muted-foreground">
                {t(`browse.category.${b.category}` as never)} · {b.city} · {t('admin.owner', { name: b.ownerName })} · {t('admin.bookingsCount', { count: b.bookings })} · {formatRating(b.rating.avg, b.rating.count, b.createdAt)}
              </p>
            </div>
            <div className="flex gap-2">
              {b.status === 'PENDING_REVIEW' && <ApproveButton id={b.id} />}
              {b.status !== 'PENDING_REVIEW' && b.status !== 'DRAFT' && <StatusButton kind="businesses" id={b.id} status={b.status} />}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
