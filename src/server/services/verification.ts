import { AppError } from '../../core/errors';
import { putPrivate, readPrivate, sniffDocument } from '../storage';
import type { SessionUser } from '../auth';
import type { Db } from '../db';
import { ownedBusiness } from './common';

export type DocKind = 'ID_FRONT' | 'ID_BACK' | 'PERMIT';
const MAX_BYTES = 8 * 1024 * 1024;

/** What the owner sees: status, which documents are in, and what's still missing before submitting. */
export async function getVerification(db: Db, user: SessionUser) {
  const biz = await ownedBusiness(db, user);
  const [b] = await db.query<{ verification_status: string; verification_note: string | null; verified_at: Date | null; lat: unknown; lng: unknown }>(
    'select verification_status, verification_note, verified_at, lat, lng from styra.businesses where id = $1',
    [biz.id],
  );
  const docs = await db.query<{ id: string; kind: DocKind; content_type: string; created_at: Date }>(
    'select id, kind, content_type, created_at from styra.business_documents where business_id = $1 order by kind',
    [biz.id],
  );
  const has = (k: DocKind) => docs.some((d) => d.kind === k);
  const located = b.lat != null && b.lng != null;
  return {
    status: b.verification_status as 'NONE' | 'SUBMITTED' | 'VERIFIED' | 'REJECTED',
    note: b.verification_note,
    verifiedAt: b.verified_at ? new Date(b.verified_at).toISOString() : null,
    documents: docs.map((d) => ({ id: d.id, kind: d.kind, contentType: d.content_type, uploadedAt: new Date(d.created_at).toISOString() })),
    checklist: { idFront: has('ID_FRONT'), idBack: has('ID_BACK'), permit: has('PERMIT'), location: located },
    canSubmit: has('ID_FRONT') && has('ID_BACK') && located && b.verification_status !== 'VERIFIED',
  };
}

export async function uploadDocument(db: Db, user: SessionUser, kind: DocKind, file: File) {
  const biz = await ownedBusiness(db, user);
  if (file.size > MAX_BYTES) throw new AppError('FILE_TOO_LARGE', 'file is over 8 MB', 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffDocument(bytes);
  if (!type) throw new AppError('DOCUMENT_TYPE', 'not a photo or PDF', 415);
  const path = `${biz.id}/${kind.toLowerCase()}-${crypto.randomUUID()}.${type.ext}`;
  await putPrivate(path, bytes, type.type);
  await db.query(
    `insert into styra.business_documents (business_id, kind, storage_path, content_type) values ($1, $2, $3, $4)
     on conflict (business_id, kind) do update set storage_path = excluded.storage_path, content_type = excluded.content_type, created_at = now()`,
    [biz.id, kind, path, type.type],
  );
  // A change after a decision sends it back for review.
  await db.query(`update styra.businesses set verification_status = 'NONE' where id = $1 and verification_status = 'REJECTED'`, [biz.id]);
  return getVerification(db, user);
}

export async function submitVerification(db: Db, user: SessionUser) {
  const v = await getVerification(db, user);
  if (!v.canSubmit) throw new AppError('VERIFICATION_INCOMPLETE', 'add both sides of your ID and pin your location first', 422);
  const biz = await ownedBusiness(db, user);
  await db.query(`update styra.businesses set verification_status = 'SUBMITTED', verification_note = null, updated_at = now() where id = $1`, [biz.id]);
  return getVerification(db, user);
}

/** Admin: businesses waiting for a verification decision, with their documents. */
export async function listVerifications(db: Db) {
  const rows = await db.query<Record<string, unknown>>(
    `select b.id, b.slug, b.name, b.category, b.city, b.address, b.lat, b.lng, b.status, b.verification_status, b.updated_at,
            u.name as owner_name, u.email as owner_email, u.phone as owner_phone
       from styra.businesses b join styra.users u on u.id = b.owner_id
      where b.verification_status = 'SUBMITTED' order by b.updated_at`,
  );
  const ids = rows.map((r) => String(r.id));
  const docs = ids.length
    ? await db.query<{ id: string; business_id: string; kind: DocKind; content_type: string }>('select id, business_id, kind, content_type from styra.business_documents where business_id = any($1::uuid[]) order by kind', [ids])
    : [];
  return rows.map((r) => ({
    id: String(r.id), slug: String(r.slug), name: String(r.name), category: String(r.category), city: String(r.city ?? ''), address: r.address == null ? null : String(r.address),
    location: r.lat == null ? null : { lat: Number(r.lat), lng: Number(r.lng) }, status: String(r.status),
    owner: { name: String(r.owner_name), email: r.owner_email == null ? null : String(r.owner_email), phone: r.owner_phone == null ? null : String(r.owner_phone) },
    documents: docs.filter((d) => d.business_id === r.id).map((d) => ({ id: d.id, kind: d.kind, contentType: d.content_type })),
  }));
}

/** Approve (verified, and live if it was waiting) or reject with a reason the owner sees. */
export async function decideVerification(db: Db, admin: SessionUser, businessId: string, decision: 'APPROVE' | 'REJECT', note?: string) {
  if (decision === 'REJECT' && !note?.trim()) throw new AppError('VALIDATION', 'say what to fix', 422);
  const [b] = await db.query<{ id: string }>(
    decision === 'APPROVE'
      ? `update styra.businesses set verification_status = 'VERIFIED', verified_at = now(), verification_note = null,
           status = case when status in ('DRAFT', 'PENDING_REVIEW') then 'ACTIVE' else status end, updated_at = now()
         where id = $1 and verification_status = 'SUBMITTED' returning id`
      : `update styra.businesses set verification_status = 'REJECTED', verification_note = $2, updated_at = now()
         where id = $1 and verification_status = 'SUBMITTED' returning id`,
    decision === 'APPROVE' ? [businessId] : [businessId, note!.trim()],
  );
  if (!b) throw new AppError('NOT_FOUND', 'nothing waiting for review', 404);
  await db.query(`insert into styra.audit_log (actor_id, action, entity, entity_id, data) values ($1, $2, 'business', $3, $4)`, [
    admin.id,
    decision === 'APPROVE' ? 'BUSINESS_VERIFIED' : 'VERIFICATION_REJECTED',
    businessId,
    JSON.stringify({ note: note ?? null }),
  ]);
  const [owner] = await db.query<{ owner_id: string }>('select owner_id from styra.businesses where id = $1', [businessId]);
  const { t } = await import('../../core/copy');
  await db.query('insert into styra.notifications (user_id, kind, title, body, link) values ($1, $2, $3, $4, $5)', [
    owner.owner_id,
    decision === 'APPROVE' ? 'VERIFIED' : 'VERIFICATION_REJECTED',
    decision === 'APPROVE' ? t('verify.approvedTitle') : t('verify.rejectedTitle'),
    decision === 'APPROVE' ? t('verify.approvedBody') : note!.trim(),
    '/pro/verification',
  ]);
}

/** A document's bytes, for its owner or an admin only. */
export async function openDocument(db: Db, user: SessionUser, id: string) {
  const [d] = await db.query<{ storage_path: string; content_type: string; owner_id: string }>(
    'select d.storage_path, d.content_type, b.owner_id from styra.business_documents d join styra.businesses b on b.id = d.business_id where d.id = $1',
    [id],
  );
  if (!d || (user.role !== 'ADMIN' && d.owner_id !== user.id)) throw new AppError('NOT_FOUND', 'document not found', 404);
  return { bytes: await readPrivate(d.storage_path), type: d.content_type };
}
