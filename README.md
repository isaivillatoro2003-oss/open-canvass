# Open Canvass

A mobile-first, offline-tolerant PWA for **field operations in door-to-door canvassing and student-entrepreneurship programs**. Participants sign up with an access code, log work shifts, sell from an assigned book inventory, and leaders reconcile the day; admins see everything, with a full audit log.

## Features
- Access-code registration (roles come from the code; leaders and admins are provisioned by admins)
- Work sessions with start / pause / resume / stop and optional location stamps
- Book catalog and inventory: warehouse stock, assignments to participants, returns
- Sales with separate donations, split payments, idempotency keys and offline queue (never saved twice)
- Daily reports, leader reconciliation and approval, follow-ups
- Leader and admin dashboards, teams, territories, finance view
- Audit log of every sensitive action
- Privacy notice template, consent record, data export and erasure on request
- In-browser demo mode (Postgres in WebAssembly via PGlite) with admin-generated demo codes
- English complete; French and Arabic wired in (RTL supported)

## Stack
Next.js 16, TypeScript, Tailwind CSS v4, Supabase (Postgres, Auth, Row Level Security), PGlite for tests and the demo.

## Security model
- Row Level Security on every table: participants read their own rows, leaders their team's, admins all.
- Every write that touches money, inventory, roles or sessions is a Postgres function that re-checks permissions and runs atomically.
- Sign-up is validated in the database; the role comes from the access code.
- Inventory has a `CHECK` constraint and can never go negative.

## Local setup
1. Create a [Supabase](https://supabase.com) project.
2. `cp .env.example .env.local` and fill in the URL, anon key, service-role key (scripts only) and the DB connection string (session pooler).
3. `npm install`
4. Apply the schema: `npm run db:push` (or paste `supabase/migrations/*.sql` in order into the SQL editor).
5. In Supabase Auth, set the Site URL and redirect URLs; optionally disable "Confirm email".
6. Create the first admin: `npm run create-admin -- you@example.com "Your Name" "a-strong-password"`
7. `npm run dev`
8. Optional fictional data: `npm run seed-demo` (all `demo.*@example.com`).

`npm run build` bundles the migrations for the demo engine and does not need environment variables to compile.

## Deploy to Vercel
Import the repository, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Never add the service-role key to Vercel.

## Adapt it to your country or program
- **Branding**: `src/app/layout.tsx`, `src/app/manifest.ts`, `public/icons/*`, `src/app/icon.png`, `public/offline.html` (all placeholders).
- **Defaults**: organization name, currency, timezone and access-code prefix in `app_settings` (`supabase/migrations/…01_schema.sql`) and `src/lib/app-context.tsx`; most can also be changed in Settings.
- **Catalog**: replace the sample books in `…03_books_catalog.sql` or manage them in Settings → Books.
- **Payment methods**: cash and wallet; adjust in the schema and `src/lib/types.ts`.
- **Languages**: add keys to `src/lib/i18n.ts`.
- **Privacy**: `src/app/privacy/page.tsx` is a template; adapt it to your jurisdiction with legal counsel.
- **Territories and places**: edit `src/lib/demo/seed.ts` and the territory list in Settings.

## Tests
```bash
npm run test:db     # database rules, run on the real migrations inside PGlite (no Docker)
npm run test:demo   # in-browser demo engine
npm run typecheck && npm run lint && npm run build
```

## Contributing
Issues and pull requests are welcome. Keep changes small, add or update tests for database rules, and run the checks above before opening a PR. Never commit secrets or real personal data.

## License
MIT, see [LICENSE](LICENSE).
