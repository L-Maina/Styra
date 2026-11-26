import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, route } from '@/server/http';
import { listFavourites } from '@/server/services/favourites';

export const GET = route(async (req) => {
  const db = getDb();
  return ok({ items: await listFavourites(db, await requireUser(db, req, ['CUSTOMER'])) });
});
