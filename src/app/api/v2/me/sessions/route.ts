import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, route } from '@/server/http';
import { listSessions, revokeOtherSessions } from '@/server/services/account';

export const GET = route(async (req) => {
  const db = getDb();
  return ok({ items: await listSessions(db, await requireUser(db, req)) });
});

/** Signs out every other device. */
export const DELETE = route(async (req) => {
  const db = getDb();
  const user = await requireUser(db, req);
  await revokeOtherSessions(db, user);
  return ok({ items: await listSessions(db, user) });
});
