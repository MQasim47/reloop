import { describe, expect, it } from "vitest";
import { resolvePublicConfig } from "./mode";

const full = {
  NEXT_PUBLIC_DATA_MODE: "live",
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_x",
  SUPABASE_SERVICE_ROLE_KEY: "sb_secret_x",
};

describe("data mode", () => {
  it("defaults to demo", () => {
    expect(resolvePublicConfig({})).toEqual({ mode: "demo", fallback: false, supabaseUrl: "", supabaseKey: "" });
  });

  it("uses live when asked and fully configured, exposing only public values", () => {
    const c = resolvePublicConfig(full);
    expect(c).toEqual({ mode: "live", fallback: false, supabaseUrl: full.NEXT_PUBLIC_SUPABASE_URL, supabaseKey: full.NEXT_PUBLIC_SUPABASE_ANON_KEY });
    expect(JSON.stringify(c)).not.toContain("sb_secret");
  });

  it("falls back to demo with a flag when any live variable is missing", () => {
    for (const k of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"] as const) {
      const c = resolvePublicConfig({ ...full, [k]: "" });
      expect(c.mode).toBe("demo");
      expect(c.fallback).toBe(true);
    }
  });

  it("ignores live keys when demo is asked for", () => {
    expect(resolvePublicConfig({ ...full, NEXT_PUBLIC_DATA_MODE: "demo" }).mode).toBe("demo");
  });
});
