'use client';
import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CalendarCheck, CalendarX2, CircleAlert, Star, Wallet } from 'lucide-react';
import { t } from '@/core/copy';
import { formatRelative } from '@/core/format';
import { api } from '@/lib/v2/api';
import { duration, ease } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { Button, EmptyState } from '@/components/v2/ui';

interface Item { id: string; kind: string; title: string; body: string | null; link: string | null; read: boolean; createdAt: string }

const ICONS: Record<string, typeof Bell> = {
  BOOKING_NEW: CalendarCheck,
  BOOKING_CONFIRMED: CalendarCheck,
  BOOKING_CANCELLED: CalendarX2,
  CONFIRM_SERVICE: Star,
  PAYMENT_RELEASED: Wallet,
  PROBLEM_REPORTED: CircleAlert,
};

/** The activity list: unread rows carry a dot that fades when read; tapping opens the booking. */
export function NotificationList({ initial }: { initial: Item[] }) {
  const [items, setItems] = useState(initial);
  const unread = items.filter((i) => !i.read).length;

  async function markAll() {
    setItems((list) => list.map((i) => ({ ...i, read: true })));
    await api('/notifications/read', { body: {} }).catch(() => null);
    window.dispatchEvent(new Event('styra:unread'));
  }
  function open(id: string) {
    setItems((list) => list.map((i) => (i.id === id ? { ...i, read: true } : i)));
    void api('/notifications/read', { body: { id } }).then(() => window.dispatchEvent(new Event('styra:unread'))).catch(() => null);
  }

  if (!items.length) return <EmptyState title={t('notifications.emptyTitle')} body={t('notifications.emptyBody')} />;
  return (
    <div className="space-y-3">
      {unread > 0 && (
        <div className="flex justify-end">
          <Button tone="secondary" onClick={markAll}>{t('notifications.markAll')}</Button>
        </div>
      )}
      <ul className="glass glass-bar divide-y divide-[var(--hairline)] overflow-hidden rounded-3xl">
        {items.map((n, i) => {
          const Icon = ICONS[n.kind] ?? Bell;
          const row = (
            <>
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/14 text-link">
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className={cn('truncate text-[17px]', n.read ? 'font-medium' : 'font-semibold')}>{n.title}</span>
                  <span className="shrink-0 text-[12px] text-muted-foreground tabular-nums">{formatRelative(new Date(n.createdAt))}</span>
                </span>
                {n.body && <span className="mt-0.5 block text-[15px] text-muted-foreground">{n.body}</span>}
              </span>
              <AnimatePresence initial={false}>
                {!n.read && (
                  <motion.span key="dot" aria-hidden className="mt-2 size-2.5 shrink-0 rounded-full bg-primary" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0, opacity: 0, transition: { duration: duration.fast * 0.8 } }} />
                )}
              </AnimatePresence>
            </>
          );
          return (
            <motion.li key={n.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: duration.base, delay: Math.min(i, 12) * 0.03, ease: ease.standard }}>
              {n.link ? (
                <Link href={n.link} onClick={() => open(n.id)} className="press flex items-start gap-3 p-4 hover:bg-foreground/[0.04]">
                  {row}
                </Link>
              ) : (
                <button type="button" onClick={() => open(n.id)} className="press flex w-full items-start gap-3 p-4 text-left hover:bg-foreground/[0.04]">
                  {row}
                </button>
              )}
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}
