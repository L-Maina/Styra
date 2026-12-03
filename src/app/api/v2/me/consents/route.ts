import { rateLimit } from '@/server/services/account';
import { consentInput } from '@/contracts/auth';
import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, readJson, route } from '@/server/http';
import { agree, getConsents, setMarketing } from '@/server/services/privacy';

/** What you agreed to and your optional choices; whether the current Terms still need your agreement. */
export const GET = route(async (req) => {
  const db = getDb();
  return ok({ consents: await getConsents(db, await requireUser(db, req)) });
});

/** Agree to the current Terms and Privacy notice, or turn news and offers on or off. */
export const POST = route(async (req) => {
  const db = getDb();
  const user = await requireUser(db, req);
  await rateLimit(db, `consent:${user.id}`, 30, 3600);
  const input = await readJson(req, consentInput);
  const ua = req.headers.get('user-agent');
  const consents = 'agree' in input ? await agree(db, user, input.source, ua) : await setMarketing(db, user, input.marketing, input.source, ua);
  return ok({ consents });
});
