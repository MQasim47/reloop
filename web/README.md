# ReLoop — web

ReLoop makes recyclable-waste collection in Pakistan digital, trusted and rewarding.
This is the web product: a public site plus four apps (household, collector, recycler, admin),
piloting in Nawabshah.

It has two data modes:

- **demo** (default): realistic data in the browser. **No backend and no environment variables.**
- **live**: a real backend on Supabase. See [Live mode](#live-mode-supabase).

## Run it

Requires Node 20+.

```bash
cd web
npm install
npm run dev            # http://localhost:3000
```

Open the site, click **Try the live demo**, and pick a role. Or sign in with any Pakistani mobile
number and the code **1234**.

The floating role switcher (bottom corner) moves between accounts. **Reset demo data** in the
same menu restores the seed. Each browser tab can be signed in as a different role and shares
the same data, so you can play the whole loop across four tabs.

## Live mode (Supabase)

### 1. Keys

Copy `.env.example` to `.env.local` and fill in the values from the Supabase dashboard:

| Variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → Data API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Project Settings → API Keys → Publishable key (`sb_publishable_…`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Project Settings → API Keys → Secret key (`sb_secret_…`) |

The variable names are the older ones; the values are the new-format keys. The secret key bypasses
all access rules, so never commit it, share it or give it a `NEXT_PUBLIC_` name. `.env.local` is
gitignored.

### 2. Database

In the dashboard's **SQL Editor**, run each file from `supabase/migrations/` once, in this order:

1. `20261228000001_schema.sql`
2. `20261228000002_rls.sql`
3. `20261228000003_apply.sql`
4. `20261228000004_storage_realtime.sql`

Or with the Supabase CLI: `npx supabase login`, `npx supabase link --project-ref <ref>`, then
`npx supabase db push`. Use one method, not both.

### 3. Email codes

Sign-in emails a 6-digit code. In the dashboard under **Authentication**:

1. **Sign In / Providers → Email**: keep it enabled and set **Email OTP length** to **6**.
2. **Email templates**: edit both **Confirm signup** (sent to new users) and **Magic link** (sent to
   returning users) so they contain the code, for example:

   ```html
   <h2>Your ReLoop code</h2>
   <p>Enter this code to sign in: <strong>{{ .Token }}</strong></p>
   ```

### 4. Custom SMTP with Resend

Supabase's built-in email is for testing only: it is heavily rate limited and may deliver only to
members of your Supabase organisation. For real users:

1. Create an account at [resend.com](https://resend.com). Under **Domains**, add a domain you own
   and add the DNS records it shows. Wait until it says verified.
2. Under **API Keys**, create a key with sending access.
3. In Supabase, open **Authentication → Emails → SMTP Settings**, enable custom SMTP and enter:

   | Field | Value |
   |---|---|
   | Sender email | an address on your verified domain, e.g. `no-reply@yourdomain.com` |
   | Sender name | `ReLoop` |
   | Host | `smtp.resend.com` |
   | Port | `465` |
   | Username | `resend` |
   | Password | your Resend API key |

4. Under **Authentication → Rate Limits**, raise the emails-per-hour limit if you need to.

Without a domain you can still sign in with passwords (see the next step).

### 5. Seed and first admin

```bash
npm run db:seed                       # the demo mode data, in your database
npm run db:seed -- --reset            # DELETES all app data first, including real users' profiles
npm run db:promote -- you@example.com # makes an account that has signed in once an admin
```

The seeded people have made-up addresses that cannot receive codes. To sign in as the four demo
accounts, set `SEED_DEMO_PASSWORD` (8+ characters) in `.env.local` **before** seeding, then use the
**Password** tab on the sign-in page. The seed prints their emails.

### 6. Switch it on

Set `NEXT_PUBLIC_DATA_MODE=live` in `.env.local` and restart `npm run dev`. If a banner says you are
seeing demo data, one of the three Supabase values is missing.

Households and collectors sign themselves up. Collectors wait until an admin approves them under
**Verification**. Admins create recycler, partner and admin accounts under **Users → Add account**.

## Test it

```bash
npm run lint           # eslint
npm run typecheck      # tsc --noEmit
npm test               # Vitest: business rules, repositories, and access rules on an in-process Postgres
npm run e2e            # Playwright: builds, starts on :3210 and plays the full loop (always demo mode)
npm run build          # production build
```

**End-to-end notes**

- `npm run e2e` needs a Chromium. Install one with `npx playwright install chromium`, or point
  `CHROME_PATH` at an existing Chrome or Chromium executable.
- To run the test against an app that is already running, set `PW_BASE_URL`, for example
  `PW_BASE_URL=http://localhost:3000 npm run e2e`.

## Deploy to Vercel

1. Import the repository in Vercel.
2. Set **Root Directory** to `web`. The framework (Next.js) is detected automatically.
3. Deploy. Demo mode needs no environment variables.

For live mode, first add `NEXT_PUBLIC_DATA_MODE` (`live`) and the three Supabase variables under
**Project → Settings → Environment Variables**, and mark `SUPABASE_SERVICE_ROLE_KEY` as sensitive.
Redeploy after changing any of them. Do not add `SEED_DEMO_PASSWORD` to Vercel.

The canonical site URL defaults to `https://reloop.vercel.app` (in `lib/config.ts`). It is used
for the sitemap, robots.txt and Open Graph links. To use your own domain, either change it there
or set the optional `NEXT_PUBLIC_SITE_URL` variable in Vercel.

## Where things live

| Path | What |
|---|---|
| `lib/config.ts` | Product name, tagline, logo text, pilot city, demo flags. Rename the product here only. |
| `lib/domain/` | Business rules as pure functions with tests next to them: status transitions, totals, mismatch check, points, batching, stats. |
| `lib/data/` | The repository interface, the shared state changes (`commands.ts`), the demo repository, the live one (`supabase/`), and the seed. |
| `lib/server/` | Live mode's server code: authorisation, command runner, server actions. |
| `supabase/migrations/` | Database schema, row-level security, commit function, storage. |
| `scripts/` | Live seed and first-admin scripts. |
| `lib/i18n/` | English and Urdu dictionaries, formatters, RTL. |
| `components/` | UI kit (`ui/`), app shell, and feature components. |
| `app/` | Routes: `(site)` public pages, `household`, `collector`, `recycler`, `admin`, `sign-in`. |
| `e2e/` | The full-loop Playwright test. |

Components only talk to the repository through `useRepo()` and `useData()`, so they work the same in
both modes. `../docs/ARCHITECTURE.md` explains the live backend and its security model.

See `../docs/DESIGN.md` for the design system, `../docs/DECISIONS.md` for product and
technical decisions, and `../docs/DEMO_SCRIPT.md` for the 3-minute demo.
