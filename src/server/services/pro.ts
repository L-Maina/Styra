import type { z } from 'zod';
import { AppError } from '../../core/errors';
import type { availabilityInput, createBusinessInput, serviceInput, updateBusinessInput, updateServiceInput } from '../../contracts/booking';
import type { SessionUser } from '../auth';
import type { Db } from '../db';
import { n, ownedBusiness } from './common';

function slugify(name: string): string {
  return name.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'business';
}

export async function createBusiness(db: Db, user: SessionUser, input: z.infer<typeof createBusinessInput>) {
  return db.transaction(async (tx) => {
    const existing = await tx.query('select 1 from styra.businesses where owner_id = $1', [user.id]);
    if (existing.length) throw new AppError('BUSINESS_EXISTS', 'you already have a business', 409);
    const base = slugify(input.name);
    const taken = await tx.query<{ slug: string }>(`select slug from styra.businesses where slug = $1 or slug like $1 || '-%'`, [base]);
    const used = new Set(taken.map((t) => t.slug));
    let slug = base;
    for (let i = 2; used.has(slug); i++) slug = `${base}-${i}`;
    const [b] = await tx.query<Record<string, unknown>>(
      `insert into styra.businesses (owner_id, slug, name, category, city, address, phone, description, lat, lng, status)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'PENDING_REVIEW')
       returning id, slug, name, category, city, address, phone, description, status`,
      [user.id, slug, input.name, input.category, input.city, input.address ?? null, input.phone ?? null, input.description ?? null, input.lat ?? null, input.lng ?? null],
    );
    if (user.role === 'CUSTOMER') await tx.query(`update styra.users set role = 'PROVIDER' where id = $1`, [user.id]);
    return b;
  });
}

export async function getOwnBusiness(db: Db, user: SessionUser) {
  const own = await ownedBusiness(db, user);
  const [b] = await db.query<Record<string, unknown>>(
    'select id, slug, name, category, city, address, phone, description, lat, lng, status, verification_status from styra.businesses where id = $1',
    [own.id],
  );
  return b;
}

export async function addService(db: Db, user: SessionUser, input: z.infer<typeof serviceInput>) {
  const biz = await ownedBusiness(db, user);
  const [s] = await db.query<Record<string, unknown>>(
    `insert into styra.services (business_id, name, category, description, duration_min, price_minor)
     values ($1, $2, $3, $4, $5, $6) returning id, name, category, description, duration_min, price_minor, currency, active`,
    [biz.id, input.name, input.category, input.description ?? null, input.durationMin, input.priceMinor],
  );
  return { id: s.id, name: s.name, category: s.category, description: s.description, durationMin: n(s.duration_min), priceMinor: n(s.price_minor), currency: String(s.currency).trim(), active: s.active };
}

export async function setAvailability(db: Db, user: SessionUser, input: z.infer<typeof availabilityInput>) {
  const biz = await ownedBusiness(db, user);
  return db.transaction(async (tx) => {
    const [staff] = await tx.query<{ id: string }>(
      `select id from styra.staff where business_id = $1 and ($2::uuid is null or id = $2::uuid) order by created_at limit 1`,
      [biz.id, input.staffId ?? null],
    );
    if (!staff) throw new AppError('NOT_FOUND', 'staff member not found', 404);
    await tx.query('delete from styra.availability_rules where staff_id = $1', [staff.id]);
    for (const r of input.rules) {
      await tx.query('insert into styra.availability_rules (staff_id, weekday, start_time, end_time) values ($1, $2, $3, $4)', [staff.id, r.weekday, r.start, r.end]);
    }
    return { staffId: staff.id, rules: input.rules };
  });
}

export async function listOwnServices(db: Db, user: SessionUser) {
  const biz = await ownedBusiness(db, user);
  const rows = await db.query<Record<string, unknown>>(
    'select id, name, category, description, duration_min, price_minor, currency, active from styra.services where business_id = $1 order by position, created_at',
    [biz.id],
  );
  return rows.map((s) => ({ id: String(s.id), name: String(s.name), category: String(s.category), description: s.description == null ? null : String(s.description), durationMin: n(s.duration_min), priceMinor: n(s.price_minor), currency: String(s.currency).trim(), active: Boolean(s.active) }));
}

export async function getOwnAvailability(db: Db, user: SessionUser) {
  const biz = await ownedBusiness(db, user);
  const [staff] = await db.query<{ id: string }>('select id from styra.staff where business_id = $1 order by created_at limit 1', [biz.id]);
  const rules = await db.query<{ weekday: number; start: string; end: string }>(
    `select weekday, to_char(start_time, 'HH24:MI') as start, to_char(end_time, 'HH24:MI') as end from styra.availability_rules where staff_id = $1 order by weekday, start_time`,
    [staff.id],
  );
  return { staffId: staff.id, rules: rules.map((r) => ({ weekday: n(r.weekday), start: r.start, end: r.end })) };
}

const BUSINESS_COLS = 'id, slug, name, category, city, address, phone, description, lat, lng, status';
function businessDto(b: Record<string, unknown>) {
  return { ...b, lat: b.lat == null ? null : n(b.lat), lng: b.lng == null ? null : n(b.lng) };
}

/** Edit the business profile, including its map pin (lat/lng), which puts it on Near me. */
export async function updateBusiness(db: Db, user: SessionUser, input: z.infer<typeof updateBusinessInput>) {
  const biz = await ownedBusiness(db, user);
  const fields: [string, unknown][] = Object.entries({
    name: input.name,
    category: input.category,
    city: input.city,
    address: input.address,
    phone: input.phone,
    description: input.description,
    lat: input.lat,
    lng: input.lng,
  }).filter(([, v]) => v !== undefined);
  if (fields.length) {
    const sets = fields.map(([k], i) => `${k} = $${i + 2}`).join(', ');
    await db.query(`update styra.businesses set ${sets}, updated_at = now() where id = $1`, [biz.id, ...fields.map(([, v]) => v)]);
  }
  const [b] = await db.query<Record<string, unknown>>(`select ${BUSINESS_COLS} from styra.businesses where id = $1`, [biz.id]);
  return businessDto(b);
}

async function ownService(db: Db, user: SessionUser, id: string) {
  const [s] = await db.query<{ id: string }>(
    'select s.id from styra.services s join styra.businesses b on b.id = s.business_id where s.id = $1 and b.owner_id = $2',
    [id, user.id],
  );
  if (!s) throw new AppError('NOT_FOUND', 'service not found', 404);
}

/** Edit, pause (active=false), bring back, or reorder (position) a service. */
export async function updateService(db: Db, user: SessionUser, id: string, input: z.infer<typeof updateServiceInput>) {
  await ownService(db, user, id);
  const map: Record<string, unknown> = { name: input.name, category: input.category, description: input.description, duration_min: input.durationMin, price_minor: input.priceMinor, active: input.active, position: input.position };
  const fields = Object.entries(map).filter(([, v]) => v !== undefined);
  if (fields.length) {
    const sets = fields.map(([k], i) => `${k} = $${i + 2}`).join(', ');
    await db.query(`update styra.services set ${sets}, updated_at = now() where id = $1`, [id, ...fields.map(([, v]) => v)]);
  }
  const [s] = await db.query<Record<string, unknown>>('select id, name, category, description, duration_min, price_minor, currency, active from styra.services where id = $1', [id]);
  return { id: String(s.id), name: String(s.name), category: String(s.category), description: s.description == null ? null : String(s.description), durationMin: n(s.duration_min), priceMinor: n(s.price_minor), currency: String(s.currency).trim(), active: Boolean(s.active) };
}

/** Remove a service. One with bookings is paused instead, so its history stays intact. */
export async function removeService(db: Db, user: SessionUser, id: string) {
  await ownService(db, user, id);
  const used = await db.query('select 1 from styra.bookings where service_id = $1 limit 1', [id]);
  if (used.length) {
    await db.query('update styra.services set active = false, updated_at = now() where id = $1', [id]);
    return { removed: false, paused: true };
  }
  await db.query('delete from styra.services where id = $1', [id]);
  return { removed: true, paused: false };
}

export async function listStaff(db: Db, user: SessionUser) {
  const biz = await ownedBusiness(db, user);
  const staff = await db.query<{ id: string; name: string; active: boolean; photo_url: string | null; title: string | null }>('select id, name, active, photo_url, title from styra.staff where business_id = $1 order by created_at', [biz.id]);
  const rules = await db.query<{ staff_id: string; weekday: number; start: string; end: string }>(
    `select staff_id, weekday, to_char(start_time, 'HH24:MI') as start, to_char(end_time, 'HH24:MI') as end
       from styra.availability_rules where staff_id = any($1::uuid[]) order by weekday, start_time`,
    [staff.map((s) => s.id)],
  );
  return staff.map((s) => ({ id: s.id, name: s.name, active: s.active, title: s.title, photoUrl: s.photo_url, rules: rules.filter((r) => r.staff_id === s.id).map((r) => ({ weekday: n(r.weekday), start: r.start, end: r.end })) }));
}

export async function addStaff(db: Db, user: SessionUser, name: string) {
  const biz = await ownedBusiness(db, user);
  return db.transaction(async (tx) => {
    const [s] = await tx.query<{ id: string; name: string; active: boolean }>('insert into styra.staff (business_id, name) values ($1, $2) returning id, name, active', [biz.id, name]);
    // Smart default: the new person starts with the first team member's week; edit it on Hours.
    await tx.query(
      `insert into styra.availability_rules (staff_id, weekday, start_time, end_time)
       select $1, r.weekday, r.start_time, r.end_time from styra.availability_rules r
        where r.staff_id = (select id from styra.staff where business_id = $2 and id <> $1 order by created_at limit 1)`,
      [s.id, biz.id],
    );
    const rules = await tx.query<{ weekday: number; start: string; end: string }>(
      `select weekday, to_char(start_time, 'HH24:MI') as start, to_char(end_time, 'HH24:MI') as end from styra.availability_rules where staff_id = $1 order by weekday`,
      [s.id],
    );
    return { ...s, rules: rules.map((r) => ({ weekday: n(r.weekday), start: r.start, end: r.end })) };
  });
}

export async function updateStaff(db: Db, user: SessionUser, id: string, input: { name?: string; active?: boolean; title?: string }) {
  const biz = await ownedBusiness(db, user);
  const [s] = await db.query<{ id: string; name: string; active: boolean; title: string | null }>(
    `update styra.staff set name = coalesce($3, name), active = coalesce($4, active),
            title = case when $5::boolean then nullif($6, '') else title end, updated_at = now()
      where id = $1 and business_id = $2 returning id, name, active, title`,
    [id, biz.id, input.name ?? null, input.active ?? null, input.title !== undefined, input.title ?? null],
  );
  if (!s) throw new AppError('NOT_FOUND', 'staff member not found', 404);
  return s;
}

/** Time off for one team member, or the whole business when no staffId is given (a closed day). */
export async function addTimeOff(db: Db, user: SessionUser, input: { staffId?: string; startAt: string; endAt: string; reason?: string }) {
  const biz = await ownedBusiness(db, user);
  const staff = await db.query<{ id: string }>(
    'select id from styra.staff where business_id = $1 and active and ($2::uuid is null or id = $2::uuid)',
    [biz.id, input.staffId ?? null],
  );
  if (!staff.length) throw new AppError('NOT_FOUND', 'staff member not found', 404);
  const rows: string[] = [];
  for (const s of staff) {
    const [r] = await db.query<{ id: string }>(`insert into styra.time_off (staff_id, during, reason) values ($1, tstzrange($2, $3), $4) returning id`, [s.id, input.startAt, input.endAt, input.reason ?? null]);
    rows.push(r.id);
  }
  return { id: rows[0], count: rows.length, startAt: input.startAt, endAt: input.endAt, reason: input.reason ?? null };
}

export async function listTimeOff(db: Db, user: SessionUser) {
  const biz = await ownedBusiness(db, user);
  const rows = await db.query<{ id: string; staff_id: string; staff_name: string; lo: Date; hi: Date; reason: string | null }>(
    `select t.id, t.staff_id, s.name as staff_name, lower(t.during) as lo, upper(t.during) as hi, t.reason
       from styra.time_off t join styra.staff s on s.id = t.staff_id
      where s.business_id = $1 and upper(t.during) > now() order by lower(t.during)`,
    [biz.id],
  );
  return rows.map((r) => ({ id: r.id, staffId: r.staff_id, staffName: r.staff_name, startAt: new Date(r.lo).toISOString(), endAt: new Date(r.hi).toISOString(), reason: r.reason }));
}

export async function removeTimeOff(db: Db, user: SessionUser, id: string) {
  const biz = await ownedBusiness(db, user);
  const r = await db.query('delete from styra.time_off t using styra.staff s where t.id = $1 and s.id = t.staff_id and s.business_id = $2 returning t.id', [id, biz.id]);
  if (!r.length) throw new AppError('NOT_FOUND', 'time off not found', 404);
}
