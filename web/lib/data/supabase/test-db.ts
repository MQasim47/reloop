import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import type { Db } from "../db";
import { ConflictError, isConflictCode, type Audit, type DataStore, type Filter } from "@/lib/server/store";
import type { Change } from "./diff";
import { TABLES, type Rows, type Table } from "./mapping";

/**
 * Test helper: a real Postgres (PGlite, in-process WASM) with the ReLoop migrations applied.
 * The Supabase-provided pieces the migrations rely on are stubbed the way Supabase defines
 * them: the anon/authenticated/service_role roles, auth.users and auth.uid() (which reads
 * the JWT `sub` claim), storage.buckets and the supabase_realtime publication.
 */

const STUBS = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create publication supabase_realtime;
`;

export const MIGRATIONS_DIR = join(process.cwd(), "supabase", "migrations");

export async function createTestDb(): Promise<TestDb> {
  const pg = new PGlite();
  await pg.exec(STUBS);
  for (const file of readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort()) {
    await pg.exec(readFileSync(join(MIGRATIONS_DIR, file), "utf8"));
  }
  return new TestDb(pg);
}

export class TestDb {
  constructor(readonly pg: PGlite) {}

  /** Calls public.reloop_apply as the service role would. */
  async apply(changes: Change[], audit: Record<string, unknown> | null = null): Promise<number> {
    const res = await this.pg.query<{ n: number }>("select public.reloop_apply($1::jsonb, $2::jsonb) as n", [JSON.stringify(changes), audit ? JSON.stringify(audit) : null]);
    return res.rows[0].n;
  }

  /** Creates the auth.users rows a set of profiles needs (Supabase Auth does this in production). */
  async addAuthUsers(db: Db): Promise<void> {
    for (const u of db.users) await this.pg.query("insert into auth.users (id, email) values ($1, $2) on conflict do nothing", [u.id, `${u.id}@test.local`]);
  }

  /** Reads a table the way PostgREST returns it: JSON per row. Runs as `role` (and user, if given). */
  async select(table: Table | "audit_log", as?: { role: "anon" | "authenticated"; userId?: string }): Promise<Record<string, unknown>[]> {
    const sql = `select coalesce(json_agg(t), '[]'::json) as rows from public.${table} t`;
    if (!as) return (await this.pg.query<{ rows: Record<string, unknown>[] }>(sql)).rows[0].rows;
    return this.as(as.role, as.userId, async () => (await this.pg.query<{ rows: Record<string, unknown>[] }>(sql)).rows[0].rows);
  }

  /** Every table, as a user (RLS applies) or as the owner (no RLS). */
  async selectAll(as?: { role: "anon" | "authenticated"; userId?: string }): Promise<Rows> {
    const out = {} as Rows;
    for (const t of TABLES) out[t] = await this.select(t, as);
    return out;
  }

  /** Runs `fn` with the given database role and JWT subject, then resets. */
  async as<T>(role: "anon" | "authenticated", userId: string | undefined, fn: () => Promise<T>): Promise<T> {
    await this.pg.exec(`set role ${role}`);
    await this.pg.query("select set_config('request.jwt.claim.sub', $1, false)", [userId ?? ""]);
    try {
      return await fn();
    } finally {
      await this.pg.exec("reset role");
      await this.pg.query("select set_config('request.jwt.claim.sub', '', false)");
    }
  }

  async close() {
    await this.pg.close();
  }

  /** The command runner's view of this database, as the server (secret key) would see it. */
  store(): DataStore & { applied: number } {
    const pg = this.pg;
    const applyChanges = (changes: Change[], audit: Audit) => this.apply(changes, audit as unknown as Record<string, unknown>);
    return {
      applied: 0,
      async load(tables: readonly Table[], filters: Partial<Record<Table, Filter>> = {}) {
        const out: Partial<Rows> = {};
        for (const t of tables) {
          const f = filters[t];
          const sql = `select coalesce(json_agg(t), '[]'::json) as rows from public.${t} t${f ? ` where t.${f.column}::text = $1` : ""}`;
          out[t] = (await pg.query<{ rows: Record<string, unknown>[] }>(sql, f ? [f.value] : [])).rows[0].rows;
        }
        return out;
      },
      async apply(changes: Change[], audit: Audit) {
        try {
          await applyChanges(changes, audit);
          this.applied++;
        } catch (e) {
          if (isConflictCode((e as { code?: string }).code)) throw new ConflictError();
          throw e;
        }
      },
    };
  }
}
