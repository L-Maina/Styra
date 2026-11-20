import { updateServiceInput } from '@/contracts/booking';
import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, readJson, route } from '@/server/http';
import { removeService, updateService } from '@/server/services/pro';

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route<Ctx>(async (req, { params }) => {
  const db = getDb();
  const user = await requireUser(db, req, ['PROVIDER']);
  return ok({ service: await updateService(db, user, (await params).id, await readJson(req, updateServiceInput)) });
});

export const DELETE = route<Ctx>(async (req, { params }) => {
  const db = getDb();
  const user = await requireUser(db, req, ['PROVIDER']);
  return ok(await removeService(db, user, (await params).id));
});
