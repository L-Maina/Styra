import { Aurora } from '@/components/v2/aurora';
import { ConsentGate } from '@/components/v2/consent-gate';
import { CookieConsent } from '@/components/v2/cookie-consent';
import { GlassDefs, lensGuard } from '@/components/v2/glass-defs';
import { LaunchSplash } from '@/components/v2/launch';
import { launchGuard } from '@/components/v2/launch-guard';
import { Shell } from '@/components/v2/shell';
import { currentUser } from '@/lib/v2/session';
import { getDb } from '@/server/db-pool';
import { unreadTotal } from '@/server/services/messages';
import { getConsents } from '@/server/services/privacy';

export default async function V2Layout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const unread = user ? await unreadTotal(getDb(), user).catch(() => 0) : 0;
  const notifications = user
    ? await getDb().query<{ n: unknown }>('select count(*) as n from styra.notifications where user_id = $1 and read_at is null', [user.id]).then((r) => Number(r[0].n)).catch(() => 0)
    : 0;
  const needsAgreement = user ? await getConsents(getDb(), user).then((c) => c.needsAgreement).catch(() => false) : false;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: launchGuard + lensGuard }} />
      <GlassDefs />
      <LaunchSplash />
      <Aurora />
      <Shell user={user ? { name: user.name, role: user.role, unread, notifications } : null}>{children}</Shell>
      <CookieConsent />
      {needsAgreement && <ConsentGate needed />}
    </>
  );
}
