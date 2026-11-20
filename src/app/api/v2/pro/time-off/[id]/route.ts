import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, route } from '@/server/http';
import { removeTimeOff } from '@/server/services/pro';

type Ctx = { params: Promise<{ id: string }> };

export const DELETE = route<Ctx>(async (req, { params }) => {
  const db = getDb();
  const user = await requireUser(db, req, ['PROVIDER']);
  await removeTimeOff(db, user, (await params).id);
  return ok({ removed: true });
});
