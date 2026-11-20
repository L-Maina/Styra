# Styra v2: route and feature inventory

The single checklist for "done". Each row records three things: whether it **exists**, whether it is
**designed** (passes the experience spec and the polish list), and whether it is **tested**. Sources:
`experience-spec.md` (the user's full product spec), the user's polish list (motion and craft rules, below),
`blueprint.md` and `design-language.md`. Update the row in the same PR that changes it.

Legend: ✅ done · 🟡 partial · ⬜ not started. "Designed" means it matches the final standard, not just that a screen exists.

## Phase order (from the user)
1. Brand and design system: tokens, themes and theme switcher, glass with edge refraction, motion
   standards, the feedback system.
2. Customer experience: home, discovery, search, map, business page, booking.
3. Authentication and accounts: sign-in, sign-up, passwords, OTP, profile, settings.
4. Communication: messaging, notifications, support.
5. Provider ecosystem: onboarding, profile, portfolio, services, staff, availability, dashboard.
6. Commerce: checkout, payments, refunds, receipts, payouts, commissions, packages.
7. Administration: dashboard, users, approvals, moderation, reports, settings, roles, audit log.
8. QA: responsive, accessibility, security, performance, animation and regression.

## Routes

| Route | Purpose | Exists | Designed | Tested |
|---|---|---|---|---|
| `/` | Home: hero, search, categories, featured, collections | ✅ | 🟡 needs collections, live search | 🟡 |
| `/explore` | Search results, filters, sort | ✅ | 🟡 needs live suggestions, filter sheet, chips, sort | 🟡 |
| `/near` | Map and list, category pins | ✅ | 🟡 needs list↔map sync on hover, filters | ✅ |
| `/b/[slug]` | Business page: cover, logo, gallery, services, staff, reviews, book | ✅ | 🟡 needs staff pick, reviews list, favourite, verified mark | ✅ |
| booking sheet | Service → staff → date → time → pay | ✅ | 🟡 steps must slide in their direction; refraction | ✅ |
| `/bookings` | Upcoming, past, pending | ✅ | 🟡 | ✅ |
| `/bookings/[code]` | Detail, timeline, actions, receipt, rebook | ✅ | 🟡 needs timeline, receipt, rebook, reschedule | ✅ |
| `/signin` | Email sign-in, remember me, forgot password | ✅ | 🟡 new card; forgot password ⬜ | 🟡 |
| `/signup` | Customer or professional sign-up, terms, verification | ✅ | 🟡 new card; account type, country code, terms, verify ⬜ | 🟡 |
| `/forgot` | Ask for a reset link (neutral reply) | ⬜ | ⬜ | ⬜ |
| `/reset/[token]` | New password; expired/invalid states | ⬜ | ⬜ | ⬜ |
| `/verify` | Email or phone code, OTP autofill and auto-submit | ⬜ | ⬜ | ⬜ |
| `/welcome` | Guided onboarding after sign-up | ⬜ | ⬜ | ⬜ |
| `/profile` | Account hub | ✅ | ⬜ | ⬜ |
| `/settings` | Sections: personal, security (password, sessions), notifications, privacy, appearance (theme), delete account | ⬜ | ⬜ | ⬜ |
| `/saved` | Favourite professionals and saved services | ⬜ | ⬜ | ⬜ |
| `/notifications` | Activity centre, read all, deep links, preferences | ⬜ | ⬜ | ⬜ |
| `/messages` | Conversation list, search, unread, archive | ✅ | 🟡 needs search, archive, avatars, presence | ✅ |
| `/messages/[id]` | Thread: bubbles, ticks, typing, images, booking card, retry, report/block | ✅ | 🟡 polling; ticks, typing, images, retry, report ⬜ | ✅ |
| `/help` | Help centre, FAQs, contact support, safety | ⬜ | ⬜ | ⬜ |
| `/terms`, `/privacy`, `/guidelines`, `/about` | Legal and about, in the v2 shell | 🟡 v1 pages | ⬜ | ⬜ |
| `/pro` | Dashboard: today, requests, revenue, stats, reviews | ✅ | 🟡 | 🟡 |
| `/pro/setup` | Onboarding: business, category, location pin, radius, home visits, hours, documents | 🟡 one form | ⬜ | 🟡 |
| `/pro/profile` | Edit business profile and map pin | ⬜ | ⬜ | 🟡 API test written |
| `/pro/services` | Add, edit, pause, remove, reorder, photos, add-ons | 🟡 add only | ⬜ | 🟡 |
| `/pro/team` | Staff with their own hours | ⬜ | ⬜ | 🟡 API test written |
| `/pro/hours` | Weekly hours, breaks, time off, closed days | 🟡 weekly only | ⬜ | 🟡 |
| `/pro/photos` | Portfolio: upload with progress, reorder, captions, preview | ✅ | 🟡 reorder, captions, progress ⬜ | ✅ |
| `/pro/calendar` | Appointment calendar | ⬜ | ⬜ | ⬜ |
| `/pro/earnings` | Balance, payouts, history | ✅ | 🟡 | ✅ |
| `/pro/reviews` | Reviews and replies | ⬜ | ⬜ | ⬜ |
| `/pro/verification` | KYC documents and status | ⬜ | ⬜ | ⬜ |
| `/admin` | Overview with key numbers | 🟡 queues page | ⬜ | ✅ |
| `/admin/users` | Customers and providers, suspend, roles | ⬜ | ⬜ | ⬜ |
| `/admin/businesses` | Approvals, verification | 🟡 | ⬜ | ✅ |
| `/admin/bookings` | Search and inspect bookings | ⬜ | ⬜ | ⬜ |
| `/admin/payments` | Payments, refunds queue, payouts queue, ledger check | 🟡 | ⬜ | ✅ |
| `/admin/disputes` | Disputes with resolution | 🟡 | ⬜ | ✅ |
| `/admin/reviews` | Moderation | ⬜ | ⬜ | ⬜ |
| `/admin/reports` | Analytics: bookings, revenue, commission, top businesses | ⬜ | ⬜ | ⬜ |
| `/admin/settings` | Commission, hold and verification windows, cancellation tiers | ⬜ | ⬜ | ⬜ |
| `/admin/roles` | Roles and permissions (admin, finance, support, moderator) | ⬜ | ⬜ | ⬜ |
| `/admin/audit` | Audit log | ⬜ | ⬜ | ⬜ |
| `/admin/promotions` | Promotions, featured listings, packages | ⬜ | ⬜ | ⬜ |
| 404, error, offline | Motto 404, error boundary, offline banner | 🟡 404 | ⬜ | ⬜ |

## System and design

| Item | Status |
|---|---|
| Theme switcher: glass switch, night grows from the finger (view transition), no transition flicker, in top bar and settings | ⬜ |
| Livelier palette: graphite, ivory and violet with a warm amber glow; iridescent stages | 🟡 |
| Liquid glass edge refraction (lens on the rim, Chromium), specular top highlight, white hairline | ⬜ |
| Rubber band past scroll and drag ends | ⬜ |
| Feedback system: one set of components for loading → success/failure on every action (spec section "animated feedback") | 🟡 FeedbackButton only |
| Toasts for success, warning, error and info, with icons and text | 🟡 |
| Popovers and menus grow from the trigger at 0.95; exits 20 % shorter | ⬜ |
| Stepper slides in its direction | ⬜ |
| Favourite heart animation | ⬜ |
| Offline banner and retry | ⬜ |
| Broken-image fallback (cover art) | 🟡 |
| Curly quotes, line-clamp, small caps, hyphens, clamp() headlines | 🟡 |
| Sound effects (optional, off by default) | ⬜ |
| Swahili catalogue scaffold | ⬜ |
| Higgsfield imagery (needs the user's yes) | ⬜ |
| Figma frames; apple-design review per screen; gate screenshots; performance budget | ⬜ |

## Platform

| Item | Status |
|---|---|
| Password rules (length, common, personal, repeated) on server and screen | ✅ |
| Remember me (session cookie vs 30 days) | ✅ |
| Password reset tokens (hashed, 30 min, single use), neutral replies | ⬜ |
| Change password (current password required), sign out other devices | ⬜ |
| Rate limits on sign-in, sign-up, reset and messages | ⬜ |
| Email/SMS sender behind keys; OTP verification | ⬜ |
| Outbox → notifications table; cron every 5 minutes (pg_cron) | ⬜ |
| Realtime chat (SSE), typing, read receipts, image attachments | ⬜ |
| Favourites | ⬜ |
| Staff, time off, service edit, business edit APIs | 🟡 tests written |
| Admin roles and permissions, audit log, platform settings | ⬜ |
| Reports queries | ⬜ |
| Promo codes and provider packages | ⬜ |
| M-Pesa B2C payouts (keys needed) | ⬜ |

## Mobile (M5)
Flutter app rebuilt on `/api/v2` with the same screens, words and motion; store listing with the motto. ⬜

## The polish list (the user's motion and craft rules, kept in force)
Dropdowns 150–250 ms · rows stagger 30 ms · press 0.97 · moving knobs stretch 12 % · details stagger as they
settle · arcs for object movement · a pulse to confirm status · ease-in-out for on-screen movement ·
popovers from 0.95, in from and out to the trigger · no spring bounce for everyday UI · exits ~20 % shorter
· new state enters as the old leaves · mask reveals · crossfade icons with scale and blur · rubber band past
drag ends · shared layout IDs · concentric radii (inner = outer − padding) · alpha borders · OKLCH gradients
· icon stroke matches text weight · masked carousel edges · lighter surfaces for depth in dark mode · dvh ·
inputs ≥ 16 px · no tap highlight · curly quotes · middle-truncate file names · hyphens in narrow columns ·
line-clamp titles · small caps for acronyms · clamp() headlines · reserve bold width · underline offset ·
theme switch without transitions firing · only the first tooltip waits · springs keep flick velocity ·
password: outline is the meter, monospace morph, suggest, no common passwords, no confirm field, privacy
glass, a face that looks away · OTP autofill and auto-submit · login card with concentric corners, shadows
in the stage colours, logo and motion, fly-in on success.
