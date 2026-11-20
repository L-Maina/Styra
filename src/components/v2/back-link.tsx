'use client';
import { useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { t } from '@/core/copy';
import { cn } from '@/lib/utils';

/**
 * Back: returns to where you came from, or to `fallback` when this page was opened directly
 * (a shared link, a refresh). A glass control on the functional layer.
 */
export function BackLink({ fallback, label, className }: { fallback: string; label?: string; className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 && document.referrer.startsWith(location.origin) ? router.back() : router.push(fallback))}
      className={cn('glass press -ml-1 inline-flex min-h-11 items-center gap-1 rounded-full pl-2 pr-4 text-[15px] font-semibold', className)}
    >
      <ChevronLeft aria-hidden className="size-5" strokeWidth={2.2} />
      {label ?? t('actions.back')}
    </button>
  );
}
