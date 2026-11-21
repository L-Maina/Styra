import { redirect } from 'next/navigation';
import { t } from '@/core/copy';
import { BackLink } from '@/components/v2/back-link';
import { currentUser } from '@/lib/v2/session';
import { getDb } from '@/server/db-pool';
import { getOwnBusiness } from '@/server/services/pro';
import { getVerification } from '@/server/services/verification';
import { VerificationFlow } from './verification-flow';

export const dynamic = 'force-dynamic';

export default async function VerificationPage() {
  const user = await currentUser();
  if (!user || user.role !== 'PROVIDER') redirect('/signin?next=/pro/verification');
  const db = getDb();
  const [v, biz] = await Promise.all([getVerification(db, user), getOwnBusiness(db, user)]);
  const location = biz.lat == null ? null : { lat: Number(biz.lat), lng: Number(biz.lng) };
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <BackLink fallback="/pro" />
      <header>
        <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('verify.title')}</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{t('verify.lead')}</p>
      </header>
      <VerificationFlow initial={v} location={location} />
    </div>
  );
}
