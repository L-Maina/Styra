'use client';
import { useState } from 'react';
import { LegalLink } from './legal-sheet';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { t } from '@/core/copy';
import { safeNext } from '@/core/redirect';
import { BrandLogo } from '@/components/ui/brand-logo';
import { duration, ease } from '@/lib/motion';
import { api, ApiFailure } from '@/lib/v2/api';
import { FeedbackButton, type FeedbackState } from './feedback-button';
import { PasswordField } from './password-field';
import { Checkbox } from './checkbox';
import { StyraMoment } from './styra-moment';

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
  const target = safeNext(next);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state !== 'idle') return;
    const form = new FormData(e.currentTarget);
    const get = (k: string) => String(form.get(k) ?? '').trim();
    if (mode === 'signup' && form.get('acceptTerms') !== 'on') {
      setError(t('consent.required'));
      setFields({ acceptTerms: 'REQUIRED' });
      setShake((s) => s + 1);
      return;
    }
    setState('busy');
    setError(null);
    setFields({});
    try {
      const res = await api<{ user: { name: string } }>(mode === 'signin' ? '/auth/login' : '/auth/register', {
        body:
          mode === 'signin'
            ? { email: get('email'), password: String(form.get('password') ?? ''), remember: form.get('remember') === 'on' }
            : {
                email: get('email'),
                password: String(form.get('password') ?? ''),
                name: get('name'),
                phone: get('phone') || undefined,
                acceptTerms: form.get('acceptTerms') === 'on',
                marketing: form.get('marketing') === 'on',
                source: 'WEB',
              },
      });
      setState('done');
      const first = res.user.name.split(' ')[0];
      setTimeout(() => setWelcome(mode === 'signin' ? t('auth.welcomeIn', { name: first }) : t('auth.welcomeNew', { name: first })), 320);
      // Full navigation so every server component reads the new session cookie.
      setTimeout(() => window.location.assign(target), 2500);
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
            className="auth-card glass"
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
              {mode === 'signup' && (
                <div className="space-y-1 pt-1">
                  <Checkbox name="acceptTerms" required aria-invalid={Boolean(fields.acceptTerms) || undefined} label={<AgreeLabel />} />
                  <Checkbox name="marketing" label={t('consent.marketing')} />
                </div>
              )}
              {mode === 'signin' && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Checkbox name="remember" defaultChecked label={t('auth.remember')} />
                  <Link href="/forgot" className="text-[15px] font-semibold text-link underline-offset-4 hover:underline">{t('auth.forgot')}</Link>
                </div>
              )}
              <FeedbackButton type="submit" state={state} className="min-h-14 w-full rounded-2xl text-[17px]">
                {mode === 'signin' ? t('actions.signIn') : t('actions.createAccount')}
              </FeedbackButton>
            </form>
            <p className="mt-6 border-t border-[var(--hairline)] pt-5 text-center text-[15px]">
              <Link href={`${mode === 'signin' ? '/signup' : '/signin'}?next=${encodeURIComponent(target)}`} className="font-semibold text-link underline-offset-4 hover:underline">
                {mode === 'signin' ? t('auth.noAccount') : t('auth.haveAccount')}
              </Link>
            </p>
          </motion.section>
        ) : (
          <motion.div key="welcome" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <StyraMoment tone="welcome" title={welcome} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** "I agree to the Terms of use and Privacy policy"; each name opens the document in a sheet over the form. */
function AgreeLabel() {
  const [before, rest] = t('consent.agreeLabel').split('{terms}');
  const [middle, after] = (rest ?? '').split('{privacy}');
  const link = 'font-semibold text-link underline underline-offset-4';
  return (
    <>
      {before}
      <LegalLink doc="terms" className={link}>{t('consent.terms')}</LegalLink>
      {middle}
      <LegalLink doc="privacy" className={link}>{t('consent.privacy')}</LegalLink>
      {after}
    </>
  );
}

const rise = {
  hidden: { opacity: 0, y: 12, filter: 'blur(4px)' },
  shown: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: duration.slow, ease: ease.spring } },
};
