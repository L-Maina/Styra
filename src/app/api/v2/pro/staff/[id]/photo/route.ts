import { AppError } from '@/core/errors';
import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, route } from '@/server/http';
import { rateLimit } from '@/server/services/account';
import { removeStaffPhoto, setStaffPhoto } from '@/server/services/photos';

type Ctx = { params: Promise<{ id: string }> };

/** multipart/form-data: file. Sets or replaces a team member's profile photo. */
export const POST = route<Ctx>(async (req, { params }) => {
  const db = getDb();
  const user = await requireUser(db, req, ['PROVIDER']);
  await rateLimit(db, `upload:${user.id}`, 30, 3600);
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!form || !(file instanceof File)) throw new AppError('VALIDATION', 'attach a photo', 422);
  return ok({ staff: await setStaffPhoto(db, user, (await params).id, file) }, 201);
});

export const DELETE = route<Ctx>(async (req, { params }) => {
  const db = getDb();
  const user = await requireUser(db, req, ['PROVIDER']);
  await removeStaffPhoto(db, user, (await params).id);
  return ok({});
});
