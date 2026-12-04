import { describe, expect, test } from 'bun:test';
import { bookingCommissionBps, customerRefundBps, DEFAULT_SETTINGS, verificationDeadline, holdExpiresAt } from '../../src/core/policy';

const policy = DEFAULT_SETTINGS.cancellationPolicy;
const start = new Date('2026-12-01T10:00:00Z');
const hoursBefore = (h: number) => new Date(start.getTime() - h * 3600_000);

describe('customer cancellation tiers', () => {
  test('24 h or more before start: full refund', () => {
    expect(customerRefundBps(policy, start, hoursBefore(24))).toBe(10000);
    expect(customerRefundBps(policy, start, hoursBefore(72))).toBe(10000);
  });
  test('inside 24 h, right up to the start: a fee of half the price, half back', () => {
    expect(customerRefundBps(policy, start, new Date(hoursBefore(24).getTime() + 1))).toBe(5000);
    expect(customerRefundBps(policy, start, hoursBefore(2))).toBe(5000);
    expect(customerRefundBps(policy, start, new Date(start.getTime() - 60_000))).toBe(5000);
  });
  test('at or after the start: nothing', () => {
    expect(customerRefundBps(policy, start, start)).toBe(0);
    expect(customerRefundBps(policy, start, new Date(start.getTime() + 60_000))).toBe(0);
  });
  test('unsorted policies are sorted first', () => {
    const shuffled = [policy[1], policy[0]];
    expect(customerRefundBps(shuffled, start, hoursBefore(30))).toBe(10000);
  });
});

describe('windows', () => {
  test('verification deadline is completed + 24 h', () => {
    expect(verificationDeadline(new Date('2026-12-01T10:00:00Z'), 24).toISOString()).toBe('2026-12-02T10:00:00.000Z');
  });
  test('hold expires after 15 minutes', () => {
    expect(holdExpiresAt(new Date('2026-12-01T10:00:00Z'), 15).toISOString()).toBe('2026-12-01T10:15:00.000Z');
  });
  test('defaults match the blueprint', () => {
    expect(DEFAULT_SETTINGS).toMatchObject({ commissionBps: 1000, verificationWindowHours: 24, holdMinutes: 15, payoutMinMinor: 10000n });
  });
});

describe('fee rate for a new booking', () => {
  const s = { ...DEFAULT_SETTINGS, commissionBps: 1500, directCommissionBps: 500 };
  test("marketplace: the business's own rate, else the default", () => {
    expect(bookingCommissionBps('MARKETPLACE', null, s)).toBe(1500);
    expect(bookingCommissionBps('MARKETPLACE', 1200, s)).toBe(1200);
  });
  test('own link: the own-link rate, never more than the normal rate', () => {
    expect(bookingCommissionBps('OWN_LINK', null, s)).toBe(500);
    expect(bookingCommissionBps('OWN_LINK', 300, s)).toBe(300);
  });
});
