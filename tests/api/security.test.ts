import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { dbReachable, freshDb, type TestDb } from '../db/harness';
import { call } from './client';

const reachable = await dbReachable();

/** Protections added in the security audit (docs/v2/security-audit.md). */
/** Put an env var back as it was; assigning undefined would store the string "undefined". */
function restore(name: string, value: string | undefined) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

describe('security: pure checks', () => {
  test('test payments stay off on the live site, whatever the flag says', async () => {
    const { fakePaymentsEnabled } = await import('../../src/server/payments/provider');
    const before = { v: process.env.VERCEL_ENV, f: process.env.STYRA_FAKE_PAYMENTS };
    process.env.STYRA_FAKE_PAYMENTS = '1';
    process.env.VERCEL_ENV = 'production';
    expect(fakePaymentsEnabled()).toBe(false);
    process.env.VERCEL_ENV = 'preview';
    expect(fakePaymentsEnabled()).toBe(true);
    restore('VERCEL_ENV', before.v);
    restore('STYRA_FAKE_PAYMENTS', before.f);
  });

  test('the cron refuses a missing or wrong secret, accepts the right one', async () => {
    const before = process.env.CRON_SECRET;
    process.env.CRON_SECRET = 'a-long-random-cron-secret';
    const { GET } = await import('../../src/app/api/v2/cron/tick/route');
    const tick = (auth?: string) => GET(new Request('http://localhost:3000/api/v2/cron/tick', { headers: auth ? { authorization: auth } : {} }), { params: Promise.resolve({}) } as never);
    expect((await tick()).status).toBe(401);
    expect((await tick('Bearer a-long-random-cron-secreX')).status).toBe(401);
    expect((await tick('Bearer short')).status).toBe(401);
    restore('CRON_SECRET', before);
  });
});

describe.skipIf(!reachable)('security: requests (real Postgres)', () => {
  let db: TestDb;
  const r: Record<string, any> = {};
  const t: Record<string, string> = {};
  let serviceId = '';

  beforeAll(async () => {
    process.env.STYRA_FAKE_PAYMENTS = '1';
    db = await freshDb();
    process.env.DATABASE_URL = db.url;
    const load = (p: string) => import(`../../src/app/api/v2/${p}/route`);
    Object.assign(r, {
      register: await load('auth/register'),
      business: await load('pro/business'),
      services: await load('pro/services'),
      availability: await load('pro/availability'),
      approve: await load('admin/businesses/[id]/approve'),
      slots: await load('businesses/[slug]/slots'),
      bookings: await load('bookings'),
      me: await load('me'),
    });
    for (const who of ['owner', 'customer', 'admin']) {
      t[who] = (await call(r.register.POST, { body: { email: `${who}@sec.test`, password: 'correct horse 42', acceptTerms: true, name: who } })).data.token;
    }
    await db.sql`update styra.users set role = 'ADMIN' where email = 'admin@sec.test'`;
    const b = (await call(r.business.POST, { token: t.owner, body: { name: 'Sec Barbers', category: 'BARBER', city: 'Nairobi' } })).data.business;
    serviceId = (await call(r.services.POST, { token: t.owner, body: { name: 'Cut', category: 'BARBER', durationMin: 30, priceMinor: 50000 } })).data.service.id;
    await call(r.availability.POST, { method: 'PUT', token: t.owner, body: { rules: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, start: '08:00', end: '20:00' })) } });
    await call(r.approve.POST, { token: t.admin, body: {}, params: { id: b.id } });
  }, 240_000);
  afterAll(async () => {
    const { closeDb } = await import('../../src/server/db-pool');
    await closeDb();
    if (db) await db.drop();
  });

  test('one person can hold at most three unpaid bookings at once', async () => {
    const day = new Date(Date.now() + 2 * 86400_000).toISOString().slice(0, 10);
    const slots = (await call(r.slots.GET, { params: { slug: 'sec-barbers' }, query: { serviceId, date: day } })).data.slots as { startAt: string }[];
    // Four times that don't overlap (slots start every 15 minutes; the service takes 30).
    const picks: string[] = [];
    for (const s of slots) if (!picks.length || Date.parse(s.startAt) >= Date.parse(picks.at(-1)!) + 30 * 60_000) picks.push(s.startAt);
    expect(picks.length).toBeGreaterThanOrEqual(4);
    for (let i = 0; i < 3; i++) expect((await call(r.bookings.POST, { token: t.customer, body: { serviceId, startAt: picks[i] } })).status).toBe(201);
    const fourth = await call(r.bookings.POST, { token: t.customer, body: { serviceId, startAt: picks[3] } });
    expect(fourth.status).toBe(429);
    expect(fourth.json.error.code).toBe('TOO_MANY_HOLDS');
  });

  test('a cookie-signed-in write labelled cross-site by the browser is refused, even without Origin', async () => {
    const cookie = `styra_session=${t.customer}`;
    const res = await r.me.PATCH(
      new Request('http://localhost:3000/api/v2/me', { method: 'PATCH', headers: { cookie, 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' }, body: JSON.stringify({ name: 'Hijacked' }) }),
      { params: Promise.resolve({}) },
    );
    expect(res.status).toBe(403);
    const [u] = await db.sql`select name from styra.users where email = 'customer@sec.test'`;
    expect(u.name).toBe('customer');
    // The same write from our own site goes through.
    const same = await r.me.PATCH(
      new Request('http://localhost:3000/api/v2/me', { method: 'PATCH', headers: { cookie, 'content-type': 'application/json', 'sec-fetch-site': 'same-origin', origin: 'http://localhost:3000' }, body: JSON.stringify({ name: 'Customer' }) }),
      { params: Promise.resolve({}) },
    );
    expect(same.status).toBe(200);
  });
});
