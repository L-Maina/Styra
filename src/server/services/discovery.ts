import type { z } from 'zod';
import { AppError } from '../../core/errors';
import { computeSlots, zonedWallTimeToUtc } from '../../core/slots';
import type { businessListQuery } from '../../contracts/booking';
import type { Db } from '../db';
import { iso, n } from './common';

/** Rating plus when the business joined, so "New" shows only in its first 30 days. */
const rating = (r: { rating_avg: unknown; rating_count: unknown; created_at?: unknown }) => ({ avg: n(r.rating_avg), count: n(r.rating_count), since: iso(r.created_at) });

/**
 * "Best" is a confidence-weighted rating: each average is pulled toward a neutral 4.0 as if it had five
 * extra 4-star reviews, so one perfect review can't outrank a long record of good ones, and a new
 * business with no reviews sits at 4.0 rather than at the top or the bottom. Verified businesses win
 * ties; then the more reviewed, then the newer.
 */
const BEST = `(x.rating_avg * x.rating_count + 4.0 * 5) / (x.rating_count + 5) desc, (x.verification_status = 'VERIFIED') desc, x.rating_count desc, x.created_at desc`;
const ORDER = {
  rating: BEST,
  price: 'x.from_price asc nulls last, x.name',
  new: 'x.created_at desc',
} as const;

export async function listBusinesses(db: Db, q: z.infer<typeof businessListQuery>) {
  const near = q.lat !== undefined && q.lng !== undefined;
  // Great-circle distance in km (haversine), computed in SQL so sorting and the radius stay in the database.
  const distance = `case when $6::float8 is null or $7::float8 is null or b.lat is null then null::float8 else
      6371 * 2 * asin(sqrt(power(sin(radians((b.lat - $6::float8) / 2)), 2) + cos(radians($6::float8)) * cos(radians(b.lat)) * power(sin(radians((b.lng - $7::float8) / 2)), 2)))
    end`;
  const rows = await db.query<Record<string, unknown>>(
    `select * from (
       select b.id, b.slug, b.name, b.category, b.city, b.address, b.rating_avg, b.rating_count, b.created_at, b.verification_status, b.lat, b.lng,
              (select min(s.price_minor) from styra.services s where s.business_id = b.id and s.active) as from_price,
              (select p.url from styra.business_photos p where p.business_id = b.id and p.kind = 'COVER') as cover_url,
              (select p.url from styra.business_photos p where p.business_id = b.id and p.kind = 'LOGO') as logo_url,
              ${distance} as distance_km,
              exists (select 1 from styra.availability_rules r join styra.staff st on st.id = r.staff_id
                       where st.business_id = b.id and st.active
                         and r.weekday = extract(dow from now() at time zone b.timezone)
                         and (now() at time zone b.timezone)::time >= r.start_time
                         and (now() at time zone b.timezone)::time < r.end_time) as open_now
         from styra.businesses b
        where b.status = 'ACTIVE'
          and ($1::text is null or b.name ilike '%' || $1 || '%' or b.description ilike '%' || $1 || '%' or b.category ilike $1 || '%' or b.city ilike $1 || '%')
          and ($2::text is null or b.category = upper($2))
          and ($3::text is null or b.city ilike $3)
          ${near ? 'and b.lat is not null and b.lng is not null' : ''}
     ) x
     where ($8::float8 is null or x.distance_km <= $8)
       and ($9::bigint is null or x.from_price <= $9)
       and (not $10::boolean or x.open_now)
     order by ${near && !q.sort ? `x.distance_km asc, ${BEST}` : ORDER[q.sort ?? 'rating']}
     limit $4 offset $5`,
    [q.q || null, q.category || null, q.city || null, q.limit + 1, q.cursor, q.lat ?? null, q.lng ?? null, near ? (q.radiusKm ?? null) : null, q.maxPrice ?? null, q.open === '1'],
  );
  const items = rows.slice(0, q.limit).map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    category: String(r.category),
    city: r.city == null ? null : String(r.city),
    address: r.address == null ? null : String(r.address),
    rating: rating(r as never),
    verified: r.verification_status === 'VERIFIED',
    fromPriceMinor: r.from_price == null ? null : n(r.from_price),
    location: r.lat == null || r.lng == null ? null : { lat: n(r.lat), lng: n(r.lng) },
    coverUrl: r.cover_url == null ? null : String(r.cover_url),
    logoUrl: r.logo_url == null ? null : String(r.logo_url),
    distanceKm: r.distance_km == null ? null : Math.round(n(r.distance_km) * 10) / 10,
    openNow: Boolean(r.open_now),
  }));
  return { items, nextCursor: rows.length > q.limit ? q.cursor + q.limit : null };
}

export async function getBusinessPage(db: Db, slug: string) {
  const [b] = await db.query<Record<string, unknown>>(
    `select id, slug, name, category, city, address, phone, description, timezone, lat, lng, rating_avg, rating_count, created_at, verification_status
       from styra.businesses where slug = $1 and status = 'ACTIVE'`,
    [slug],
  );
  if (!b) throw new AppError('NOT_FOUND', 'business not found', 404);
  const [services, staff, rules, reviews, photos] = await Promise.all([
    db.query<Record<string, unknown>>(
      `select id, name, category, description, duration_min, price_minor, currency from styra.services where business_id = $1 and active order by position, name`,
      [b.id],
    ),
    db.query<Record<string, unknown>>(
      `select s.id, s.name, s.title, s.photo_url,
              round(avg(rv.rating), 1) as rating_avg, count(rv.id) as rating_count
         from styra.staff s
         left join styra.bookings bk on bk.staff_id = s.id
         left join styra.reviews rv on rv.booking_id = bk.id
        where s.business_id = $1 and s.active
        group by s.id order by s.created_at`,
      [b.id],
    ),
    db.query<Record<string, unknown>>(
      `select distinct r.weekday, to_char(r.start_time, 'HH24:MI') as start, to_char(r.end_time, 'HH24:MI') as end
         from styra.availability_rules r join styra.staff s on s.id = r.staff_id
        where s.business_id = $1 and s.active order by 1, 2`,
      [b.id],
    ),
    db.query<Record<string, unknown>>(
      `select r.rating, r.comment, r.created_at, split_part(u.name, ' ', 1) as first_name
         from styra.reviews r join styra.users u on u.id = r.customer_id
        where r.business_id = $1 order by r.created_at desc limit 50`,
      [b.id],
    ),
    db.query<Record<string, unknown>>(`select id, kind, url, caption from styra.business_photos where business_id = $1 order by position, created_at`, [b.id]),
  ]);
  const str = (v: unknown) => (v == null ? null : String(v));
  return {
    id: String(b.id),
    slug: String(b.slug),
    name: String(b.name),
    category: String(b.category),
    city: str(b.city),
    address: str(b.address),
    phone: str(b.phone),
    description: str(b.description),
    timeZone: String(b.timezone),
    location: b.lat == null ? null : { lat: n(b.lat), lng: n(b.lng) },
    rating: rating(b as never),
    verified: b.verification_status === 'VERIFIED',
    services: services.map((s) => ({
      id: String(s.id),
      name: String(s.name),
      category: String(s.category),
      description: str(s.description),
      durationMin: n(s.duration_min),
      priceMinor: n(s.price_minor),
      currency: String(s.currency).trim(),
    })),
    staff: staff.map((s) => ({ id: String(s.id), name: String(s.name), title: str(s.title), photoUrl: str(s.photo_url), rating: { avg: n(s.rating_avg ?? 0), count: n(s.rating_count) } })),
    hours: rules.map((r) => ({ weekday: n(r.weekday), start: String(r.start), end: String(r.end) })),
    reviews: reviews.map((r) => ({ rating: n(r.rating), comment: str(r.comment), author: String(r.first_name), createdAt: iso(r.created_at) })),
    logoUrl: str(photos.find((p) => p.kind === 'LOGO')?.url),
    coverUrl: str(photos.find((p) => p.kind === 'COVER')?.url),
    gallery: photos.filter((p) => p.kind === 'GALLERY').map((p) => ({ id: String(p.id), url: String(p.url), caption: str(p.caption) })),
  };
}

export async function getSlots(db: Db, slug: string, q: { serviceId: string; date: string; staffId?: string }, now: Date) {
  const [svc] = await db.query<{ duration_min: number; business_id: string; timezone: string }>(
    `select s.duration_min, s.business_id, b.timezone from styra.services s join styra.businesses b on b.id = s.business_id
      where s.id = $1 and b.slug = $2 and s.active and b.status = 'ACTIVE'`,
    [q.serviceId, slug],
  );
  if (!svc) throw new AppError('NOT_FOUND', 'service not found', 404);
  const tz = svc.timezone;
  const dayStart = zonedWallTimeToUtc(q.date, '00:00', tz);
  const dayEnd = new Date(dayStart.getTime() + 36 * 3600_000); // covers the local day plus DST slack
  const staff = await db.query<{ id: string }>(
    `select id from styra.staff where business_id = $1 and active and ($2::uuid is null or id = $2::uuid) order by created_at`,
    [svc.business_id, q.staffId ?? null],
  );
  const byStart = new Map<number, string>();
  const anyWorking = new Set<number>(); // times someone works (ignoring bookings)
  for (const s of staff) {
    const [rules, busy, off] = await Promise.all([
      db.query<{ weekday: number; start: string; end: string }>(
        `select weekday, to_char(start_time, 'HH24:MI') as start, to_char(end_time, 'HH24:MI') as end from styra.availability_rules where staff_id = $1`,
        [s.id],
      ),
      db.query<{ start_at: Date; end_at: Date }>(
        `select start_at, end_at from styra.bookings
          where staff_id = $1 and start_at < $3 and end_at > $2
            and (status = 'CONFIRMED' or (status = 'PENDING' and expires_at > $4))`,
        [s.id, dayStart, dayEnd, now],
      ),
      db.query<{ lo: Date; hi: Date }>(`select lower(during) as lo, upper(during) as hi from styra.time_off where staff_id = $1 and during && tstzrange($2, $3)`, [
        s.id,
        dayStart,
        dayEnd,
      ]),
    ]);
    const slots = computeSlots({
      date: q.date,
      timeZone: tz,
      rules: rules.map((r) => ({ weekday: n(r.weekday), start: r.start, end: r.end })),
      busy: [...busy.map((b) => ({ start: new Date(b.start_at), end: new Date(b.end_at) })), ...off.map((o) => ({ start: new Date(o.lo), end: new Date(o.hi) }))],
      durationMin: n(svc.duration_min),
      now,
    });
    for (const t of slots) if (!byStart.has(t.getTime())) byStart.set(t.getTime(), s.id);
    // The same day without other people's bookings: anything here that isn't free is taken.
    const open = computeSlots({
      date: q.date,
      timeZone: tz,
      rules: rules.map((r) => ({ weekday: n(r.weekday), start: r.start, end: r.end })),
      busy: off.map((o) => ({ start: new Date(o.lo), end: new Date(o.hi) })),
      durationMin: n(svc.duration_min),
      now,
    });
    for (const t of open) anyWorking.add(t.getTime());
  }
  // Taken: within working hours, but booked (or held) for everyone who could do it. Shown, not clickable.
  const taken = [...anyWorking].filter((t) => !byStart.has(t)).sort((a, b) => a - b).map((t) => new Date(t).toISOString());
  const slots = [...byStart.entries()].sort((a, b) => a[0] - b[0]).map(([t, staffId]) => ({ startAt: new Date(t).toISOString(), staffId }));
  return { date: q.date, timeZone: tz, durationMin: n(svc.duration_min), slots, taken };
}

/**
 * One professional's public profile: photo, role, the work done through Styra (appointments completed
 * and customers served count confirmed services only) and the reviews of their bookings.
 */
export async function getStaffProfile(db: Db, slug: string, staffId: string) {
  const [p] = await db.query<Record<string, unknown>>(
    `select s.id, s.name, s.title, s.photo_url, b.name as business_name, b.address, b.city,
            (select count(*) from styra.bookings x where x.staff_id = s.id and x.status = 'VERIFIED') as completed,
            (select count(distinct x.customer_id) from styra.bookings x where x.staff_id = s.id and x.status = 'VERIFIED') as clients
       from styra.staff s join styra.businesses b on b.id = s.business_id
      where b.slug = $1 and b.status = 'ACTIVE' and s.id = $2 and s.active`,
    [slug, staffId],
  );
  if (!p) throw new AppError('NOT_FOUND', 'professional not found', 404);
  const reviews = await db.query<Record<string, unknown>>(
    `select rv.rating, rv.comment, rv.created_at, split_part(u.name, ' ', 1) as first_name
       from styra.reviews rv join styra.bookings bk on bk.id = rv.booking_id join styra.users u on u.id = rv.customer_id
      where bk.staff_id = $1 order by rv.created_at desc limit 30`,
    [staffId],
  );
  const str = (v: unknown) => (v == null ? null : String(v));
  const count = reviews.length;
  return {
    id: String(p.id),
    name: String(p.name),
    title: str(p.title),
    photoUrl: str(p.photo_url),
    business: { name: String(p.business_name), area: [str(p.address)?.split(',').at(-1)?.trim(), str(p.city)].filter(Boolean).join(', ') },
    completed: n(p.completed),
    clients: n(p.clients),
    rating: { avg: count ? Math.round((reviews.reduce((a, r) => a + n(r.rating), 0) / count) * 10) / 10 : 0, count },
    reviews: reviews.map((r) => ({ rating: n(r.rating), comment: str(r.comment), author: String(r.first_name), createdAt: iso(r.created_at) })),
  };
}
