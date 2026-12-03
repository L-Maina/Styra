import { rateLimit } from '@/server/services/account';
import { z } from 'zod';
import { AppError } from '@/core/errors';
import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, route } from '@/server/http';
import { getVerification, uploadDocument } from '@/server/services/verification';

const kind = z.enum(['ID_FRONT', 'ID_BACK', 'PERMIT']);

export const GET = route(async (req) => {
  const db = getDb();
  return ok({ verification: await getVerification(db, await requireUser(db, req, ['PROVIDER'])) });
});

/** multipart/form-data: file, kind (ID_FRONT | ID_BACK | PERMIT). */
export const POST = route(async (req) => {
  const db = getDb();
  const user = await requireUser(db, req, ['PROVIDER']);
  await rateLimit(db, `upload:${user.id}`, 30, 3600);
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!form || !(file instanceof File)) throw new AppError('VALIDATION', 'attach a document', 422);
  return ok({ verification: await uploadDocument(db, user, kind.parse(form.get('kind')), file) }, 201);
});
