import { redirect } from 'next/navigation';
import { t } from '@/core/copy';
import { BackLink } from '@/components/v2/back-link';
import { BusinessCard } from '@/components/v2/business-card';
import { Reveal } from '@/components/v2/motion';
import { ButtonLink, EmptyState } from '@/components/v2/ui';
import { keepCustomerSide } from '@/lib/v2/session';
import { getDb } from '@/server/db-pool';
import { listFavourites } from '@/server/services/favourites';

export const dynamic = 'force-dynamic';

export default async function SavedPage() {
  const user = await keepCustomerSide();
  if (!user) redirect('/signin?next=/saved');
  const items = await listFavourites(getDb(), user);
  return (
    <div className="space-y-6">
      <BackLink fallback="/profile" />
      <header>
        <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('saved.title')}</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{t('saved.lead')}</p>
      </header>
      {items.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((b, i) => (
            <Reveal as="li" key={b.slug} index={i}>
              <BusinessCard b={b} save={{ saved: true, signedIn: true }} />
            </Reveal>
          ))}
        </ul>
      ) : (
        <EmptyState title={t('saved.emptyTitle')} body={t('saved.emptyBody')} action={<ButtonLink href="/explore">{t('actions.browse')}</ButtonLink>} />
      )}
    </div>
  );
}
