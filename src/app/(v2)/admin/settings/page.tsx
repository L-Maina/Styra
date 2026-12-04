import { t } from '@/core/copy';
import { formatMoney } from '@/core/money';
import { getDb } from '@/server/db-pool';
import { platformSettings } from '@/server/services/admin';
import { requireAdminPage } from '../admin-guard';

export const dynamic = 'force-dynamic';

/** The platform rules, as the booking engine reads them. Read-only here: changes are reviewed migrations. */
export default async function AdminSettings() {
  await requireAdminPage('/admin/settings');
  const s = await platformSettings(getDb());
  const rows = [
    { label: t('admin.setCommission'), value: t('admin.percent', { value: Number(s.commission_bps) / 100 }) },
    { label: t('admin.setOwnLinkFee'), value: t('admin.percent', { value: Number(s.direct_commission_bps ?? 500) / 100 }) },
    { label: t('admin.setHold'), value: t('admin.minutes', { count: Number(s.hold_minutes) }) },
    { label: t('admin.setVerify'), value: t('admin.hours', { count: Number(s.verification_window_hours) }) },
    { label: t('admin.setCancel'), value: t('booking.policy') },
    { label: t('admin.setPayoutMin'), value: formatMoney(BigInt(Number(s.payout_min_minor))) },
  ];
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('admin.settingsTitle')}</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{t('admin.settingsLead')}</p>
      </header>
      <dl className="glass glass-bar divide-y divide-[var(--hairline)] rounded-3xl">
        {rows.map((r) => (
          <div key={r.label} className="flex flex-wrap justify-between gap-2 p-4">
            <dt className="text-[15px] font-semibold">{r.label}</dt>
            <dd className="text-[15px] text-right">{r.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
