import { resetInput } from '@/contracts/auth';
import { AppError } from '@/core/errors';
import { getDb } from '@/server/db-pool';
import { ok, readJson, route } from '@/server/http';
import { checkResetToken, rateLimit, resetPassword } from '@/server/services/account';
import { clientIp } from '@/server/services/common';

/** Is this reset link still good? VALID, EXPIRED or INVALID. */
export const GET = route(async (req) => {
  const token = new URL(req.url).searchParams.get('token');
  if (!token) throw new AppError('VALIDATION', 'token is required', 422);
  return ok({ state: await checkResetToken(getDb(), token) });
});

export const POST = route(async (req) => {
  const db = getDb();
  await rateLimit(db, `reset-ip:${clientIp(req)}`, 20, 3600);
  const input = await readJson(req, resetInput);
  await resetPassword(db, input.token, input.password);
  return ok({ reset: true });
});
