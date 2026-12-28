import { z } from "zod";
import type { CommandName } from "@/lib/data/commands";
import type { Db } from "@/lib/data/db";
import { RepoError } from "@/lib/data/repository";
import type { Table } from "@/lib/data/supabase/mapping";
import type { AccountRole, Role } from "@/lib/domain/types";
import { CATEGORY_IDS, DISPUTE_REASONS, ROLES } from "@/lib/domain/types";

/**
 * Who may run which command, with what input. The server never trusts the browser:
 * every argument is validated here, every "acting as" id must be the signed-in user,
 * and ownership checks run against fresh data before the domain command.
 */

export interface ActorProfile {
  id: string;
  role: AccountRole;
  status: "active" | "suspended";
}

const id = z.string().min(1).max(64);
const category = z.enum(CATEGORY_IDS);
const text = (max: number) => z.string().max(max);
const kg = z.number().finite().positive().max(500);
const address = z.object({
  id,
  label: text(60),
  line: z.string().min(1).max(200),
  area: z.string().min(1).max(80),
  landmark: text(200).optional(),
});
const photoPath = z.string().min(1).max(300).optional();

type Access = "public" | "any" | readonly Role[];

interface Spec {
  access: Access;
  args: z.ZodType<unknown[]>;
  /** Index of the argument that names the acting user; it must be the signed-in user. */
  self?: number | ((args: unknown[]) => string | undefined);
  /** Ownership and context checks against fresh data, before the command runs. May replace args. */
  check?: (db: Db, args: unknown[], actor: ActorProfile) => unknown[] | void;
  /** Rows the command reads but may not change, version-checked to serialise concurrent calls. */
  locks?: (args: unknown[], actor: ActorProfile) => { table: Table; row: Record<string, unknown> }[];
  /** Arguments as written to the audit log (default: all). */
  audit?: (args: unknown[]) => unknown;
}

const HOUSEHOLD = ["household"] as const;
const COLLECTOR = ["collector"] as const;
const RECYCLER = ["recycler"] as const;
const ADMIN = ["admin"] as const;

/** A photo path must sit in the uploader's own folder (see the upload action). */
function ownPhoto(path: unknown, actor: ActorProfile) {
  if (path !== undefined && (typeof path !== "string" || !path.startsWith(`${actor.id}/`) || path.includes(".."))) throw new RepoError("upload_failed");
}

export const POLICY: Partial<Record<CommandName, Spec>> = {
  "pickups.book": {
    access: HOUSEHOLD,
    args: z.tuple([
      z.object({
        householdId: id,
        address,
        slot: z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), window: z.enum(["morning", "afternoon", "evening"]) }),
        items: z.array(z.object({ category, estimatedKg: kg })).min(1).max(5),
        notes: text(500).optional(),
        photo: photoPath,
      }),
    ]),
    self: (a) => (a[0] as { householdId: string }).householdId,
    check(db, args, actor) {
      const input = args[0] as { address: { id: string }; photo?: string };
      // The pickup address must be one of the household's saved addresses; use the stored copy.
      const saved = db.users.find((u) => u.id === actor.id)?.addresses.find((a) => a.id === input.address.id);
      if (!saved) throw new RepoError("forbidden");
      ownPhoto(input.photo, actor);
      return [{ ...input, address: saved }];
    },
  },
  "pickups.cancel": {
    access: ["household", "collector", "admin"],
    args: z.tuple([id, z.object({ id, role: z.enum(ROLES) }), text(200).optional()]),
    check(_db, args, actor) {
      const who = args[1] as { id: string; role: string };
      if (who.id !== actor.id || who.role !== actor.role) throw new RepoError("forbidden");
    },
  },
  "pickups.accept": {
    access: COLLECTOR,
    args: z.tuple([id, id]),
    self: 1,
    check(db, args, actor) {
      const p = db.pickups.find((x) => x.id === args[0]);
      const c = db.collectors.find((x) => x.userId === actor.id);
      if (p && c && c.verification === "verified" && p.status === "REQUESTED" && !c.areas.includes(p.address.area)) throw new RepoError("out_of_area");
    },
    locks: (_a, actor) => [{ table: "collectors", row: { user_id: actor.id } }],
  },
  "pickups.decline": { access: COLLECTOR, args: z.tuple([id, id]), self: 1 },
  "pickups.recordWeights": {
    access: COLLECTOR,
    args: z.tuple([id, id, z.array(z.object({ category, actualKg: z.number().finite(), ratePkr: z.number().finite().min(0).max(100_000) })).min(1).max(5), photoPath]),
    self: 1,
    check: (_db, args, actor) => ownPhoto(args[3], actor),
  },
  "pickups.confirm": { access: HOUSEHOLD, args: z.tuple([id, id]), self: 1 },
  "pickups.dispute": { access: HOUSEHOLD, args: z.tuple([id, id, z.enum(DISPUTE_REASONS), text(1000)]), self: 1 },
  "pickups.collectPoints": { access: HOUSEHOLD, args: z.tuple([id, id]), self: 1 },

  "batches.create": {
    access: COLLECTOR,
    args: z.tuple([id, category, id]),
    self: 0,
    locks: (_a, actor) => [{ table: "collectors", row: { user_id: actor.id } }],
  },
  "batches.findIncomingByCode": { access: RECYCLER, args: z.tuple([text(20), id]), self: 1 },
  "batches.receive": { access: RECYCLER, args: z.tuple([id, id, z.number().finite().positive().max(5000)]), self: 1 },
  "batches.resolveFlag": { access: ADMIN, args: z.tuple([id, id, z.string().min(1).max(500)]), self: 1 },

  "admin.resolveDispute": {
    access: ADMIN,
    args: z.tuple([id, id, z.enum(["upheld_collector", "adjusted", "cancelled"]), z.string().min(1).max(500), z.array(z.object({ category, actualKg: kg })).max(5).optional()]),
    self: 1,
  },
  "admin.verifyCollector": { access: ADMIN, args: z.tuple([id, z.enum(["verified", "rejected"])]) },
  "admin.verifyRecycler": { access: ADMIN, args: z.tuple([id, z.enum(["verified", "rejected"])]) },
  "admin.setUserStatus": {
    access: ADMIN,
    args: z.tuple([id, z.enum(["active", "suspended"])]),
    check(_db, args, actor) {
      if (args[0] === actor.id) throw new RepoError("forbidden"); // an admin cannot suspend themselves
    },
  },
  "admin.updateRate": {
    access: ADMIN,
    args: z.tuple([category, z.object({ householdRatePkr: z.number().finite(), partnerRatePkr: z.number().finite(), pointsPerKg: z.number().finite() })]),
  },
  "admin.saveCoupon": {
    access: ADMIN,
    args: z.tuple([
      z.object({
        id: id.optional(),
        businessId: id,
        title: z.object({ en: z.string().min(1).max(120), ur: z.string().min(1).max(120) }),
        detail: z.object({ en: text(300), ur: text(300) }),
        costPoints: z.number().int().positive().max(1_000_000),
        stock: z.number().int().min(0).max(1_000_000),
        validDays: z.number().int().positive().max(3650),
        active: z.boolean(),
      }),
    ]),
  },
  "admin.setCouponActive": { access: ADMIN, args: z.tuple([id, z.boolean()]) },
  "admin.addBusiness": {
    access: ADMIN,
    args: z.tuple([z.object({ name: z.string().min(1).max(120), area: z.string().min(1).max(80), kind: z.enum(["food", "grocery", "pharmacy", "services", "education", "retail"]) })]),
  },
  "admin.markInquiryHandled": { access: ADMIN, args: z.tuple([id, z.boolean()]) },

  "account.updateProfile": {
    access: "any",
    args: z.tuple([id, z.object({ name: z.string().trim().min(1).max(120).optional(), kind: z.enum(["home", "shop"]).optional() })]),
    self: 0,
    check(_db, args, actor) {
      const patch = args[1] as { kind?: string };
      if (patch.kind && actor.role !== "household") throw new RepoError("forbidden");
    },
  },
  "account.saveAddress": {
    access: "any",
    args: z.tuple([id, address.extend({ id: id.optional() })]),
    self: 0,
    check(db, args, actor) {
      const a = args[1] as { id?: string };
      if (a.id && !db.users.find((u) => u.id === actor.id)?.addresses.some((x) => x.id === a.id)) throw new RepoError("forbidden");
    },
  },
  "account.removeAddress": { access: "any", args: z.tuple([id, id]), self: 0 },
  "account.setCollectorOnline": { access: COLLECTOR, args: z.tuple([id, z.boolean()]), self: 0 },

  "rewards.redeem": {
    access: HOUSEHOLD,
    args: z.tuple([id, id]),
    self: 0,
    // A points balance is read, not written: lock the profile so two redemptions can't both spend it.
    locks: (_a, actor) => [{ table: "profiles", row: { id: actor.id } }],
  },
  "rewards.markUsed": { access: HOUSEHOLD, args: z.tuple([id, id]), self: 1 },

  "notifications.markRead": { access: "any", args: z.tuple([id]) },
  "notifications.markAllRead": { access: "any", args: z.tuple([id]), self: 0 },

  "public.submitInquiry": {
    access: "public",
    args: z.tuple([
      z.object({
        name: z.string().trim().min(1).max(120),
        organisation: text(160),
        type: z.enum(["recycler", "business", "collector", "ngo", "other"]),
        phone: z.string().trim().min(5).max(32),
        city: text(80),
        message: text(2000),
      }),
    ]),
  },
};

/** Validates and authorises a call. Returns the parsed arguments or throws `RepoError`. */
export function authorise(name: string, rawArgs: unknown, actor: ActorProfile | null): { spec: Spec; args: unknown[] } {
  const spec = Object.hasOwn(POLICY, name) ? POLICY[name as CommandName] : undefined;
  if (!spec) throw new RepoError("forbidden");
  if (spec.access !== "public") {
    if (!actor) throw new RepoError("unauthenticated");
    if (actor.status !== "active") throw new RepoError("suspended");
    if (spec.access !== "any" && !(spec.access as readonly string[]).includes(actor.role)) throw new RepoError("forbidden");
  }
  const parsed = spec.args.safeParse(rawArgs);
  if (!parsed.success) throw new RepoError("invalid_input");
  const args = parsed.data;
  if (spec.self !== undefined && actor) {
    const who = typeof spec.self === "number" ? args[spec.self] : spec.self(args);
    if (who !== actor.id) throw new RepoError("forbidden");
  }
  return { spec, args };
}
