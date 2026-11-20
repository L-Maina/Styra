import bcrypt from 'bcryptjs';
import { AppError } from '../../core/errors';
import { passwordIssues } from '../../core/password';
import { toE164 } from '../../core/format';
import type { SessionUser } from '../auth';
import type { Db } from '../db';

const BCRYPT_COST = 12;
const RESET_MINUTES = 30;

async function sha256(value: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}
function token(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Buffer.from(bytes).toString('base64url');
}

/**
 * Fixed-window rate limit. Throws RATE_LIMITED once `max` hits land in the current window.
 * Keys look like `login:<email>` or `login-ip:<ip>`.
 */
export async function rateLimit(db: Db, key: string, max: number, windowSeconds: number): Promise<void> {
  const [r] = await db.query<{ hits: number }>(
    `insert into styra.rate_limits (key, window_start, hits)
     values ($1, to_timestamp(floor(extract(epoch from now()) / $2) * $2), 1)
     on conflict (key, window_start) do update set hits = styra.rate_limits.hits + 1
     returning hits`,
    [key, windowSeconds],
  );
  if (Number(r.hits) > max) throw new AppError('RATE_LIMITED', 'too many attempts', 429);
}

export interface NotificationPrefs {
  bookings: boolean;
  reminders: boolean;
  messages: boolean;
  payments: boolean;
  promotions: boolean;
}
export const DEFAULT_PREFS: NotificationPrefs = { bookings: true, reminders: true, messages: true, payments: true, promotions: false };

export async function getAccount(db: Db, user: SessionUser) {
  const [u] = await db.query<{ id: string; email: string | null; phone: string | null; name: string; role: string; notification_prefs: Partial<NotificationPrefs>; created_at: Date }>(
    'select id, email, phone, name, role, notification_prefs, created_at from styra.users where id = $1',
    [user.id],
  );
  return { id: u.id, email: u.email, phone: u.phone, name: u.name, role: u.role, memberSince: new Date(u.created_at).toISOString(), notifications: { ...DEFAULT_PREFS, ...u.notification_prefs } };
}

export async function updateProfile(db: Db, user: SessionUser, input: { name?: string; phone?: string | null }) {
  const phone = input.phone === undefined ? undefined : input.phone ? toE164(input.phone) : null;
  if (input.phone && !phone) throw new AppError('PHONE_INVALID', 'phone number is not valid', 422);
  try {
    await db.query(
      `update styra.users set name = coalesce($2, name), phone = case when $3::boolean then $4 else phone end, updated_at = now() where id = $1`,
      [user.id, input.name ?? null, phone !== undefined, phone ?? null],
    );
  } catch (e) {
    if (/users_phone_key/.test(String((e as Error).message))) throw new AppError('PHONE_TAKEN', 'phone in use', 409);
    if (/users_contact_check/.test(String((e as Error).message))) throw new AppError('VALIDATION', 'keep an email or a phone', 422);
    throw e;
  }
  return getAccount(db, user);
}

export async function setNotificationPrefs(db: Db, user: SessionUser, prefs: Partial<NotificationPrefs>) {
  await db.query(`update styra.users set notification_prefs = notification_prefs || $2::jsonb, updated_at = now() where id = $1`, [user.id, JSON.stringify(prefs)]);
  return getAccount(db, user);
}

/** Change password: the current one is required; every other device is signed out. */
export async function changePassword(db: Db, user: SessionUser, current: string, next: string) {
  const [u] = await db.query<{ password_hash: string | null; email: string | null; name: string }>('select password_hash, email, name from styra.users where id = $1', [user.id]);
  if (!u.password_hash || !(await bcrypt.compare(current, u.password_hash))) throw new AppError('WRONG_PASSWORD', 'current password is not right', 422);
  if (passwordIssues(next, { email: u.email ?? undefined, name: u.name }).length) throw new AppError('PASSWORD_WEAK', 'password is too easy to guess', 422);
  const hash = await bcrypt.hash(next, BCRYPT_COST);
  await db.transaction(async (tx) => {
    await tx.query('update styra.users set password_hash = $2, updated_at = now() where id = $1', [user.id, hash]);
    await tx.query('delete from styra.sessions where user_id = $1 and id <> $2', [user.id, user.sessionId]);
  });
}

export async function listSessions(db: Db, user: SessionUser) {
  const rows = await db.query<{ id: string; user_agent: string | null; created_at: Date }>(
    'select id, user_agent, created_at from styra.sessions where user_id = $1 and expires_at > now() order by created_at desc',
    [user.id],
  );
  return rows.map((r) => ({ id: r.id, device: describeAgent(r.user_agent), since: new Date(r.created_at).toISOString(), current: r.id === user.sessionId }));
}

export async function revokeOtherSessions(db: Db, user: SessionUser) {
  await db.query('delete from styra.sessions where user_id = $1 and id <> $2', [user.id, user.sessionId]);
}

/**
 * Delete account: sign-in details and personal data go; bookings and payments stay on record with the
 * name replaced. Owners of a business with money still held can't delete until it settles.
 */
export async function deleteAccount(db: Db, user: SessionUser) {
  const held = await db.query(
    `select 1 from styra.bookings b left join styra.businesses z on z.id = b.business_id
      where (b.customer_id = $1 or z.owner_id = $1) and b.escrow_state = 'HELD' limit 1`,
    [user.id],
  );
  if (held.length) throw new AppError('ACCOUNT_HAS_HELD_MONEY', 'a booking still has money held', 409);
  await db.transaction(async (tx) => {
    await tx.query(
      `update styra.users set email = 'deleted+' || id || '@styra.invalid', phone = null, name = 'Deleted account',
         password_hash = null, notification_prefs = '{}'::jsonb, deleted_at = now(), updated_at = now() where id = $1`,
      [user.id],
    );
    await tx.query('delete from styra.sessions where user_id = $1', [user.id]);
    await tx.query('delete from styra.favourites where user_id = $1', [user.id]);
  });
}

/**
 * Ask for a reset link. Always answers the same way, whether or not the email has an account, so the
 * reply never reveals who is registered. Returns the token only for the sender (outbox), never the caller.
 */
export async function requestPasswordReset(db: Db, email: string): Promise<{ token: string; userId: string } | null> {
  const [u] = await db.query<{ id: string }>(`select id from styra.users where lower(email) = lower($1) and deleted_at is null and status = 'ACTIVE'`, [email]);
  if (!u) return null;
  const raw = token();
  await db.query(`insert into styra.password_resets (user_id, token_hash, expires_at) values ($1, $2, now() + make_interval(mins => $3))`, [u.id, await sha256(raw), RESET_MINUTES]);
  return { token: raw, userId: u.id };
}

export async function checkResetToken(db: Db, raw: string): Promise<'VALID' | 'EXPIRED' | 'INVALID'> {
  const [r] = await db.query<{ expired: boolean; used: boolean }>(`select expires_at <= now() as expired, used_at is not null as used from styra.password_resets where token_hash = $1`, [await sha256(raw)]);
  if (!r || r.used) return 'INVALID';
  return r.expired ? 'EXPIRED' : 'VALID';
}

export async function resetPassword(db: Db, raw: string, next: string) {
  return db.transaction(async (tx) => {
    const [r] = await tx.query<{ id: string; user_id: string; expired: boolean; used: boolean; email: string | null; name: string }>(
      `select p.id, p.user_id, p.expires_at <= now() as expired, p.used_at is not null as used, u.email, u.name
         from styra.password_resets p join styra.users u on u.id = p.user_id where p.token_hash = $1 for update of p`,
      [await sha256(raw)],
    );
    if (!r || r.used) throw new AppError('RESET_INVALID', 'reset link is not valid', 410);
    if (r.expired) throw new AppError('RESET_EXPIRED', 'reset link expired', 410);
    if (passwordIssues(next, { email: r.email ?? undefined, name: r.name }).length) throw new AppError('PASSWORD_WEAK', 'password is too easy to guess', 422);
    await tx.query('update styra.users set password_hash = $2, updated_at = now() where id = $1', [r.user_id, await bcrypt.hash(next, BCRYPT_COST)]);
    await tx.query('update styra.password_resets set used_at = now() where user_id = $1 and used_at is null', [r.user_id]);
    await tx.query('delete from styra.sessions where user_id = $1', [r.user_id]);
  });
}

function describeAgent(ua: string | null): string {
  if (!ua) return 'Styra app';
  const os = /iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Device';
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : /Dart|okhttp/.test(ua) ? 'Styra app' : 'Browser';
  return `${browser} on ${os}`;
}
