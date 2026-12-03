import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { route } from '@/server/http';
import { rateLimit } from '@/server/services/account';
import { exportData } from '@/server/services/privacy';

/**
 * Download a copy of your data (JSON). Rate limited: it reads a lot. Never cached, and only ever for
 * the signed-in person.
 */
export const GET = route(async (req) => {
  const db = getDb();
  const user = await requireUser(db, req);
  await rateLimit(db, `export:${user.id}`, 5, 3600);
  const data = await exportData(db, user);
  const day = data.exportedAt.slice(0, 10);
  return new Response(JSON.stringify({ ok: true, data }, null, 2), {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="styra-my-data-${day}.json"`,
      'cache-control': 'no-store',
    },
  });
});
