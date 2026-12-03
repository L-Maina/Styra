import { rateLimit } from '@/server/services/account';
import { startConversationInput } from '@/contracts/booking';
import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { ok, readJson, route } from '@/server/http';
import { listConversations, startConversation } from '@/server/services/messages';

export const GET = route(async (req) => {
  const db = getDb();
  const user = await requireUser(db, req, ['CUSTOMER', 'PROVIDER']);
  return ok({ items: await listConversations(db, user) });
});

export const POST = route(async (req) => {
  const db = getDb();
  // Customers start conversations with businesses; businesses reply in them.
  const user = await requireUser(db, req, ['CUSTOMER']);
  await rateLimit(db, `conversation:${user.id}`, 20, 3600);
  return ok({ conversation: await startConversation(db, user, await readJson(req, startConversationInput)) }, 201);
});
