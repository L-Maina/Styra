import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, route } from '@/server/http';
import { unreadTotal } from '@/server/services/messages';

/**
 * What needs attention, for the badges and the pop-up alert: unread messages, unread booking updates,
 * and the newest of each (so the alert can say what happened). Cheap; polled by the shell.
 */
export const GET = route(async (req) => {
  const db = getDb();
  const user = await requireUser(db, req);
  const [messages, updates, latestUpdate, latestMessage] = await Promise.all([
    unreadTotal(db, user),
    db.query<{ n: unknown }>('select count(*) as n from styra.notifications where user_id = $1 and read_at is null', [user.id]).then((r) => Number(r[0].n)),
    db
      .query<{ id: string; title: string; body: string | null; link: string | null }>(
        'select id, title, body, link from styra.notifications where user_id = $1 and read_at is null order by created_at desc limit 1',
        [user.id],
      )
      .then((r) => r[0] ?? null),
    db
      .query<{ id: string; conversation_id: string; body: string; sender: string }>(
        `select m.id, m.conversation_id, m.body, case when b.owner_id = m.sender_id then b.name else split_part(u.name, ' ', 1) end as sender
           from styra.messages m join styra.conversations c on c.id = m.conversation_id join styra.businesses b on b.id = c.business_id
           join styra.users u on u.id = m.sender_id
          where m.sender_id <> $1
            and ((c.customer_id = $1 and m.created_at > coalesce(c.customer_read_at, '-infinity'))
              or (b.owner_id = $1 and m.created_at > coalesce(c.business_read_at, '-infinity')))
          order by m.created_at desc limit 1`,
        [user.id],
      )
      .then((r) => r[0] ?? null),
  ]);
  return ok({
    messages,
    updates,
    latestUpdate,
    latestMessage: latestMessage && { id: latestMessage.id, conversationId: latestMessage.conversation_id, from: latestMessage.sender, body: latestMessage.body },
  });
});
