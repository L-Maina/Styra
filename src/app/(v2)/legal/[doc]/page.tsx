import Link from 'next/link';
import { notFound } from 'next/navigation';
import { copyList, t, type ListKey } from '@/core/copy';
import { BackLink } from '@/components/v2/back-link';
import { CookieSettingsButton } from '@/components/v2/cookie-consent';
import { cn } from '@/lib/utils';

const DOCS = {
  terms: { title: () => t('legal.termsTitle'), lead: () => t('legal.termsLead'), summary: () => t('legal.termsSummary'), list: 'legal.terms' },
  privacy: { title: () => t('legal.privacyTitle'), lead: () => t('legal.privacyLead'), summary: () => t('legal.privacySummary'), list: 'legal.privacy' },
  cookies: { title: () => t('legal.cookiesTitle'), lead: () => t('legal.cookiesLead'), summary: () => t('legal.cookiesSummary'), list: 'legal.cookies' },
} as const satisfies Record<string, { title: () => string; lead: () => string; summary: () => string; list: ListKey }>;
type Doc = keyof typeof DOCS;

export function generateStaticParams() {
  return Object.keys(DOCS).map((doc) => ({ doc }));
}

export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  return doc in DOCS ? { title: `${DOCS[doc as Doc].title()} · ${t('brand.name')}` } : {};
}

/**
 * Terms, Privacy and Cookies: one reader for all three. A glass switcher on top, the plain-language
 * summary first, then numbered sections with anchors so support can link to one. The text comes from
 * copy/en.json, the same words the app shows.
 */
export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  if (!(doc in DOCS)) notFound();
  const d = DOCS[doc as Doc];
  const sections = copyList(d.list);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <BackLink fallback="/" />
      <nav aria-label={t('legal.nav')} className="glass glass-bar inline-flex max-w-full gap-1 overflow-x-auto rounded-full p-1.5 [scrollbar-width:none]">
        {(Object.keys(DOCS) as Doc[]).map((k) => (
          <Link
            key={k}
            href={`/legal/${k}`}
            aria-current={k === doc ? 'page' : undefined}
            className={cn('press min-h-11 whitespace-nowrap rounded-full px-4 py-2.5 text-[15px] font-semibold transition-colors', k === doc ? 'bg-primary text-primary-foreground' : 'hover:bg-foreground/10')}
          >
            {DOCS[k].title()}
          </Link>
        ))}
      </nav>
      <header>
        <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{d.title()}</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{d.lead()}</p>
        <p className="mt-2 text-[13px] text-muted-foreground">{t('legal.updated')}</p>
      </header>
      <aside className="rounded-3xl border border-[var(--border)] bg-primary/10 p-5">
        <h2 className="font-sans text-[15px] font-semibold normal-case text-link">{t('legal.summary')}</h2>
        <p className="mt-1 text-[16px] leading-relaxed">{d.summary()}</p>
      </aside>
      <article className="space-y-1 rounded-3xl border border-[var(--border)] bg-card p-5 sm:p-7">
        {sections.map((s, i) => (
          <section key={s.q} id={`s${i + 1}`} className="scroll-mt-24 border-b border-[var(--hairline)] py-5 first:pt-0 last:border-0 last:pb-0">
            <h2 className="font-sans text-[19px] font-semibold normal-case tracking-[-0.01em]">{s.q}</h2>
            <p className="mt-2 whitespace-pre-line text-[16px] leading-relaxed text-foreground/90">{s.a}</p>
          </section>
        ))}
      </article>
      {doc === 'cookies' && <CookieSettingsButton />}
      <p className="pb-4 text-center text-[13px] text-muted-foreground">{t('legal.contact')}</p>
    </div>
  );
}
