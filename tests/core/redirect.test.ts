import { describe, expect, test } from 'bun:test';
import { safeNext } from '../../src/core/redirect';

describe('safeNext (open redirect guard)', () => {
  test('keeps paths on this site', () => {
    expect(safeNext('/bookings')).toBe('/bookings');
    expect(safeNext('/b/kinyozi-pro?x=1#y')).toBe('/b/kinyozi-pro?x=1#y');
  });
  test('sends anything that could leave the site home', () => {
    for (const bad of ['//evil.example', '/\\evil.example', 'https://evil.example', 'javascript:alert(1)', 'evil.example', '/\tevil', '/x\\y', '', null, undefined, `/${'a'.repeat(600)}`]) {
      expect(safeNext(bad as string)).toBe('/');
    }
  });
});
