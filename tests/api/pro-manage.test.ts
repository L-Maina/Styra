import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { dbReachable, freshDb, type TestDb } from '../db/harness';
import { call } from './client';

const reachable = await dbReachable();

describe.skipIf(!reachable)('provider management (real Postgres)', () => {
  let db: TestDb;
  const r: Record<string, any> = {};
  const tk: Record<string, string> = {};
  let service: any;
  let staff: any;

  beforeAll(async () => {
    db = await freshDb();
    process.env.DATABASE_URL = db.url;
    const load = (p: string) => import(`../../src/app/api/v2/${p}/route`);
    Object.assign(r, {
      register: await load('auth/register'),
      business: await load('pro/business'),
      services: await load('pro/services'),
      serviceOne: await load('pro/services/[id]'),
      staff: await load('pro/staff'),
      staffOne: await load('pro/staff/[id]'),
      availability: await load('pro/availability'),
      timeOff: await load('pro/time-off'),
      timeOffOne: await load('pro/time-off/[id]'),
      approve: await load('admin/businesses/[id]/approve'),
      page: await load('businesses/[slug]'),
      slots: await load('businesses/[slug]/slots'),
    });
    for (const who of ['owner', 'other', 'admin']) tk[who] = (await call(r.register.POST, { body: { email: `${who}@pm.test`, password: 'correct horse 42', acceptTerms: true, name: who } })).data.token;
    await db.sql`update styra.users set role = 'ADMIN' where email = 'admin@pm.test'`;
    const biz = (await call(r.business.POST, { token: tk.owner, body: { name: 'Crown Cuts', category: 'BARBER', city: 'Nairobi' } })).data.business;
    await call(r.approve.POST, { token: tk.admin, body: {}, params: { id: biz.id } });
    service = (await call(r.services.POST, { token: tk.owner, body: { name: 'Cut', category: 'BARBER', durationMin: 30, priceMinor: 60000 } })).data.service;
  }, 30_000);
  afterAll(async () => {
    const { closeDb } = await import('../../src/server/db-pool');
    await closeDb();
    if (db) await db.drop();
  }, 30_000);

  test('edit the business profile and pin its location', async () => {
    const res = await call(r.business.PATCH, { method: 'PATCH', token: tk.owner, body: { description: 'Sharp cuts in Kilimani.', address: 'Argwings Kodhek Rd', lat: -1.2921, lng: 36.7836, phone: '0712345678' } });
    expect(res.status).toBe(200);
    expect(res.data.business).toMatchObject({ description: 'Sharp cuts in Kilimani.', address: 'Argwings Kodhek Rd', lat: -1.2921, lng: 36.7836 });
    const page = (await call(r.page.GET, { params: { slug: 'crown-cuts' } })).data.business;
    expect(page.location).toEqual({ lat: -1.2921, lng: 36.7836 });
    expect((await call(r.business.PATCH, { method: 'PATCH', token: tk.owner, body: { lat: 200 } })).status).toBe(422);
  });

  test('edit a service, pause it, and bring it back', async () => {
    const edited = await call(r.serviceOne.PATCH, { method: 'PATCH', token: tk.owner, body: { name: 'Classic cut', priceMinor: 70000, durationMin: 45 }, params: { id: service.id } });
    expect(edited.data.service).toMatchObject({ name: 'Classic cut', priceMinor: 70000, durationMin: 45, active: true });
    await call(r.serviceOne.PATCH, { method: 'PATCH', token: tk.owner, body: { active: false }, params: { id: service.id } });
    expect((await call(r.page.GET, { params: { slug: 'crown-cuts' } })).data.business.services).toHaveLength(0);
    await call(r.serviceOne.PATCH, { method: 'PATCH', token: tk.owner, body: { active: true }, params: { id: service.id } });
    expect((await call(r.page.GET, { params: { slug: 'crown-cuts' } })).data.business.services).toHaveLength(1);
    expect((await call(r.serviceOne.PATCH, { method: 'PATCH', token: tk.other, body: { name: 'x' }, params: { id: service.id } })).status).toBe(403);
  });

  test('add a team member with their own hours; both appear on the business page', async () => {
    const res = await call(r.staff.POST, { token: tk.owner, body: { name: 'Mwangi' } });
    expect(res.status).toBe(201);
    staff = res.data.staff;
    await call(r.availability.PUT, { method: 'PUT', token: tk.owner, body: { staffId: staff.id, rules: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, start: '10:00', end: '18:00' })) } });
    const list = (await call(r.staff.GET, { token: tk.owner })).data.items;
    expect(list.map((s: any) => s.name)).toEqual(['Main chair', 'Mwangi']);
    expect(list.find((s: any) => s.name === 'Mwangi').rules).toHaveLength(7);
    const page = (await call(r.page.GET, { params: { slug: 'crown-cuts' } })).data.business;
    expect(page.staff.map((s: any) => s.name)).toEqual(['Main chair', 'Mwangi']);
  });

  test("a new team member starts with the first team member's hours", async () => {
    await call(r.availability.PUT, { method: 'PUT', token: tk.owner, body: { rules: [1, 2, 3].map((weekday) => ({ weekday, start: '09:00', end: '17:00' })) } });
    const res = await call(r.staff.POST, { token: tk.owner, body: { name: 'Achieng' } });
    expect(res.data.staff.rules).toEqual([1, 2, 3].map((weekday) => ({ weekday, start: '09:00', end: '17:00' })));
    await call(r.staffOne.PATCH, { method: 'PATCH', token: tk.owner, body: { active: false }, params: { id: res.data.staff.id } });
  });

  test('rename and deactivate a team member', async () => {
    await call(r.staffOne.PATCH, { method: 'PATCH', token: tk.owner, body: { name: 'Mwangi K.' }, params: { id: staff.id } });
    await call(r.staffOne.PATCH, { method: 'PATCH', token: tk.owner, body: { active: false }, params: { id: staff.id } });
    const page = (await call(r.page.GET, { params: { slug: 'crown-cuts' } })).data.business;
    expect(page.staff.map((s: any) => s.name)).toEqual(['Main chair']);
  });

  test('time off removes slots for that staff member and day', async () => {
    await call(r.staffOne.PATCH, { method: 'PATCH', token: tk.owner, body: { active: true }, params: { id: staff.id } });
    const date = new Date(Date.now() + 3 * 86400_000).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' });
    const before = (await call(r.slots.GET, { params: { slug: 'crown-cuts' }, query: { serviceId: service.id, date, staffId: staff.id } })).data.slots.length;
    expect(before).toBeGreaterThan(0);
    const off = await call(r.timeOff.POST, { token: tk.owner, body: { staffId: staff.id, startAt: `${date}T00:00:00+03:00`, endAt: `${date}T23:59:00+03:00`, reason: 'Family event' } });
    expect(off.status).toBe(201);
    const after = (await call(r.slots.GET, { params: { slug: 'crown-cuts' }, query: { serviceId: service.id, date, staffId: staff.id } })).data.slots.length;
    expect(after).toBe(0);
    expect((await call(r.timeOff.GET, { token: tk.owner })).data.items).toHaveLength(1);
    await call(r.timeOffOne.DELETE, { method: 'DELETE', token: tk.owner, params: { id: off.data.timeOff.id } });
    expect((await call(r.slots.GET, { params: { slug: 'crown-cuts' }, query: { serviceId: service.id, date, staffId: staff.id } })).data.slots.length).toBe(before);
  });

  test('time off must end after it starts', async () => {
    expect((await call(r.timeOff.POST, { token: tk.owner, body: { startAt: '2027-01-02T10:00:00+03:00', endAt: '2027-01-02T09:00:00+03:00' } })).status).toBe(422);
  });
});
