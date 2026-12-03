import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { setCsrfCookie, getCsrfCookie, validateCsrf } from '@/lib/csrf';
import { checkMiddlewareRateLimit } from '@/lib/middleware-rate-limit';
import { checkPayloadSize, validateContentType } from '@/lib/input-sanitizer';

// ---------------------------------------------------------------------------
// Middleware — Rate limiting, Payload validation, Security headers,
//             CSRF protection, CORS
// ---------------------------------------------------------------------------

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/api/')) {
    // ── Rate limiting (FIRST — before any other processing) ──
    // This is the first line of defense against brute-force and abuse.
    const rateLimitResponse = checkMiddlewareRateLimit(request);
    if (rateLimitResponse) {
      return rateLimitResponse as unknown as NextResponse;
    }

    // ── Payload size check ──
    // Reject oversized payloads before they're parsed
    const payloadSizeResponse = checkPayloadSize(request);
    if (payloadSizeResponse) {
      return payloadSizeResponse as unknown as NextResponse;
    }

    // v2 (/api/v2) has its own session and same-origin check (src/server/auth.ts) and receives payment
    // webhooks, so the v1 content-type and CSRF rules below apply to v1 routes only.
    const isV2 = pathname.startsWith('/api/v2/');

    // ── Content-Type validation ──
    // Reject requests with unsupported content types
    const contentTypeResponse = isV2 ? null : validateContentType(request);
    if (contentTypeResponse) {
      return contentTypeResponse as unknown as NextResponse;
    }

    // ── CSRF validation for state-changing API requests ──
    const csrfResult = isV2 ? null : validateCsrf(request);
    if (csrfResult) {
      return csrfResult; // Return 403 if CSRF validation fails
    }
  }

  // Security headers for all responses
  const response = NextResponse.next();
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  response.headers.set('Content-Security-Policy', contentSecurityPolicy(pathname));

  // ── Set CSRF cookie only when needed ──
  // Re-use existing token to avoid breaking multi-tab sessions and to allow
  // CDN caching. Only generate a new token if one doesn't already exist.
  const existingCsrfToken = getCsrfCookie(request);
  if (existingCsrfToken) {
    setCsrfCookie(response, existingCsrfToken);
  } else {
    setCsrfCookie(response);
  }

  // CORS for API routes
  if (pathname.startsWith('/api/')) {
    const origin = request.headers.get('origin') || '';
    // Only allow specific origins
    const allowedOrigins = [
      process.env.NEXT_PUBLIC_APP_URL || 'https://styra-silk.vercel.app',
      // A local page is only trusted while developing, never on the live site.
      process.env.NODE_ENV !== 'production' ? 'http://localhost:3000' : '',
    ].filter(Boolean);

    if (origin && allowedOrigins.includes(origin)) {
      response.headers.set('Access-Control-Allow-Origin', origin);
      response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      response.headers.set('Access-Control-Allow-Credentials', 'true');
      response.headers.set('Vary', 'Origin');
    }
    if (request.method === 'OPTIONS') {
      return new NextResponse(null, { status: 204, headers: Object.fromEntries(response.headers) });
    }
  }

  return response;
}

/**
 * Content Security Policy. v2 pages: scripts, styles and fonts from this site only (Next.js's inline
 * bootstrap needs 'unsafe-inline'; dev also needs 'unsafe-eval' for fast refresh), connections to this
 * site and Supabase, images from any https source (map tiles, photos), no plugins, no <base>, forms
 * post only here, never framed. Legacy v1 pages keep the framing rule only, so nothing there breaks.
 */
function contentSecurityPolicy(pathname: string): string {
  if (pathname.startsWith('/legacy')) return "frame-ancestors 'none'";
  const dev = process.env.NODE_ENV !== 'production';
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' https://*.supabase.co wss://*.supabase.co${dev ? ' ws: http://localhost:*' : ''}`,
    "media-src 'self' blob: https:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
