/**
 * The version of the Terms, Privacy notice and Cookie policy now in force. Change it whenever their
 * meaning changes: everyone who agreed to an older version is asked again before they carry on.
 * The text itself lives in copy/en.json under "legal" (shared by the web and the app).
 */
export const LEGAL_VERSION = '2026-12-03';

/** Cookie categories on the web. Essential can't be switched off; the rest are off until chosen. */
export const COOKIE_CATEGORIES = ['essential', 'preferences', 'analytics'] as const;
export type CookieCategory = (typeof COOKIE_CATEGORIES)[number];
export type CookieChoice = { v: string; preferences: boolean; analytics: boolean };
/** Name of the cookie that remembers the choice (itself essential: it records the answer). */
export const COOKIE_CONSENT_NAME = 'styra_cookies';

export function parseCookieChoice(raw: string | undefined | null): CookieChoice | null {
  if (!raw) return null;
  try {
    const c = JSON.parse(decodeURIComponent(raw)) as Partial<CookieChoice>;
    if (c.v !== LEGAL_VERSION) return null; // a new policy asks again
    return { v: c.v, preferences: c.preferences === true, analytics: c.analytics === true };
  } catch {
    return null;
  }
}
