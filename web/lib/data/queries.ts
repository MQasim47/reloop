"use client";

import { createContext, createElement, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useStore, type StoreApi } from "zustand";
import type { Role, User } from "@/lib/domain/types";
import type { DataMode, PublicConfig } from "@/lib/mode";
import type { Db } from "./db";
import { liveStore, type LiveStatus } from "./live-store";
import { createLocalRepository } from "./local-repository";
import type { Repository } from "./repository";
import { startStores, useDbStore, useSessionStore } from "./store";
import { createSupabaseRepository, refreshSnapshot, startRealtime } from "./supabase/live-repository";
import { signOutAction } from "@/lib/server/actions";

/**
 * The only data API screens use: `useRepo()` for writes, `useData()` for reads, `useSession()`.
 * Demo mode: `LocalRepository` over the localStorage store. Live mode: `SupabaseRepository`
 * over the server's RLS snapshot. Screens can't tell the difference.
 */

const RepoContext = createContext<Repository | null>(null);
const ModeContext = createContext<PublicConfig>({ mode: "demo", fallback: false, supabaseUrl: "", supabaseKey: "" });

/** The store holding `db` and `hydrated`: the persisted demo store, or the live snapshot. */
type ReadState = { db: Db | null; hydrated: boolean };
/** The store holding the signed-in user id. */
type SessionState = { userId: string | null; hydrated: boolean };
const StoresContext = createContext<{ data: StoreApi<ReadState>; session: StoreApi<SessionState> }>({
  data: useDbStore as unknown as StoreApi<ReadState>,
  session: useSessionStore as unknown as StoreApi<SessionState>,
});

let localRepository: Repository | null = null;

export function DataProvider({ config, children }: { config: PublicConfig; children: ReactNode }) {
  const live = config.mode === "live";
  const repo = useMemo(() => (live ? createSupabaseRepository(config) : (localRepository ??= createLocalRepository())), [live, config]);
  const stores = useMemo(
    () =>
      live
        ? { data: liveStore as StoreApi<ReadState>, session: liveStore as unknown as StoreApi<SessionState> }
        : { data: useDbStore as unknown as StoreApi<ReadState>, session: useSessionStore as unknown as StoreApi<SessionState> },
    [live],
  );

  useEffect(() => {
    if (!live) {
      startStores();
      return;
    }
    void refreshSnapshot();
    return startRealtime(config);
  }, [live, config]);

  return createElement(
    ModeContext.Provider,
    { value: config },
    createElement(StoresContext.Provider, { value: stores }, createElement(RepoContext.Provider, { value: repo }, children)),
  );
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
 * Reads from the database. Returns `undefined` until the data has loaded, which screens
 * treat as their loading state.
 */
export function useData<T>(select: (db: Db) => T): T | undefined {
  const { data } = useContext(StoresContext);
  const db = useStore(data, (s) => s.db);
  const hydrated = useStore(data, (s) => s.hydrated);
  return hydrated && db ? select(db) : undefined;
}

export function useDataReady(): boolean {
  const { data } = useContext(StoresContext);
  return useStore(data, (s) => s.hydrated && s.db !== null);
}

/** Live mode: where the signed-in user stands (needs a profile, partner, …). Demo: always "ready". */
export function useLiveStatus(): LiveStatus {
  const status = useStore(liveStore, (s) => s.status);
  return useContext(ModeContext).mode === "live" ? status : "ready";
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
  const { session, data } = useContext(StoresContext);
  const live = useContext(ModeContext).mode === "live";
  const userId = useStore(session, (s) => s.userId);
  const sessionReady = useStore(session, (s) => s.hydrated);
  const dbReady = useStore(data, (s) => s.hydrated && s.db !== null);
  const user = useStore(data, (s) => (userId ? s.db?.users.find((u) => u.id === userId) ?? null : null));
  return {
    ready: sessionReady && dbReady,
    user,
    role: user?.role ?? null,
    signIn: (id) => {
      // Live sign-in happens on the server (email code or password); demo picks an account.
      if (!live) useSessionStore.getState().setUserId(id);
    },
    signOut: () => {
      if (!live) {
        useSessionStore.getState().setUserId(null);
        return;
      }
      // A full reload on purpose: it drops the in-memory live data and re-runs the proxy.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      void signOutAction().finally(() => window.location.assign("/"));
    },
  };
}

/** The signed-in user; only call inside role layouts, which guarantee a session. */
export function useMe(): User {
  const { user } = useSession();
  if (!user) throw new Error("useMe called without a session");
  return user;
}
