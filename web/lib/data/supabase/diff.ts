import { PRIMARY_KEYS, rowKey, TABLES, VERSIONED, type Row, type Rows, type Table } from "./mapping";

/**
 * Turns the before/after state of a command into the row changes public.reloop_apply commits.
 * Updates carry only the primary key and the columns that changed, so a command never
 * overwrites a column it did not touch. Rows of versioned tables carry the version they
 * were read at, so a concurrent change makes the whole commit fail and the command re-run.
 */

export interface Change {
  table: Table;
  op: "insert" | "update" | "delete" | "touch";
  row: Row;
  expect_version?: number;
}

/** Version of every versioned row as it was loaded, keyed `table:pk`. */
export type Versions = Map<string, number>;

export function versionKey(table: Table, row: Row): string {
  return `${table}:${rowKey(table, row)}`;
}

/** Records the `version` column of loaded rows. */
export function collectVersions(rows: Partial<Rows>): Versions {
  const versions: Versions = new Map();
  for (const table of TABLES) {
    if (!VERSIONED.has(table)) continue;
    for (const row of rows[table] ?? []) if (typeof row.version === "number") versions.set(versionKey(table, row), row.version);
  }
  return versions;
}

function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

function pick(table: Table, row: Row): Row {
  return Object.fromEntries(PRIMARY_KEYS[table].map((k) => [k, row[k]]));
}

export function diffRows(before: Rows, after: Rows, versions: Versions = new Map()): Change[] {
  const upserts: Change[] = [];
  const deletes: Change[] = [];

  for (const table of TABLES) {
    const old = new Map(before[table].map((r) => [rowKey(table, r), r]));
    const seen = new Set<string>();
    for (const row of after[table]) {
      const key = rowKey(table, row);
      seen.add(key);
      const prev = old.get(key);
      if (!prev) {
        upserts.push({ table, op: "insert", row });
        continue;
      }
      const changed: Row = {};
      for (const [col, value] of Object.entries(row)) if (!same(prev[col], value)) changed[col] = value;
      if (Object.keys(changed).length === 0) continue;
      const v = versions.get(versionKey(table, row));
      upserts.push({ table, op: "update", row: { ...pick(table, row), ...changed }, ...(v !== undefined ? { expect_version: v } : {}) });
    }
    for (const [key, prev] of old) {
      if (seen.has(key)) continue;
      const v = versions.get(versionKey(table, prev));
      deletes.push({ table, op: "delete", row: pick(table, prev), ...(v !== undefined ? { expect_version: v } : {}) });
    }
  }

  // Children go before parents when deleting, parents before children when inserting.
  return [...deletes.reverse(), ...upserts];
}

/** A version check on a row the command read but did not change. */
export function touch(table: Table, row: Row, versions: Versions): Change | null {
  const v = versions.get(versionKey(table, row));
  return v === undefined ? null : { table, op: "touch", row: pick(table, row), expect_version: v };
}
