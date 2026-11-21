import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { t } from '@/core/copy';
import { BackLink } from '@/components/v2/back-link';
import { LocationPicker } from '@/components/v2/map/location-picker';
import { Section } from '@/components/v2/ui';
import { currentUser } from '@/lib/v2/session';
import { getDb } from '@/server/db-pool';
import { getOwnBusiness } from '@/server/services/pro';
import { ProfileForm } from './profile-form';

export const dynamic = 'force-dynamic';

export default async function BusinessProfile() {
  const user = await currentUser();
  if (!user || user.role !== 'PROVIDER') redirect('/signin?next=/pro/profile');
  const b = await getOwnBusiness(getDb(), user);
  const location = b.lat == null ? null : { lat: Number(b.lat), lng: Number(b.lng) };
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <BackLink fallback="/pro" />
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('pro.profileTitle')}</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">{t('pro.profileLead')}</p>
        </div>
        <Link href={`/b/${String(b.slug)}`} className="glass press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[15px] font-semibold shadow-[inset_0_0_0_1px_var(--input)]">
          {t('pro.viewPage')}
          <ExternalLink aria-hidden className="size-4" />
        </Link>
      </header>
      <ProfileForm
        initial={{
          name: String(b.name),
          category: String(b.category),
          city: String(b.city ?? ''),
          address: b.address == null ? '' : String(b.address),
          phone: b.phone == null ? '' : String(b.phone),
          description: b.description == null ? '' : String(b.description),
        }}
      />
      <Section title={t('verify.location')}>
        <p className="-mt-2 text-[15px] text-muted-foreground">{t('verify.locationHint')}</p>
        <LocationPicker initial={location} />
      </Section>
    </div>
  );
}
