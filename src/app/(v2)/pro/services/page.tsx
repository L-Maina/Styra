import { BackLink } from '@/components/v2/back-link';
import { redirect } from 'next/navigation';
import { t } from '@/core/copy';
import { Section } from '@/components/v2/ui';
import { currentUser } from '@/lib/v2/session';
import { getDb } from '@/server/db-pool';
import { getOwnBusiness, listOwnServices } from '@/server/services/pro';
import { ServiceForm } from './service-form';
import { ServiceList } from './service-list';

export const dynamic = 'force-dynamic';

export default async function ProServices() {
  const user = await currentUser();
  if (!user) redirect('/signin?next=/pro/services');
  if (user.role !== 'PROVIDER') redirect('/pro');
  const [services, biz] = await Promise.all([listOwnServices(getDb(), user), getOwnBusiness(getDb(), user)]);
  return (
    <div className="space-y-8">
      <BackLink fallback="/pro" />
      <div className="space-y-3">
        <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('pro.servicesTitle')}</h1>
      </div>
      {services.length > 0 && <ServiceList services={services} />}
      <Section title={t('actions.addService')}>
        <ServiceForm category={String(biz.category)} />
      </Section>
    </div>
  );
}
