import { z } from 'zod';
import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, readJson, route } from '@/server/http';
import { markNotificationsRead } from '@/server/services/notifications';

const input = z.object({ id: z.string().uuid().optional() });

export const POST = route(async (req) => {
  const db = getDb();
  const user = await requireUser(db, req);
  await markNotificationsRead(db, user, (await readJson(req, input)).id);
  return ok({ read: true });
});
