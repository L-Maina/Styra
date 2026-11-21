import { t } from '@/core/copy';
import { getDb } from '@/server/db-pool';
import { listVerifications } from '@/server/services/verification';
import { requireAdminPage } from '../admin-guard';
import { VerificationReview } from './review';

export const dynamic = 'force-dynamic';

export default async function AdminVerification() {
  await requireAdminPage('/admin/verification');
  const items = await listVerifications(getDb());
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('verify.adminTitle')}</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{t('verify.adminLead')}</p>
      </header>
      {items.length ? <VerificationReview items={items} /> : <p className="glass glass-bar rounded-2xl px-4 py-3 text-[15px]">{t('verify.nothing')}</p>}
    </div>
  );
}
