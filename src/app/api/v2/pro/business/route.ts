import { createBusinessInput, updateBusinessInput } from '@/contracts/booking';
import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, readJson, route } from '@/server/http';
import { createBusiness, getOwnBusiness, updateBusiness } from '@/server/services/pro';

export const POST = route(async (req) => {
  const db = getDb();
  // A customer account turns into a business account; admins never run a business.
  const user = await requireUser(db, req, ['CUSTOMER']);
  return ok({ business: await createBusiness(db, user, await readJson(req, createBusinessInput)) }, 201);
});

export const GET = route(async (req) => {
  const db = getDb();
  const user = await requireUser(db, req, ['PROVIDER']);
  return ok({ business: await getOwnBusiness(db, user) });
});

export const PATCH = route(async (req) => {
  const db = getDb();
  const user = await requireUser(db, req, ['PROVIDER']);
  return ok({ business: await updateBusiness(db, user, await readJson(req, updateBusinessInput)) });
});
