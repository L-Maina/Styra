'use client';
import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { Bell, Download, FileLock2, LogOut, Monitor, Palette, ShieldCheck, Smartphone, Trash2, UserRound } from 'lucide-react';
import { CookieSettingsButton } from '@/components/v2/cookie-consent';
import { toast } from 'sonner';
import { t } from '@/core/copy';
import { formatDate } from '@/core/format';
import { api, ApiFailure } from '@/lib/v2/api';
import { duration, ease } from '@/lib/motion';
import { AppearancePicker } from '@/components/v2/theme-switch';
import { FeedbackButton } from '@/components/v2/feedback-button';
import { PasswordField } from '@/components/v2/password-field';
import { Switch } from '@/components/v2/switch';
import { Button } from '@/components/v2/ui';

type Prefs = { bookings: boolean; reminders: boolean; messages: boolean; payments: boolean; promotions: boolean };
interface Account { id: string; email: string | null; phone: string | null; name: string; notifications: Prefs }
interface Device { id: string; device: string; since: string; current: boolean }

function Group({ icon: Icon, title, children }: { icon: typeof UserRound; title: string; children: ReactNode }) {
  return (
    <section className="rounded-[28px] glass glass-bar p-5 sm:p-6">
      <h2 className="mb-4 flex items-center gap-2.5 font-sans text-[19px] font-semibold normal-case">
        <span className="grid size-8 place-items-center rounded-xl bg-primary/12 text-link">
          <Icon aria-hidden className="size-[18px]" strokeWidth={2} />
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function SettingsClient({ account, sessions: initialSessions, consents }: { account: Account; sessions: Device[]; consents: { agreedAt: string | null; marketing: boolean } }) {
  const [marketing, setMarketing] = useState(consents.marketing);
  const router = useRouter();
  const [prefs, setPrefs] = useState(account.notifications);
  const [devices, setDevices] = useState(initialSessions);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwShake, setPwShake] = useState(0);
  const [pwFormKey, setPwFormKey] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function savePrefs(next: Prefs) {
    const before = prefs;
    setPrefs(next);
    try {
      await api('/me/notifications', { method: 'PUT', body: next });
    } catch (e) {
      setPrefs(before);
      toast.error((e as ApiFailure).message);
    }
  }

  return (
    <div className="space-y-4">
      <Group icon={UserRound} title={t('settings.personal')}>
        <form
          id="details"
          className="space-y-4"
          onSubmit={(e) => e.preventDefault()}
          onChange={() => setDetailsError(null)}
        >
          <label className="block text-[15px] font-semibold">
            {t('settings.name')}
            <input name="name" defaultValue={account.name} autoComplete="name" required className="field font-normal" />
          </label>
          <label className="block text-[15px] font-semibold">
            {t('settings.phone')}
            <input name="phone" defaultValue={account.phone ?? ''} type="tel" inputMode="tel" autoComplete="tel" placeholder={t('auth.phonePlaceholder')} className="field font-normal tabular-nums" />
          </label>
          <div className="text-[15px]">
            <span className="font-semibold">{t('settings.email')}</span>
            <p className="mt-1.5 rounded-2xl bg-[var(--surface-2)] px-4 py-3.5">{account.email}</p>
            <p className="mt-1.5 text-[13px] text-muted-foreground">{t('settings.emailLocked')}</p>
          </div>
          {detailsError && <p role="alert" className="text-[15px] font-semibold text-destructive">{detailsError}</p>}
          <FeedbackButton
            doneLabel={t('settings.detailsSaved')}
            className="min-h-12 w-full sm:w-auto"
            onAction={async () => {
              const f = new FormData(document.getElementById('details') as HTMLFormElement);
              try {
                await api('/me', { method: 'PATCH', body: { name: String(f.get('name') ?? '').trim(), phone: String(f.get('phone') ?? '').trim() || null } });
                router.refresh();
                return true;
              } catch (e) {
                setDetailsError((e as ApiFailure).message);
                return false;
              }
            }}
          >
            {t('settings.save')}
          </FeedbackButton>
        </form>
      </Group>

      <Group icon={Palette} title={t('settings.appearance')}>
        <AppearancePicker />
        <p className="mt-2 text-[13px] text-muted-foreground">{t('settings.appearanceLead')}</p>
      </Group>

      <Group icon={Bell} title={t('settings.notifications')}>
        <ul className="divide-y divide-[var(--hairline)]">
          {(
            [
              ['bookings', t('settings.notifyBookings'), t('settings.notifyBookingsHint')],
              ['reminders', t('settings.notifyReminders'), t('settings.notifyRemindersHint')],
              ['messages', t('settings.notifyMessages'), t('settings.notifyMessagesHint')],
              ['payments', t('settings.notifyPayments'), t('settings.notifyPaymentsHint')],
              ['promotions', t('settings.notifyPromotions'), t('settings.notifyPromotionsHint')],
            ] as const
          ).map(([key, label, hint]) => (
            <li key={key} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
              <div>
                <p className="text-[17px] font-semibold">{label}</p>
                <p className="text-[13px] text-muted-foreground">{hint}</p>
              </div>
              <Switch label={label} checked={prefs[key]} onChange={(v) => void savePrefs({ ...prefs, [key]: v })} />
            </li>
          ))}
        </ul>
      </Group>

      <Group icon={ShieldCheck} title={t('settings.security')}>
        <form key={pwFormKey} id="password" className="space-y-4" onSubmit={(e) => e.preventDefault()}>
          <h3 className="text-[17px] font-semibold">{t('settings.changePassword')}</h3>
          <label className="block text-[15px] font-semibold">
            {t('settings.currentPassword')}
            <input name="current" type="password" autoComplete="current-password" className="field font-normal" />
          </label>
          <PasswordField mode="new" who={{ email: account.email ?? undefined, name: account.name }} shake={pwShake} invalid={Boolean(pwError)} />
          {pwError && <p role="alert" className="text-[15px] font-semibold text-destructive">{pwError}</p>}
          <FeedbackButton
            doneLabel={t('settings.passwordSaved')}
            className="min-h-12 w-full sm:w-auto"
            onAction={async () => {
              const f = new FormData(document.getElementById('password') as HTMLFormElement);
              setPwError(null);
              try {
                await api('/me/password', { body: { current: String(f.get('current') ?? ''), next: String(f.get('password') ?? '') } });
                toast(t('settings.passwordChanged'));
                setTimeout(() => setPwFormKey((k) => k + 1), 1800);
                const res = await api<{ items: Device[] }>('/me/sessions', { method: 'GET' });
                setDevices(res.items);
                return true;
              } catch (e) {
                setPwError((e as ApiFailure).message);
                setPwShake((s) => s + 1);
                return false;
              }
            }}
          >
            {t('settings.changePassword')}
          </FeedbackButton>
        </form>

        <div className="mt-6 border-t border-[var(--hairline)] pt-5">
          <h3 className="mb-3 text-[17px] font-semibold">{t('settings.sessions')}</h3>
          <ul className="space-y-2">
            <AnimatePresence initial={false}>
              {devices.map((d) => (
                <motion.li
                  key={d.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -12, transition: { duration: duration.fast * 0.8 } }}
                  transition={{ duration: duration.base, ease: ease.standard }}
                  className="flex items-center gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3"
                >
                  {/Android|iPhone/.test(d.device) ? <Smartphone aria-hidden className="size-5 shrink-0" /> : <Monitor aria-hidden className="size-5 shrink-0" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold">{d.device}</p>
                    <p className="text-[13px] text-muted-foreground">{t('settings.since', { date: formatDate(new Date(d.since)) })}</p>
                  </div>
                  {d.current && <span className="rounded-full bg-primary/15 px-2.5 py-1 text-[12px] font-semibold">{t('settings.thisDevice')}</span>}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {devices.length > 1 && (
            <FeedbackButton
              tone="secondary"
              doneLabel={t('settings.signOutDone')}
              className="mt-3 min-h-12 w-full sm:w-auto"
              onAction={async () => {
                try {
                  const res = await api<{ items: Device[] }>('/me/sessions', { method: 'DELETE' });
                  setDevices(res.items);
                  return true;
                } catch (e) {
                  toast.error((e as ApiFailure).message);
                  return false;
                }
              }}
            >
              {t('settings.signOutOthers')}
            </FeedbackButton>
          )}
        </div>
      </Group>

      <Group icon={FileLock2} title={t('data.title')}>
        <p className="mb-4 text-[15px] text-muted-foreground">
          {consents.agreedAt ? t('data.agreedTo', { date: formatDate(new Date(consents.agreedAt)) }) : t('data.notAgreed')}
        </p>
        <div className="flex items-center gap-3 border-y border-[var(--hairline)] py-4">
          <div className="min-w-0 flex-1">
            <p className="text-[16px] font-semibold">{t('data.marketing')}</p>
            <p className="text-[13px] text-muted-foreground">{t('data.marketingLead')}</p>
          </div>
          <Switch
            checked={marketing}
            label={t('data.marketing')}
            onChange={async (next) => {
              setMarketing(next);
              try {
                await api('/me/consents', { body: { marketing: next, source: 'WEB' } });
                setPrefs((p) => ({ ...p, promotions: next }));
              } catch (e) {
                setMarketing(!next);
                toast.error((e as ApiFailure).message);
              }
            }}
          />
        </div>
        <div className="py-4">
          <p className="text-[16px] font-semibold">{t('data.download')}</p>
          <p className="mb-3 text-[13px] text-muted-foreground">{t('data.downloadLead')}</p>
          <FeedbackButton
            tone="secondary"
            className="min-h-12 w-full sm:w-auto sm:px-6"
            onAction={async () => {
              const res = await fetch('/api/v2/me/export', { credentials: 'same-origin' });
              if (!res.ok) {
                const j = await res.json().catch(() => null);
                toast.error(j?.error ? new ApiFailure(j.error.code).message : t('errors.SERVER_ERROR'));
                return false;
              }
              const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'styra-my-data.json';
              const url = URL.createObjectURL(await res.blob());
              const a = Object.assign(document.createElement('a'), { href: url, download: name });
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 2000);
              toast(t('data.downloaded'));
              return true;
            }}
          >
            <Download aria-hidden className="size-4" />
            {t('data.download')}
          </FeedbackButton>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-[var(--hairline)] pt-4">
          <CookieSettingsButton />
          {(['terms', 'privacy', 'cookies'] as const).map((k) => (
            <Link key={k} href={`/legal/${k}`} className="glass press inline-flex min-h-11 items-center rounded-full px-4 text-[15px] font-semibold shadow-[inset_0_0_0_1px_var(--input)]">
              {t(`legal.${k}Title` as 'legal.termsTitle')}
            </Link>
          ))}
        </div>
      </Group>

      <Group icon={LogOut} title={t('settings.account')}>
        <div className="flex flex-col gap-2 sm:flex-row">
          <FeedbackButton
            tone="secondary"
            className="min-h-12 flex-1"
            onAction={async () => {
              await api('/auth/logout', { body: {} }).catch(() => null);
              window.location.assign('/');
              return true;
            }}
          >
            <LogOut aria-hidden className="size-[18px]" />
            {t('settings.signOut')}
          </FeedbackButton>
          <Button tone="danger" className="min-h-12 flex-1" onClick={() => setDeleting(true)}>
            <Trash2 aria-hidden className="size-[18px]" />
            {t('settings.deleteButton')}
          </Button>
        </div>
        <AnimatePresence initial={false}>
          {deleting && (
            <motion.div
              key="delete"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0, transition: { duration: duration.base * 0.8 } }}
              transition={{ duration: duration.base, ease: ease.standard }}
              className="overflow-hidden"
            >
              <div className="mt-4 space-y-3 rounded-2xl bg-destructive/10 p-4">
                <p className="text-[17px] font-semibold">{t('settings.deleteTitle')}</p>
                <p className="text-[15px]">{t('settings.deleteLead')}</p>
                <label className="block text-[15px] font-semibold">
                  {t('settings.deleteConfirm')}
                  <input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoCapitalize="characters" className="field font-normal" />
                </label>
                {deleteError && <p role="alert" className="text-[15px] font-semibold text-destructive">{deleteError}</p>}
                <div className="flex flex-col gap-2 sm:flex-row">
                  <FeedbackButton
                    tone="danger"
                    disabled={confirmText !== 'DELETE'}
                    className="min-h-12 flex-1"
                    onAction={async () => {
                      try {
                        await api('/me', { method: 'DELETE', body: { confirm: 'DELETE' } });
                        toast(t('settings.deleted'));
                        setTimeout(() => window.location.assign('/'), 900);
                        return true;
                      } catch (e) {
                        setDeleteError((e as ApiFailure).message);
                        return false;
                      }
                    }}
                  >
                    {t('settings.deleteAccount')}
                  </FeedbackButton>
                  <Button tone="secondary" className="min-h-12 flex-1" onClick={() => setDeleting(false)}>
                    {t('settings.keep')}
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Group>
    </div>
  );
}
