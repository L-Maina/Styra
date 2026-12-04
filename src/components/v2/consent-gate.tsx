'use client';
import { useState } from 'react';
import { LegalLink } from './legal-sheet';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ScrollText } from 'lucide-react';
import { t } from '@/core/copy';
import { api } from '@/lib/v2/api';
import { duration, ease } from '@/lib/motion';
import { FeedbackButton } from './feedback-button';

/**
 * Asks a signed-in person to agree to the current Terms and Privacy policy when they haven't yet
 * (accounts from before consent records, or after the policies change). Blocks the page behind a dim
 * until they agree; reading the documents opens them in a new tab.
 */
export function ConsentGate({ needed }: { needed: boolean }) {
  const [open, setOpen] = useState(needed);
  async function agree() {
    try {
      await api('/me/consents', { body: { agree: true, source: 'WEB' } });
      setTimeout(() => setOpen(false), 900);
      return true;
    } catch {
      return false;
    }
  }
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70] grid place-items-center bg-black/45 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="consent-title"
            aria-describedby="consent-body"
            className="glass popover-glass w-full max-w-md rounded-[32px] p-6 text-center"
            initial={{ y: 24, scale: 0.97 }}
            animate={{ y: 0, scale: 1 }}
            transition={{ duration: duration.slow, ease: ease.spring }}
          >
            <span className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-primary/16 text-link">
              <ScrollText aria-hidden className="size-6" />
            </span>
            <h2 id="consent-title" className="font-sans text-[22px] font-semibold normal-case">{t('consent.updatedTitle')}</h2>
            <p id="consent-body" className="mt-2 text-[15px] text-muted-foreground">{t('consent.updatedBody')}</p>
            <div className="mt-4 flex justify-center gap-2 text-[15px] font-semibold">
              <LegalLink doc="terms" className="text-link underline underline-offset-4">{t('consent.terms')}</LegalLink>
              <span aria-hidden className="text-muted-foreground">·</span>
              <LegalLink doc="privacy" className="text-link underline underline-offset-4">{t('consent.privacy')}</LegalLink>
            </div>
            <FeedbackButton onAction={agree} className="mt-5 min-h-[52px] w-full rounded-2xl text-[17px]">
              {t('consent.agree')}
            </FeedbackButton>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
