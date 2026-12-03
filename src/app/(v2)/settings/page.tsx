import { redirect } from 'next/navigation';
import { t } from '@/core/copy';
import { BackLink } from '@/components/v2/back-link';
import { currentUser } from '@/lib/v2/session';
import { getDb } from '@/server/db-pool';
import { getAccount, listSessions } from '@/server/services/account';
import { getConsents } from '@/server/services/privacy';
import { SettingsClient } from './settings-client';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const user = await currentUser();
  if (!user) redirect('/signin?next=/settings');
  const db = getDb();
  const [account, sessions, consents] = await Promise.all([getAccount(db, user), listSessions(db, user), getConsents(db, user)]);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <BackLink fallback="/profile" />
      <header>
        <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('settings.title')}</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{t('settings.lead')}</p>
      </header>
      <SettingsClient account={account} sessions={sessions} consents={{ agreedAt: consents.needsAgreement ? null : (consents.terms?.at ?? null), marketing: consents.marketing }} />
    </div>
  );
}
