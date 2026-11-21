import { t } from '@/core/copy';
import { formatMoney } from '@/core/money';
import { Section, StatusPill } from '@/components/v2/ui';
import { getDb } from '@/server/db-pool';
import { ledgerOverview } from '@/server/services/admin';
import { adminPayouts, adminRefunds } from '@/server/services/money';
import { requireAdminPage } from '../admin-guard';
import { PayoutRow, RefundRow } from '../queues';

export const dynamic = 'force-dynamic';
const empty = 'glass glass-bar rounded-2xl px-4 py-3 text-[15px]';

export default async function AdminMoney() {
  await requireAdminPage('/admin/money');
  const db = getDb();
  const [ledger, refunds, payouts] = await Promise.all([ledgerOverview(db), adminRefunds(db), adminPayouts(db)]);
  const openRefunds = refunds.filter((r) => r.status === 'PENDING' || r.status === 'SUBMITTED');
  const openPayouts = payouts.filter((p) => p.status === 'REQUESTED' || p.status === 'PROCESSING');
  return (
    <div className="space-y-10">
      <header>
        <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('admin.moneyTitle')}</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{t('admin.moneyLead')}</p>
      </header>
      <Section title={t('admin.refundsTitle')}>
        {openRefunds.length ? <ul className="space-y-3">{openRefunds.map((r) => <RefundRow key={r.id} r={r} />)}</ul> : <p className={empty}>{t('admin.noRefunds')}</p>}
      </Section>
      <Section title={t('admin.payoutsTitle')}>
        {openPayouts.length ? <ul className="space-y-3">{openPayouts.map((p) => <PayoutRow key={p.id} p={p} />)}</ul> : <p className={empty}>{t('admin.noPayoutsQueue')}</p>}
      </Section>
      <Section title={t('admin.ledgerTitle')} action={<StatusPill tone={ledger.balanced ? 'good' : 'warning'}>{ledger.balanced ? t('admin.balanced') : t('admin.unbalanced')}</StatusPill>}>
        <table className="glass glass-bar w-full overflow-hidden rounded-3xl text-[15px]">
          <tbody className="divide-y divide-[var(--hairline)]">
            {ledger.accounts
              .filter((a) => a.kind !== 'ESCROW' || a.balanceMinor !== 0)
              .map((a) => (
                <tr key={`${a.kind}-${a.businessId ?? ''}`}>
                  <th scope="row" className="p-4 text-left font-semibold">
                    {t(`admin.accounts.${String(a.kind)}` as never)}
                    {a.businessName ? <span className="block font-normal text-muted-foreground">{String(a.businessName)}</span> : null}
                  </th>
                  <td className="p-4 text-right tabular-nums">{formatMoney(BigInt(a.balanceMinor))}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </Section>
    </div>
  );
}
