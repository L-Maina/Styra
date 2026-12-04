/**
 * The site's own address for links we send out (reset emails, M-Pesa callbacks) and for the
 * same-origin check. Configured values win over the request, so a forged Host header can never
 * steer a link elsewhere: APP_URL, then NEXT_PUBLIC_APP_URL, then Vercel's production domain, then
 * (local development only) the request's own origin.
 */
export function appUrl(req?: Request): string {
  const configured =
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '');
  if (configured) return configured.replace(/\/+$/, '');
  return req ? new URL(req.url).origin : 'http://localhost:3000';
}
