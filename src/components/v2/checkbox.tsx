import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** A native checkbox under a drawn box: keyboard, forms and screen readers work as usual; the tick draws in. */
export function Checkbox({ label, className, ...rest }: Omit<ComponentProps<'input'>, 'type'> & { label: ReactNode }) {
  return (
    <label className={cn('flex min-h-11 cursor-pointer items-center gap-3 text-[15px]', className)}>
      <span className="check">
        <input type="checkbox" {...rest} />
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 12.5l4.2 4.2L19 7" />
        </svg>
      </span>
      <span>{label}</span>
    </label>
  );
}
