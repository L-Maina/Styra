import { t } from '@/core/copy';
import { formatMoney } from '@/core/money';
import { Section } from '@/components/v2/ui';
import { getDb } from '@/server/db-pool';
import { adminOverview, listBusinessesForReview } from '@/server/services/admin';
import { adminDisputes } from '@/server/services/money';
import { ApproveButton } from './approve-button';
import { requireAdminPage } from './admin-guard';
import { DisputeRow } from './queues';

export const dynamic = 'force-dynamic';

const empty = 'glass glass-bar rounded-2xl px-4 py-3 text-[15px]';

/** Admin overview: how the platform is doing, then what needs a decision now. */
export default async function AdminOverview() {
  await requireAdminPage('/admin');
  const db = getDb();
  const [stats, pending, disputes] = await Promise.all([adminOverview(db), listBusinessesForReview(db), adminDisputes(db)]);
  const openDisputes = disputes.filter((d) => d.status === 'OPEN');
  const tiles = [
    { label: t('admin.statCustomers'), value: String(stats.customers) },
    { label: t('admin.statBusinesses'), value: String(stats.businessesActive) },
    { label: t('admin.statPending'), value: String(stats.businessesPending) },
    { label: t('admin.statBookings24h'), value: String(stats.bookings24h) },
    { label: t('admin.statBookingsMonth'), value: String(stats.bookingsMonth) },
    { label: t('admin.statGmv'), value: formatMoney(BigInt(stats.gmvMonthMinor)) },
    { label: t('admin.statRevenue'), value: formatMoney(BigInt(stats.revenueMonthMinor)) },
    { label: t('admin.statCancelled'), value: String(stats.cancelled30d) },
    { label: t('admin.statDisputes'), value: String(stats.disputesOpen) },
  ];
  return (
    <div className="space-y-10">
      <header>
        <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('admin.navOverview')}</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{t('admin.overviewLead')}</p>
      </header>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map((tile) => (
          <li key={tile.label} className="glass glass-bar rounded-3xl p-4">
            <p className="text-[13px] font-semibold text-muted-foreground">{tile.label}</p>
            <p className="mt-1 truncate text-[24px] font-bold tabular-nums tracking-[-0.01em]">{tile.value}</p>
          </li>
        ))}
      </ul>
      <Section title={t('admin.pendingBusinesses')}>
        {pending.length ? (
          <ul className="space-y-3">
            {pending.map((b) => (
              <li key={b.id} className="glass glass-bar flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4">
                <span>
                  <span className="block text-[17px] font-semibold">{b.name}</span>
                  <span className="block text-[15px] text-muted-foreground">
                    {t(`browse.category.${b.category}` as never)} · {b.address ?? b.city} · {b.ownerName}
                  </span>
                </span>
                <ApproveButton id={b.id} />
              </li>
            ))}
          </ul>
        ) : (
          <p className={empty}>{t('admin.noPending')}</p>
        )}
      </Section>
      <Section title={t('admin.disputesTitle')}>
        {openDisputes.length ? <ul className="space-y-3">{openDisputes.map((d) => <DisputeRow key={d.id} d={d} />)}</ul> : <p className={empty}>{t('admin.noDisputes')}</p>}
      </Section>
    </div>
  );
}
