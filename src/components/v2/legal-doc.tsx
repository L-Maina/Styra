import { copyList, t, type ListKey } from '@/core/copy';
import { cn } from '@/lib/utils';

/**
 * Terms, Privacy and Cookies share one shape: a title, a one-line lead, a plain-language summary and
 * numbered sections. The words live in copy/en.json (the app shows the same text). No hooks, so the
 * page (server) and the in-page sheet (client) render the same component.
 */
export const LEGAL_DOCS = {
  terms: { title: () => t('legal.termsTitle'), lead: () => t('legal.termsLead'), summary: () => t('legal.termsSummary'), list: 'legal.terms' },
  privacy: { title: () => t('legal.privacyTitle'), lead: () => t('legal.privacyLead'), summary: () => t('legal.privacySummary'), list: 'legal.privacy' },
  cookies: { title: () => t('legal.cookiesTitle'), lead: () => t('legal.cookiesLead'), summary: () => t('legal.cookiesSummary'), list: 'legal.cookies' },
} as const satisfies Record<string, { title: () => string; lead: () => string; summary: () => string; list: ListKey }>;
export type LegalDocKey = keyof typeof LEGAL_DOCS;
export const isLegalDoc = (k: string): k is LegalDocKey => k in LEGAL_DOCS;
export const legalSections = (doc: LegalDocKey) => copyList(LEGAL_DOCS[doc].list);

/** The "In short" card. */
export function LegalSummary({ doc }: { doc: LegalDocKey }) {
  return (
    <aside className="rounded-3xl border border-[var(--border)] bg-primary/10 p-5">
      <h2 className="font-sans text-[13px] font-semibold uppercase tracking-[0.06em] text-link">{t('legal.summary')}</h2>
      <p className="mt-1.5 text-[17px] leading-relaxed">{LEGAL_DOCS[doc].summary()}</p>
    </aside>
  );
}

/** The numbered sections. `idPrefix` keeps anchors unique when a sheet sits over a page. */
export function LegalSections({ doc, idPrefix = 's', className }: { doc: LegalDocKey; idPrefix?: string; className?: string }) {
  return (
    <ol className={cn('space-y-8', className)}>
      {legalSections(doc).map((s, i) => (
        <li key={s.q} id={`${idPrefix}${i + 1}`} className="scroll-mt-28">
          <h2 className="flex items-baseline gap-3 font-sans text-[19px] font-semibold normal-case tracking-[-0.01em]">
            <span aria-hidden className="w-6 shrink-0 text-[15px] font-semibold tabular-nums text-muted-foreground">{i + 1}</span>
            <span>{stripNumber(s.q)}</span>
          </h2>
          <p className="mt-2 whitespace-pre-line pl-9 text-[16px] leading-[1.7] text-foreground/90">{s.a}</p>
        </li>
      ))}
    </ol>
  );
}

/** Contents: numbered links to each section. */
export function LegalContents({ doc, idPrefix = 's' }: { doc: LegalDocKey; idPrefix?: string }) {
  return (
    <ol className="space-y-0.5">
      {legalSections(doc).map((s, i) => (
        <li key={s.q}>
          <a href={`#${idPrefix}${i + 1}`} className="flex gap-2.5 rounded-xl px-3 py-2 text-[14px] leading-snug text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground">
            <span className="w-4 shrink-0 tabular-nums">{i + 1}</span>
            <span>{stripNumber(s.q)}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}

/** Section titles in the copy may start with "1. "; the layout numbers them itself. */
function stripNumber(title: string) {
  return title.replace(/^\d+\.\s*/, '');
}
