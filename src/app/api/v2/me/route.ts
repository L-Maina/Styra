import { deleteAccountInput, updateProfileInput } from '@/contracts/auth';
import { clearedSessionCookie, requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, readJson, route } from '@/server/http';
import { deleteAccount, getAccount, updateProfile, rateLimit } from '@/server/services/account';

export const GET = route(async (req) => {
  const db = getDb();
  const { sessionId: _s, via: _v, ...user } = await requireUser(db, req);
  return ok({ user, account: await getAccount(db, { ...user, sessionId: _s, via: _v }) });
});

export const PATCH = route(async (req) => {
  const db = getDb();
  const user = await requireUser(db, req);
  await rateLimit(db, `profile:${user.id}`, 30, 3600);
  return ok({ account: await updateProfile(db, user, await readJson(req, updateProfileInput)) });
});

export const DELETE = route(async (req) => {
  const db = getDb();
  const user = await requireUser(db, req);
  await readJson(req, deleteAccountInput);
  await deleteAccount(db, user);
  return ok({ deleted: true }, 200, { 'set-cookie': clearedSessionCookie() });
});
