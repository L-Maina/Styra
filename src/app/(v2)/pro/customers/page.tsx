import { redirect } from 'next/navigation';
import { Phone } from 'lucide-react';
import { t } from '@/core/copy';
import { formatDate, formatPhone } from '@/core/format';
import { formatMoney } from '@/core/money';
import { BackLink } from '@/components/v2/back-link';
import { CoverAvatar } from '@/components/v2/cover';
import { Reveal, ROW_STEP } from '@/components/v2/motion';
import { EmptyState } from '@/components/v2/ui';
import { currentUser } from '@/lib/v2/session';
import { getDb } from '@/server/db-pool';
import { listCustomers } from '@/server/services/pro-insights';

export const dynamic = 'force-dynamic';

export default async function CustomersPage() {
  const user = await currentUser();
  if (!user || user.role !== 'PROVIDER') redirect('/signin?next=/pro/customers');
  const customers = await listCustomers(getDb(), user);
  return (
    <div className="space-y-8">
      <BackLink fallback="/pro" />
      <div className="space-y-3">
        <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('pro.customersTitle')}</h1>
        <p className="text-[15px] text-muted-foreground">{t('pro.customersLead')}</p>
      </div>
      {customers.length === 0 ? (
        <EmptyState title={t('pro.customersTitle')} body={t('pro.noCustomers')} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {customers.map((c, i) => (
            <Reveal as="li" key={c.id} index={i} step={ROW_STEP} className="glass glass-bar rounded-3xl p-4">
              <div className="flex items-center gap-3">
                <CoverAvatar name={c.name} category="OTHER" className="size-12 rounded-full" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[17px] font-semibold">{c.name}</p>
                  <p className="text-[13px] text-muted-foreground tabular-nums">
                    {t('pro.visits', { count: c.visits })} · {t('pro.spent', { amount: formatMoney(BigInt(c.spentMinor)) })}
                  </p>
                </div>
                {c.phone && (
                  <a href={`tel:${c.phone}`} aria-label={formatPhone(c.phone)} className="glass press grid size-11 place-items-center rounded-full">
                    <Phone aria-hidden className="size-[18px]" />
                  </a>
                )}
              </div>
              <ul className="mt-3 space-y-1 text-[15px]">
                {c.nextVisit && <li className="font-semibold text-link">{t('pro.nextVisit', { date: formatDate(new Date(c.nextVisit)) })}</li>}
                {c.lastVisit && <li>{t('pro.lastVisit', { date: formatDate(new Date(c.lastVisit)) })}</li>}
                {c.favourite && <li className="text-muted-foreground">{t('pro.favourite', { service: c.favourite })}</li>}
                {c.cancellations > 0 && <li className="text-muted-foreground">{t('pro.cancellations', { count: c.cancellations })}</li>}
              </ul>
            </Reveal>
          ))}
        </ul>
      )}
    </div>
  );
}
