import { z } from 'zod';
import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, readJson, route } from '@/server/http';
import { decideVerification } from '@/server/services/verification';

type Ctx = { params: Promise<{ id: string }> };
const input = z.object({ decision: z.enum(['APPROVE', 'REJECT']), note: z.string().trim().max(500).optional() });

export const POST = route<Ctx>(async (req, { params }) => {
  const db = getDb();
  const admin = await requireUser(db, req, ['ADMIN']);
  const body = await readJson(req, input);
  await decideVerification(db, admin, (await params).id, body.decision, body.note);
  return ok({ decided: true });
});
