'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Pause, Pencil, Play, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { t } from '@/core/copy';
import { formatDuration } from '@/core/format';
import { parseMoney } from '@/core/money';
import { api, ApiFailure } from '@/lib/v2/api';
import { duration, ease } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { FeedbackButton } from '@/components/v2/feedback-button';
import { Button, Money } from '@/components/v2/ui';

interface Service { id: string; name: string; category: string; description: string | null; durationMin: number; priceMinor: number; active: boolean }

/** The menu: edit in place, pause (not bookable) or offer again, remove. */
export function ServiceList({ services }: { services: Service[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function patch(id: string, body: Record<string, unknown>, done: string) {
    setError(null);
    try {
      await api(`/pro/services/${id}`, { method: 'PATCH', body });
      toast(done);
      setTimeout(() => router.refresh(), 400);
      return true;
    } catch (e) {
      setError((e as ApiFailure).message);
      return false;
    }
  }
  async function remove(id: string) {
    try {
      const res = await api<{ removed: boolean }>(`/pro/services/${id}`, { method: 'DELETE' });
      toast(res.removed ? t('pro.serviceRemoved') : t('pro.serviceKeptPaused'));
      setTimeout(() => router.refresh(), 400);
    } catch (e) {
      toast.error((e as ApiFailure).message);
    }
  }

  return (
    <div className="space-y-2">
      {error && <p role="alert" className="text-[15px] font-semibold text-destructive">{error}</p>}
      <ul className="glass glass-bar divide-y divide-[var(--hairline)] overflow-hidden rounded-3xl">
        {services.map((s) => (
          <li key={s.id} className={cn('p-4', !s.active && 'opacity-70')}>
            <AnimatePresence mode="popLayout" initial={false}>
              {editing === s.id ? (
                <motion.form
                  key="edit"
                  id={`svc-${s.id}`}
                  className="grid gap-3 sm:grid-cols-[1fr_8rem_8rem]"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: duration.fast * 0.8 } }}
                  transition={{ duration: duration.base, ease: ease.standard }}
                  onSubmit={(e) => e.preventDefault()}
                >
                  <label className="block text-[13px] font-semibold">
                    {t('pro.serviceName')}
                    <input name="name" defaultValue={s.name} required minLength={2} maxLength={80} className="field font-normal" />
                  </label>
                  <label className="block text-[13px] font-semibold">
                    {t('pro.duration')}
                    <input name="duration" type="number" inputMode="numeric" min={5} max={720} step={5} defaultValue={s.durationMin} className="field font-normal tabular-nums" />
                  </label>
                  <label className="block text-[13px] font-semibold">
                    {t('pro.price')}
                    <input name="price" inputMode="decimal" defaultValue={String(s.priceMinor / 100)} className="field font-normal tabular-nums" />
                  </label>
                  <div className="flex gap-2 sm:col-span-3">
                    <FeedbackButton
                      doneLabel={t('pro.serviceSaved')}
                      onAction={async () => {
                        const f = new FormData(document.getElementById(`svc-${s.id}`) as HTMLFormElement);
                        let price: bigint;
                        try {
                          price = parseMoney(String(f.get('price') ?? ''));
                        } catch {
                          setError(t('errors.VALIDATION'));
                          return false;
                        }
                        const ok = await patch(s.id, { name: String(f.get('name') ?? '').trim(), durationMin: Number(f.get('duration')), priceMinor: Number(price) }, t('pro.serviceSaved'));
                        if (ok) setTimeout(() => setEditing(null), 900);
                        return ok;
                      }}
                    >
                      {t('pro.save')}
                    </FeedbackButton>
                    <Button tone="quiet" onClick={() => setEditing(null)}>{t('pro.cancel')}</Button>
                  </div>
                </motion.form>
              ) : (
                <motion.div key="view" className="flex flex-wrap items-center gap-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: duration.fast * 0.8 } }}>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] font-semibold">{s.name}</span>
                    <span className="block text-[15px] text-muted-foreground">{s.active ? formatDuration(s.durationMin) : t('pro.paused')}</span>
                  </span>
                  <Money minor={s.priceMinor} className="text-[17px] font-semibold" />
                  <span className="flex gap-1.5">
                    <button type="button" aria-label={`${t('pro.edit')} ${s.name}`} onClick={() => setEditing(s.id)} className="glass press grid size-11 place-items-center rounded-full">
                      <Pencil aria-hidden className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`${s.active ? t('pro.pause') : t('pro.resume')} ${s.name}`}
                      onClick={() => void patch(s.id, { active: !s.active }, s.active ? t('pro.servicePaused') : t('pro.serviceResumed'))}
                      className="glass press grid size-11 place-items-center rounded-full"
                    >
                      {s.active ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
                    </button>
                    <button type="button" aria-label={`${t('pro.remove')} ${s.name}`} onClick={() => void remove(s.id)} className="glass press grid size-11 place-items-center rounded-full text-destructive">
                      <Trash2 aria-hidden className="size-4" />
                    </button>
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        ))}
      </ul>
    </div>
  );
}
