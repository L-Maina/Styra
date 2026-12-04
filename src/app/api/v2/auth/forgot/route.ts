import { forgotInput } from '@/contracts/auth';
import { getDb } from '@/server/db-pool';
import { ok, readJson, route } from '@/server/http';
import { rateLimit, requestPasswordReset } from '@/server/services/account';
import { clientIp } from '@/server/services/common';
import { appUrl } from '@/server/app-url';

/**
 * Sends a reset link if the email has an account. The reply is identical either way, so it never
 * reveals who is registered. The link goes out through the outbox (email sender); outside production
 * it is also written to the server log so the flow can be tested without a mail provider.
 */
export const POST = route(async (req) => {
  const db = getDb();
  const { email } = await readJson(req, forgotInput);
  await rateLimit(db, `forgot-ip:${clientIp(req)}`, 10, 3600);
  await rateLimit(db, `forgot:${email}`, 3, 3600);
  const reset = await requestPasswordReset(db, email);
  if (reset) {
    const base = appUrl(req);
    const link = `${base}/reset/${reset.token}`;
    await db.query(`insert into styra.outbox (topic, payload) values ('email.password_reset', $1::jsonb)`, [JSON.stringify({ userId: reset.userId, link })]);
    if (process.env.NODE_ENV !== 'production') console.info(`[dev] password reset link for ${email}: ${link}`);
  }
  return ok({ sent: true });
});
