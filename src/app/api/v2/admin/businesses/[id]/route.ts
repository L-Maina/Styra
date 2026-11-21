import { z } from 'zod';
import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, readJson, route } from '@/server/http';
import { setBusinessStatus } from '@/server/services/admin';

type Ctx = { params: Promise<{ id: string }> };
const input = z.object({ status: z.enum(['ACTIVE', 'SUSPENDED']) });

export const PATCH = route<Ctx>(async (req, { params }) => {
  const db = getDb();
  const admin = await requireUser(db, req, ['ADMIN']);
  return ok({ business: await setBusinessStatus(db, admin, (await params).id, (await readJson(req, input)).status) });
});
