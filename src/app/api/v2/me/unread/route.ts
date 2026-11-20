import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, route } from '@/server/http';
import { unreadTotal } from '@/server/services/messages';

/** Unread counts for the badges: messages and in-app notifications. Cheap; polled by the shell. */
export const GET = route(async (req) => {
  const db = getDb();
  const user = await requireUser(db, req);
  const [messages, [n]] = await Promise.all([
    unreadTotal(db, user),
    db.query<{ n: unknown }>('select count(*) as n from styra.notifications where user_id = $1 and read_at is null', [user.id]),
  ]);
  return ok({ messages, notifications: Number(n.n) });
});
