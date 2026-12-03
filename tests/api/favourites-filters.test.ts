import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { dbReachable, freshDb, type TestDb } from '../db/harness';
import { call } from './client';

const reachable = await dbReachable();

describe.skipIf(!reachable)('favourites and search filters (real Postgres)', () => {
  let db: TestDb;
  const r: Record<string, any> = {};
  const tk: Record<string, string> = {};

  beforeAll(async () => {
    db = await freshDb();
    process.env.DATABASE_URL = db.url;
    const load = (p: string) => import(`../../src/app/api/v2/${p}/route`);
    Object.assign(r, {
      register: await load('auth/register'),
      business: await load('pro/business'),
      services: await load('pro/services'),
      availability: await load('pro/availability'),
      approve: await load('admin/businesses/[id]/approve'),
      list: await load('businesses'),
      favs: await load('favourites'),
      fav: await load('favourites/[slug]'),
    });
    for (const who of ['cheap', 'dear', 'cust', 'admin']) tk[who] = (await call(r.register.POST, { body: { email: `${who}@f.test`, password: 'correct horse 42', acceptTerms: true, name: who } })).data.token;
    await db.sql`update styra.users set role = 'ADMIN' where email = 'admin@f.test'`;
    for (const [who, name, price] of [['cheap', 'Budget Cuts', 50000], ['dear', 'Luxe Spa', 350000]] as const) {
      const b = (await call(r.business.POST, { token: tk[who], body: { name, category: 'BARBER', city: 'Nairobi' } })).data.business;
      await call(r.approve.POST, { token: tk.admin, body: {}, params: { id: b.id } });
      await call(r.services.POST, { token: tk[who], body: { name: 'Cut', category: 'BARBER', durationMin: 30, priceMinor: price } });
    }
    // Budget Cuts is open around the clock today; Luxe Spa has no hours.
    const dow = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Nairobi' })).getDay();
    await call(r.availability.PUT, { method: 'PUT', token: tk.cheap, body: { rules: [{ weekday: dow, start: '00:00', end: '23:59' }] } });
  }, 30_000);
  afterAll(async () => {
    const { closeDb } = await import('../../src/server/db-pool');
    await closeDb();
    if (db) await db.drop();
  }, 30_000);

  const names = async (query: Record<string, string>) => (await call(r.list.GET, { query })).data.items.map((b: any) => b.name);

  test('max price keeps businesses whose cheapest service fits', async () => {
    expect(await names({ maxPrice: '100000' })).toEqual(['Budget Cuts']);
  });
  test('open now keeps businesses working at this moment', async () => {
    expect(await names({ open: '1' })).toEqual(['Budget Cuts']);
  });
  test('sort by lowest price', async () => {
    expect(await names({ sort: 'price' })).toEqual(['Budget Cuts', 'Luxe Spa']);
  });
  test('customers save and remove favourites; others cannot', async () => {
    expect((await call(r.fav.PUT, { method: 'PUT', token: tk.cust, params: { slug: 'luxe-spa' } })).status).toBe(200);
    expect((await call(r.favs.GET, { token: tk.cust })).data.items.map((b: any) => b.name)).toEqual(['Luxe Spa']);
    await call(r.fav.DELETE, { method: 'DELETE', token: tk.cust, params: { slug: 'luxe-spa' } });
    expect((await call(r.favs.GET, { token: tk.cust })).data.items).toEqual([]);
    expect((await call(r.fav.PUT, { method: 'PUT', token: tk.cheap, params: { slug: 'luxe-spa' } })).status).toBe(403);
  });
});
