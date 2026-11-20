import { describe, expect, test } from 'bun:test';
import { passwordIssues, passwordStrength, suggestPassword } from '../../src/core/password';

describe('password rules', () => {
  test('short, common, personal and repeated passwords are refused', () => {
    expect(passwordIssues('short')).toContain('TOO_SHORT');
    expect(passwordIssues('password123')).toContain('COMMON');
    expect(passwordIssues('Password-123')).toContain('COMMON');
    expect(passwordIssues('wanjikukamau1', { email: 'wanjikukamau@x.test' })).toContain('PERSONAL');
    expect(passwordIssues('aaaaaaaaaaaa')).toContain('REPEATED');
    expect(passwordIssues('correct horse 42')).toEqual([]);
  });
  test('strength rises with length and variety', () => {
    expect(passwordStrength('')).toBe(0);
    expect(passwordStrength('password123')).toBe(1);
    expect(passwordStrength('bluebottle')).toBe(2);
    expect(passwordStrength('Bluebottle-Lake-42')).toBe(4);
  });
  test('suggestions pass every rule and come out strong', () => {
    for (let i = 0; i < 50; i++) {
      const p = suggestPassword();
      expect(passwordIssues(p)).toEqual([]);
      expect(passwordStrength(p)).toBe(4);
    }
  });
});
