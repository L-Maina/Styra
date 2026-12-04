# Styra v2 security audit

Date: 3–4 December 2026. Scope: the v2 web app and API (`src/app/(v2)`, `src/app/api/v2`, `src/server`,
`src/core`), the Flutter app (`apps/styra`) and their dependencies. v1 code was only looked at where v2
shares it (middleware, dependencies). Method: reading every API route and the services behind them,
targeted searches for risky patterns, the dependency audit, and tests for each fix.

## Fixed in this audit

| # | Severity | Area | What could happen | Fix | Test |
|---|---|---|---|---|---|
| 1 | High | Money | `STYRA_FAKE_PAYMENTS=1` set by mistake on the live site would let anyone confirm a booking without paying. | Test payments are refused whenever `VERCEL_ENV=production`, whatever the flag says. | `tests/api/security.test.ts` |
| 2 | High | Availability | One account could create unpaid bookings in a loop; each held slot blocks it for everyone, so a script could empty a business's calendar. | At most 3 unpaid holds per customer (`MAX_OPEN_HOLDS`), plus a rate limit on creating bookings. | `security.test.ts` |
| 3 | Medium | Abuse | Messages, new conversations, booking actions, payments, uploads, profile and consent changes had no rate limit (spam, storage abuse). | Per-account limits on every write (e.g. 60 messages per 10 min, 20 bookings per hour, 30 uploads per hour). | covered by existing flows |
| 4 | Medium | Phishing | `?next=//evil.example` after sign-in sent people to another site (open redirect). | `safeNext` accepts only a path on this site. | `tests/core/redirect.test.ts` |
| 5 | Medium | Dependencies | Next.js 16.1.3 had denial-of-service and XSS fixes pending; next-auth (v1) had a critical sign-in flaw; zod could exhaust memory on oversized lists; sharp's image libraries had known flaws. | next 16.4.6, eslint-config-next 16.4.6, next-auth 4.24.15, zod 4.6.7, sharp 0.35.6. Critical advisories: 0. | full test run + build |
| 6 | Low | CSRF | A cookie-signed-in write without an Origin header was accepted. | Requests the browser labels `Sec-Fetch-Site: cross-site` are refused too (SameSite=Lax already blocks most). | `security.test.ts` |
| 7 | Low | Headers | The CSP only blocked framing. | v2 pages: scripts/styles/fonts from this site, connections to this site and Supabase, no plugins, no `<base>`, forms post only here. Legacy pages unchanged. | checked in the browser |
| 8 | Low | CORS | `http://localhost:3000` was trusted on the live site. | Development only. | — |
| 9 | Low | Secrets | The cron secret was compared with `!==` (timing). | Constant-time comparison. | `security.test.ts` |
| 10 | Low | Rate limits | The client IP came from the first `x-forwarded-for` entry. | Prefer Vercel's own `x-vercel-forwarded-for` / `x-real-ip` (Vercel overwrites client values). | — |

## Checked and sound

- **Passwords and sessions.** bcrypt (cost 11); a dummy hash on unknown emails so timing doesn't reveal accounts; random session tokens stored only as SHA-256; `HttpOnly`, `SameSite=Lax`, `Secure` in production; expiry checked on every request; suspended accounts refused; reset links single-use, 30 minutes, same reply whether or not the email exists.
- **SQL.** Every query is parameterised. The three dynamic `update … set` builders take column names from fixed lists in code, never from the request. Sort orders come from a fixed map behind a zod enum.
- **Access control.** Every route requires the right role (admin, business, customer). Bookings, conversations and verification documents are visible only to the people involved (or an admin); anyone else gets "not found", so existence doesn't leak.
- **Money.** Prices come from the server, never the request. M-Pesa callbacks need a per-payment HMAC token (constant-time check), must match the payment's M-Pesa reference, and are processed once. A different amount is parked for an admin, not confirmed. Paystack webhooks are signature-checked. The ledger rules (blueprint section 5) are enforced by the database.
- **Uploads.** File type is sniffed from the bytes (JPEG, PNG, WebP; PDF for documents), never trusted from the name. 5 MB photos, 8 MB documents, no SVG. Verification documents live in a private bucket and are served only through an access check with `nosniff`.
- **XSS.** No user content is rendered as HTML; the two inline scripts are fixed constants.
- **Secrets.** None in the repository (only empty placeholders and fake test keys).
- **Database.** RLS is on for every `styra` table with no policies, so only the server can read or write.
- **Mobile.** The session token lives in the Keychain / Keystore (flutter_secure_storage). Plain HTTP is allowed only for the local network (ATS `NSAllowsLocalNetworking`); release builds point at the https API.
- **Privacy.** Export returns no secrets (no hashes, no tokens) and is rate limited; deletion removes personal details and sessions and keeps anonymised financial records.

## Left open (decisions or work for later)

1. **Remaining dependency advisories (13 high, 0 critical):** mostly the legacy v1 stack (Prisma, Socket.IO / engine.io, the MDX editor, js-cookie) and transitive packages (`ws`, `form-data`, `source-map-js`). Removing v1 at cutover clears most of them; otherwise update in a separate change.
2. **Strict CSP with nonces:** scripts still need `'unsafe-inline'` for Next.js's bootstrap. A nonce-based CSP is a larger change.
3. **Live database:** done 4 Dec. The Supabase project had been paused for inactivity (which also cut the live site off from its data); it was restored and `20261203090000_styra_consents.sql` applied (table, RLS on, append-only trigger checked).
4. **Vercel settings (user, checked by name only on 4 Dec):** `CRON_SECRET` is set and `STYRA_FAKE_PAYMENTS` is unset in Production (good). **Missing: `MPESA_CALLBACK_SECRET`** (v2 rejects every M-Pesa confirmation until it is set to a long random value) and **`MPESA_PASSKEY`** (needed to start M-Pesa payments). `APP_URL` is now optional: v2 falls back to `NEXT_PUBLIC_APP_URL` (src/server/app-url.ts), which also fixed a callback address that would have read `undefined/...`.
5. **Supabase free tier pauses inactive projects.** Upgrade the plan or keep the project active before relying on it for production.
6. **Legal text:** written to match how Styra works and Kenya's Data Protection Act 2019, but it is not legal advice. Have a Kenyan lawyer review it, add the company's legal name and address, and consider registering with the ODPC as a data controller.
7. **Two-factor sign-in and phone verification** (needs an SMS provider).
8. **Account lockout notifications:** email the person after repeated failed sign-ins (needs the email sender to be live).

## After the audit (4 Dec)

- `next build` passes (one type error in the booking sheet fixed; dev-only storage paths excluded from bundle tracing). `src/middleware.ts` is now `src/proxy.ts` (Next.js 16 name, same rules).
- Links we send out and the M-Pesa callback use one configured site address (`appUrl`), never the request's Host header in production, so a forged Host can't poison reset links.
- Alerts checked live on web and iOS: a business message raises the glass badge and pop-up on both; a declined booking raises the Bookings badge and pop-up in the app.
