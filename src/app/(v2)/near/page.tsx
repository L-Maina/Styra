import { keepCustomerSide } from '@/lib/v2/session';
import type { Metadata } from 'next';
import { preconnect } from 'react-dom';
import { t } from '@/core/copy';
import { NearClient } from './near-client';

export const metadata: Metadata = { title: `${t('near.title')} · Styra` };

export default async function NearPage() {
  await keepCustomerSide();
  // Open the connection to the map tile server while the page is still loading.
  preconnect('https://server.arcgisonline.com'); // tiles load as plain images, so no CORS mode
  return (
    <>
      <h1 className="sr-only">{t('near.title')}</h1>
      <NearClient />
    </>
  );
}
