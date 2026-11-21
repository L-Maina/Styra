import { AppError } from '../../core/errors';
import type { SessionUser } from '../auth';
import type { Db } from '../db';
import { n } from './common';

export async function approveBusiness(db: Db, admin: SessionUser, businessId: string) {
  const [b] = await db.query<Record<string, unknown>>(
    `update styra.businesses set status = 'ACTIVE' where id = $1 and status in ('DRAFT', 'PENDING_REVIEW', 'SUSPENDED')
     returning id, slug, name, status`,
    [businessId],
  );
  if (!b) throw new AppError('NOT_FOUND', 'business not found or already active', 404);
  await db.query(`insert into styra.audit_log (actor_id, action, entity, entity_id) values ($1, 'BUSINESS_APPROVED', 'business', $2)`, [admin.id, businessId]);
  return b;
}

export async function ledgerOverview(db: Db) {
  const rows = await db.query<Record<string, unknown>>(
    `select a.kind, a.business_id, b.name as business_name, a.currency, coalesce(sum(e.amount_minor), 0) as total
       from styra.ledger_accounts a
       left join styra.ledger_entries e on e.account_id = a.id
       left join styra.businesses b on b.id = a.business_id
      group by a.id, a.kind, a.business_id, b.name, a.currency
      order by a.kind, b.name nulls first`,
  );
  const [{ grand }] = await db.query<{ grand: unknown }>('select coalesce(sum(amount_minor), 0) as grand from styra.ledger_entries');
  return {
    balanced: n(grand) === 0,
    accounts: rows.map((r) => ({
      kind: r.kind,
      businessId: r.business_id,
      businessName: r.business_name,
      currency: String(r.currency).trim(),
      // Assets (PSP clearing) show the debit balance; liabilities show -sum.
      balanceMinor: r.kind === 'PSP_CLEARING' ? n(r.total) : -n(r.total),
    })),
  };
}

export async function listBusinessesForReview(db: Db) {
  const rows = await db.query<Record<string, unknown>>(
    `select b.id, b.slug, b.name, b.category, b.city, b.address, b.created_at, u.name as owner_name, u.email as owner_email
       from styra.businesses b join styra.users u on u.id = b.owner_id
      where b.status = 'PENDING_REVIEW' order by b.created_at`,
  );
  return rows.map((r) => ({ id: String(r.id), slug: String(r.slug), name: String(r.name), category: String(r.category), city: String(r.city ?? ''), address: r.address == null ? null : String(r.address), ownerName: String(r.owner_name), ownerEmail: r.owner_email == null ? null : String(r.owner_email) }));
}

const LIVE = `('CONFIRMED', 'COMPLETED', 'VERIFIED', 'DISPUTED', 'NO_SHOW')`;

/** Platform numbers for the admin overview. */
export async function adminOverview(db: Db) {
  const [r] = await db.query<Record<string, unknown>>(
    `select
       (select count(*) from styra.users where role = 'CUSTOMER' and deleted_at is null) as customers,
       (select count(*) from styra.businesses where status = 'ACTIVE') as businesses_active,
       (select count(*) from styra.businesses where status = 'PENDING_REVIEW') as businesses_pending,
       (select count(*) from styra.bookings where status in ${LIVE} and created_at >= now() - interval '1 day') as bookings_24h,
       (select count(*) from styra.bookings where status in ${LIVE} and created_at >= date_trunc('month', now())) as bookings_month,
       (select coalesce(sum(price_minor), 0) from styra.bookings where status = 'VERIFIED' and verified_at >= date_trunc('month', now())) as gmv_month,
       (select coalesce(-sum(e.amount_minor), 0) from styra.ledger_entries e join styra.ledger_accounts a on a.id = e.account_id
         where a.kind = 'PLATFORM_REVENUE' and e.created_at >= date_trunc('month', now())) as revenue_month,
       (select count(*) from styra.bookings where status = 'CANCELLED' and cancelled_at >= now() - interval '30 days') as cancelled_30d,
       (select count(*) from styra.disputes where status = 'OPEN') as disputes_open`,
  );
  return {
    customers: n(r.customers),
    businessesActive: n(r.businesses_active),
    businessesPending: n(r.businesses_pending),
    bookings24h: n(r.bookings_24h),
    bookingsMonth: n(r.bookings_month),
    gmvMonthMinor: n(r.gmv_month),
    revenueMonthMinor: n(r.revenue_month),
    cancelled30d: n(r.cancelled_30d),
    disputesOpen: n(r.disputes_open),
  };
}

export async function listAllBusinesses(db: Db) {
  const rows = await db.query<Record<string, unknown>>(
    `select b.id, b.slug, b.name, b.category, b.city, b.status, b.rating_avg, b.rating_count, b.created_at, u.name as owner_name, u.email as owner_email,
            (select count(*) from styra.bookings k where k.business_id = b.id and k.status in ${LIVE}) as bookings
       from styra.businesses b join styra.users u on u.id = b.owner_id
      order by case b.status when 'PENDING_REVIEW' then 0 when 'ACTIVE' then 1 else 2 end, b.created_at desc`,
  );
  return rows.map((r) => ({
    id: String(r.id), slug: String(r.slug), name: String(r.name), category: String(r.category), city: String(r.city ?? ''), status: String(r.status),
    rating: { avg: n(r.rating_avg), count: n(r.rating_count) }, ownerName: String(r.owner_name), ownerEmail: r.owner_email == null ? null : String(r.owner_email),
    bookings: n(r.bookings), createdAt: new Date(r.created_at as string).toISOString(),
  }));
}

export async function setBusinessStatus(db: Db, admin: SessionUser, id: string, status: 'ACTIVE' | 'SUSPENDED') {
  const [b] = await db.query<{ id: string; status: string }>('update styra.businesses set status = $2, updated_at = now() where id = $1 returning id, status', [id, status]);
  if (!b) throw new AppError('NOT_FOUND', 'business not found', 404);
  await db.query(`insert into styra.audit_log (actor_id, action, entity, entity_id) values ($1, $2, 'business', $3)`, [admin.id, status === 'ACTIVE' ? 'BUSINESS_RESTORED' : 'BUSINESS_SUSPENDED', id]);
  return b;
}

export async function listUsers(db: Db, q?: string) {
  const rows = await db.query<Record<string, unknown>>(
    `select u.id, u.name, u.email, u.phone, u.role, u.status, u.created_at,
            (select count(*) from styra.bookings b where b.customer_id = u.id and b.status in ${LIVE}) as bookings
       from styra.users u
      where u.deleted_at is null and ($1::text is null or u.name ilike '%' || $1 || '%' or u.email ilike '%' || $1 || '%' or u.phone ilike '%' || $1 || '%')
      order by u.created_at desc limit 200`,
    [q || null],
  );
  return rows.map((r) => ({
    id: String(r.id), name: String(r.name), email: r.email == null ? null : String(r.email), phone: r.phone == null ? null : String(r.phone),
    role: String(r.role), status: String(r.status), bookings: n(r.bookings), createdAt: new Date(r.created_at as string).toISOString(),
  }));
}

/** Suspend or restore an account. Admins can't suspend themselves or another admin. Suspension signs them out. */
export async function setUserStatus(db: Db, admin: SessionUser, id: string, status: 'ACTIVE' | 'SUSPENDED') {
  if (id === admin.id) throw new AppError('FORBIDDEN', 'cannot change your own account', 403);
  const [u] = await db.query<{ id: string; status: string }>(`update styra.users set status = $2, updated_at = now() where id = $1 and role <> 'ADMIN' returning id, status`, [id, status]);
  if (!u) throw new AppError('NOT_FOUND', 'user not found', 404);
  if (status === 'SUSPENDED') await db.query('delete from styra.sessions where user_id = $1', [id]);
  await db.query(`insert into styra.audit_log (actor_id, action, entity, entity_id) values ($1, $2, 'user', $3)`, [admin.id, status === 'ACTIVE' ? 'USER_RESTORED' : 'USER_SUSPENDED', id]);
  return u;
}

export async function listAllBookings(db: Db, q?: string) {
  const rows = await db.query<Record<string, unknown>>(
    `select b.code, b.status, b.start_at, b.price_minor, b.created_at, z.name as business, u.name as customer, s.name as service
       from styra.bookings b join styra.businesses z on z.id = b.business_id join styra.users u on u.id = b.customer_id join styra.services s on s.id = b.service_id
      where ($1::text is null or b.code ilike '%' || $1 || '%' or z.name ilike '%' || $1 || '%' or u.name ilike '%' || $1 || '%')
      order by b.created_at desc limit 200`,
    [q || null],
  );
  return rows.map((r) => ({
    code: String(r.code), status: String(r.status), startAt: new Date(r.start_at as string).toISOString(), priceMinor: n(r.price_minor),
    business: String(r.business), customer: String(r.customer), service: String(r.service),
  }));
}

export async function platformSettings(db: Db) {
  const rows = await db.query<{ key: string; value: unknown }>('select key, value from styra.settings order by key');
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}
