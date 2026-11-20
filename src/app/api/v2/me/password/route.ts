import { changePasswordInput } from '@/contracts/auth';
import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, readJson, route } from '@/server/http';
import { changePassword, rateLimit } from '@/server/services/account';

export const POST = route(async (req) => {
  const db = getDb();
  const user = await requireUser(db, req);
  await rateLimit(db, `password:${user.id}`, 10, 900);
  const input = await readJson(req, changePasswordInput);
  await changePassword(db, user, input.current, input.next);
  return ok({ changed: true });
});
