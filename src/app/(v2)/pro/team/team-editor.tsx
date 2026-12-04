'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarOff, Camera, Pencil, Trash2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { errorText, t } from '@/core/copy';
import { formatDateTime } from '@/core/format';
import { api, ApiFailure } from '@/lib/v2/api';
import { duration, ease } from '@/lib/motion';
import { StaffAvatar } from '@/components/v2/business-media';
import { SnipLoader } from '@/components/v2/snip-loader';
import { FeedbackButton } from '@/components/v2/feedback-button';
import { Button, Section } from '@/components/v2/ui';

interface Member { id: string; name: string; active: boolean; title?: string | null; photoUrl?: string | null; rules: { weekday: number; start: string; end: string }[] }
interface Off { id: string; staffId: string; staffName: string; startAt: string; endAt: string; reason: string | null }

const field = 'field font-normal';
// Smart default for time off: tomorrow, the whole day (Nairobi wall time, as datetime-local wants it).
const tomorrow = () => new Date(Date.now() + 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' });

/** The member's avatar is the button: tap to add or change their photo (customers see it when choosing). */
function MemberPhoto({ member, onDone }: { member: Member; onDone: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function upload(file: File) {
    const form = new FormData();
    form.set('file', file);
    setBusy(true);
    try {
      const res = await fetch(`/api/v2/pro/staff/${member.id}/photo`, { method: 'POST', body: form, credentials: 'same-origin' });
      const json = (await res.json()) as { ok: boolean; error?: { code: string; ref?: string } };
      if (json.ok) {
        toast(t('pro.memberPhotoSaved'));
        onDone();
      } else toast(errorText(json.error!.code, json.error!.ref ? { ref: json.error!.ref } : undefined));
    } catch {
      toast(errorText('NETWORK'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <span className="relative shrink-0">
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        aria-label={t(member.photoUrl ? 'pro.memberPhotoChange' : 'pro.memberPhotoAdd', { name: member.name })}
        className="press relative block rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <StaffAvatar name={member.name} photoUrl={member.photoUrl} className="size-14" />
        <span aria-hidden className="absolute -bottom-0.5 -right-0.5 grid size-6 place-items-center rounded-full border-2 border-[var(--surface-1)] bg-primary text-primary-foreground">
          <Camera className="size-3" />
        </span>
        {busy && (
          <span className="absolute inset-0 grid place-items-center rounded-full bg-background/60">
            <SnipLoader size={22} label={t('system.loading')} />
          </span>
        )}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void upload(file);
        }}
      />
    </span>
  );
}

export function TeamEditor({ staff, timeOff }: { staff: Member[]; timeOff: Off[] }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const refresh = () => setTimeout(() => router.refresh(), 500);

  async function call(path: string, method: string, body?: unknown, done?: string) {
    setError(null);
    try {
      await api(path, { method, body });
      if (done) toast(done);
      refresh();
      return true;
    } catch (e) {
      setError((e as ApiFailure).message);
      return false;
    }
  }

  const active = staff.filter((s) => s.active);
  const inactive = staff.filter((s) => !s.active);
  return (
    <div className="space-y-10">
      {error && <p role="alert" className="glass glass-bar rounded-2xl px-4 py-3 text-[15px] font-semibold text-destructive">{error}</p>}
      <Section title={t('pro.people')}>
        <ul className="glass glass-bar divide-y divide-[var(--hairline)] overflow-hidden rounded-3xl">
          <AnimatePresence initial={false}>
            {active.map((m) => (
              <motion.li key={m.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -16, transition: { duration: duration.fast * 0.8 } }} transition={{ duration: duration.base, ease: ease.standard }} className="flex flex-wrap items-center gap-3 p-4">
                <MemberPhoto member={m} onDone={refresh} />
                {editing === m.id ? (
                  <form
                    className="flex flex-1 flex-wrap items-center gap-2"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (await call(`/pro/staff/${m.id}`, 'PATCH', { name: draft.trim(), title: draftTitle.trim() })) setEditing(null);
                    }}
                  >
                    <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} aria-label={t('pro.memberName')} className={`${field} mt-0 h-11 min-w-0 flex-1`} />
                    <input value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} maxLength={40} aria-label={t('pro.memberTitle')} placeholder={t('pro.memberTitlePlaceholder')} className={`${field} mt-0 h-11 min-w-0 flex-1`} />
                    <Button type="submit">{t('pro.save')}</Button>
                  </form>
                ) : (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[17px] font-semibold">{m.name}</p>
                      <p className="text-[13px] text-muted-foreground">
                        {[m.title, m.rules.length ? t('pro.daysWeek', { count: m.rules.length }) : t('pro.noHoursYet')].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <button type="button" aria-label={`${t('pro.rename')} ${m.name}`} onClick={() => (setEditing(m.id), setDraft(m.name), setDraftTitle(m.title ?? ''))} className="glass press grid size-11 place-items-center rounded-full">
                      <Pencil aria-hidden className="size-4" />
                    </button>
                    {active.length > 1 && (
                      <button type="button" aria-label={`${t('pro.remove')} ${m.name}`} onClick={() => void call(`/pro/staff/${m.id}`, 'PATCH', { active: false }, t('pro.memberRemoved'))} className="glass press grid size-11 place-items-center rounded-full text-destructive">
                        <Trash2 aria-hidden className="size-4" />
                      </button>
                    )}
                  </>
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {inactive.length > 0 && (
          <ul className="space-y-2">
            {inactive.map((m) => (
              <li key={m.id} className="glass glass-bar flex items-center justify-between gap-3 rounded-2xl px-4 py-3">
                <span className="text-[15px]">
                  <span className="font-semibold">{m.name}</span> · <span className="text-muted-foreground">{t('pro.inactive')}</span>
                </span>
                <Button tone="secondary" onClick={() => void call(`/pro/staff/${m.id}`, 'PATCH', { active: true })}>{t('pro.activate')}</Button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="glass glass-bar flex flex-wrap items-end gap-3 rounded-3xl p-4"
          onSubmit={(e) => e.preventDefault()}
        >
          <label className="block min-w-0 flex-1 text-[15px] font-semibold">
            {t('pro.memberName')}
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('pro.memberPlaceholder')} maxLength={60} className={field} />
          </label>
          <FeedbackButton
            disabled={!name.trim()}
            doneLabel={t('pro.memberAdded')}
            className="min-h-14"
            onAction={async () => {
              const ok = await call('/pro/staff', 'POST', { name: name.trim() });
              if (ok) setName('');
              return ok;
            }}
          >
            <UserPlus aria-hidden className="size-[18px]" />
            {t('pro.addMember')}
          </FeedbackButton>
        </form>
      </Section>

      <Section title={t('pro.timeOffTitle')}>
        <p className="-mt-2 text-[15px] text-muted-foreground">{t('pro.timeOffLead')}</p>
        {timeOff.length ? (
          <ul className="glass glass-bar divide-y divide-[var(--hairline)] overflow-hidden rounded-3xl">
            {timeOff.map((o) => (
              <li key={o.id} className="flex items-center gap-3 p-4">
                <CalendarOff aria-hidden className="size-5 shrink-0 text-link" />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold">{o.staffName}</p>
                  <p className="text-[13px] text-muted-foreground tabular-nums">
                    {formatDateTime(new Date(o.startAt))} – {formatDateTime(new Date(o.endAt))}
                    {o.reason ? ` · ${o.reason}` : ''}
                  </p>
                </div>
                <button type="button" aria-label={t('pro.remove')} onClick={() => void call(`/pro/time-off/${o.id}`, 'DELETE')} className="glass press grid size-11 place-items-center rounded-full">
                  <Trash2 aria-hidden className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="glass glass-bar rounded-2xl px-4 py-3 text-[15px]">{t('pro.noTimeOff')}</p>
        )}
        <form id="timeoff" className="glass glass-bar grid gap-3 rounded-3xl p-4 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
          <label className="block text-[15px] font-semibold sm:col-span-2">
            {t('pro.person')}
            <select name="staffId" className={field} defaultValue="">
              <option value="">{t('pro.whole')}</option>
              {active.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
          <label className="block text-[15px] font-semibold">
            {t('pro.from')}
            <input name="from" type="datetime-local" required defaultValue={`${tomorrow()}T00:00`} className={field} />
          </label>
          <label className="block text-[15px] font-semibold">
            {t('pro.to')}
            <input name="to" type="datetime-local" required defaultValue={`${tomorrow()}T23:59`} className={field} />
          </label>
          <label className="block text-[15px] font-semibold sm:col-span-2">
            {t('pro.reason')}
            <input name="reason" maxLength={200} placeholder={t('pro.reasonPlaceholder')} className={field} />
          </label>
          <FeedbackButton
            doneLabel={t('pro.timeOffAdded')}
            className="min-h-12 sm:col-span-2"
            onAction={async () => {
              const f = new FormData(document.getElementById('timeoff') as HTMLFormElement);
              const from = String(f.get('from') ?? '');
              const to = String(f.get('to') ?? '');
              if (!from || !to) return false;
              // datetime-local is Nairobi wall time (the business's time zone).
              const iso = (v: string) => `${v}:00+03:00`;
              return call('/pro/time-off', 'POST', { staffId: String(f.get('staffId') ?? '') || undefined, startAt: iso(from), endAt: iso(to), reason: String(f.get('reason') ?? '').trim() || undefined });
            }}
          >
            <CalendarOff aria-hidden className="size-[18px]" />
            {t('pro.addTimeOff')}
          </FeedbackButton>
        </form>
      </Section>
    </div>
  );
}
