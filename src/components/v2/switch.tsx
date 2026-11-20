'use client';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

/**
 * A toggle: the knob slides with a spring and stretches 12 % while it travels; the track fills with the
 * accent. A real switch role for keyboards and screen readers.
 */
export function Switch({ checked, onChange, label, disabled, className }: { checked: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean; className?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn('relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-[var(--duration-base)] disabled:opacity-50', checked ? 'bg-primary' : 'bg-foreground/[0.16]', className)}
    >
      <motion.span
        aria-hidden
        className="absolute top-[2px] left-[2px] size-[27px] rounded-full bg-white shadow-[0_2px_6px_rgb(0_0_0/0.25),0_0_0_0.5px_rgb(0_0_0/0.06)]"
        initial={false}
        animate={{ x: checked ? 20 : 0, scaleX: [1, 1.12, 1] }}
        transition={{ x: { type: 'spring', stiffness: 600, damping: 36 }, scaleX: { duration: 0.28, times: [0, 0.45, 1] } }}
        key={String(checked)}
      />
    </button>
  );
}
