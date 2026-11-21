import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, route } from '@/server/http';
import { submitVerification } from '@/server/services/verification';

export const POST = route(async (req) => {
  const db = getDb();
  return ok({ verification: await submitVerification(db, await requireUser(db, req, ['PROVIDER'])) });
});
