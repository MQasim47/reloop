/**
 * Seeds a Supabase project with the same realistic Nawabshah data as demo mode.
 *
 *   npm run db:seed            # refuses if the project already has profiles
 *   npm run db:seed -- --reset # deletes ALL app data (not the audit log) and seeded accounts first
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (read from .env.local).
 * Optional SEED_DEMO_PASSWORD: sets a password on the four demo accounts so you can sign in
 * as them in live mode (their emails are not real inboxes, so codes can't reach them).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { DEMO_USERS } from "@/lib/data/db";
import { createSeed } from "@/lib/data/seed";
import { diffRows } from "@/lib/data/supabase/diff";
import { emptyRows, PRIMARY_KEYS, TABLES, toRows } from "@/lib/data/supabase/mapping";
import { uuidFor, withUuids } from "@/lib/data/supabase/seed-ids";

const SEED_DOMAIN = "demo.reloop.test";

function env(name: string): string {
  const v = process.env[name]?.trim();
  if (!v) {
    console.error(`Missing ${name}. Put it in web/.env.local (see .env.example).`);
    process.exit(1);
  }
  return v;
}

function slug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.|\.$/g, "");
}

async function allAuthUsers(admin: SupabaseClient) {
  const users: { id: string; email?: string }[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    users.push(...data.users);
    if (data.users.length < 1000) break;
  }
  return users;
}

async function reset(admin: SupabaseClient) {
  console.log("Deleting app data…");
  for (const table of [...TABLES].reverse()) {
    const pk = PRIMARY_KEYS[table][0];
    const { error } = await admin.from(table).delete().not(pk, "is", null);
    if (error) throw new Error(`delete ${table}: ${error.message}`);
  }
  const seeded = (await allAuthUsers(admin)).filter((u) => u.email?.endsWith(`@${SEED_DOMAIN}`));
  for (const u of seeded) await admin.auth.admin.deleteUser(u.id);
  console.log(`Deleted ${seeded.length} seeded accounts.`);
}

async function main() {
  const url = env("NEXT_PUBLIC_SUPABASE_URL");
  const secret = env("SUPABASE_SERVICE_ROLE_KEY");
  const demoPassword = process.env.SEED_DEMO_PASSWORD?.trim();
  if (demoPassword && demoPassword.length < 8) {
    console.error("SEED_DEMO_PASSWORD must be at least 8 characters.");
    process.exit(1);
  }
  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

  const { count, error: countError } = await admin.from("profiles").select("id", { count: "exact", head: true });
  if (countError) {
    console.error(`Could not read the database (${countError.message}). Have you run the migrations? See web/README.md.`);
    process.exit(1);
  }
  if (process.argv.includes("--reset")) await reset(admin);
  else if ((count ?? 0) > 0) {
    console.error(`The project already has ${count} profiles. Run with --reset to replace all app data.`);
    process.exit(1);
  }

  const { db } = withUuids(createSeed(new Date()));
  const demoIds = new Set(Object.values(DEMO_USERS).map(uuidFor));
  const emails = new Map<string, string>();
  const used = new Set<string>();

  console.log(`Creating ${db.users.length} accounts…`);
  for (const u of db.users) {
    let email = `${slug(u.name)}@${SEED_DOMAIN}`;
    for (let i = 2; used.has(email); i++) email = `${slug(u.name)}.${i}@${SEED_DOMAIN}`;
    used.add(email);
    emails.set(u.id, email);
    const { error } = await admin.auth.admin.createUser({
      id: u.id,
      email,
      email_confirm: true,
      app_metadata: { role: u.role },
      ...(demoPassword && demoIds.has(u.id) ? { password: demoPassword } : {}),
    });
    if (error) throw new Error(`create ${email}: ${error.message}`);
  }

  const rows = toRows(db);
  for (const p of rows.profiles) p.email = emails.get(String(p.id)) ?? null;
  const changes = diffRows(emptyRows(), rows);
  console.log(`Writing ${changes.length} rows in one transaction…`);
  const { error } = await admin.rpc("reloop_apply", { p_changes: changes, p_audit: { actor: null, action: "seed", args: { users: db.users.length, pickups: db.pickups.length }, entities: [] } });
  if (error) throw new Error(`reloop_apply: ${error.message}`);

  console.log(`\nSeeded ${db.pickups.length} pickups, ${db.batches.length} batches, ${db.users.length} people.`);
  console.log("\nDemo accounts:");
  for (const [role, readable] of Object.entries(DEMO_USERS)) console.log(`  ${role.padEnd(10)} ${emails.get(uuidFor(readable))}`);
  console.log(
    demoPassword
      ? "\nSign in as them with Password on /sign-in, using SEED_DEMO_PASSWORD."
      : "\nThese inboxes are not real. Set SEED_DEMO_PASSWORD and re-run with --reset to sign in as them,\nor sign up with your own email and make yourself admin: npm run db:promote -- you@example.com",
  );
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
