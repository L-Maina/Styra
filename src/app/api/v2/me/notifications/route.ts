import { notificationPrefsInput } from '@/contracts/auth';
import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, readJson, route } from '@/server/http';
import { setNotificationPrefs } from '@/server/services/account';

export const PUT = route(async (req) => {
  const db = getDb();
  const user = await requireUser(db, req);
  return ok({ account: await setNotificationPrefs(db, user, await readJson(req, notificationPrefsInput)) });
});
