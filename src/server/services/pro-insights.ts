import type { SessionUser } from '../auth';
import type { Db } from '../db';
import { n, ownedBusiness } from './common';
import { bookingCommissionBps, DEFAULT_SETTINGS } from '../../core/policy';

const LIVE = `('CONFIRMED', 'COMPLETED', 'VERIFIED', 'DISPUTED', 'NO_SHOW')`;

/** Dashboard numbers for the business owner. Money is in minor units; "earned" counts confirmed services. */
export async function proStats(db: Db, user: SessionUser) {
  const biz = await ownedBusiness(db, user);
  const [r] = await db.query<Record<string, unknown>>(
    `select
       count(*) filter (where status in ${LIVE} and (start_at at time zone 'Africa/Nairobi')::date = (now() at time zone 'Africa/Nairobi')::date) as today,
       count(*) filter (where status = 'CONFIRMED' and start_at > now()) as upcoming,
       count(*) filter (where status = 'CONFIRMED' and start_at <= now()) as to_mark_done,
       count(*) filter (where status in ${LIVE} and start_at >= date_trunc('week', now())) as this_week,
       coalesce(sum(price_minor) filter (where status = 'VERIFIED' and verified_at >= date_trunc('month', now())), 0) as earned_month,
       coalesce(sum(price_minor) filter (where status in ('CONFIRMED', 'COMPLETED') ), 0) as on_the_books,
       count(distinct customer_id) filter (where status in ${LIVE}) as customers,
       count(*) filter (where status = 'CANCELLED' and start_at >= now() - interval '30 days') as cancelled_30d
     from styra.bookings where business_id = $1`,
    [biz.id],
  );
  const [rating] = await db.query<{ avg: unknown; count: unknown }>('select rating_avg as avg, rating_count as count from styra.businesses where id = $1', [biz.id]);
  const top = await db.query<{ name: string; count: unknown }>(
    `select s.name, count(*) as count from styra.bookings b join styra.services s on s.id = b.service_id
      where b.business_id = $1 and b.status in ${LIVE} group by s.name order by count desc limit 3`,
    [biz.id],
  );
  return {
    today: n(r.today),
    upcoming: n(r.upcoming),
    toMarkDone: n(r.to_mark_done),
    thisWeek: n(r.this_week),
    earnedThisMonthMinor: n(r.earned_month),
    onTheBooksMinor: n(r.on_the_books),
    customers: n(r.customers),
    cancelledLast30: n(r.cancelled_30d),
    rating: { avg: n(rating.avg), count: n(rating.count) },
    topServices: top.map((t) => ({ name: t.name, count: n(t.count) })),
  };
}

/** Customer records: everyone who has booked, with visits, spend and their next appointment. */
export async function listCustomers(db: Db, user: SessionUser) {
  const biz = await ownedBusiness(db, user);
  const rows = await db.query<Record<string, unknown>>(
    `select u.id, u.name, u.phone,
            count(*) filter (where b.status in ('VERIFIED', 'COMPLETED')) as visits,
            count(*) filter (where b.status = 'CANCELLED') as cancellations,
            coalesce(sum(b.price_minor) filter (where b.status = 'VERIFIED'), 0) as spent,
            max(b.start_at) filter (where b.start_at <= now() and b.status in ('VERIFIED', 'COMPLETED')) as last_visit,
            min(b.start_at) filter (where b.start_at > now() and b.status = 'CONFIRMED') as next_visit,
            (select s.name from styra.bookings b2 join styra.services s on s.id = b2.service_id
              where b2.business_id = $1 and b2.customer_id = u.id and b2.status in ${LIVE}
              group by s.name order by count(*) desc limit 1) as favourite
       from styra.bookings b join styra.users u on u.id = b.customer_id
      where b.business_id = $1 and b.status not in ('EXPIRED', 'PENDING')
      group by u.id, u.name, u.phone
      order by coalesce(max(b.start_at), now()) desc`,
    [biz.id],
  );
  const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null);
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    phone: r.phone == null ? null : String(r.phone),
    visits: n(r.visits),
    cancellations: n(r.cancellations),
    spentMinor: n(r.spent),
    lastVisit: iso(r.last_visit),
    nextVisit: iso(r.next_visit),
    favourite: r.favourite == null ? null : String(r.favourite),
  }));
}

export async function listOwnReviews(db: Db, user: SessionUser) {
  const biz = await ownedBusiness(db, user);
  const rows = await db.query<{ id: string; rating: number; comment: string | null; created_at: Date; author: string; service: string }>(
    `select r.id, r.rating, r.comment, r.created_at, split_part(u.name, ' ', 1) as author, s.name as service
       from styra.reviews r join styra.users u on u.id = r.customer_id join styra.bookings b on b.id = r.booking_id
       join styra.services s on s.id = b.service_id
      where r.business_id = $1 order by r.created_at desc limit 200`,
    [biz.id],
  );
  const counts = [5, 4, 3, 2, 1].map((star) => ({ star, count: rows.filter((r) => n(r.rating) === star).length }));
  return { items: rows.map((r) => ({ id: r.id, rating: n(r.rating), comment: r.comment, author: r.author, service: r.service, createdAt: new Date(r.created_at).toISOString() })), counts };
}

/** The owner's Styra fee rates: on customers Styra finds, and on customers who come through their own link. */
export async function feeRates(db: Db, user: SessionUser) {
  const biz = await ownedBusiness(db, user);
  const [r] = await db.query<{ biz: number | null; normal: unknown; own: unknown }>(
    `select b.commission_bps as biz,
            (select value from styra.settings where key = 'commission_bps') as normal,
            (select value from styra.settings where key = 'direct_commission_bps') as own
       from styra.businesses b where b.id = $1`,
    [biz.id],
  );
  const s = {
    ...DEFAULT_SETTINGS,
    commissionBps: r?.normal != null ? Number(r.normal) : DEFAULT_SETTINGS.commissionBps,
    directCommissionBps: r?.own != null ? Number(r.own) : DEFAULT_SETTINGS.directCommissionBps,
  };
  return { normalBps: bookingCommissionBps('MARKETPLACE', r?.biz ?? null, s), ownLinkBps: bookingCommissionBps('OWN_LINK', r?.biz ?? null, s) };
}
