"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DB_VERSION, type Db } from "./db";
import { createSeed } from "./seed";

/**
 * Client-side database: the single source of truth for `LocalRepository`.
 * Persisted to localStorage and shared live between tabs.
 * UI code must not import this file; use `queries.ts` and `useRepo()`.
 */
interface DbState {
  db: Db | null;
  hydrated: boolean;
  setDb: (db: Db) => void;
}

export const useDbStore = create<DbState>()(
  persist(
    (set) => ({
      db: null,
      hydrated: false,
      setDb: (db) => set({ db }),
    }),
    {
      name: "reloop-db",
      version: DB_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ db: s.db }),
      skipHydration: true,
      // Any older shape is replaced with fresh seed data.
      migrate: () => ({ db: null }),
      onRehydrateStorage: () => (state) => {
        const s = state ?? useDbStore.getState();
        if (!s.db || s.db.version !== DB_VERSION) useDbStore.setState({ db: createSeed(new Date()) });
        useDbStore.setState({ hydrated: true });
      },
    },
  ),
);

/** Session is per tab (sessionStorage) so two tabs can be signed in as different roles. */
interface SessionState {
  userId: string | null;
  hydrated: boolean;
  setUserId: (userId: string | null) => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      userId: null,
      hydrated: false,
      setUserId: (userId) => set({ userId }),
    }),
    {
      name: "reloop-session",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({ userId: s.userId }),
      skipHydration: true,
      onRehydrateStorage: () => () => {
        useSessionStore.setState({ hydrated: true });
      },
    },
  ),
);

export function getDb(): Db {
  const db = useDbStore.getState().db;
  if (!db) throw new Error("Database not ready");
  return db;
}

/** Applies a mutation to a deep copy of the database and commits it. */
export function mutate<T>(fn: (draft: Db) => T): T {
  const draft = structuredClone(getDb());
  const result = fn(draft);
  useDbStore.getState().setDb(draft);
  return result;
}

let started = false;

/** Rehydrates both stores once on the client and keeps tabs in sync. */
export function startStores() {
  if (started || typeof window === "undefined") return;
  started = true;
  void useDbStore.persist.rehydrate();
  void useSessionStore.persist.rehydrate();
  window.addEventListener("storage", (e) => {
    if (e.key === "reloop-db") void useDbStore.persist.rehydrate();
  });
}
