'use client';
import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import { t } from '@/core/copy';
import { BrandLogo } from '@/components/ui/brand-logo';
import { duration, ease } from '@/lib/motion';
import { api, ApiFailure } from '@/lib/v2/api';
import { FeedbackButton, type FeedbackState } from './feedback-button';
import { PasswordField } from './password-field';
import { Checkbox } from './checkbox';

type Mode = 'signin' | 'signup';

/**
 * Sign in and create account: one title, one action, in a card on a lit stage. On success the check
 * draws in the button, the card lifts away and a welcome line rises before the next screen loads.
 */
export function AuthCard({ mode, next }: { mode: Mode; next: string }) {
  const [state, setState] = useState<FeedbackState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [shake, setShake] = useState(0);
  const [who, setWho] = useState({ email: '', name: '' });
  const [welcome, setWelcome] = useState<string | null>(null);
  const target = next.startsWith('/') ? next : '/';

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state !== 'idle') return;
    const form = new FormData(e.currentTarget);
    const get = (k: string) => String(form.get(k) ?? '').trim();
    setState('busy');
    setError(null);
    setFields({});
    try {
      const res = await api<{ user: { name: string } }>(mode === 'signin' ? '/auth/login' : '/auth/register', {
        body:
          mode === 'signin'
            ? { email: get('email'), password: String(form.get('password') ?? ''), remember: form.get('remember') === 'on' }
            : { email: get('email'), password: String(form.get('password') ?? ''), name: get('name'), phone: get('phone') || undefined },
      });
      setState('done');
      const first = res.user.name.split(' ')[0];
      setTimeout(() => setWelcome(mode === 'signin' ? t('auth.welcomeIn', { name: first }) : t('auth.welcomeNew', { name: first })), 380);
      // Full navigation so every server component reads the new session cookie.
      setTimeout(() => window.location.assign(target), 1350);
    } catch (err) {
      const f = err as ApiFailure;
      setError(f.message);
      setFields(f.fields ?? (f.code === 'INVALID_CREDENTIALS' || f.code === 'PASSWORD_WEAK' ? { password: f.code } : {}));
      setShake((s) => s + 1);
      setState('idle');
    }
  }

  return (
    <div className="auth-stage">
      <AnimatePresence mode="wait">
        {!welcome ? (
          <motion.section
            key="card"
            className="auth-card"
            aria-labelledby="auth-title"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -36, scale: 0.94, filter: 'blur(6px)', transition: { duration: duration.base * 0.8, ease: ease.standard } }}
            transition={{ duration: duration.slow, ease: ease.spring }}
          >
            <motion.div className="mb-6 flex flex-col items-center text-center" initial="hidden" animate="shown" variants={{ shown: { transition: { staggerChildren: 0.06 } } }}>
              <motion.div variants={rise} className="mb-5">
                <BrandLogo variant="icon" size={48} />
              </motion.div>
              <motion.h1 variants={rise} id="auth-title" className="font-sans text-[28px] font-bold normal-case tracking-[-0.02em]">
                {mode === 'signin' ? t('auth.signInTitle') : t('auth.signUpTitle')}
              </motion.h1>
              <motion.p variants={rise} className="mt-2 max-w-[32ch] text-[15px] text-muted-foreground">
                {mode === 'signin' ? t('auth.signInLead') : t('auth.signUpLead')}
              </motion.p>
            </motion.div>

            <form onSubmit={onSubmit} className="space-y-4" noValidate>
              <AnimatePresence initial={false}>
                {error && (
                  <motion.p
                    key={error}
                    role="alert"
                    className="rounded-2xl bg-destructive/12 px-4 py-3 text-[15px] font-semibold"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0, transition: { duration: duration.fast * 0.8 } }}
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>
              {mode === 'signup' && (
                <label className="block text-[15px] font-semibold">
                  {t('auth.name')}
                  <input name="name" autoComplete="name" required placeholder={t('auth.namePlaceholder')} className="field font-normal" aria-invalid={Boolean(fields.name) || undefined} onChange={(e) => setWho((w) => ({ ...w, name: e.target.value }))} />
                </label>
              )}
              <label className="block text-[15px] font-semibold">
                {t('auth.email')}
                <input
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete={mode === 'signin' ? 'username' : 'email'}
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  placeholder={t('auth.emailPlaceholder')}
                  className="field font-normal"
                  aria-invalid={Boolean(fields.email) || undefined}
                  onChange={(e) => setWho((w) => ({ ...w, email: e.target.value }))}
                />
              </label>
              <PasswordField mode={mode === 'signin' ? 'current' : 'new'} who={who} shake={shake} invalid={Boolean(fields.password)} />
              {mode === 'signup' && (
                <label className="block text-[15px] font-semibold">
                  {t('auth.phone')}
                  <input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder={t('auth.phonePlaceholder')} className="field font-normal tabular-nums" aria-invalid={Boolean(fields.phone) || undefined} />
                </label>
              )}
              {mode === 'signin' && <Checkbox name="remember" defaultChecked label={t('auth.remember')} />}
              <FeedbackButton type="submit" state={state} className="min-h-14 w-full rounded-2xl text-[17px]">
                {mode === 'signin' ? t('actions.signIn') : t('actions.createAccount')}
              </FeedbackButton>
              <p className="flex items-center justify-center gap-2 text-[13px] text-muted-foreground">
                <ShieldCheck aria-hidden className="size-4 shrink-0 text-success" />
                {t('auth.secure')}
              </p>
            </form>
            <p className="mt-6 border-t border-[var(--hairline)] pt-5 text-center text-[15px]">
              <Link href={`${mode === 'signin' ? '/signup' : '/signin'}?next=${encodeURIComponent(target)}`} className="font-semibold text-link underline-offset-4 hover:underline">
                {mode === 'signin' ? t('auth.noAccount') : t('auth.haveAccount')}
              </Link>
            </p>
          </motion.section>
        ) : (
          <motion.div key="welcome" className="flex flex-col items-center gap-5 text-center" initial="hidden" animate="shown" variants={{ shown: { transition: { staggerChildren: 0.08 } } }}>
            <motion.div variants={rise} className="grid size-20 place-items-center rounded-full bg-[var(--surface-1)] shadow-[0_0_0_1px_var(--hairline),0_20px_50px_-20px_oklch(0.55_0.22_285/0.6)]">
              <svg viewBox="0 0 24 24" className="size-9 text-success" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <motion.path d="M5 12.5l4.2 4.2L19 7" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, ease: ease.standard, delay: 0.1 }} />
              </svg>
            </motion.div>
            <motion.p variants={rise} role="status" className="font-sans text-[26px] font-bold tracking-[-0.02em]">
              {welcome}
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const rise = {
  hidden: { opacity: 0, y: 12, filter: 'blur(4px)' },
  shown: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: duration.slow, ease: ease.spring } },
};
