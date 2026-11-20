import { redirect } from 'next/navigation';
import { t } from '@/core/copy';
import { BackLink } from '@/components/v2/back-link';
import { currentUser } from '@/lib/v2/session';
import { getDb } from '@/server/db-pool';
import { listNotifications } from '@/server/services/notifications';
import { NotificationList } from './notification-list';

export const dynamic = 'force-dynamic';

export default async function NotificationsPage() {
  const user = await currentUser();
  if (!user) redirect('/signin?next=/notifications');
  const items = await listNotifications(getDb(), user);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <BackLink fallback="/" />
      <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('notifications.title')}</h1>
      <NotificationList initial={items} />
    </div>
  );
}
