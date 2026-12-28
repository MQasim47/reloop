"use client";

import { createContext, createElement, useContext, useEffect, type ReactNode } from "react";
import type { Role, User } from "@/lib/domain/types";
import type { DataMode, PublicConfig } from "@/lib/mode";
import type { Db } from "./db";
import { createLocalRepository } from "./local-repository";
import type { Repository } from "./repository";
import { startStores, useDbStore, useSessionStore } from "./store";

/* ── Repository ── */

const RepoContext = createContext<Repository | null>(null);
const ModeContext = createContext<PublicConfig>({ mode: "demo", fallback: false, supabaseUrl: "", supabaseKey: "" });
const localRepository: Repository = createLocalRepository();

export function DataProvider({ config, children }: { config: PublicConfig; children: ReactNode }) {
  useEffect(() => {
    startStores();
  }, []);
  return createElement(ModeContext.Provider, { value: config }, createElement(RepoContext.Provider, { value: localRepository }, children));
}

/** The active data mode. `demo` turns on demo accounts, the role switcher and demo hints. */
export function useDataMode(): { mode: DataMode; demo: boolean; live: boolean; config: PublicConfig } {
  const config = useContext(ModeContext);
  return { mode: config.mode, demo: config.mode === "demo", live: config.mode === "live", config };
}

export function useRepo(): Repository {
  const repo = useContext(RepoContext);
  if (!repo) throw new Error("useRepo must be used inside <DataProvider>");
  return repo;
}

/* ── Reads ── */

/**
 * Reads from the database. Returns `undefined` until the client store has
 * rehydrated, which screens treat as their loading state. In an API-backed
 * implementation this becomes a cached query hook with the same signature.
 */
export function useData<T>(select: (db: Db) => T): T | undefined {
  const db = useDbStore((s) => s.db);
  const hydrated = useDbStore((s) => s.hydrated);
  return hydrated && db ? select(db) : undefined;
}

export function useDataReady(): boolean {
  return useDbStore((s) => s.hydrated && s.db !== null);
}

/* ── Session ── */

export interface Session {
  ready: boolean;
  user: User | null;
  role: Role | null;
  signIn: (userId: string) => void;
  signOut: () => void;
}

export function useSession(): Session {
  const userId = useSessionStore((s) => s.userId);
  const sessionReady = useSessionStore((s) => s.hydrated);
  const dbReady = useDataReady();
  const user = useDbStore((s) => (userId ? s.db?.users.find((u) => u.id === userId) ?? null : null));
  return {
    ready: sessionReady && dbReady,
    user,
    role: user?.role ?? null,
    signIn: (id) => useSessionStore.getState().setUserId(id),
    signOut: () => useSessionStore.getState().setUserId(null),
  };
}

/** The signed-in user; only call inside role layouts, which guarantee a session. */
export function useMe(): User {
  const { user } = useSession();
  if (!user) throw new Error("useMe called without a session");
  return user;
}
