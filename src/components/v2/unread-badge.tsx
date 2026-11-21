'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { t } from '@/core/copy';

export interface Attention {
  messages: number;
  updates: number;
}

/**
 * What needs attention, kept live: refreshes every 15 seconds, when the tab comes back, on navigation
 * and on demand ('styra:unread'). When something new arrives it shows one short pop-up alert with a
 * View action; the badge then sits on the place to go. No bell, no notification list.
 */
export function useAttention(initial: Attention) {
  const [counts, setCounts] = useState(initial);
  const seen = useRef<{ update?: string; message?: string }>({});
  const first = useRef(true);
  const path = usePathname();
  const router = useRouter();
  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const res = await fetch('/api/v2/me/unread', { cache: 'no-store' });
        const json = await res.json();
        if (!alive || !json.ok) return;
        const d = json.data as Attention & { latestUpdate: { id: string; title: string; body: string | null; link: string | null } | null; latestMessage: { id: string; conversationId: string; from: string; body: string } | null };
        setCounts({ messages: d.messages, updates: d.updates });
        // Alert once per new item, never on the first load of the page.
        if (!first.current && d.latestUpdate && d.latestUpdate.id !== seen.current.update) {
          const link = d.latestUpdate.link;
          toast(d.latestUpdate.title, { description: d.latestUpdate.body ?? undefined, action: link ? { label: t('actions.view'), onClick: () => router.push(link) } : undefined });
        }
        if (!first.current && d.latestMessage && d.latestMessage.id !== seen.current.message && !location.pathname.startsWith(`/messages/${d.latestMessage.conversationId}`)) {
          const id = d.latestMessage.conversationId;
          toast(t('messages.newFrom', { name: d.latestMessage.from }), { description: d.latestMessage.body, action: { label: t('actions.view'), onClick: () => router.push(`/messages/${id}`) } });
        }
        seen.current = { update: d.latestUpdate?.id, message: d.latestMessage?.id };
        first.current = false;
      } catch {}
    };
    void load();
    const id = setInterval(load, 15_000);
    document.addEventListener('visibilitychange', load);
    window.addEventListener('focus', load);
    window.addEventListener('styra:unread', load);
    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener('visibilitychange', load);
      window.removeEventListener('focus', load);
      window.removeEventListener('styra:unread', load);
    };
  }, [path, router]);
  return counts;
}

/** The badge: pops in when a new count arrives, shrinks away at zero. */
export function UnreadBadge({ count, className = 'right-1 top-1' }: { count: number; className?: string }) {
  return (
    <AnimatePresence initial={false}>
      {count > 0 && (
        <motion.span
          key={count}
          aria-hidden
          className={`absolute ${className} grid min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[11px] font-semibold leading-[18px] text-primary-foreground tabular-nums shadow-[0_0_0_2px_var(--background)]`}
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.4, opacity: 0, transition: { duration: 0.14 } }}
          transition={{ type: 'spring', stiffness: 520, damping: 26 }}
        >
          {count > 9 ? '9+' : count}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/** Put on the page where updates are dealt with (Bookings, the business dashboard): clears that badge. */
export function MarkUpdatesSeen() {
  useEffect(() => {
    void fetch('/api/v2/notifications/read', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
      .then(() => window.dispatchEvent(new Event('styra:unread')))
      .catch(() => null);
  }, []);
  return null;
}
