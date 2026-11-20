import { updateStaffInput } from '@/contracts/booking';
import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, readJson, route } from '@/server/http';
import { updateStaff } from '@/server/services/pro';

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route<Ctx>(async (req, { params }) => {
  const db = getDb();
  const user = await requireUser(db, req, ['PROVIDER']);
  return ok({ staff: await updateStaff(db, user, (await params).id, await readJson(req, updateStaffInput)) });
});
