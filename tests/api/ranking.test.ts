import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { dbReachable, freshDb, type TestDb } from '../db/harness';
import { call } from './client';
import { formatRating } from '../../src/core/format';

const reachable = await dbReachable();

/**
 * What Home shows first: the best-rated (confidence-weighted, so one perfect review doesn't beat a long
 * record), verified winning ties, and the closest first when the person's location is known. Also the
 * verified mark in listings and the "New" label's lifetime.
 */
describe.skipIf(!reachable)('home ranking, verified and New (real Postgres)', () => {
  let db: TestDb;
  const r: Record<string, any> = {};
  const tk: Record<string, string> = {};
  const id: Record<string, string> = {};

  beforeAll(async () => {
    db = await freshDb();
    process.env.DATABASE_URL = db.url;
    const load = (p: string) => import(`../../src/app/api/v2/${p}/route`);
    Object.assign(r, {
      register: await load('auth/register'),
      business: await load('pro/business'),
      services: await load('pro/services'),
      approve: await load('admin/businesses/[id]/approve'),
      list: await load('businesses'),
    });
    for (const who of ['one', 'many', 'fresh', 'steady', 'admin']) {
      tk[who] = (await call(r.register.POST, { body: { email: `${who}@rank.test`, password: 'correct horse 42', acceptTerms: true, name: who } })).data.token;
    }
    await db.sql`update styra.users set role = 'ADMIN' where email = 'admin@rank.test'`;
    const names = { one: 'One Review', many: 'Many Reviews', fresh: 'Fresh Verified', steady: 'Steady Unverified' } as const;
    for (const [who, name] of Object.entries(names)) {
      const b = (await call(r.business.POST, { token: tk[who], body: { name, category: 'BARBER', city: 'Nairobi' } })).data.business;
      id[who] = b.id;
      await call(r.approve.POST, { token: tk.admin, body: {}, params: { id: b.id } });
      await call(r.services.POST, { token: tk[who], body: { name: 'Cut', category: 'BARBER', durationMin: 30, priceMinor: 50000 } });
    }
    // Ratings as the review trigger would leave them, and places around Nairobi (Westlands, CBD, Kilimani, Karen).
    await db.sql`update styra.businesses set rating_avg = 5.00, rating_count = 1, lat = -1.2648, lng = 36.8028 where id = ${id.one}`;
    await db.sql`update styra.businesses set rating_avg = 4.80, rating_count = 20, lat = -1.2864, lng = 36.8172 where id = ${id.many}`;
    await db.sql`update styra.businesses set rating_avg = 0, rating_count = 0, verification_status = 'VERIFIED', lat = -1.2921, lng = 36.7856 where id = ${id.fresh}`;
    await db.sql`update styra.businesses set rating_avg = 4.00, rating_count = 3, lat = -1.3192, lng = 36.7073 where id = ${id.steady}`;
  }, 240_000);
  afterAll(async () => {
    const { closeDb } = await import('../../src/server/db-pool');
    await closeDb();
    if (db) await db.drop();
  });

  const slugs = async (query: Record<string, string> = {}) => (await call(r.list.GET, { query })).data.items.map((b: { name: string }) => b.name);

  test('best-rated first: a long record of 4.8 beats a single 5.0; verified wins a tie', async () => {
    // Weighted: many 4.64, one 4.17, fresh 4.00 (verified), steady 4.00 (not verified).
    expect(await slugs()).toEqual(['Many Reviews', 'One Review', 'Fresh Verified', 'Steady Unverified']);
  });

  test('with a location, the closest come first', async () => {
    // Standing in Karen: Steady (Karen, ~0 km), then Kilimani (~9 km), Westlands (~12.3 km), CBD (~12.7 km).
    expect(await slugs({ lat: '-1.3190', lng: '36.7070' })).toEqual(['Steady Unverified', 'Fresh Verified', 'One Review', 'Many Reviews']);
    // Each result carries its distance.
    const first = (await call(r.list.GET, { query: { lat: '-1.3190', lng: '36.7070' } })).data.items[0];
    expect(first.distanceKm).toBeLessThan(1);
  });

  test('an explicit sort still wins over distance', async () => {
    expect((await slugs({ lat: '-1.3190', lng: '36.7070', sort: 'rating' }))[0]).toBe('Many Reviews');
  });

  test('the verified mark shows only on verified businesses', async () => {
    const items = (await call(r.list.GET, {})).data.items as { name: string; verified: boolean }[];
    expect(items.filter((b) => b.verified).map((b) => b.name)).toEqual(['Fresh Verified']);
  });

  test('"New" is for the first 30 days without reviews; reviews or age replace it', async () => {
    const items = (await call(r.list.GET, {})).data.items as { name: string; rating: { avg: number; count: number; since: string } }[];
    const label = (name: string, now = new Date()) => {
      const b = items.find((x) => x.name === name)!;
      return formatRating(b.rating.avg, b.rating.count, b.rating.since, now);
    };
    expect(label('Fresh Verified')).toBe('New');
    expect(label('Many Reviews')).toBe('4.8 (20)');
    expect(label('Fresh Verified', new Date(Date.now() + 31 * 86400_000))).toBe('No reviews yet');
  });
});
