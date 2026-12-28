import { describe, expect, it } from "vitest";
import { createAccountSchema, firstErrorCode, maskCnic, profileSchema, registerInputFor } from "./accounts";

describe("sign-up input", () => {
  it("accepts a household and gives it a home by default", () => {
    const r = profileSchema.parse({ role: "household", name: " Ayesha ", phone: "0301 2345678", area: "Housing Society" });
    expect(r).toMatchObject({ name: "Ayesha", kind: "home" });
    expect(registerInputFor("u1", r)).toEqual({ id: "u1", role: "household", name: "Ayesha", phone: "0301 2345678", area: "Housing Society", kind: "home" });
  });

  it("stores only a masked CNIC for collectors, who start pending", () => {
    const r = profileSchema.parse({
      role: "collector",
      name: "Ghulam",
      phone: "+92 300 7375661",
      area: "Muslim Colony",
      vehicle: "Donkey cart",
      serviceAreas: ["Muslim Colony"],
      cnic: "45102-1234567-3",
      years: 14,
    });
    const reg = registerInputFor("u2", r);
    expect(reg.collector?.cnicMasked).toBe("45102-•••••••-3");
    expect(JSON.stringify(reg)).not.toContain("1234567");
    expect(maskCnic("4510212345673")).toBe("45102-•••••••-3");
  });

  it("refuses roles that only an admin can create", () => {
    expect(profileSchema.safeParse({ role: "admin", name: "X", phone: "0300 1111111", area: "Housing Society" }).success).toBe(false);
    expect(profileSchema.safeParse({ role: "recycler", name: "X", phone: "0300 1111111", area: "Housing Society" }).success).toBe(false);
  });

  it("reports the first problem as a translated error code", () => {
    const bad = profileSchema.safeParse({ role: "collector", name: "G", phone: "0300 1111111", area: "Housing Society", vehicle: "Donkey cart", serviceAreas: [], cnic: "1" });
    expect(bad.success).toBe(false);
    if (!bad.success) expect(["service_areas", "cnic"]).toContain(firstErrorCode(bad.error));
    const area = profileSchema.safeParse({ role: "household", name: "A", phone: "0300 1111111", area: "Atlantis" });
    if (!area.success) expect(firstErrorCode(area.error)).toBe("area");
  });

  it("validates admin-created accounts", () => {
    expect(createAccountSchema.safeParse({ email: "Plant@Example.com", name: "Mehran", phone: "0244 9361120", role: "recycler", area: "Station Road" }).data?.email).toBe("plant@example.com");
    expect(createAccountSchema.safeParse({ email: "nope", name: "M", phone: "0244 9361120", role: "recycler", area: "Station Road" }).success).toBe(false);
    expect(createAccountSchema.safeParse({ email: "a@b.co", name: "M", phone: "0244 9361120", role: "household", area: "Station Road" }).success).toBe(false);
  });
});
