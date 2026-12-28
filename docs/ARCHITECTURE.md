# ReLoop web architecture

The web product runs in one of two data modes, chosen by `NEXT_PUBLIC_DATA_MODE`:

- **demo**: seed data in the browser's localStorage. No backend.
- **live**: Supabase (Postgres, Auth, Storage, Realtime) behind Next.js server code.

Screens are identical in both. They use only `useRepo()`, `useData()` and `useSession()` from
`web/lib/data/queries.ts`.

## Components

```mermaid
flowchart TB
  subgraph Browser
    UI[Screens] --> Q["queries.ts hooks"]
    Q --> LR["LocalRepository (demo)"]
    Q --> SR["SupabaseRepository (live)"]
    LR --> LS[(localStorage)]
    SR --> MEM[(In-memory snapshot)]
  end
  subgraph Next["Next.js server"]
    PX["proxy.ts: session refresh, role routing"]
    ACT["Server actions"] --> RUN["Runner: authorise, load, run, diff, commit"]
    SNAP["Snapshot loader"]
  end
  subgraph Supabase
    AUTH[Auth]
    PG[("Postgres + RLS")]
    ST["Private photo bucket"]
    RT[Realtime]
  end
  CMD["commands.ts + lib/domain: shared rules"]
  LR --> CMD
  RUN --> CMD
  SR --> ACT
  SR --> SNAP
  RUN -->|"secret key, reloop_apply"| PG
  SNAP -->|"user session, RLS"| PG
  ACT --> AUTH
  PX --> AUTH
  SR -->|"signed upload URL"| ST
  PG --> RT
  RT -->|"change events, RLS"| SR
```

| Part | Where |
|---|---|
| Business rules (pure functions) | `web/lib/domain/` |
| State changes, shared by both modes | `web/lib/data/commands.ts` |
| Mode switch and fallback | `web/lib/mode.ts` |
| Browser repositories | `web/lib/data/local-repository.ts`, `web/lib/data/supabase/live-repository.ts` |
| Domain objects ↔ table rows, diff | `web/lib/data/supabase/mapping.ts`, `diff.ts` |
| Authorisation and input checks | `web/lib/server/policy.ts` |
| Command runner | `web/lib/server/runner.ts` |
| Server actions | `web/lib/server/actions.ts`, `auth-actions.ts` |
| Route protection | `web/proxy.ts` |
| Schema, RLS, commit function, storage | `web/supabase/migrations/` |

## A write in live mode

```mermaid
sequenceDiagram
  actor C as Collector
  participant B as Browser
  participant S as Next.js server
  participant P as Postgres
  actor H as Household
  C->>B: Accept pickup
  B->>S: executeAction("pickups.accept", ids)
  S->>S: Verify session, role, input and caller id
  S->>P: Load fresh rows
  S->>S: Check service area, run the domain command, diff
  S->>P: reloop_apply(changes, audit)
  Note over P: One transaction, row versions checked
  P-->>S: Committed (on a conflict, re-run on fresh data)
  S-->>B: Result
  B->>S: Reload snapshot
  P-->>H: Realtime event, the pickup page updates
```

The browser names a command and its arguments. It never sends a status, a total or points: the
server computes those. The collector does enter weights and rates, since they read the scale. The
server validates them, and the household must confirm or dispute them.

## A read in live mode

A server action reads the tables with the **user's own session**, so row-level security filters
them. The rows are mapped to the same `Db` shape demo mode uses and kept in memory only. The snapshot
is re-read after each command, on a realtime event, and when the window regains focus.

## Data model

```mermaid
erDiagram
  profiles ||--o{ addresses : has
  profiles ||--o| collectors : "is a"
  profiles ||--o| recyclers : "runs"
  profiles ||--o{ pickups : books
  pickups ||--|{ pickup_items : contains
  pickups ||--|{ pickup_events : "status history"
  pickups ||--o{ disputes : "may have"
  batches ||--|{ batch_pickups : holds
  pickups ||--o{ batch_pickups : "batched in"
  recyclers ||--o{ batches : receives
  categories ||--|| category_rates : priced
  categories ||--o{ pickup_items : classifies
  profiles ||--o{ reward_transactions : earns
  partner_businesses ||--o{ coupons : offers
  coupons ||--o{ coupon_redemptions : redeemed
  profiles ||--o{ coupon_redemptions : redeems
  profiles ||--o{ notifications : receives
```

`partner_inquiries` and `audit_log` stand alone.

## Security model

1. **Proxy.** Signed-out visitors and wrong roles are redirected before a page renders. The role
   comes from the verified token's `app_metadata`, which users cannot edit.
2. **Server actions.** Each call re-verifies the user with Supabase Auth and reads role and status
   from the database. Input is validated, and any "acting as" id must be the caller's own.
3. **Row-level security.** Enabled on every table. Browser roles have read access only:

   | Role | Can read |
   |---|---|
   | Household | Its own data, plus the collectors and batches that handled its pickups |
   | Collector | Open requests in the areas it serves (once verified), its own pickups and batches, and the households behind them |
   | Recycler | Batches sent to it, with the pickups and collectors behind them |
   | Admin | Everything |
   | Signed out | Materials, rates, partner businesses, coupons |

   Verified collectors' and recyclers' public details (not their profile or phone) are readable by
   any signed-in user.
4. **Commit function.** `reloop_apply` can be called only with the secret key.
5. **Secret key.** Read only by files marked `server-only`, and never sent to the browser.
6. **Photos.** The bucket is private. Uploads use one-time signed URLs in the uploader's folder;
   reads use signed URLs that expire after an hour.
7. **Audit.** Every command that changes data writes an `audit_log` row in the same transaction.

## Known limits

- **Scale.** Each command loads most tables, and each snapshot loads everything the user may see.
  This suits a pilot. Load per command and per screen before growing beyond it.
- **Suspension.** A suspended user's commands and snapshots stop at once, but a token they already
  hold can still read their own rows directly from Supabase until it expires (one hour by default).
- **Request alerts.** Booking notifies every online verified collector, as in demo mode, even those
  who do not serve the area. They see the area name in the alert, but not the request.
- **Other collectors' lists.** When a request is taken, it disappears from other collectors' lists
  on their next refresh or when they return to the window, not instantly.
- **Phone numbers** are stored but not verified.
- **Partner accounts** exist but have no app yet.
- **The public inquiry form** has no rate limit or CAPTCHA.
