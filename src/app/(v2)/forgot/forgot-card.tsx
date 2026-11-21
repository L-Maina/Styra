'use client';
import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { MailCheck } from 'lucide-react';
import { t } from '@/core/copy';
import { api, ApiFailure } from '@/lib/v2/api';
import { duration, ease } from '@/lib/motion';
import { BrandLogo } from '@/components/ui/brand-logo';
import { FeedbackButton } from '@/components/v2/feedback-button';

/** Ask for a reset link. The reply is the same whether or not the email has an account. */
export function ForgotCard() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="auth-stage">
      <section className="auth-card glass" aria-labelledby="forgot-title">
        <AnimatePresence mode="wait" initial={false}>
          {sent ? (
            <motion.div key="sent" className="space-y-4 text-center" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: duration.slow, ease: ease.spring }}>
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-primary/15 text-link">
                <MailCheck aria-hidden className="size-8" />
              </span>
              <h1 id="forgot-title" className="font-sans text-[26px] font-bold normal-case">{t('auth.sentTitle')}</h1>
              <p className="text-[15px] text-muted-foreground">{t('auth.sentBody', { email: sent })}</p>
              <Link href="/signin" className="inline-block text-[15px] font-semibold text-link underline-offset-4 hover:underline">{t('auth.backToSignIn')}</Link>
            </motion.div>
          ) : (
            <motion.div key="ask" exit={{ opacity: 0, y: -10, transition: { duration: duration.fast * 0.8 } }}>
              <div className="mb-6 flex flex-col items-center text-center">
                <BrandLogo variant="icon" size={44} />
                <h1 id="forgot-title" className="mt-5 font-sans text-[26px] font-bold normal-case">{t('auth.forgotTitle')}</h1>
                <p className="mt-2 max-w-[34ch] text-[15px] text-muted-foreground">{t('auth.forgotLead')}</p>
              </div>
              <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
                <label className="block text-[15px] font-semibold">
                  {t('auth.email')}
                  <input type="email" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('auth.emailPlaceholder')} className="field font-normal" />
                </label>
                {error && <p role="alert" className="text-[15px] font-semibold text-destructive">{error}</p>}
                <FeedbackButton
                  type="submit"
                  disabled={!/.+@.+\..+/.test(email)}
                  className="min-h-14 w-full rounded-2xl text-[17px]"
                  onAction={async () => {
                    setError(null);
                    try {
                      await api('/auth/forgot', { body: { email: email.trim() } });
                      setTimeout(() => setSent(email.trim()), 600);
                      return true;
                    } catch (e) {
                      setError((e as ApiFailure).message);
                      return false;
                    }
                  }}
                >
                  {t('auth.sendLink')}
                </FeedbackButton>
              </form>
              <p className="mt-6 text-center text-[15px]">
                <Link href="/signin" className="font-semibold text-link underline-offset-4 hover:underline">{t('auth.backToSignIn')}</Link>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
