import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Change } from "@/lib/data/supabase/diff";
import { PRIMARY_KEYS, type Rows, type Table } from "@/lib/data/supabase/mapping";
import { ConflictError, isConflictCode, type Audit, type DataStore, type Filter } from "./store";

/** PostgREST returns at most this many rows per request by default; larger tables are paged. */
const PAGE = 1000;

/** Reads whole tables through PostgREST, page by page in primary-key order. RLS applies per the client's key. */
export async function loadTables(client: SupabaseClient, tables: readonly Table[], filters: Partial<Record<Table, Filter>> = {}): Promise<Partial<Rows>> {
  const entries = await Promise.all(
    tables.map(async (table) => {
      const out: Record<string, unknown>[] = [];
      for (let from = 0; ; from += PAGE) {
        let q = client.from(table).select("*");
        const f = filters[table];
        if (f) q = q.eq(f.column, f.value);
        for (const k of PRIMARY_KEYS[table]) q = q.order(k, { ascending: true });
        const { data, error } = await q.range(from, from + PAGE - 1);
        if (error) throw new Error(`load ${table}: ${error.message}`);
        out.push(...(data ?? []));
        if (!data || data.length < PAGE) break;
      }
      return [table, out] as const;
    }),
  );
  return Object.fromEntries(entries) as Partial<Rows>;
}

/** The production `DataStore`: the secret-key client and the reloop_apply RPC. */
export class SupabaseStore implements DataStore {
  constructor(private readonly client: SupabaseClient) {}

  load(tables: readonly Table[], filters?: Partial<Record<Table, Filter>>) {
    return loadTables(this.client, tables, filters);
  }

  async apply(changes: Change[], audit: Audit) {
    const { error } = await this.client.rpc("reloop_apply", { p_changes: changes, p_audit: audit });
    if (!error) return;
    if (isConflictCode(error.code)) throw new ConflictError(error.message);
    throw new Error(`reloop_apply: ${error.code} ${error.message}`);
  }
}
