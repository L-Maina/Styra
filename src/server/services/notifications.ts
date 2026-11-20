import type { SessionUser } from '../auth';
import type { Db } from '../db';

export async function listNotifications(db: Db, user: SessionUser, limit = 50) {
  const rows = await db.query<{ id: string; kind: string; title: string; body: string | null; link: string | null; read_at: Date | null; created_at: Date }>(
    'select id, kind, title, body, link, read_at, created_at from styra.notifications where user_id = $1 order by created_at desc limit $2',
    [user.id, limit],
  );
  return rows.map((r) => ({ id: r.id, kind: r.kind, title: r.title, body: r.body, link: r.link, read: Boolean(r.read_at), createdAt: new Date(r.created_at).toISOString() }));
}

/** Mark one notification (id) or all of them as read. */
export async function markNotificationsRead(db: Db, user: SessionUser, id?: string) {
  await db.query(`update styra.notifications set read_at = now() where user_id = $1 and read_at is null and ($2::uuid is null or id = $2::uuid)`, [user.id, id ?? null]);
}
