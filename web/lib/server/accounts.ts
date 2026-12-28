import { z } from "zod";
import type { RegisterInput } from "@/lib/data/commands";
import { AREA_NAMES, VEHICLES } from "@/lib/data/areas";
import { CATEGORY_IDS } from "@/lib/domain/types";

/** Pure input rules for live sign-up and admin-created accounts (tested; used by auth actions). */

const area = z.enum(AREA_NAMES as [string, ...string[]], { message: "area" });
const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d\s-]{7,20}$/, { message: "phone" });

export const emailSchema = z.string().trim().toLowerCase().email({ message: "email" }).max(254);
export const passwordSchema = z.string().min(8, { message: "password_short" }).max(72);

/** Only households and collectors sign themselves up. */
export const profileSchema = z.discriminatedUnion("role", [
  z.object({
    role: z.literal("household"),
    name: z.string().trim().min(1, { message: "name" }).max(120),
    phone,
    area,
    kind: z.enum(["home", "shop"]).default("home"),
    password: passwordSchema.optional(),
  }),
  z.object({
    role: z.literal("collector"),
    name: z.string().trim().min(1, { message: "name" }).max(120),
    phone,
    area,
    vehicle: z.enum(VEHICLES),
    serviceAreas: z.array(area).min(1, { message: "service_areas" }).max(AREA_NAMES.length),
    cnic: z.string().regex(/^\d{5}-?\d{7}-?\d$/, { message: "cnic" }),
    years: z.number().int().min(0).max(70).default(0),
    password: passwordSchema.optional(),
  }),
]);
export type ProfileInput = z.input<typeof profileSchema>;

/** Accounts an admin creates. Recyclers created by an admin are verified on creation. */
export const createAccountSchema = z.object({
  email: emailSchema,
  name: z.string().trim().min(1, { message: "name" }).max(120),
  phone,
  role: z.enum(["recycler", "partner", "admin"]),
  area,
  recycler: z
    .object({ name: z.string().trim().min(1).max(160), materials: z.array(z.enum(CATEGORY_IDS)).min(1), address: z.string().trim().min(1).max(200) })
    .optional(),
});

/** 45102-1234567-3 → 45102-•••••••-3. The full number is never stored. */
export function maskCnic(cnic: string): string {
  const d = cnic.replace(/\D/g, "");
  return `${d.slice(0, 5)}-•••••••-${d.slice(12, 13)}`;
}

export function registerInputFor(userId: string, input: z.output<typeof profileSchema>): RegisterInput {
  if (input.role === "household") {
    return { id: userId, role: "household", name: input.name, phone: input.phone, area: input.area, kind: input.kind };
  }
  return {
    id: userId,
    role: "collector",
    name: input.name,
    phone: input.phone,
    area: input.area,
    collector: { vehicle: input.vehicle, areas: input.serviceAreas, cnicMasked: maskCnic(input.cnic), yearsActive: input.years },
  };
}

/** First zod issue as one of our translated error codes. */
export function firstErrorCode(error: z.ZodError): string {
  const msg = error.issues[0]?.message ?? "";
  return /^[a-z_]+$/.test(msg) ? msg : "invalid_input";
}
