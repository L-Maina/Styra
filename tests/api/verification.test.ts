import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dbReachable, freshDb, type TestDb } from '../db/harness';
import { call } from './client';

const reachable = await dbReachable();
// A tiny real JPEG header is enough: the server checks the bytes, not the declared type.
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9]);

async function upload(handler: any, token: string, kind: string, bytes: Uint8Array) {
  const form = new FormData();
  form.set('kind', kind);
  form.set('file', new File([bytes], 'doc.jpg', { type: 'image/jpeg' }));
  const res = await handler(new Request('http://localhost:3000/api/v2/pro/verification', { method: 'POST', headers: { authorization: `Bearer ${token}`, origin: 'http://localhost:3000' }, body: form }), { params: Promise.resolve({}) });
  return { status: res.status, json: (await res.json()) as any };
}

describe.skipIf(!reachable)('business verification (real Postgres)', () => {
  let db: TestDb;
  const r: Record<string, any> = {};
  const tk: Record<string, string> = {};
  let bizId = '';

  beforeAll(async () => {
    db = await freshDb();
    process.env.DATABASE_URL = db.url;
    process.env.STYRA_DEV_PRIVATE_DIR = mkdtempSync(join(tmpdir(), 'styra-docs-'));
    const load = (p: string) => import(`../../src/app/api/v2/${p}/route`);
    Object.assign(r, {
      register: await load('auth/register'),
      business: await load('pro/business'),
      verification: await load('pro/verification'),
      submit: await load('pro/verification/submit'),
      doc: await load('documents/[id]'),
      list: await load('admin/verifications'),
      decide: await load('admin/businesses/[id]/verify'),
      payouts: await load('pro/payouts'),
    });
    for (const who of ['owner', 'stranger', 'admin']) tk[who] = (await call(r.register.POST, { body: { email: `${who}@v.test`, password: 'correct horse 42', acceptTerms: true, name: who } })).data.token;
    await db.sql`update styra.users set role = 'ADMIN' where email = 'admin@v.test'`;
    bizId = (await call(r.business.POST, { token: tk.owner, body: { name: 'Glow Studio', category: 'NAILS', city: 'Nairobi' } })).data.business.id;
  }, 30_000);
  afterAll(async () => {
    const { closeDb } = await import('../../src/server/db-pool');
    await closeDb();
    if (db) await db.drop();
  }, 30_000);

  test('cannot send for review until both sides of the ID and the location are in', async () => {
    expect((await call(r.submit.POST, { token: tk.owner, body: {} })).status).toBe(422);
    await upload(r.verification.POST, tk.owner, 'ID_FRONT', JPEG);
    await upload(r.verification.POST, tk.owner, 'ID_BACK', JPEG);
    const v = (await call(r.verification.GET, { token: tk.owner })).data.verification;
    expect(v.checklist).toMatchObject({ idFront: true, idBack: true, location: false });
    expect(v.canSubmit).toBe(false);
    await call(r.business.PATCH, { method: 'PATCH', token: tk.owner, body: { lat: -1.29, lng: 36.82 } });
    expect((await call(r.verification.GET, { token: tk.owner })).data.verification.canSubmit).toBe(true);
  });

  test('a file that is not a photo or PDF is refused', async () => {
    const res = await upload(r.verification.POST, tk.owner, 'PERMIT', new TextEncoder().encode('not an image at all'));
    expect(res.status).toBe(415);
    expect(res.json.error.code).toBe('DOCUMENT_TYPE');
  });

  test('payouts stay locked while unverified', async () => {
    const res = await call(r.payouts.POST, { token: tk.owner, body: { amountMinor: 10000, method: 'MPESA', destination: '0712345678' } });
    expect(res.status).toBe(403);
    expect(res.json.error.code).toBe('VERIFICATION_REQUIRED');
  });

  test('documents open for the owner and admins only', async () => {
    const id = (await call(r.verification.GET, { token: tk.owner })).data.verification.documents[0].id;
    const asOwner = await r.doc.GET(new Request('http://x', { headers: { authorization: `Bearer ${tk.owner}` } }), { params: Promise.resolve({ id }) });
    expect(asOwner.status).toBe(200);
    expect(asOwner.headers.get('cache-control')).toContain('no-store');
    const asAdmin = await r.doc.GET(new Request('http://x', { headers: { authorization: `Bearer ${tk.admin}` } }), { params: Promise.resolve({ id }) });
    expect(asAdmin.status).toBe(200);
    const asStranger = await r.doc.GET(new Request('http://x', { headers: { authorization: `Bearer ${tk.stranger}` } }), { params: Promise.resolve({ id }) });
    expect([403, 404]).toContain(asStranger.status);
  });

  test('rejected with a reason, fixed, then approved: verified and live', async () => {
    expect((await call(r.submit.POST, { token: tk.owner, body: {} })).data.verification.status).toBe('SUBMITTED');
    expect((await call(r.list.GET, { token: tk.admin })).data.items.map((b: any) => b.id)).toContain(bizId);
    expect((await call(r.decide.POST, { token: tk.admin, body: { decision: 'REJECT' }, params: { id: bizId } })).status).toBe(422);
    await call(r.decide.POST, { token: tk.admin, body: { decision: 'REJECT', note: 'The ID photo is blurry.' }, params: { id: bizId } });
    const back = (await call(r.verification.GET, { token: tk.owner })).data.verification;
    expect(back).toMatchObject({ status: 'REJECTED', note: 'The ID photo is blurry.' });
    await upload(r.verification.POST, tk.owner, 'ID_FRONT', JPEG);
    await call(r.submit.POST, { token: tk.owner, body: {} });
    await call(r.decide.POST, { token: tk.admin, body: { decision: 'APPROVE' }, params: { id: bizId } });
    const [b] = await db.sql`select status, verification_status, verified_at from styra.businesses where id = ${bizId}`;
    expect(b).toMatchObject({ status: 'ACTIVE', verification_status: 'VERIFIED' });
    expect(b.verified_at).not.toBeNull();
    const [n] = await db.sql`select title from styra.notifications where kind = 'VERIFIED'`;
    expect(n.title).toBe('Your business is verified');
  });

  test('only admins decide', async () => {
    expect((await call(r.decide.POST, { token: tk.owner, body: { decision: 'APPROVE' }, params: { id: bizId } })).status).toBe(403);
  });
});
