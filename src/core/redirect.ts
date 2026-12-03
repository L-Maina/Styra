/**
 * Where to go after signing in, from an untrusted ?next= value. Only a path on this site is allowed:
 * one leading slash, never "//host" or "/\host" (browsers treat both as another website), no scheme,
 * no control characters. Anything else goes home. Stops sign-in links from bouncing people to a
 * look-alike site (open redirect).
 */
export function safeNext(next: string | null | undefined, fallback = '/'): string {
  if (!next || next.length > 512) return fallback;
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback;
  if (/[\u0000-\u001f\u007f\\]/.test(next)) return fallback;
  return next;
}
