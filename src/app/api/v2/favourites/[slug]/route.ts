import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, route } from '@/server/http';
import { setFavourite } from '@/server/services/favourites';

type Ctx = { params: Promise<{ slug: string }> };

/** Save a business (customers only). */
export const PUT = route<Ctx>(async (req, { params }) => {
  const db = getDb();
  return ok(await setFavourite(db, await requireUser(db, req, ['CUSTOMER']), (await params).slug, true));
});

export const DELETE = route<Ctx>(async (req, { params }) => {
  const db = getDb();
  return ok(await setFavourite(db, await requireUser(db, req, ['CUSTOMER']), (await params).slug, false));
});
