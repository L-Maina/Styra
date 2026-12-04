import { describe, expect, test } from 'bun:test';
import { cameViaOwnLink, ownLinkUrl, rememberOwnLink } from '@/lib/own-link';

const DAY = 86_400_000;
function memory() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}

describe("a business's own booking link", () => {
  test('is the business page with ?via=own', () => {
    expect(ownLinkUrl('https://styra.example/', 'kinyozi-pro')).toBe('https://styra.example/b/kinyozi-pro?via=own');
  });

  test('counts on the page it opens, and for 30 days after in this browser, for that business only', () => {
    const store = memory();
    const t0 = Date.parse('2026-12-04T10:00:00Z');
    expect(cameViaOwnLink('kinyozi-pro', '?via=own', store, t0)).toBe(true);
    rememberOwnLink('kinyozi-pro', '?via=own', store, t0);
    expect(cameViaOwnLink('kinyozi-pro', '', store, t0 + 29 * DAY)).toBe(true); // e.g. after signing in
    expect(cameViaOwnLink('kinyozi-pro', '', store, t0 + 31 * DAY)).toBe(false);
    expect(cameViaOwnLink('other-shop', '', store, t0)).toBe(false);
  });

  test('a normal visit is a Styra booking, and blocked storage never breaks booking', () => {
    const store = memory();
    rememberOwnLink('kinyozi-pro', '?q=fade', store);
    expect(cameViaOwnLink('kinyozi-pro', '', store)).toBe(false);
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(() => rememberOwnLink('kinyozi-pro', '?via=own', blocked)).not.toThrow();
    expect(cameViaOwnLink('kinyozi-pro', '', blocked)).toBe(false);
  });
});
