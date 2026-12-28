# ReLoop — working rules

ReLoop makes recyclable-waste collection in Pakistan digital, trusted and rewarding.
This repository holds two clients:

- `mobile/` — Flutter app (earlier prototype, mock data).
- `web/` — the Next.js web product (household, collector, recycler and admin apps + public site).

Read `docs/DESIGN.md` before touching UI and `docs/DECISIONS.md` before changing behaviour.

## Web conventions

- Next.js 16 App Router, TypeScript strict. Read `web/node_modules/next/dist/docs/` for any
  Next API you are unsure about — v16 differs from older versions (async `params`, Turbopack default,
  `proxy` instead of `middleware`).
- Product name, tagline and logo text live only in `web/lib/config.ts`.
- Business rules live only in `web/lib/domain/` as pure functions with Vitest tests next to them.
  UI never re-implements a rule (status transition, totals, mismatch, points).
- UI reads and writes data only through the repository in `web/lib/data/`. State changes live in
  `web/lib/data/commands.ts` and run in both data modes (demo: localStorage; live: Supabase).
- Live mode: a new command also needs an entry in `web/lib/server/policy.ts`; a new field needs a
  migration and `web/lib/data/supabase/mapping.ts`. See `docs/ARCHITECTURE.md`.
- Every user-visible string goes through `useT()` with keys in `web/lib/i18n/en.ts` and `ur.ts`.
  Use logical CSS (`ms-`, `me-`, `ps-`, `start-`, `end-`, `text-start`) so RTL works.
- Colours come from tokens (`bg-bg`, `text-fg`, `bg-copper`, …). Never hard-code hex in components.
- Icons: lucide-react only. No emoji as icons. No lorem ipsum.
- Motion: Framer Motion, short and meaningful; always respect `prefers-reduced-motion`.
- Each view has loading, empty and error states.

## Commands (from `web/`)

```
npm run dev          # local dev
npm run lint         # eslint
npm run typecheck    # tsc --noEmit
npm test             # vitest (domain rules)
npm run e2e          # playwright full-loop test (builds + starts the app)
npm run build        # production build
```

Commit after every phase or meaningful unit of work.
