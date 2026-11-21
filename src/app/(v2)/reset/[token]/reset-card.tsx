'use client';
import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock, LinkIcon } from 'lucide-react';
import { t } from '@/core/copy';
import { ApiFailure } from '@/lib/v2/api';
import { duration, ease } from '@/lib/motion';
import { BrandLogo } from '@/components/ui/brand-logo';
import { FeedbackButton } from '@/components/v2/feedback-button';
import { PasswordField } from '@/components/v2/password-field';
import { StyraMoment } from '@/components/v2/styra-moment';
import { ButtonLink } from '@/components/v2/ui';

/** Choose a new password from an emailed link; expired and used links get their own clear state. */
export function ResetCard({ token, state }: { token: string; state: 'VALID' | 'EXPIRED' | 'INVALID' }) {
  const [pw, setPw] = useState({ value: '', ok: false });
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [linkState, setLinkState] = useState(state);

  if (linkState !== 'VALID') {
    const Icon = linkState === 'EXPIRED' ? Clock : LinkIcon;
    return (
      <div className="auth-stage">
        <section className="auth-card glass space-y-4 text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-primary/15 text-link">
            <Icon aria-hidden className="size-8" />
          </span>
          <h1 className="font-sans text-[26px] font-bold normal-case">{linkState === 'EXPIRED' ? t('auth.expiredTitle') : t('auth.invalidTitle')}</h1>
          <p className="text-[15px] text-muted-foreground">{linkState === 'EXPIRED' ? t('auth.expiredBody') : t('auth.invalidBody')}</p>
          <ButtonLink href="/forgot" className="min-h-12 w-full rounded-2xl">{t('auth.newLink')}</ButtonLink>
        </section>
      </div>
    );
  }
  return (
    <div className="auth-stage">
      <AnimatePresence mode="wait">
        {done ? (
          <motion.div key="done" className="flex flex-col items-center gap-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <StyraMoment title={t('auth.resetDone')} detail={t('auth.resetDoneBody')} />
            <ButtonLink href="/signin" className="min-h-12 rounded-2xl px-8">{t('actions.signIn')}</ButtonLink>
          </motion.div>
        ) : (
          <motion.section key="form" className="auth-card glass" exit={{ opacity: 0, y: -24, scale: 0.96, transition: { duration: duration.base * 0.8, ease: ease.standard } }}>
            <div className="mb-6 flex flex-col items-center text-center">
              <BrandLogo variant="icon" size={44} />
              <h1 className="mt-5 font-sans text-[26px] font-bold normal-case">{t('auth.resetTitle')}</h1>
              <p className="mt-2 text-[15px] text-muted-foreground">{t('auth.resetLead')}</p>
            </div>
            <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
              <PasswordField mode="new" shake={shake} invalid={Boolean(error)} onChange={(value, ok) => setPw({ value, ok })} />
              {error && <p role="alert" className="text-[15px] font-semibold text-destructive">{error}</p>}
              <FeedbackButton
                type="submit"
                disabled={!pw.ok}
                className="min-h-14 w-full rounded-2xl text-[17px]"
                onAction={async () => {
                  setError(null);
                  const res = await fetch('/api/v2/auth/reset', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, password: pw.value }) });
                  const json = await res.json();
                  if (!json.ok) {
                    if (json.error.code === 'RESET_EXPIRED') setLinkState('EXPIRED');
                    else if (json.error.code === 'RESET_INVALID') setLinkState('INVALID');
                    setError(new ApiFailure(json.error.code).message);
                    setShake((s) => s + 1);
                    return false;
                  }
                  setTimeout(() => setDone(true), 700);
                  return true;
                }}
              >
                {t('auth.resetButton')}
              </FeedbackButton>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
