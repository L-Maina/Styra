import { AppError } from '@/core/errors';
import { getDb } from '@/server/db-pool';
import { ok, route } from '@/server/http';
import { getStaffProfile } from '@/server/services/discovery';

type Ctx = { params: Promise<{ slug: string; id: string }> };

/** A professional's public profile: photo, role, work done through Styra, reviews. */
export const GET = route<Ctx>(async (_req, { params }) => {
  const { slug, id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new AppError('NOT_FOUND', 'professional not found', 404);
  return ok({ professional: await getStaffProfile(getDb(), slug, id) });
});
