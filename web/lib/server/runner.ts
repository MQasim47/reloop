import { randomUUID } from "node:crypto";
import { runCommand, type CommandArgs, type CommandContext, type CommandName, type CommandResult } from "@/lib/data/commands";
import { RepoError } from "@/lib/data/repository";
import { diffRows, collectVersions, touch, versionKey, type Change } from "@/lib/data/supabase/diff";
import { fromRows, PRIMARY_KEYS, rowKey, TABLES, toRows, type Table } from "@/lib/data/supabase/mapping";
import { TransitionError } from "@/lib/domain/status";
import { authorise, type ActorProfile } from "./policy";
import { ConflictError, type DataStore, type Filter } from "./store";

/**
 * Runs one command on the server, for live mode:
 *
 *   authorise → load fresh rows (secret key) → ownership checks → domain command
 *   → diff → commit diff + audit row in one transaction (retry on conflict)
 *
 * The browser only ever names a command and its arguments; status, weights, totals
 * and points are computed here by the same domain functions demo mode uses.
 */

export type CommandOutcome<T = unknown> = { ok: true; data: T } | { ok: false; code: string; params?: Record<string, string | number> };

const MAX_ATTEMPTS = 3;

/** Tables filtered to the acting user; everything else is loaded whole (pilot scale; see DECISIONS #38). */
const PERSONAL: readonly Table[] = ["reward_transactions", "coupon_redemptions", "notifications"];

function scope(actor: ActorProfile | null): { tables: Table[]; filters: Partial<Record<Table, Filter>> } {
  const tables = TABLES.filter((t) => t !== "partner_inquiries" || actor?.role === "admin");
  const filters: Partial<Record<Table, Filter>> = {};
  for (const t of PERSONAL) filters[t] = { column: "user_id", value: actor?.id ?? "00000000-0000-0000-0000-000000000000" };
  return { tables, filters };
}

export const serverContext: CommandContext = {
  now: () => new Date().toISOString(),
  uid: () => randomUUID(),
};

function shorten(v: unknown): unknown {
  if (typeof v === "string") return v.length > 200 ? `${v.slice(0, 200)}…` : v;
  if (Array.isArray(v)) return v.map(shorten);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shorten(x)]));
  return v;
}

function toOutcome(e: unknown): CommandOutcome<never> {
  if (e instanceof RepoError) return { ok: false, code: e.code, params: e.params };
  if (e instanceof TransitionError) return { ok: false, code: "illegal_transition" };
  if (e instanceof ConflictError) return { ok: false, code: "conflict" };
  console.error("[reloop] command failed", e);
  return { ok: false, code: "server_error" };
}

/**
 * The core loop, shared by browser-initiated commands (`execute`) and trusted server
 * flows such as sign-up (`executeTrusted`).
 */
async function commit<K extends CommandName>(
  store: DataStore,
  name: K,
  args: CommandArgs<K>,
  actor: ActorProfile | null,
  hooks: {
    check?: (db: ReturnType<typeof fromRows>) => unknown[] | void;
    locks?: { table: Table; row: Record<string, unknown> }[];
    audit?: unknown;
  },
  ctx: CommandContext,
): Promise<CommandResult<K>> {
  for (let attempt = 1; ; attempt++) {
    const { tables, filters } = scope(actor);
    const rows = await store.load(tables, filters);
    const versions = collectVersions(rows);
    const db = fromRows(rows);
    const checked = hooks.check?.(db);
    const finalArgs = (checked ?? args) as CommandArgs<K>;
    const before = toRows(db);
    const result = runCommand(name, db, ctx, finalArgs);
    const changes = diffRows(before, toRows(db), versions);
    if (changes.length === 0) return result;

    const changed = new Set(changes.map((c) => versionKey(c.table, c.row)));
    const locks = (hooks.locks ?? [])
      .filter((l) => !changed.has(versionKey(l.table, l.row)))
      .map((l) => touch(l.table, l.row, versions))
      .filter((c): c is Change => c !== null);

    try {
      await store.apply([...locks, ...changes], {
        actor: actor?.id ?? null,
        action: name,
        args: hooks.audit ?? shorten(finalArgs),
        entities: changes
          .filter((c) => PRIMARY_KEYS[c.table].length === 1)
          .slice(0, 50)
          .map((c) => ({ table: c.table, key: rowKey(c.table, c.row) })),
      });
      return result;
    } catch (e) {
      if (e instanceof ConflictError && attempt < MAX_ATTEMPTS) continue;
      throw e;
    }
  }
}

/** Runs a command the browser asked for, as `actor` (null when signed out). Never throws. */
export async function execute(store: DataStore, name: string, rawArgs: unknown, actor: ActorProfile | null, ctx: CommandContext = serverContext): Promise<CommandOutcome> {
  try {
    const { spec, args } = authorise(name, rawArgs, actor);
    const data = await commit(
      store,
      name as CommandName,
      args as CommandArgs<CommandName>,
      actor,
      {
        check: spec.check && actor ? (db) => spec.check!(db, args, actor) : undefined,
        locks: spec.locks && actor ? spec.locks(args, actor) : undefined,
        audit: spec.audit ? spec.audit(args) : undefined,
      },
      ctx,
    );
    return { ok: true, data: data ?? null };
  } catch (e) {
    return toOutcome(e);
  }
}

/** Runs a command from trusted server code (sign-up, admin account creation). Never throws. */
export async function executeTrusted<K extends CommandName>(
  store: DataStore,
  name: K,
  args: CommandArgs<K>,
  actor: ActorProfile | null,
  ctx: CommandContext = serverContext,
): Promise<CommandOutcome<CommandResult<K>>> {
  try {
    return { ok: true, data: await commit(store, name, args, actor, {}, ctx) };
  } catch (e) {
    return toOutcome(e);
  }
}
