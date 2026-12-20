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
