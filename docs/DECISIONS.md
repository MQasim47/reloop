# Decisions log

Decisions made while building the web product without a live product owner. Each says what was decided and why.

## Platform
1. **Next.js 16.5 App Router, React 19, Tailwind v4.** Latest stable from `create-next-app`. Tailwind v4 is
   configured CSS-first: design tokens are CSS variables in `app/globals.css` mapped with `@theme inline`.
2. **`cacheComponents` turned off.** The scaffold enabled it, but almost every screen reads client-side
   state (localStorage). With it on, every client clock read would need Suspense boundaries for nothing.
3. **shadcn/ui as a pattern, not a generator.** Components follow shadcn's structure (Radix primitives +
   `cva` + `cn`) but are hand-written against our tokens, so nothing looks like stock shadcn.
   Radix comes from the single `radix-ui` package; toasts use `sonner` (shadcn's toast choice), restyled.
4. **Vitest 5 needs `@types/node` ≥ 22**, so `@types/node` is pinned to 24.

## Data
5. **Repository interfaces in `lib/data/repository.ts`, one implementation (`LocalRepository`) on a Zustand
   store persisted to `localStorage`.** Components use hooks (`useRepo`, `useDb`) and never touch the store
   directly, so an HTTP implementation can be swapped in.
6. **Session in `sessionStorage`, data in `localStorage`.** Each browser tab can be signed in as a different
   role, while all tabs share (and live-sync via the `storage` event) the same data. This lets the full loop
   run in one tab with the role switcher, or side by side in two tabs.
7. **Seed data is generated deterministically (seeded PRNG) relative to the moment of seeding**, so charts
   always show the last 8 weeks no matter when the demo runs. "Reset demo data" reseeds at the current time.
8. **Data screens render after the store rehydrates**; until then they show skeletons. This avoids
   server/client hydration mismatches and doubles as the loading state.

## Business rules
9. **Batches are per material and hold pickup *items*, not whole pickups.** A pickup with plastic and paper
   goes into two batches. A pickup is `IN_BATCH` once all of its items are batched and `DELIVERED` once every
   batch holding its items has been received.
10. **Points are per kg by material, plus a loop bonus.** The brief said "e.g. 10 points per kg"; plastic is
    10, and the other materials are weighted by how hard they are to recover (paper 6, metal 8, glass 5,
    e-waste 15), matching the mobile app. +25 points per closed loop. Rates and points are editable by admin.
11. **Points are calculated from the household-confirmed weight**, not the recycler's weight, so a household
    never loses points for something that happened after the pickup.
12. **`DELIVERED → REWARDED` is the household tapping "Collect points".** This keeps `DELIVERED` visible as a
    distinct, celebratory "loop closed" moment and gives the demo a clear payoff. If the batch was flagged
    for a weight mismatch, points are **held** until an admin resolves the flag.
13. **Mismatch rule:** `|received − batch total| / batch total > 5 %` flags the batch. Exactly 5 % is not flagged.
14. **Disputes:** the household disputes with a reason; the pickup becomes `DISPUTED`. An admin resolves it
    either by accepting the collector's weights or by entering corrected weights; both move it to `CONFIRMED`.
    An admin can also cancel it.
15. **Two rates per material:** the household rate (what the collector pays in cash) and the partner rate (what
    the recycler pays the collector). Collector earnings = partner value − cash paid out. The app records
    amounts only; there are no online payments.
16. **CO₂ avoided uses conservative per-material factors** (same as the mobile app) and is always labelled
    as an estimate.

## Demo
17. **Demo OTP is `1234`** (as specified for the web; the mobile prototype used a different code).
    Any phone number is accepted; unknown numbers become a new household account.
18. **The role switcher signs in as that role's demo account** and stays visible only in demo mode
    (`DEMO_MODE` in `lib/config.ts`).

## Language and design
19. **Urdu keeps Western digits** (as most Pakistani apps and receipts do) and uses Noto Nastaliq Urdu with
    taller line height. The chosen language is stored in a cookie so the server renders the right
    language and direction on first paint (no flash of English/LTR).
20. **Theme is stored in `localStorage`** and applied by a tiny inline script before paint.
21. **Field borders use "Stone" `#8A8070`** instead of Mist, because Mist borders on Bone are 1.3:1 and form
    fields need 3:1 (WCAG 1.4.11).
22. **Material colours were re-stepped for charts.** The first earthy set read as grey, and metal and glass
    could not be told apart under deuteranopia. The new set keeps the hue families where it can
    (plastic blue, paper ochre, glass green, e-waste plum) and moves metal to violet, because a grey
    "graphite" cannot carry identity in a stacked chart. Both themes pass the validator; see DESIGN.md.

## Collector, recycler and admin
23. **A collector can hold up to three accepted pickups at once.** More would let one collector sit on
    requests that others nearby could serve. Releasing a pickup cancels it and tells the household,
    who can book again. A released pickup does not go back into the pool, so the household always
    knows where they stand.
24. **The collector enters weights on a big number pad**, one decimal place, 0.1–500 kg per
    material. The rate is prefilled from the admin's household rate and can be changed on site,
    because prices are negotiated at the door. A material found on site can be added; one that
    wasn't there can be removed. Totals come from the domain `pickupTotals`, never from the UI.
25. **Recyclers receive a batch by its six-character code or by scanning its QR.** Scanning uses the
    browser's Barcode Detection API where it exists (Chrome on Android). Elsewhere, or if camera
    access is refused, the page says so and the code box still works. Received weight is capped
    at 5,000 kg as a typo guard.
26. **The batch QR is drawn as SVG from the `qrcode` library's module matrix**, not as an image, so
    it stays crisp. It encodes `RELOOP:BATCH:<code>`; scanners also accept a bare code.
27. **Admins resolve a dispute in one of three ways:** keep the collector's weights, correct the
    weights (cash is recalculated), or cancel the pickup. A note is always required, because it
    is the audit trail. Resolving a mismatch flag also needs a note, and it releases any held points.
28. **The admin console is desktop-first.** It has no bottom navigation on phones; the top-bar menu
    opens the full list. Every list exports to CSV (pickups, users, batches, received batches).
29. **Every repository error shows as a translated sentence** (`lib/i18n/errors.ts`), never as a
    raw error code.
30. **Every chart has a "Show as table" view** and a legend, so material identity never depends on
    colour alone.

## Verification
31. **The end-to-end test plays all roles in one browser context, one tab per role.** Demo data
    lives in localStorage, which tabs share; the sign-in lives in sessionStorage, which they do not.
    That mirrors how the demo is presented. It needs a Chromium: either Playwright's own, or any
    installed one passed as `CHROME_PATH`.


## Live backend (Supabase)
32. **Two data modes, chosen by `NEXT_PUBLIC_DATA_MODE`.** `demo` (default) keeps the localStorage
    repository exactly as before, for the recorded demo and for evaluators. `live` uses Supabase.
    The mode is resolved on the server (`lib/mode.ts`) so it can check that the secret key exists
    without sending it to the browser. Asking for `live` with any variable missing falls back to
    demo and shows a small banner, so a half-configured deployment still works.
33. **One set of business rules for both modes.** Every state change is a pure function over a
    `Db` draft in `lib/data/commands.ts`, moved verbatim out of `LocalRepository`. Demo mode applies
    commands to localStorage; live mode applies the *same* commands on the server and commits the
    difference to Postgres. Behaviour cannot drift between modes, and the existing repository tests
    keep covering the rules.
34. **A collector only sees and accepts requests in the areas they serve** (`servesRequest` in
    `lib/domain/pickup.ts`). Live mode enforces it on the server and in row-level security. Demo mode
    keeps showing every request so the scripted demo is unchanged.
35. **Collectors can attach a photo of the scale reading** when they record weights (optional). It
    sits next to the household's photo as evidence for disputes.
36. **Schema in `web/supabase/migrations`, one table per model**, with enums, foreign keys,
    indexes and `created_at`/`updated_at`. A pickup copies its address (so editing an address never
    rewrites history), keeps its items in `pickup_items` and its status history in `pickup_events`.
    Batches link to pickups through `batch_pickups`. Pickups and disputes reference each other, so
    that foreign key is checked at commit. Constraints back up the domain rules: one `earn`
    transaction per pickup, coupon stock never below zero, partner rate at least the household rate.
37. **Browsers can only read, and RLS decides what.** No insert/update/delete policy exists and
    write privileges are revoked, so the publishable key cannot change anything. Households see
    their own data; collectors see open requests in the areas they serve (only once verified) and
    their own pickups; recyclers see batches sent to them; admins see everything. Helper functions
    are `SECURITY DEFINER` so policies can consult other tables without recursion.
38. **Server writes: load → command → diff → one transaction.** A server action authorises the
    call (`lib/server/policy.ts`: role, zod-validated input, "acting as" must be the signed-in user,
    ownership of addresses and photos), loads fresh rows with the secret key, runs the shared
    command, diffs before/after into row changes, and calls `public.reloop_apply`, which commits
    every change plus an `audit_log` row atomically. Pilot scale: the server loads whole tables
    except per-user ones (points, redemptions, notifications). Loading per command is the next
    step when tables grow.
39. **Optimistic concurrency instead of locks.** Versioned rows carry the version they were read
    at; if another commit changed them, the transaction fails and the command re-runs on fresh
    data (up to three times). Rows a command reads but doesn't write are version-checked
    too (`touch`): the collector row for the three-active-pickups limit and batching, the profile
    for a points balance. Two collectors racing for one request: exactly one wins, the other gets
    "already taken" (tested).
40. **Database tests run on real Postgres in-process (PGlite)** with the actual migration files
    and the Supabase pieces they use stubbed the way Supabase defines them (`auth.uid()` reads the
    JWT subject). This tests the schema, RLS policies, the commit function and the server runner
    without Docker or a cloud project.
41. **The browser's live read model is an RLS snapshot.** After sign-in, a server action reads every
    table *with the user's own session* (so RLS decides), maps the rows to the same `Db` shape and
    hands it to an in-memory store (never localStorage). `useData(select)` works unchanged. After every
    command, and on every realtime event, the snapshot is re-read. This is simple and correct at pilot
    scale; per-screen queries are the next step if snapshots grow.
42. **Realtime: change feeds on pickups, batches and notifications** trigger a debounced snapshot
    refresh. Supabase Realtime applies the same RLS policies, so a household is only told about its
    own pickups: when a collector accepts or a recycler receives, the household's page updates
    without a reload.
43. **Live sign-in is email-first:** a 6-digit email code (Supabase Auth OTP) or an email and
    password. A new account then completes a profile: name, phone (stored, not verified yet) and
    role. Only households and collectors can sign themselves up; collectors start pending
    verification and cannot see or accept requests until an admin approves them. Recyclers, partner
    businesses and admins are created by an admin ("Add account"), and a recycler an admin creates is
    verified at creation. The role is written to the account's `app_metadata`, which only the server
    can set. The proxy reads it from the verified token to route people; server actions read the role
    from the database, the source of truth.
44. **Route protection in `proxy.ts`** (Next 16's middleware): it refreshes the session cookie and
    sends visitors to sign-in, unfinished accounts to the profile step and each role to its own app.
    Demo mode skips it and keeps its client-side guard.
45. **Suspending a user also bans them in Supabase Auth**, so they cannot refresh a session or sign
    in again. Lifting the suspension removes the ban.
46. **Photos go straight from the browser to a private bucket** through one-time signed upload URLs
    issued by the server, always inside the uploader's own folder. Commands accept only paths in the
    caller's folder. Reads use signed URLs that expire after an hour, created when the snapshot is
    built and only for pickups the user may see. The bucket has no storage policies, so nothing is
    reachable without a URL the server signed.
47. **The live seed is the demo seed.** `npm run db:seed` writes the same generated data, with each
    readable id turned into a fixed UUID. It refuses to run on a project that already has people
    unless `--reset` is given. Seeded emails use the reserved `.test` domain so no real inbox is
    ever contacted; an optional `SEED_DEMO_PASSWORD` makes the four demo accounts usable.
48. **The first admin comes from a script** (`npm run db:promote`), run by whoever holds the secret
    key, because no screen should be able to create an admin without one.
49. **The Playwright test always runs in demo mode**, so it can never write to a live project.
50. **The token's role is repaired at sign-in.** If sign-up is interrupted after the profile is saved,
    or an account is promoted, the next visit to the sign-in page makes the token match the database.
    Otherwise the proxy and the sign-in page would send the user back and forth.
