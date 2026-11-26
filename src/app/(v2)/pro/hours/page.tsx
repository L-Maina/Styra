import { BackLink } from '@/components/v2/back-link';
import { redirect } from 'next/navigation';
import { t } from '@/core/copy';
import { currentUser } from '@/lib/v2/session';
import { getDb } from '@/server/db-pool';
import { listStaff } from '@/server/services/pro';
import { StaffHours } from './staff-hours';

export const dynamic = 'force-dynamic';

export default async function ProHours() {
  const user = await currentUser();
  if (!user) redirect('/signin?next=/pro/hours');
  if (user.role !== 'PROVIDER') redirect('/pro');
  const staff = (await listStaff(getDb(), user)).filter((m) => m.active);
  return (
    <div className="space-y-8">
      <BackLink fallback="/pro" />
      <div className="space-y-3">
        <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('pro.hoursTitle')}</h1>
      </div>
      <StaffHours staff={staff} />
    </div>
  );
}
