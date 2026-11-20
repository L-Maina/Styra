import { timeOffInput } from '@/contracts/booking';
import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, readJson, route } from '@/server/http';
import { addTimeOff, listTimeOff } from '@/server/services/pro';

export const GET = route(async (req) => {
  const db = getDb();
  return ok({ items: await listTimeOff(db, await requireUser(db, req, ['PROVIDER'])) });
});

export const POST = route(async (req) => {
  const db = getDb();
  const user = await requireUser(db, req, ['PROVIDER']);
  return ok({ timeOff: await addTimeOff(db, user, await readJson(req, timeOffInput)) }, 201);
});
