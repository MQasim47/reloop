# ReLoop — web

ReLoop makes recyclable-waste collection in Pakistan digital, trusted and rewarding.
This is the web product: a public site plus four apps (household, collector, recycler, admin),
piloting in Nawabshah.

It runs entirely in the browser with realistic demo data, so it deploys with **no backend and no
environment variables**.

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

## Test it

```bash
npm run lint           # eslint
npm run typecheck      # tsc --noEmit
npm test               # Vitest: every business rule in lib/domain, plus repository and seed
npm run e2e            # Playwright: builds, starts on :3210 and plays the full loop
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
3. Deploy. No environment variables are needed.

The canonical site URL defaults to `https://reloop.vercel.app` (in `lib/config.ts`). It is used
for the sitemap, robots.txt and Open Graph links. To use your own domain, either change it there
or set the optional `NEXT_PUBLIC_SITE_URL` variable in Vercel.

## Where things live

| Path | What |
|---|---|
| `lib/config.ts` | Product name, tagline, logo text, pilot city, demo flags. Rename the product here only. |
| `lib/domain/` | Business rules as pure functions with tests next to them: status transitions, totals, mismatch check, points, batching, stats. |
| `lib/data/` | The repository interface (`repository.ts`), its local implementation (`local-repository.ts`, Zustand + localStorage), and the seed. |
| `lib/i18n/` | English and Urdu dictionaries, formatters, RTL. |
| `components/` | UI kit (`ui/`), app shell, and feature components. |
| `app/` | Routes: `(site)` public pages, `household`, `collector`, `recycler`, `admin`, `sign-in`. |
| `e2e/` | The full-loop Playwright test. |

Components only talk to the repository through `useRepo()` and `useData()`. To move to a real
backend, write a new implementation of the `Repository` interface (HTTP calls), swap it in
`lib/data/queries.ts`, and keep the domain rules on the server too.

See `../docs/DESIGN.md` for the design system, `../docs/DECISIONS.md` for product and
technical decisions, and `../docs/DEMO_SCRIPT.md` for the 3-minute demo.
