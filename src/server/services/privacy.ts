import { AppError } from '@/core/errors';
import type { SessionUser } from '@/server/auth';
import type { Db } from '@/server/db';
import { LEGAL_VERSION } from '@/core/legal';
import type { ConsentKind, ConsentSource } from '@/core/statuses';

/**
 * Privacy and consent: what someone agreed to, the choices they can change, and a copy of their data.
 * Consent rows are append-only (see the consents migration); the latest row per kind is what counts.
 */

type Row = { kind: ConsentKind; version: string; granted: boolean; source: ConsentSource; created_at: Date };

export async function recordConsents(db: Db, userId: string, entries: { kind: ConsentKind; granted: boolean }[], source: ConsentSource, userAgent: string | null) {
  for (const e of entries) {
    await db.query(`insert into styra.consents (user_id, kind, version, granted, source, user_agent) values ($1, $2, $3, $4, $5, $6)`, [
      userId,
      e.kind,
      LEGAL_VERSION,
      e.granted,
      source,
      userAgent?.slice(0, 300) ?? null,
    ]);
  }
}

/** The latest choice per kind, and whether the person still has to agree to the current Terms and Privacy notice. */
export async function getConsents(db: Db, user: SessionUser) {
  const rows = await db.query<Row>(
    `select distinct on (kind) kind, version, granted, source, created_at from styra.consents where user_id = $1 order by kind, created_at desc`,
    [user.id],
  );
  const by = Object.fromEntries(rows.map((r) => [r.kind, { version: r.version, granted: r.granted, source: r.source, at: new Date(r.created_at).toISOString() }]));
  const current = (k: ConsentKind) => by[k]?.granted === true && by[k]?.version === LEGAL_VERSION;
  return {
    version: LEGAL_VERSION,
    terms: by.TERMS ?? null,
    privacy: by.PRIVACY ?? null,
    marketing: by.MARKETING?.granted === true,
    needsAgreement: !current('TERMS') || !current('PRIVACY'),
  };
}

/** Agree to the Terms and the Privacy notice in force (sign-up, or after they change). */
export async function agree(db: Db, user: SessionUser, source: ConsentSource, userAgent: string | null) {
  await recordConsents(db, user.id, [{ kind: 'TERMS', granted: true }, { kind: 'PRIVACY', granted: true }], source, userAgent);
  return getConsents(db, user);
}

export async function setMarketing(db: Db, user: SessionUser, granted: boolean, source: ConsentSource, userAgent: string | null) {
  await recordConsents(db, user.id, [{ kind: 'MARKETING', granted }], source, userAgent);
  // Promotions follow the consent, so nothing optional is sent after someone says no.
  await db.query(`update styra.users set notification_prefs = notification_prefs || $2::jsonb, updated_at = now() where id = $1`, [user.id, JSON.stringify({ promotions: granted })]);
  return getConsents(db, user);
}

/**
 * Everything Styra holds about the person, as one JSON document (the right of access and to data
 * portability). Secrets never leave: no password hash, no session tokens, no reset tokens.
 */
export async function exportData(db: Db, user: SessionUser) {
  const [account] = await db.query(
    `select id, email, phone, name, role, locale, notification_prefs as notifications, created_at as "createdAt" from styra.users where id = $1 and deleted_at is null`,
    [user.id],
  );
  if (!account) throw new AppError('NOT_FOUND', 'account not found', 404);
  const [consents, bookings, reviews, favourites, messages, notifications, sessions, businesses] = await Promise.all([
    db.query(`select kind, version, granted, source, created_at as "at" from styra.consents where user_id = $1 order by created_at`, [user.id]),
    db.query(
      `select b.code, z.name as business, s.name as service, b.start_at as "startAt", b.end_at as "endAt", b.price_minor::text as "priceMinor",
              b.currency, b.status, b.notes, b.created_at as "createdAt"
         from styra.bookings b join styra.businesses z on z.id = b.business_id join styra.services s on s.id = b.service_id
        where b.customer_id = $1 order by b.created_at`,
      [user.id],
    ),
    db.query(
      `select z.name as business, r.rating, r.comment, r.created_at as "createdAt" from styra.reviews r join styra.businesses z on z.id = r.business_id
        where r.customer_id = $1 order by r.created_at`,
      [user.id],
    ),
    db.query(`select z.name as business, z.slug, f.created_at as "savedAt" from styra.favourites f join styra.businesses z on z.id = f.business_id where f.user_id = $1`, [user.id]),
    db.query(`select m.conversation_id as "conversationId", m.body, m.created_at as "sentAt" from styra.messages m where m.sender_id = $1 order by m.created_at`, [user.id]),
    db.query(`select title, body, created_at as "createdAt", read_at as "readAt" from styra.notifications where user_id = $1 order by created_at`, [user.id]),
    db.query(`select user_agent as "device", created_at as "signedInAt", expires_at as "expiresAt" from styra.sessions where user_id = $1 order by created_at`, [user.id]),
    db.query(`select name, slug, category, city, address, phone, status, created_at as "createdAt" from styra.businesses where owner_id = $1`, [user.id]),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    policyVersion: LEGAL_VERSION,
    account,
    consents,
    bookings,
    reviews,
    savedBusinesses: favourites,
    messagesSent: messages,
    notifications,
    signedInDevices: sessions,
    businesses,
  };
}
