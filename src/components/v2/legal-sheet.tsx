'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { t } from '@/core/copy';
import { duration, ease } from '@/lib/motion';
import { LEGAL_DOCS, LegalSections, LegalSummary, type LegalDocKey } from './legal-doc';

/**
 * A legal link that opens the document in a sheet over the current screen, so someone signing up reads
 * the terms without leaving (or losing) the form. The link still works as a normal link without
 * JavaScript, and "Open as a page" is there for anyone who wants the full page.
 */
export function LegalLink({ doc, className, children }: { doc: LegalDocKey; className?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <a
        href={`/legal/${doc}`}
        className={className}
        aria-haspopup="dialog"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // let "open in new tab" work
          e.preventDefault();
          setOpen(true);
        }}
      >
        {children}
      </a>
      <LegalSheet doc={doc} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function LegalSheet({ doc, open, onClose }: { doc: LegalDocKey; open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose]);
  if (typeof document === 'undefined') return null;
  const d = LEGAL_DOCS[doc];
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div key="legal" className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: duration.fast }}>
          <div aria-hidden className="absolute inset-0 bg-black/45" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`legal-${doc}-title`}
            className="glass popover-glass relative flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[32px] sm:rounded-[32px]"
            initial={{ y: 40 }}
            animate={{ y: 0 }}
            exit={{ y: 40, transition: { duration: duration.fast } }}
            transition={{ duration: duration.slow, ease: ease.spring }}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--hairline)] px-6 pb-4 pt-5">
              <div className="min-w-0">
                <h2 id={`legal-${doc}-title`} className="font-sans text-[22px] font-semibold normal-case tracking-[-0.01em]">{d.title()}</h2>
                <p className="mt-0.5 text-[13px] text-muted-foreground">{t('legal.updated')}</p>
              </div>
              <button type="button" onClick={onClose} aria-label={t('actions.close')} className="press grid size-11 shrink-0 place-items-center rounded-full bg-foreground/[0.08]">
                <X aria-hidden className="size-5" />
              </button>
            </div>
            <div className="overflow-y-auto overscroll-contain px-6 py-6">
              <LegalSummary doc={doc} />
              <LegalSections doc={doc} idPrefix={`sheet-${doc}-`} className="mt-8" />
              <a href={`/legal/${doc}`} target="_blank" rel="noopener" className="mt-8 inline-block text-[15px] font-semibold text-link underline-offset-4 hover:underline">
                {t('legal.openPage')}
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
