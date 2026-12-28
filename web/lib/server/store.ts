import type { Change } from "@/lib/data/supabase/diff";
import type { Rows, Table } from "@/lib/data/supabase/mapping";

/**
 * What the command runner needs from a database. Production: `SupabaseStore` (secret key,
 * PostgREST + the reloop_apply RPC). Tests: a PGlite-backed store over the same migrations.
 */
export interface Filter {
  column: string;
  value: string;
}

export interface Audit {
  actor: string | null;
  action: string;
  args: unknown;
  entities: { table: Table; key: string }[];
}

export interface DataStore {
  /** Reads whole tables; a filter keeps only rows whose `column` equals `value`. Rows include `version`. */
  load(tables: readonly Table[], filters?: Partial<Record<Table, Filter>>): Promise<Partial<Rows>>;
  /** Commits all changes and the audit row in one transaction. Throws `ConflictError` on a version or unique clash. */
  apply(changes: Change[], audit: Audit): Promise<void>;
}

/** Someone changed the same rows at the same time; the command is re-run on fresh data. */
export class ConflictError extends Error {
  constructor(message = "conflict") {
    super(message);
    this.name = "ConflictError";
  }
}

/** Postgres error codes that mean "re-run on fresh data": serialization failure, unique violation. */
export function isConflictCode(code: string | undefined): boolean {
  return code === "40001" || code === "23505";
}
