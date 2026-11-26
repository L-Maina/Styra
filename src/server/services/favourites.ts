import { AppError } from '../../core/errors';
import type { SessionUser } from '../auth';
import type { Db } from '../db';
import { n } from './common';

/** Saved businesses, newest first, in the same shape as the browse cards. */
export async function listFavourites(db: Db, user: SessionUser) {
  const rows = await db.query<Record<string, unknown>>(
    `select b.slug, b.name, b.category, b.city, b.address, b.rating_avg, b.rating_count, b.created_at, b.verification_status,
            (select min(s.price_minor) from styra.services s where s.business_id = b.id and s.active) as from_price,
            (select p.url from styra.business_photos p where p.business_id = b.id and p.kind = 'COVER') as cover_url,
            (select p.url from styra.business_photos p where p.business_id = b.id and p.kind = 'LOGO') as logo_url
       from styra.favourites f join styra.businesses b on b.id = f.business_id
      where f.user_id = $1 and b.status = 'ACTIVE' order by f.created_at desc`,
    [user.id],
  );
  return rows.map((r) => ({
    slug: String(r.slug), name: String(r.name), category: String(r.category), city: r.city == null ? null : String(r.city), address: r.address == null ? null : String(r.address),
    rating: { avg: n(r.rating_avg), count: n(r.rating_count), since: new Date(r.created_at as string).toISOString() },
    verified: r.verification_status === 'VERIFIED', fromPriceMinor: r.from_price == null ? null : n(r.from_price),
    coverUrl: r.cover_url == null ? null : String(r.cover_url), logoUrl: r.logo_url == null ? null : String(r.logo_url),
  }));
}

export async function favouriteSlugs(db: Db, user: SessionUser): Promise<Set<string>> {
  const rows = await db.query<{ slug: string }>('select b.slug from styra.favourites f join styra.businesses b on b.id = f.business_id where f.user_id = $1', [user.id]);
  return new Set(rows.map((r) => r.slug));
}

export async function setFavourite(db: Db, user: SessionUser, slug: string, on: boolean) {
  const [b] = await db.query<{ id: string }>(`select id from styra.businesses where slug = $1 and status = 'ACTIVE'`, [slug]);
  if (!b) throw new AppError('NOT_FOUND', 'business not found', 404);
  if (on) await db.query('insert into styra.favourites (user_id, business_id) values ($1, $2) on conflict do nothing', [user.id, b.id]);
  else await db.query('delete from styra.favourites where user_id = $1 and business_id = $2', [user.id, b.id]);
  return { slug, saved: on };
}
