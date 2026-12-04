# Legacy

Files from Styra v1 and from the original project template. They are kept so nothing is lost. The v2 app
does not use them.

- `v1/sql/`: v1 Supabase SQL (schema, RLS, extra tables). **Do not run these files.** v2 migrations are in `supabase/migrations`.
- `v1/db/`: v1's local SQLite development database.
- `scaffold/`: the original template's build scripts, Caddyfile, a WebSocket example and an empty mini-services folder.

v1 application code still lives in `src/` and `prisma/`, because the live site runs on it. It will be
removed after cutover ([docs/v2/cutover.md](../docs/v2/cutover.md)).
