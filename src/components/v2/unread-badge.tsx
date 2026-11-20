'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';

/**
 * Live unread count. Starts from the server's number, then refreshes every 20 seconds, when the tab
 * comes back into view, and on every navigation (reading a thread clears it). Pauses while hidden.
 */
export function useUnread(initial: { messages: number; notifications: number }) {
  const [count, setCount] = useState(initial);
  const path = usePathname();
  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const res = await fetch('/api/v2/me/unread', { cache: 'no-store' });
        const json = await res.json();
        if (alive && json.ok) setCount({ messages: json.data.messages, notifications: json.data.notifications });
      } catch {}
    };
    void load();
    const id = setInterval(load, 15_000);
    window.addEventListener('styra:unread', load);
    document.addEventListener('visibilitychange', load);
    window.addEventListener('focus', load);
    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener('visibilitychange', load);
      window.removeEventListener('focus', load);
      window.removeEventListener('styra:unread', load);
    };
  }, [path]);
  return count;
}

/** The badge: pops in when a new count arrives, shrinks away at zero. */
export function UnreadBadge({ count }: { count: number }) {
  return (
    <AnimatePresence initial={false}>
      {count > 0 && (
        <motion.span
          key={count}
          aria-hidden
          className="absolute right-1 top-1 grid min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[11px] font-semibold leading-[18px] text-primary-foreground tabular-nums shadow-[0_0_0_2px_var(--background)]"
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
