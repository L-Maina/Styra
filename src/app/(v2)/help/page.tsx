import Link from 'next/link';
import { ChevronDown, CircleHelp, ShieldCheck, Store } from 'lucide-react';
import { copyList, t } from '@/core/copy';
import { BackLink } from '@/components/v2/back-link';

export const metadata = { title: `${t('help.title')} · ${t('brand.name')}` };

const SECTIONS = [
  { key: 'help.q', title: () => t('help.customers'), icon: CircleHelp },
  { key: 'help.b', title: () => t('help.business'), icon: Store },
  { key: 'help.s', title: () => t('help.safety'), icon: ShieldCheck },
] as const;

/** Help: grouped questions that open in place (native details/summary: keyboard and screen readers work). */
export default function HelpPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <BackLink fallback="/" />
      <header>
        <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('help.title')}</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{t('help.lead')}</p>
      </header>
      {SECTIONS.map((sec) => (
        <section key={sec.key} className="space-y-3">
          <h2 className="flex items-center gap-2.5 font-sans text-[20px] font-semibold normal-case">
            <span className="grid size-8 place-items-center rounded-xl bg-primary/14 text-link">
              <sec.icon aria-hidden className="size-[18px]" />
            </span>
            {sec.title()}
          </h2>
          <div className="glass glass-bar divide-y divide-[var(--hairline)] overflow-hidden rounded-3xl">
            {copyList(sec.key).map((item) => (
              <details key={item.q} className="group">
                <summary className="press flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown aria-hidden className="size-5 shrink-0 transition-transform duration-[var(--duration-base)] group-open:rotate-180" />
                </summary>
                <p className="px-4 pb-4 text-[15px] leading-relaxed text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
      <section className="space-y-3">
        <h2 className="font-sans text-[20px] font-semibold normal-case">{t('help.legal')}</h2>
        <div className="flex flex-wrap gap-2">
          <Link href="/legal/terms" className="glass press inline-flex min-h-11 items-center rounded-full px-4 text-[15px] font-semibold shadow-[inset_0_0_0_1px_var(--input)]">{t('help.terms')}</Link>
          <Link href="/legal/privacy" className="glass press inline-flex min-h-11 items-center rounded-full px-4 text-[15px] font-semibold shadow-[inset_0_0_0_1px_var(--input)]">{t('help.privacy')}</Link>
        </div>
      </section>
    </div>
  );
}
