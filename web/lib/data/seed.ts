import { checkMismatch, makeBatchCode } from "@/lib/domain/batch";
import { pickupTotals, roundKg } from "@/lib/domain/pickup";
import { pointsForItems } from "@/lib/domain/points";
import { DEFAULT_RATES, WELCOME_BONUS_POINTS } from "@/lib/domain/rates";
import type {
  AppNotification,
  Batch,
  CategoryId,
  CategoryRate,
  Collector,
  Coupon,
  Pickup,
  PickupEvent,
  PickupItem,
  RecyclingPartner,
  RewardTransaction,
  TimeWindow,
  User,
} from "@/lib/domain/types";
import { CATEGORY_IDS } from "@/lib/domain/types";
import { DB_VERSION, DEMO_USERS, type Db } from "./db";

/* Deterministic PRNG so every reset produces the same story (shifted to "now"). */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

interface HouseholdSeed {
  id: string;
  name: string;
  area: string;
  kind: "home" | "shop";
  line: string;
  landmark?: string;
  phone: string;
  weight: number;
}

const HOUSEHOLDS: HouseholdSeed[] = [
  { id: DEMO_USERS.household, name: "Ayesha Khan", area: "Housing Society", kind: "home", line: "House C-27, Street 5", landmark: "Behind Al-Madina Super Store", phone: "+92 301 2345678", weight: 6 },
  { id: "u-h-bilal", name: "Muhammad Bilal Shaikh", area: "Gulshan-e-Ali Colony", kind: "home", line: "House 112, Block B", phone: "+92 333 7012456", weight: 3 },
  { id: "u-h-farzana", name: "Farzana Soomro", area: "Muslim Colony", kind: "home", line: "House 9, Lane 2", landmark: "Near Jamia Masjid Bilal", phone: "+92 300 3349021", weight: 3 },
  { id: "u-h-rukhsana", name: "Rukhsana Jamali", area: "Kehkashan Colony", kind: "home", line: "House 44, Street 1", phone: "+92 345 2201874", weight: 2 },
  { id: "u-h-imran", name: "Imran Qureshi", area: "Station Road", kind: "shop", line: "Qureshi General Store, Shop 6", landmark: "Opposite the railway booking office", phone: "+92 302 8812390", weight: 3 },
  { id: "u-h-nadia", name: "Nadia Memon", area: "QUEST Colony", kind: "home", line: "Staff Quarter D-14", phone: "+92 331 4409812", weight: 3 },
  { id: "u-h-zulfiqar", name: "Zulfiqar Abro", area: "Bilawal Colony", kind: "home", line: "House 3, Street 11", phone: "+92 300 9128834", weight: 2 },
  { id: "u-h-saima", name: "Saima Rajput", area: "Sakrand Road", kind: "home", line: "Flat 2, Rajput Plaza", phone: "+92 334 6612097", weight: 2 },
  { id: "u-h-hafeez", name: "Hafeez Brohi", area: "Mohni Bazar", kind: "shop", line: "Brohi Tea House, Main Bazar", phone: "+92 306 2209981", weight: 2 },
  { id: "u-h-kiran", name: "Kiran Lashari", area: "Qazi Ahmed Road", kind: "home", line: "House 21, Lashari Street", phone: "+92 321 7740312", weight: 2 },
  { id: "u-h-wahab", name: "Abdul Wahab Khoso", area: "Ghanghra Mohalla", kind: "home", line: "House 7, Khoso Para", phone: "+92 300 5561209", weight: 2 },
  { id: "u-h-mehwish", name: "Mehwish Channa", area: "Housing Society", kind: "home", line: "House A-102, Street 2", phone: "+92 343 1198765", weight: 2 },
];

interface CollectorSeed {
  id: string;
  name: string;
  phone: string;
  area: string;
  vehicle: string;
  areas: string[];
  verification: "verified" | "pending";
  rating: number;
  years: number;
  cnic: string;
  weight: number;
}

const COLLECTORS: CollectorSeed[] = [
  { id: DEMO_USERS.collector, name: "Ghulam Rasool", phone: "+92 300 7375661", area: "Muslim Colony", vehicle: "Loader rickshaw", areas: ["Housing Society", "Gulshan-e-Ali Colony", "Muslim Colony", "Kehkashan Colony", "QUEST Colony", "Qazi Ahmed Road"], verification: "verified", rating: 4.8, years: 14, cnic: "45102-•••••••-3", weight: 4 },
  { id: "u-c-allahdino", name: "Allah Dino Mallah", phone: "+92 301 3398120", area: "Ghanghra Mohalla", vehicle: "Donkey cart", areas: ["Ghanghra Mohalla", "Mohni Bazar", "Station Road", "Kehkashan Colony"], verification: "verified", rating: 4.6, years: 22, cnic: "45104-•••••••-7", weight: 2.5 },
  { id: "u-c-shabbir", name: "Shabbir Hussain", phone: "+92 333 2087745", area: "Sakrand Road", vehicle: "Motorcycle with cart", areas: ["Sakrand Road", "Bilawal Colony", "Qazi Ahmed Road", "Gulshan-e-Ali Colony"], verification: "verified", rating: 4.7, years: 6, cnic: "45102-•••••••-1", weight: 2 },
  { id: "u-c-naveed", name: "Naveed Khaskheli", phone: "+92 345 9012267", area: "Station Road", vehicle: "Handcart", areas: ["Station Road", "Mohni Bazar", "Housing Society"], verification: "verified", rating: 4.5, years: 3, cnic: "45101-•••••••-9", weight: 1.5 },
  { id: "u-c-imdad", name: "Imdad Ali Jatoi", phone: "+92 302 6619043", area: "Bilawal Colony", vehicle: "Loader rickshaw", areas: ["Bilawal Colony", "Sakrand Road"], verification: "pending", rating: 0, years: 9, cnic: "45102-•••••••-5", weight: 0 },
  { id: "u-c-saeed", name: "Saeed Ahmed Panhwar", phone: "+92 311 4470982", area: "QUEST Colony", vehicle: "Motorcycle with cart", areas: ["QUEST Colony", "Housing Society"], verification: "pending", rating: 0, years: 2, cnic: "45103-•••••••-2", weight: 0 },
];

const RECYCLERS = [
  { id: "r-mehran", userId: DEMO_USERS.recycler, name: "Mehran Recycling Works", person: "Tariq Mehmood", phone: "+92 244 9361120", materials: ["plastic", "paper", "glass"] as CategoryId[], address: "Plot 18, SITE Area, Nawabshah", verification: "verified" as const },
  { id: "r-indus", userId: "u-r-indus", name: "Indus Metal & E-Scrap", person: "Rafiq Ansari", phone: "+92 244 9374410", materials: ["metal", "ewaste"] as CategoryId[], address: "Near Sakrand Road Truck Stand, Nawabshah", verification: "verified" as const },
  { id: "r-sindhfibre", userId: "u-r-sindhfibre", name: "Sindh Fibre Board", person: "Kamran Baloch", phone: "+92 244 9388702", materials: ["paper"] as CategoryId[], address: "Hyderabad Road Industrial Strip, Nawabshah", verification: "pending" as const },
];

const KG_RANGE: Record<CategoryId, [number, number]> = {
  plastic: [2, 9],
  paper: [4, 18],
  metal: [1.5, 8],
  glass: [2, 7],
  ewaste: [0.5, 4],
};
const CATEGORY_ODDS: Record<CategoryId, number> = { plastic: 0.8, paper: 0.6, metal: 0.35, glass: 0.18, ewaste: 0.12 };

function windowFor(hour: number): TimeWindow {
  return hour < 12 ? "morning" : hour < 16 ? "afternoon" : "evening";
}

function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function recyclerFor(category: CategoryId) {
  return category === "metal" || category === "ewaste" ? RECYCLERS[1] : RECYCLERS[0];
}

export function createSeed(now: Date = new Date()): Db {
  const rnd = mulberry32(20261221);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)];
  const between = (a: number, b: number) => a + rnd() * (b - a);
  const weighted = <T extends { weight: number }>(arr: readonly T[]) => {
    const total = arr.reduce((s, x) => s + x.weight, 0);
    let r = rnd() * total;
    for (const x of arr) {
      r -= x.weight;
      if (r <= 0) return x;
    }
    return arr[arr.length - 1];
  };
  const t0 = now.getTime();
  const at = (ms: number) => new Date(Math.min(ms, t0 - 60_000)).toISOString();
  /** A local time `days` ago at `hour` (fractional allowed). */
  const dayAt = (days: number, hour: number) => {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - days);
    return d.getTime() + hour * HOUR;
  };

  const rates: CategoryRate[] = CATEGORY_IDS.map((c) => ({ category: c, ...DEFAULT_RATES[c], updatedAt: at(dayAt(20, 11)) }));
  const rateFor = (c: CategoryId) => {
    const base = DEFAULT_RATES[c].householdRatePkr;
    const step = base >= 100 ? 10 : base >= 30 ? 5 : 1;
    return Math.max(step, Math.round((base + (rnd() - 0.5) * base * 0.12) / step) * step);
  };

  /* ── Users ── */
  const users: User[] = [];
  users.push({
    id: DEMO_USERS.admin,
    role: "admin",
    name: "Sana Memon",
    phone: "+92 244 9370 100",
    area: "Housing Society",
    createdAt: at(dayAt(120, 10)),
    status: "active",
    addresses: [],
  });
  HOUSEHOLDS.forEach((h, i) => {
    users.push({
      id: h.id,
      role: "household",
      name: h.name,
      phone: h.phone,
      area: h.area,
      kind: h.kind,
      createdAt: at(dayAt(70 - i * 2, 10 + (i % 6))),
      status: "active",
      addresses: [
        { id: `a-${h.id}-1`, label: h.kind === "shop" ? "Shop" : "Home", line: h.line, area: h.area, ...(h.landmark ? { landmark: h.landmark } : {}) },
        ...(h.id === DEMO_USERS.household
          ? [{ id: `a-${h.id}-2`, label: "Mother's house", line: "House 61, Street 9", area: "Gulshan-e-Ali Colony", landmark: "Near Gulshan Park gate" }]
          : []),
      ],
    });
  });
  const collectors: Collector[] = COLLECTORS.map((c, i) => {
    users.push({
      id: c.id,
      role: "collector",
      name: c.name,
      phone: c.phone,
      area: c.area,
      createdAt: at(c.verification === "pending" ? dayAt(i === 4 ? 1 : 2, 15) : dayAt(80 - i * 3, 9)),
      status: "active",
      addresses: [],
    });
    return {
      userId: c.id,
      verification: c.verification,
      cnicMasked: c.cnic,
      vehicle: c.vehicle,
      areas: c.areas,
      online: c.id === DEMO_USERS.collector || i === 1,
      rating: c.rating,
      appliedAt: at(c.verification === "pending" ? dayAt(i === 4 ? 1 : 2, 15) : dayAt(80 - i * 3, 9)),
      ...(c.verification === "verified" ? { verifiedAt: at(dayAt(78 - i * 3, 12)) } : {}),
      yearsActive: c.years,
    };
  });
  const recyclers: RecyclingPartner[] = RECYCLERS.map((r, i) => {
    users.push({
      id: r.userId,
      role: "recycler",
      name: r.person,
      phone: r.phone,
      area: "Station Road",
      createdAt: at(r.verification === "pending" ? dayAt(3, 11) : dayAt(90 - i * 5, 11)),
      status: "active",
      addresses: [],
    });
    return {
      id: r.id,
      userId: r.userId,
      name: r.name,
      materials: r.materials,
      address: r.address,
      verification: r.verification,
      appliedAt: at(r.verification === "pending" ? dayAt(3, 11) : dayAt(90 - i * 5, 11)),
      ...(r.verification === "verified" ? { verifiedAt: at(dayAt(88 - i * 5, 12)) } : {}),
    };
  });

  /* ── Pickups ── */
  const pickups: Pickup[] = [];
  let codeCounter = 4100;
  /** Strictly increasing with small random gaps, so codes look real and never repeat. */
  const nextCode = () => {
    codeCounter += 1 + Math.floor(rnd() * 4);
    return `RL-${codeCounter}`;
  };
  const householdById = new Map(HOUSEHOLDS.map((h) => [h.id, h]));
  const verifiedCollectors = COLLECTORS.filter((c) => c.verification === "verified");

  const makeItems = (h: HouseholdSeed, weighed: boolean): PickupItem[] => {
    let cats = CATEGORY_IDS.filter((c) => rnd() < CATEGORY_ODDS[c]);
    if (cats.length === 0) cats = ["plastic"];
    if (cats.length > 3) cats = cats.slice(0, 3);
    const scale = h.kind === "shop" ? 2.4 : 1;
    return cats.map((c) => {
      const [lo, hi] = KG_RANGE[c];
      const est = Math.max(0.5, Math.round(between(lo, hi) * scale * 2) / 2);
      if (!weighed) return { category: c, estimatedKg: est };
      return { category: c, estimatedKg: est, actualKg: roundKg(est * between(0.84, 1.14)), ratePkr: rateFor(c) };
    });
  };

  const addressOf = (h: HouseholdSeed) => users.find((u) => u.id === h.id)!.addresses[0];

  /** Builds the event trail for a settled pickup up to CONFIRMED. */
  const settledEvents = (h: HouseholdSeed, collectorId: string, created: number, collected: number): PickupEvent[] => [
    { status: "REQUESTED", at: at(created), by: h.id },
    { status: "ACCEPTED", at: at(created + between(0.3, 2.5) * HOUR), by: collectorId },
    { status: "COLLECTED", at: at(collected), by: collectorId },
    { status: "CONFIRMED", at: at(collected + between(6, 25) * 60_000), by: h.id },
  ];

  // 1. Past pickups spread over 8 weeks, more in recent weeks (the pilot is growing).
  const PAST = 54;
  for (let i = 0; i < PAST; i++) {
    const h = i % 8 === 0 ? HOUSEHOLDS[0] : weighted(HOUSEHOLDS);
    const c = weighted(verifiedCollectors);
    // Days ago between 3 and 56, biased towards recent.
    const daysAgo = Math.round(56 - 53 * Math.sqrt(rnd()));
    const hour = pick([9.5, 10.5, 11.25, 13, 14.5, 16.5, 17.5, 18.25]);
    const collected = dayAt(daysAgo, hour + between(0, 0.6));
    const created = collected - between(5, 30) * HOUR;
    const cancelled = h.id !== DEMO_USERS.household && rnd() < 0.08;
    const items = makeItems(h, !cancelled);
    const base: Pickup = {
      id: `p-${i + 1}`,
      code: nextCode(),
      householdId: h.id,
      collectorId: c.id,
      address: addressOf(h),
      slot: { date: dateKey(new Date(collected)), window: windowFor(hour) },
      items,
      status: "CONFIRMED",
      events: [],
      createdAt: at(created),
      declinedBy: [],
      batchIds: [],
      deliveredCategories: [],
    };
    if (cancelled) {
      const accepted = rnd() < 0.5;
      pickups.push({
        ...base,
        collectorId: accepted ? c.id : undefined,
        status: "CANCELLED",
        events: [
          { status: "REQUESTED", at: at(created), by: h.id },
          ...(accepted ? [{ status: "ACCEPTED" as const, at: at(created + 2 * HOUR), by: c.id }] : []),
          { status: "CANCELLED", at: at(created + 4 * HOUR), by: h.id, note: pick(["Not at home today", "Sold to a street kabari", "Booked by mistake"]) },
        ],
      });
      continue;
    }
    const t = pickupTotals(items);
    pickups.push({ ...base, events: settledEvents(h, c.id, created, collected), cashPaidPkr: t.cashPkr });
  }

  /* ── Batches for past pickups: one per collector × material × week ── */
  const batches: Batch[] = [];
  const groups = new Map<string, { collectorId: string; category: CategoryId; pickupIds: string[]; lastCollected: number }>();
  for (const p of pickups) {
    if (p.status !== "CONFIRMED") continue;
    const collected = Date.parse(p.events.find((e) => e.status === "COLLECTED")!.at);
    const week = Math.floor((t0 - collected) / (7 * DAY));
    for (const item of p.items) {
      if (!item.actualKg) continue;
      const key = `${p.collectorId}|${item.category}|${week}`;
      const g = groups.get(key) ?? { collectorId: p.collectorId!, category: item.category, pickupIds: [], lastCollected: 0 };
      g.pickupIds.push(p.id);
      g.lastCollected = Math.max(g.lastCollected, collected);
      groups.set(key, g);
    }
  }
  for (const g of groups.values()) {
    const items = g.pickupIds.map((id) => {
      const p = pickups.find((x) => x.id === id)!;
      return { pickupId: id, kg: p.items.find((i) => i.category === g.category)!.actualKg! };
    });
    const totalKg = roundKg(items.reduce((s, i) => s + i.kg, 0));
    const createdAt = Math.min(g.lastCollected + between(14, 40) * HOUR, t0 - 30 * HOUR);
    const receivedAt = Math.min(createdAt + between(2, 20) * HOUR, t0 - 26 * HOUR);
    const receivedKg = roundKg(totalKg * (1 + between(-0.04, 0.03)));
    const b: Batch = {
      id: `b-${batches.length + 1}`,
      code: makeBatchCode(rnd),
      collectorId: g.collectorId,
      recyclerId: recyclerFor(g.category).id,
      category: g.category,
      items,
      totalKg,
      status: "RECEIVED",
      createdAt: at(createdAt),
      receivedAt: at(receivedAt),
      receivedKg,
      variance: checkMismatch(totalKg, receivedKg).variance,
    };
    batches.push(b);
  }
  // One flagged batch still open (recent, Allah Dino) and one older flag that was resolved.
  const byAge = [...batches].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const openFlag = byAge.find((b) => b.collectorId === "u-c-allahdino" && b.items.length >= 1 && Date.parse(b.createdAt) > t0 - 12 * DAY);
  if (openFlag) {
    openFlag.receivedKg = roundKg(openFlag.totalKg * 0.922);
    openFlag.variance = checkMismatch(openFlag.totalKg, openFlag.receivedKg).variance;
    openFlag.status = "FLAGGED";
  }
  const oldFlag = byAge.find((b) => b !== openFlag && b.items.length >= 2 && Date.parse(b.createdAt) < t0 - 25 * DAY);
  if (oldFlag) {
    oldFlag.receivedKg = roundKg(oldFlag.totalKg * 1.071);
    oldFlag.variance = checkMismatch(oldFlag.totalKg, oldFlag.receivedKg).variance;
    oldFlag.status = "RESOLVED";
    oldFlag.resolution = {
      note: "Paper was damp after rain; recycler re-weighed after drying at 2.1% over. Accepted.",
      at: at(Date.parse(oldFlag.receivedAt!) + 20 * HOUR),
      by: DEMO_USERS.admin,
    };
  }

  // Apply batch results to pickups.
  const rewards: RewardTransaction[] = [];
  for (const b of batches) {
    for (const it of b.items) {
      const p = pickups.find((x) => x.id === it.pickupId)!;
      p.batchIds.push(b.id);
      if (!p.events.some((e) => e.status === "IN_BATCH")) p.events.push({ status: "IN_BATCH", at: b.createdAt, by: b.collectorId });
      p.deliveredCategories.push(b.category);
    }
  }
  for (const p of pickups) {
    if (p.status !== "CONFIRMED" || p.batchIds.length === 0) continue;
    const myBatches = batches.filter((b) => p.batchIds.includes(b.id));
    const lastBatch = myBatches.reduce((a, b) => (Date.parse(a.createdAt) > Date.parse(b.createdAt) ? a : b));
    const inBatch = p.events.find((e) => e.status === "IN_BATCH")!;
    inBatch.at = myBatches.reduce((m, b) => (b.createdAt > m ? b.createdAt : m), myBatches[0].createdAt);
    const deliveredAt = myBatches.reduce((m, b) => (b.receivedAt! > m ? b.receivedAt! : m), myBatches[0].receivedAt!);
    p.status = "DELIVERED";
    p.events.push({ status: "DELIVERED", at: deliveredAt, by: recyclers.find((r) => r.id === lastBatch.recyclerId)!.userId });
    const held = myBatches.some((b) => b.status === "FLAGGED");
    const recent = Date.parse(deliveredAt) > t0 - 4 * DAY;
    const leaveUnclaimed = held || (recent && p.householdId !== DEMO_USERS.household && rnd() < 0.6);
    if (!leaveUnclaimed) {
      const points = pointsForItems(p.items, rates);
      const rewardedAt = at(Date.parse(deliveredAt) + between(1, 40) * HOUR);
      p.status = "REWARDED";
      p.pointsAwarded = points;
      p.events.push({ status: "REWARDED", at: rewardedAt, by: p.householdId });
      rewards.push({ id: `t-${rewards.length + 1}`, userId: p.householdId, type: "earn", points, pickupId: p.id, at: rewardedAt });
    }
  }

  /* ── Hand-placed pickups that set up the live demo ── */
  const special = (o: {
    id: string;
    h: string;
    c?: string;
    status: Pickup["status"];
    items: PickupItem[];
    createdH: number;
    slotDays?: number;
    hour?: number;
    notes?: string;
    collectedH?: number;
  }): Pickup => {
    const h = householdById.get(o.h)!;
    const created = t0 - o.createdH * HOUR;
    const slotDate = new Date(t0 + (o.slotDays ?? 0) * DAY);
    const events: PickupEvent[] = [{ status: "REQUESTED", at: at(created), by: h.id }];
    if (o.c && o.status !== "REQUESTED") events.push({ status: "ACCEPTED", at: at(created + 0.8 * HOUR), by: o.c });
    if (o.collectedH !== undefined && o.c) events.push({ status: "COLLECTED", at: at(t0 - o.collectedH * HOUR), by: o.c });
    const p: Pickup = {
      id: o.id,
      code: nextCode(),
      householdId: h.id,
      collectorId: o.status === "REQUESTED" ? undefined : o.c,
      address: addressOf(h),
      slot: { date: dateKey(slotDate), window: windowFor(o.hour ?? 11) },
      items: o.items,
      ...(o.notes ? { notes: o.notes } : {}),
      status: o.status,
      events,
      createdAt: at(created),
      declinedBy: [],
      batchIds: [],
      deliveredCategories: [],
    };
    pickups.push(p);
    return p;
  };
  const w = (category: CategoryId, est: number, actual: number, rate?: number): PickupItem => ({
    category,
    estimatedKg: est,
    actualKg: actual,
    ratePkr: rate ?? DEFAULT_RATES[category].householdRatePkr,
  });

  // Open requests near Ghulam Rasool.
  special({ id: "p-req-1", h: "u-h-mehwish", status: "REQUESTED", createdH: 0.6, slotDays: 0, hour: 16.5, items: [{ category: "plastic", estimatedKg: 3 }, { category: "metal", estimatedKg: 2 }], notes: "Bags are on the roof, my son will bring them down." });
  special({ id: "p-req-2", h: "u-h-rukhsana", status: "REQUESTED", createdH: 2.2, slotDays: 1, hour: 10, items: [{ category: "paper", estimatedKg: 8 }, { category: "glass", estimatedKg: 3 }] });
  special({ id: "p-req-3", h: "u-h-imran", status: "REQUESTED", createdH: 3.5, slotDays: 1, hour: 14, items: [{ category: "paper", estimatedKg: 25 }, { category: "plastic", estimatedKg: 9 }], notes: "Cartons from the shop, please come before Asr." });
  // Other collectors' live work.
  special({ id: "p-acc-1", h: "u-h-saima", c: "u-c-shabbir", status: "ACCEPTED", createdH: 5, slotDays: 0, hour: 17, items: [{ category: "plastic", estimatedKg: 4 }, { category: "ewaste", estimatedKg: 1.5 }] });
  const awaiting = special({ id: "p-col-1", h: "u-h-hafeez", c: "u-c-allahdino", status: "COLLECTED", createdH: 7, collectedH: 1.2, slotDays: 0, hour: 12, items: [w("plastic", 10, 9.6, 70), w("paper", 15, 16.2, 40)] });
  awaiting.cashPaidPkr = pickupTotals(awaiting.items).cashPkr;
  // Ready for Ghulam to batch (plastic), so the live batch has company.
  const ready = special({ id: "p-conf-1", h: "u-h-nadia", c: DEMO_USERS.collector, status: "CONFIRMED", createdH: 30, collectedH: 22, hour: 11, slotDays: -1, items: [w("plastic", 5, 5.4, 70), w("glass", 4, 3.6, 14)] });
  ready.events.push({ status: "CONFIRMED", at: at(t0 - 21.7 * HOUR), by: "u-h-nadia" });
  ready.cashPaidPkr = pickupTotals(ready.items).cashPkr;
  // In transit to Mehran: the recycler has something incoming from the start.
  const transitA = special({ id: "p-tr-1", h: "u-h-kiran", c: DEMO_USERS.collector, status: "IN_BATCH", createdH: 60, collectedH: 50, hour: 10, slotDays: -2, items: [w("plastic", 6, 6.3, 70)] });
  const transitB = special({ id: "p-tr-2", h: "u-h-bilal", c: DEMO_USERS.collector, status: "IN_BATCH", createdH: 56, collectedH: 46, hour: 14, slotDays: -2, items: [w("plastic", 4, 4.1, 70)] });
  for (const p of [transitA, transitB]) {
    const collected = Date.parse(p.events.at(-1)!.at);
    p.events.push({ status: "CONFIRMED", at: at(collected + 12 * 60_000), by: p.householdId });
    p.cashPaidPkr = pickupTotals(p.items).cashPkr;
  }
  const transitBatch: Batch = {
    id: "b-transit-1",
    code: "K7Q4MD",
    collectorId: DEMO_USERS.collector,
    recyclerId: "r-mehran",
    category: "plastic",
    items: [{ pickupId: transitA.id, kg: 6.3 }, { pickupId: transitB.id, kg: 4.1 }],
    totalKg: 10.4,
    status: "IN_TRANSIT",
    createdAt: at(t0 - 20 * HOUR),
  };
  batches.push(transitBatch);
  for (const p of [transitA, transitB]) {
    p.batchIds.push(transitBatch.id);
    p.events.push({ status: "IN_BATCH", at: transitBatch.createdAt, by: DEMO_USERS.collector });
  }
  // An open dispute for the admin to resolve.
  const disputed = special({ id: "p-dis-1", h: "u-h-farzana", c: DEMO_USERS.collector, status: "DISPUTED", createdH: 52, collectedH: 44, hour: 15, slotDays: -2, items: [w("paper", 7, 5.4, 40), w("plastic", 2, 2.2, 70)] });
  disputed.cashPaidPkr = pickupTotals(disputed.items).cashPkr;
  disputed.events.push({ status: "DISPUTED", at: at(t0 - 43.5 * HOUR), by: "u-h-farzana", note: "weight_low" });
  disputed.disputeId = "d-1";

  /* ── Rewards, coupons, businesses ── */
  for (const h of HOUSEHOLDS) {
    const u = users.find((x) => x.id === h.id)!;
    rewards.push({ id: `t-w-${h.id}`, userId: h.id, type: "bonus", points: WELCOME_BONUS_POINTS, at: u.createdAt });
  }
  const businesses = [
    { id: "biz-shahi", name: "Shahi Biryani House", area: "Mohni Bazar", kind: "food" as const },
    { id: "biz-madina", name: "Al-Madina Super Store", area: "Housing Society", kind: "grocery" as const },
    { id: "biz-shifa", name: "Shifa Medical Store", area: "Station Road", kind: "pharmacy" as const },
    { id: "biz-noor", name: "Noor Tailors", area: "Sakrand Road", kind: "services" as const },
    { id: "biz-bright", name: "Bright Future Academy", area: "Gulshan-e-Ali Colony", kind: "education" as const },
    { id: "biz-chandni", name: "Chandni Bangles & Gifts", area: "Mohni Bazar", kind: "retail" as const },
  ].map((b, i) => ({ ...b, joinedAt: at(dayAt(60 - i * 6, 12)) }));
  const coupons: Coupon[] = [
    { id: "cp-1", businessId: "biz-shahi", title: { en: "Rs 150 off a biryani platter", ur: "بریانی پلیٹر پر 150 روپے رعایت" }, detail: { en: "Dine-in or takeaway. One per visit.", ur: "ہوٹل میں یا ساتھ لے جائیں۔ ایک بار میں ایک۔" }, costPoints: 300, stock: 24, validDays: 30, active: true },
    { id: "cp-2", businessId: "biz-madina", title: { en: "Free 1.5 L drink on Rs 1,000 grocery", ur: "1,000 روپے کی خریداری پر 1.5 لیٹر مشروب مفت" }, detail: { en: "Any brand on the shelf. Show code at the till.", ur: "شیلف پر کوئی بھی برانڈ۔ کاؤنٹر پر کوڈ دکھائیں۔" }, costPoints: 200, stock: 40, validDays: 21, active: true },
    { id: "cp-3", businessId: "biz-shifa", title: { en: "10% off medicines (up to Rs 300)", ur: "ادویات پر 10% رعایت (300 روپے تک)" }, detail: { en: "Excludes infant formula.", ur: "بچوں کے دودھ پر لاگو نہیں۔" }, costPoints: 250, stock: 30, validDays: 30, active: true },
    { id: "cp-4", businessId: "biz-noor", title: { en: "Rs 200 off stitching a suit", ur: "سوٹ کی سلائی پر 200 روپے رعایت" }, detail: { en: "Ladies' or gents' shalwar kameez.", ur: "زنانہ یا مردانہ شلوار قمیض۔" }, costPoints: 350, stock: 15, validDays: 45, active: true },
    { id: "cp-5", businessId: "biz-bright", title: { en: "One free week of evening tuition", ur: "شام کی ٹیوشن کا ایک ہفتہ مفت" }, detail: { en: "Classes 6–10, maths and science.", ur: "جماعت 6 تا 10، ریاضی اور سائنس۔" }, costPoints: 600, stock: 10, validDays: 30, active: true },
    { id: "cp-6", businessId: "biz-chandni", title: { en: "Rs 100 off bangles and gifts", ur: "چوڑیوں اور تحائف پر 100 روپے رعایت" }, detail: { en: "On purchases above Rs 500.", ur: "500 روپے سے زائد خریداری پر۔" }, costPoints: 180, stock: 35, validDays: 30, active: true },
    { id: "cp-7", businessId: "biz-madina", title: { en: "Rs 500 off a monthly grocery bill", ur: "ماہانہ راشن پر 500 روپے رعایت" }, detail: { en: "On bills above Rs 5,000.", ur: "5,000 روپے سے زائد بل پر۔" }, costPoints: 800, stock: 8, validDays: 30, active: true },
    { id: "cp-8", businessId: "biz-shahi", title: { en: "Free raita and salad with any meal", ur: "کسی بھی کھانے کے ساتھ رائتہ اور سلاد مفت" }, detail: { en: "Returning soon.", ur: "جلد دوبارہ دستیاب۔" }, costPoints: 120, stock: 0, validDays: 14, active: false },
  ];
  // Ayesha redeemed one coupon two weeks ago and used it.
  const redeemedAt = dayAt(14, 19);
  const redemptions = [
    { id: "rd-1", couponId: "cp-1", userId: DEMO_USERS.household, code: "RL-7KD2-Q9", at: at(redeemedAt), expiresAt: at(redeemedAt + 30 * DAY), usedAt: at(redeemedAt + 3 * DAY) },
    { id: "rd-2", couponId: "cp-2", userId: "u-h-bilal", code: "RL-M4XP-3T", at: at(dayAt(9, 18)), expiresAt: at(dayAt(9, 18) + 21 * DAY) },
  ];
  rewards.push({ id: "t-r-1", userId: DEMO_USERS.household, type: "redeem", points: -300, redemptionId: "rd-1", at: at(redeemedAt) });
  rewards.push({ id: "t-r-2", userId: "u-h-bilal", type: "redeem", points: -200, redemptionId: "rd-2", at: at(dayAt(9, 18)) });

  /* ── Disputes ── */
  const disputes = [
    { id: "d-1", pickupId: disputed.id, raisedBy: "u-h-farzana", reason: "weight_low" as const, details: "The scale showed about 7 kg of newspaper, but 5.4 kg was entered.", at: at(t0 - 43.5 * HOUR), status: "open" as const },
  ];
  /* ── Notifications ── */
  const notifications: AppNotification[] = [];
  const note = (userId: string, kind: AppNotification["kind"], params: AppNotification["params"], hoursAgo: number, read: boolean, href?: string) =>
    notifications.push({ id: `n-${notifications.length + 1}`, userId, kind, params, at: at(t0 - hoursAgo * HOUR), read, ...(href ? { href } : {}) });
  const ayeshaLast = [...pickups]
    .filter((p) => p.householdId === DEMO_USERS.household && p.status === "REWARDED")
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
  if (ayeshaLast) {
    note(DEMO_USERS.household, "points_earned", { points: ayeshaLast.pointsAwarded ?? 0, code: ayeshaLast.code }, 70, true, `/household/pickups/${ayeshaLast.id}`);
    note(DEMO_USERS.household, "pickup_delivered", { code: ayeshaLast.code }, 74, true, `/household/pickups/${ayeshaLast.id}`);
  }
  note(DEMO_USERS.collector, "pickup_requested", { area: "Housing Society" }, 0.6, false, "/collector");
  note(DEMO_USERS.collector, "pickup_requested", { area: "Kehkashan Colony" }, 2.2, false, "/collector");
  note(DEMO_USERS.collector, "pickup_disputed", { code: disputed.code }, 43.5, true, "/collector/active");
  note(DEMO_USERS.recycler, "batch_incoming", { batch: "K7Q4MD", kg: 10.4, material: "plastic" }, 20, false, "/recycler");
  if (openFlag) note(DEMO_USERS.admin, "batch_flagged", { batch: openFlag.code, variance: `${(openFlag.variance! * 100).toFixed(1)}%` }, 30, false, "/admin/disputes");

  /* ── Partner inquiries ── */
  const inquiries = [
    { id: "iq-1", name: "Asad Siddiqui", organisation: "Hyderabad PET Flakes", type: "recycler" as const, phone: "+92 300 2210987", city: "Hyderabad", message: "We wash and flake about 20 tonnes of PET a month and want sorted, traceable supply from Nawabshah.", at: at(dayAt(4, 13)), handled: false },
    { id: "iq-2", name: "Shazia Bhutto", organisation: "Clean Benazirabad Initiative", type: "ngo" as const, phone: "+92 333 4401276", city: "Nawabshah", message: "Our volunteers run school clean-up drives. Could schools book pickups and earn rewards as a group?", at: at(dayAt(11, 10)), handled: true },
  ];

  return {
    version: DB_VERSION,
    seededAt: now.toISOString(),
    users,
    collectors,
    recyclers,
    pickups,
    batches,
    rewards,
    businesses,
    coupons,
    redemptions,
    notifications,
    disputes,
    rates,
    inquiries,
  };
}
