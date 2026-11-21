import { redirect } from 'next/navigation';
import { t } from '@/core/copy';
import { BackLink } from '@/components/v2/back-link';
import { currentUser } from '@/lib/v2/session';
import { getDb } from '@/server/db-pool';
import { listStaff, listTimeOff } from '@/server/services/pro';
import { TeamEditor } from './team-editor';

export const dynamic = 'force-dynamic';

export default async function TeamPage() {
  const user = await currentUser();
  if (!user || user.role !== 'PROVIDER') redirect('/signin?next=/pro/team');
  const db = getDb();
  const [staff, timeOff] = await Promise.all([listStaff(db, user), listTimeOff(db, user)]);
  return (
    <div className="space-y-8">
      <BackLink fallback="/pro" />
      <div className="space-y-3">
        <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('pro.teamTitle')}</h1>
        <p className="text-[15px] text-muted-foreground">{t('pro.teamLead')}</p>
      </div>
      <TeamEditor staff={staff} timeOff={timeOff} />
    </div>
  );
}
