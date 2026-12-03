import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { dbReachable, freshDb, type TestDb } from '../db/harness';
import { call } from './client';
import { LEGAL_VERSION } from '../../src/core/legal';

const reachable = await dbReachable();

describe.skipIf(!reachable)('consent and your data (real Postgres)', () => {
  let db: TestDb;
  const r: Record<string, any> = {};
  let token = '';

  beforeAll(async () => {
    db = await freshDb();
    process.env.DATABASE_URL = db.url;
    const load = (p: string) => import(`../../src/app/api/v2/${p}/route`);
    Object.assign(r, {
      register: await load('auth/register'),
      login: await load('auth/login'),
      consents: await load('me/consents'),
      exp: await load('me/export'),
      me: await load('me'),
    });
  }, 30_000);
  afterAll(async () => {
    const { closeDb } = await import('../../src/server/db-pool');
    await closeDb();
    if (db) await db.drop();
  });

  test('an account needs agreement to the Terms and Privacy notice', async () => {
    const res = await call(r.register.POST, { body: { email: 'no@p.test', password: 'correct horse 42', name: 'No' } });
    expect(res.status).toBe(422);
    expect(res.json.error.fields.acceptTerms).toBeDefined();
    const [{ n }] = await db.sql`select count(*)::int as n from styra.users where email = 'no@p.test'`;
    expect(n).toBe(0);
  });

  test('sign-up records the agreement, its version and where it came from; marketing stays off unless chosen', async () => {
    const res = await call(r.register.POST, { body: { email: 'amina@p.test', password: 'correct horse 42', name: 'Amina', acceptTerms: true, source: 'APP' } });
    expect(res.status).toBe(201);
    token = res.data.token;
    const rows = await db.sql`select kind, version, granted, source from styra.consents order by kind`;
    expect(rows).toEqual([
      { kind: 'MARKETING', version: LEGAL_VERSION, granted: false, source: 'APP' },
      { kind: 'PRIVACY', version: LEGAL_VERSION, granted: true, source: 'APP' },
      { kind: 'TERMS', version: LEGAL_VERSION, granted: true, source: 'APP' },
    ]);
    const c = (await call(r.consents.GET, { token })).data.consents;
    expect(c).toMatchObject({ version: LEGAL_VERSION, marketing: false, needsAgreement: false });
  });

  test('news and offers can be turned on and off; each change is a new row and follows into notifications', async () => {
    expect((await call(r.consents.POST, { token, body: { marketing: true } })).data.consents.marketing).toBe(true);
    expect((await call(r.me.GET, { token })).data.account.notifications.promotions).toBe(true);
    expect((await call(r.consents.POST, { token, body: { marketing: false } })).data.consents.marketing).toBe(false);
    expect((await call(r.me.GET, { token })).data.account.notifications.promotions).toBe(false);
    const [{ n }] = await db.sql`select count(*)::int as n from styra.consents where kind = 'MARKETING'`;
    expect(n).toBe(3);
  });

  test('consent records are append-only and required agreements cannot be stored as refused', async () => {
    expect(db.sql`update styra.consents set granted = false where kind = 'TERMS'`).rejects.toThrow();
    expect(db.sql`delete from styra.consents`).rejects.toThrow();
    const [u] = await db.sql`select id from styra.users where email = 'amina@p.test'`;
    expect(db.sql`insert into styra.consents (user_id, kind, version, granted, source) values (${u.id}, 'TERMS', ${LEGAL_VERSION}, false, 'WEB')`).rejects.toThrow();
  });

  test('someone who agreed to an older version is asked again, and agreeing clears it', async () => {
    const [u] = await db.sql`select id from styra.users where email = 'amina@p.test'`;
    // A person from before consent records existed: no rows at all.
    await db.sql`insert into styra.users (email, name) values ('old@p.test', 'Old')`;
    const { registerUser } = await import('../../src/server/auth');
    expect(registerUser).toBeDefined();
    const older = (await call(r.register.POST, { body: { email: 'older@p.test', password: 'correct horse 42', name: 'Older', acceptTerms: true } })).data.token;
    await db.sql`insert into styra.consents (user_id, kind, version, granted, source) select id, 'TERMS', '2020-01-01', true, 'WEB' from styra.users where email = 'older@p.test'`;
    // Latest TERMS row is now the old version, so they must agree again.
    expect((await call(r.consents.GET, { token: older })).data.consents.needsAgreement).toBe(true);
    expect((await call(r.consents.POST, { token: older, body: { agree: true } })).data.consents.needsAgreement).toBe(false);
    expect(u.id).toBeTruthy();
  });

  test('export returns your data and never a secret', async () => {
    const res = await r.exp.GET(new Request('http://localhost:3000/api/v2/me/export', { headers: { authorization: `Bearer ${token}`, origin: 'http://localhost:3000' } }), { params: Promise.resolve({}) });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-disposition')).toContain('attachment; filename="styra-my-data-');
    expect(res.headers.get('cache-control')).toBe('no-store');
    const text = await res.text();
    const { data } = JSON.parse(text);
    expect(data.account.email).toBe('amina@p.test');
    expect(data.consents.length).toBe(5);
    expect(data.signedInDevices.length).toBeGreaterThan(0);
    expect(text).not.toMatch(/password_hash|token_hash|\$2[aby]\$/);
  });

  test('export needs a signed-in person', async () => {
    const res = await r.exp.GET(new Request('http://localhost:3000/api/v2/me/export', { headers: { origin: 'http://localhost:3000' } }), { params: Promise.resolve({}) });
    expect(res.status).toBe(401);
  });

  test('deleting the account keeps the consent record but removes the personal details', async () => {
    const del = await call(r.me.DELETE, { method: 'DELETE', token, body: { confirm: 'DELETE' } });
    expect(del.status).toBe(200);
    const [u] = await db.sql`select email, name, deleted_at from styra.users where id = (select user_id from styra.consents where source = 'APP' limit 1)`;
    expect(u.name).toBe('Deleted account');
    expect(u.deleted_at).not.toBeNull();
    const [{ n }] = await db.sql`select count(*)::int as n from styra.consents where source = 'APP'`;
    expect(n).toBeGreaterThan(0);
  });
});
