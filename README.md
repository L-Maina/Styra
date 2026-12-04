<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/logo/styra-horizontal-dark.svg">
    <img src="public/brand/logo/styra-horizontal-light.svg" alt="Styra" height="64">
  </picture>
</p>

<p align="center"><strong>Your Style, On Demand.</strong></p>

<p align="center">
  Book barbers, salons, spas and groomers in Kenya. Pay with M-Pesa.<br>
  The business is paid only after the customer confirms the service.
</p>

---

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/v2/screens/home-1440-dark.png">
    <img src="docs/v2/screens/home-1440-light.png" alt="Styra home" width="820">
  </picture>
</p>

## The product

Styra is a grooming marketplace. Customers find a business nearby, pick a service and a time, and pay.

- **Payment is held, not handed over.** The customer's money is held until they confirm the service, or for 24 hours. Then the business is paid. If something goes wrong, the customer reports it and an admin decides.
- **Built for Kenya.** M-Pesa is the main way to pay; Paystack covers cards.
- **One booking loop:** find, book (the slot is held for 15 minutes), pay, attend, confirm, get paid.
- **For businesses:** a profile, services, staff, weekly hours, time off, bookings, messages and payouts.
- **Trust:** verified businesses, ranking that rewards a long record of good reviews over one perfect score, a "New" label for newcomers, and reviews only from people who booked.

It runs on the web and as a native iOS and Android app. Both use the same API.

| | | |
|---|---|---|
| ![Explore](docs/v2/screens/explore-390-dark.png) | ![Business](docs/v2/screens/business-390-dark.png) | ![Bookings](docs/v2/screens/bookings-390-dark.png) |

## How the money is kept safe

Money handling is enforced by the database, not left to application code:

- Amounts are whole numbers of cents. There are no floating-point prices.
- Every payment is a balanced entry in an append-only ledger, and each payment can be posted only once.
- A balance can never go negative, and a staff member can never be double-booked.
- Prices are frozen once money is held.
- Only one module changes a booking together with its money, inside one database transaction.

The rules are in [docs/v2/blueprint.md, section 5](docs/v2/blueprint.md#5-money-rules), with the tests that prove them.

## Status

- **Preview:** live for testers. v1 still serves the public site until cutover.
- **Tests:** 444 automated tests (pure logic, real-Postgres database tests and API tests).
- **Security:** audited in December 2026; see [the report](docs/v2/security-audit.md).
- **Legal:** terms, privacy and cookie consent are built in, under Kenya's Data Protection Act 2019. Users can export or delete their data.

## Architecture

```
src/core          pure TypeScript: money, ledger postings, booking state machine, policies, slots
src/server        database access, services, the booking engine, payment providers, auth, outbox
src/contracts     zod schemas: the /api/v2 contract shared by web and mobile
src/app           Next.js 16 pages (server components first) and /api/v2 handlers
supabase/         Postgres migrations (schema "styra")
apps/styra        Flutter app for iOS and Android, on the same /api/v2
tests/            core, database and API tests (Bun)
```

**Stack:**

- Web: Next.js 16, React 19, Tailwind CSS 4 and Framer Motion.
- Data: Postgres on Supabase, plain SQL with no ORM.
- Payments: M-Pesa Daraja and Paystack.
- Mobile: Flutter.
- Hosting: Vercel.

## Repository layout

| Path | What it holds |
|---|---|
| `src/` | Web app, API and server code |
| `apps/styra/` | iOS and Android app (Flutter) |
| `supabase/migrations/` | Database schema, applied in order |
| `tests/` | Automated tests |
| `docs/` | All documentation; start at [docs/README.md](docs/README.md) |
| `copy/en.json` | Every word the user sees, in one file |
| `public/brand/` | Logos and brand assets |
| `scripts/` | Seed data and tooling |
| `legacy/`, `prisma/` | The v1 app, kept until cutover |

## Running it locally

You need [Bun](https://bun.sh) and Postgres 16 or later.

```bash
bun install
cp .env.example .env.local      # then fill in DATABASE_URL
bun run dev                     # http://localhost:3000
```

```bash
bun test tests/core             # pure logic, no database
STYRA_TEST_DATABASE_URL=postgres://localhost:5432/postgres bun run test   # everything
```

To run the mobile app, see [apps/styra/README.md](apps/styra/README.md).

## Documentation

| Document | What it covers |
|---|---|
| [Blueprint](docs/v2/blueprint.md) | Architecture, data model, money rules, decision log |
| [Design language](docs/v2/design-language.md) | Liquid Glass design system, voice and wording |
| [Product spec](docs/v2/experience-spec.md) | The full product experience |
| [API](docs/v2/api.md) | `/api/v2` reference |
| [Security audit](docs/v2/security-audit.md) | Findings, fixes and open items |
| [Cutover plan](docs/v2/cutover.md) | How v2 replaces v1 |

---

<p align="center"><sub>© 2026 Styra. All rights reserved.</sub></p>
