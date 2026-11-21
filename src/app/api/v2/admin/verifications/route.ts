import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, route } from '@/server/http';
import { listVerifications } from '@/server/services/verification';

export const GET = route(async (req) => {
  const db = getDb();
  await requireUser(db, req, ['ADMIN']);
  return ok({ items: await listVerifications(db) });
});
