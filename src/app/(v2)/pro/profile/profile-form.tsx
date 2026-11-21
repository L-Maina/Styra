'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { t } from '@/core/copy';
import { api, ApiFailure } from '@/lib/v2/api';
import { FeedbackButton } from '@/components/v2/feedback-button';

const CATEGORIES = ['BARBER', 'HAIR', 'BRAIDS', 'NAILS', 'MASSAGE', 'SPA', 'MAKEUP', 'OTHER'] as const;
type Values = { name: string; category: string; city: string; address: string; phone: string; description: string };

/** Edit what customers see. Saves only what changed. */
export function ProfileForm({ initial }: { initial: Values }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV((x) => ({ ...x, [k]: e.target.value }));
  const changed = (Object.keys(v) as (keyof Values)[]).filter((k) => v[k].trim() !== initial[k].trim());
  return (
    <form className="glass glass-bar space-y-4 rounded-[28px] p-5 sm:p-6" onSubmit={(e) => e.preventDefault()}>
      <label className="block text-[15px] font-semibold">
        {t('pro.businessName')}
        <input value={v.name} onChange={set('name')} required minLength={2} maxLength={80} placeholder={t('pro.namePlaceholder')} className="field font-normal" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-[15px] font-semibold">
          {t('pro.category')}
          <select value={v.category} onChange={set('category')} className="field font-normal">
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{t(`browse.category.${c}` as never)}</option>
            ))}
          </select>
        </label>
        <label className="block text-[15px] font-semibold">
          {t('pro.city')}
          <input value={v.city} onChange={set('city')} required maxLength={60} className="field font-normal" />
        </label>
      </div>
      <label className="block text-[15px] font-semibold">
        {t('pro.address')}
        <input value={v.address} onChange={set('address')} maxLength={200} placeholder={t('pro.addressPlaceholder')} className="field font-normal" />
      </label>
      <label className="block text-[15px] font-semibold">
        {t('pro.phone')}
        <input value={v.phone} onChange={set('phone')} type="tel" inputMode="tel" maxLength={20} placeholder={t('auth.phonePlaceholder')} className="field font-normal tabular-nums" />
      </label>
      <label className="block text-[15px] font-semibold">
        {t('pro.description')}
        <textarea value={v.description} onChange={set('description')} rows={3} maxLength={1000} placeholder={t('pro.descriptionPlaceholder')} className="field h-auto py-3 font-normal" />
      </label>
      {error && <p role="alert" className="text-[15px] font-semibold text-destructive">{error}</p>}
      <FeedbackButton
        disabled={!changed.length}
        doneLabel={t('pro.detailsSaved')}
        className="min-h-12 w-full sm:w-auto"
        onAction={async () => {
          setError(null);
          try {
            await api('/pro/business', { method: 'PATCH', body: Object.fromEntries(changed.map((k) => [k, v[k].trim()])) });
            router.refresh();
            return true;
          } catch (e) {
            setError((e as ApiFailure).message);
            return false;
          }
        }}
      >
        {t('settings.save')}
      </FeedbackButton>
    </form>
  );
}
