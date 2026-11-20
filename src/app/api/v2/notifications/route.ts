import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, route } from '@/server/http';
import { listNotifications } from '@/server/services/notifications';

export const GET = route(async (req) => {
  const db = getDb();
  return ok({ items: await listNotifications(db, await requireUser(db, req)) });
});
