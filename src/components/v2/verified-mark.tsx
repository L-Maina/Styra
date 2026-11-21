import { BadgeCheck } from 'lucide-react';
import { t } from '@/core/copy';
import { cn } from '@/lib/utils';

/** The Styra verified mark: only for businesses whose owner and documents an admin has checked. */
export function VerifiedMark({ className, label = false }: { className?: string; label?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1 text-[var(--vip-ink)]', className)} title={t('verify.badge')}>
      <BadgeCheck aria-hidden className="size-[1.1em] fill-[var(--vip)] text-[var(--background)]" strokeWidth={2.2} />
      {label ? <span className="text-[13px] font-semibold">{t('verify.badge')}</span> : <span className="sr-only">{t('verify.badge')}</span>}
    </span>
  );
}
