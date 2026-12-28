"use client";

import { createStore } from "zustand/vanilla";
import type { Db } from "./db";

/**
 * Live mode's read model in the browser: the RLS-filtered snapshot from the server.
 * Deliberately not persisted, so live data never lands in localStorage.
 * Same `db`/`hydrated` shape as the demo store, so `useData` works unchanged.
 */
export type LiveStatus = "loading" | "signed_out" | "needs_profile" | "partner" | "ready" | "error";

export interface LiveState {
  db: Db | null;
  hydrated: boolean;
  userId: string | null;
  status: LiveStatus;
  error: string | null;
  /** When the snapshot was last loaded (for "updated" hints). */
  loadedAt: number;
}

export const liveStore = createStore<LiveState>()(() => ({
  db: null,
  hydrated: false,
  userId: null,
  status: "loading",
  error: null,
  loadedAt: 0,
}));
