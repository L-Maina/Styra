import { loginInput } from '@/contracts/auth';
import { createSession, sessionCookie, verifyLogin } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, readJson, route } from '@/server/http';
import { rateLimit } from '@/server/services/account';
import { clientIp } from '@/server/services/common';

export const POST = route(async (req) => {
  const input = await readJson(req, loginInput);
  const db = getDb();
  // 10 tries per email and 40 per address in 15 minutes: slows guessing, never locks the owner out for long.
  await rateLimit(db, `login:${input.email}`, 10, 900);
  await rateLimit(db, `login-ip:${clientIp(req)}`, 40, 900);
  const user = await verifyLogin(db, input.email, input.password);
  const token = await createSession(db, user.id, req.headers.get('user-agent'));
  return ok({ user, token }, 200, { 'set-cookie': sessionCookie(token, input.remember) });
});
