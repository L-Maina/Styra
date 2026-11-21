import { requireUser } from '@/server/auth';
import { getDb } from '@/server/db-pool';
import { route } from '@/server/http';
import { openDocument } from '@/server/services/verification';

type Ctx = { params: Promise<{ id: string }> };

/** A verification document, for its business owner or an admin only. Never cached. */
export const GET = route<Ctx>(async (req, { params }) => {
  const db = getDb();
  const user = await requireUser(db, req, ['PROVIDER', 'ADMIN']);
  const doc = await openDocument(db, user, (await params).id);
  return new Response(doc.bytes as BodyInit, {
    headers: { 'content-type': doc.type, 'cache-control': 'private, no-store', 'content-disposition': 'inline', 'x-content-type-options': 'nosniff' },
  });
});
