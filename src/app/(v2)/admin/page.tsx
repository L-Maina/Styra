import { BackLink } from '@/components/v2/back-link';
import { redirect } from 'next/navigation';
import { t } from '@/core/copy';
import { formatMoney } from '@/core/money';
import { Section, StatusPill } from '@/components/v2/ui';
import { currentUser } from '@/lib/v2/session';
import { getDb } from '@/server/db-pool';
import { ledgerOverview, listBusinessesForReview } from '@/server/services/admin';
import { adminDisputes, adminPayouts, adminRefunds } from '@/server/services/money';
import { DisputeRow, PayoutRow, RefundRow } from './queues';
import { ApproveButton } from './approve-button';

export const dynamic = 'force-dynamic';

export default async function Admin() {
  const user = await currentUser();
  if (!user) redirect('/signin?next=/admin');
  if (user.role !== 'ADMIN') redirect('/');
  const db = getDb();
  const [pending, ledger, refunds, payouts, disputes] = await Promise.all([listBusinessesForReview(db), ledgerOverview(db), adminRefunds(db), adminPayouts(db), adminDisputes(db)]);
  const openDisputes = disputes.filter((d) => d.status === 'OPEN');
  const openRefunds = refunds.filter((r) => r.status === 'PENDING' || r.status === 'SUBMITTED');
  const openPayouts = payouts.filter((p) => p.status === 'REQUESTED' || p.status === 'PROCESSING');
  return (
    <div className="space-y-10">
      <BackLink fallback="/" />
      <h1 className="font-sans text-[28px] font-semibold normal-case">{t('admin.title')}</h1>
      <Section title={t('admin.pendingBusinesses')}>
        {pending.length ? (
          <ul className="space-y-3">
            {pending.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[var(--hairline)] bg-[var(--surface-1)] p-4">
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
          <p className="text-[15px] text-muted-foreground">{t('admin.noPending')}</p>
        )}
      </Section>
      <Section title={t('admin.disputesTitle')}>
        {openDisputes.length ? <ul className="space-y-3">{openDisputes.map((d) => <DisputeRow key={d.id} d={d} />)}</ul> : <p className="text-[15px] text-muted-foreground">{t('admin.noDisputes')}</p>}
      </Section>
      <Section title={t('admin.refundsTitle')}>
        {openRefunds.length ? <ul className="space-y-3">{openRefunds.map((r) => <RefundRow key={r.id} r={r} />)}</ul> : <p className="text-[15px] text-muted-foreground">{t('admin.noRefunds')}</p>}
      </Section>
      <Section title={t('admin.payoutsTitle')}>
        {openPayouts.length ? <ul className="space-y-3">{openPayouts.map((p) => <PayoutRow key={p.id} p={p} />)}</ul> : <p className="text-[15px] text-muted-foreground">{t('admin.noPayoutsQueue')}</p>}
      </Section>
      <Section title={t('admin.ledgerTitle')} action={<StatusPill tone={ledger.balanced ? 'good' : 'warning'}>{ledger.balanced ? t('admin.balanced') : t('admin.unbalanced')}</StatusPill>}>
        <table className="w-full overflow-hidden rounded-3xl border border-[var(--hairline)] bg-[var(--surface-1)] text-[15px]">
          <tbody className="divide-y divide-[var(--hairline)]">
            {ledger.accounts
              .filter((a) => a.kind !== 'ESCROW' || a.balanceMinor !== 0)
              .map((a) => (
                <tr key={`${a.kind}-${a.businessId ?? ''}`}>
                  <th scope="row" className="p-4 text-left font-semibold">
                    {t(`admin.accounts.${String(a.kind)}` as never)}
                    {a.businessName ? <span className="block font-normal text-muted-foreground">{String(a.businessName)}</span> : null}
                  </th>
                  <td className="p-4 text-right tabular-nums">{formatMoney(BigInt(a.balanceMinor), { style: 'code' })}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </Section>
    </div>
  );
}
