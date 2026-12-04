import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import { t } from '@/core/copy';
import { BackLink } from '@/components/v2/back-link';
import { CookieSettingsButton } from '@/components/v2/cookie-consent';
import { LEGAL_DOCS, LegalContents, LegalSections, LegalSummary, isLegalDoc, type LegalDocKey } from '@/components/v2/legal-doc';
import { cn } from '@/lib/utils';

export function generateStaticParams() {
  return Object.keys(LEGAL_DOCS).map((doc) => ({ doc }));
}

export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  return isLegalDoc(doc) ? { title: `${LEGAL_DOCS[doc].title()} · ${t('brand.name')}`, description: LEGAL_DOCS[doc].lead() } : {};
}

/**
 * Terms, Privacy and Cookies: one reader for all three. Header and switcher on top, then the
 * plain-language summary. On desktop the numbered contents stay beside the text; on phones they fold
 * into a "On this page" disclosure. Sections have anchors (#s3) so support can link to one.
 */
export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  if (!isLegalDoc(doc)) notFound();
  const d = LEGAL_DOCS[doc];
  return (
    <div className="mx-auto max-w-5xl">
      <BackLink fallback="/" />
      <header className="mt-4 max-w-2xl">
        <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-link">{t('legal.eyebrow')}</p>
        <h1 className="mt-1 font-sans text-[34px] font-bold normal-case leading-tight tracking-[-0.02em] sm:text-[40px]">{d.title()}</h1>
        <p className="mt-2 text-[17px] text-muted-foreground">{d.lead()}</p>
        <p className="mt-1 text-[13px] text-muted-foreground">{t('legal.updated')}</p>
      </header>

      <nav aria-label={t('legal.nav')} className="glass glass-bar mt-6 inline-flex max-w-full gap-1 overflow-x-auto rounded-full p-1.5 [scrollbar-width:none]">
        {(Object.keys(LEGAL_DOCS) as LegalDocKey[]).map((k) => (
          <Link
            key={k}
            href={`/legal/${k}`}
            aria-current={k === doc ? 'page' : undefined}
            className={cn('press min-h-11 whitespace-nowrap rounded-full px-4 py-2.5 text-[15px] font-semibold transition-colors', k === doc ? 'bg-primary text-primary-foreground' : 'hover:bg-foreground/10')}
          >
            {LEGAL_DOCS[k].title()}
          </Link>
        ))}
      </nav>

      <div className="mt-8 grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
        {/* Contents: beside the text on desktop, folded on phones. */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <details className="group rounded-3xl border border-[var(--border)] bg-card lg:hidden">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-5 text-[15px] font-semibold">
              {t('legal.contents')}
              <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
            </summary>
            <div className="px-2 pb-3">
              <LegalContents doc={doc} />
            </div>
          </details>
          <div className="hidden lg:block">
            <p className="px-3 pb-2 text-[13px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{t('legal.contents')}</p>
            <LegalContents doc={doc} />
          </div>
        </aside>

        <div className="min-w-0 max-w-2xl space-y-8">
          <LegalSummary doc={doc} />
          <article className="rounded-3xl border border-[var(--border)] bg-card p-5 sm:p-8">
            <LegalSections doc={doc} />
          </article>
          {doc === 'cookies' && <CookieSettingsButton />}
          <p className="pb-4 text-[13px] text-muted-foreground">{t('legal.contact')}</p>
        </div>
      </div>
    </div>
  );
}
