import { staffInput } from '@/contracts/booking';
import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, readJson, route } from '@/server/http';
import { addStaff, listStaff } from '@/server/services/pro';

export const GET = route(async (req) => {
  const db = getDb();
  return ok({ items: await listStaff(db, await requireUser(db, req, ['PROVIDER'])) });
});

export const POST = route(async (req) => {
  const db = getDb();
  const user = await requireUser(db, req, ['PROVIDER']);
  return ok({ staff: await addStaff(db, user, (await readJson(req, staffInput)).name) }, 201);
});
