/**
 * Domain models. Plain serialisable data (ISO date strings, no classes) so the
 * same shapes travel over a future HTTP API unchanged.
 */

export const ROLES = ["household", "collector", "recycler", "admin"] as const;
export type Role = (typeof ROLES)[number];

/**
 * Every account role the database knows. `partner` (a business that offers coupons)
 * has an account but no app yet, so it is not part of `Role`.
 */
export const ACCOUNT_ROLES = [...ROLES, "partner"] as const;
export type AccountRole = (typeof ACCOUNT_ROLES)[number];

export const CATEGORY_IDS = ["plastic", "paper", "metal", "glass", "ewaste"] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export const PICKUP_STATUSES = [
  "REQUESTED",
  "ACCEPTED",
  "COLLECTED",
  "CONFIRMED",
  "IN_BATCH",
  "DELIVERED",
  "REWARDED",
  "CANCELLED",
  "DISPUTED",
] as const;
export type PickupStatus = (typeof PICKUP_STATUSES)[number];

export type Verification = "pending" | "verified" | "rejected";
export type TimeWindow = "morning" | "afternoon" | "evening";

export interface Address {
  id: string;
  label: string;
  line: string;
  area: string;
  landmark?: string;
}

export interface User {
  id: string;
  role: Role;
  name: string;
  phone: string;
  area: string;
  createdAt: string;
  status: "active" | "suspended";
  /** Households only: home or shop. */
  kind?: "home" | "shop";
  addresses: Address[];
}

export interface Collector {
  userId: string;
  verification: Verification;
  /** Masked national ID, e.g. 45102-•••••••-3. */
  cnicMasked: string;
  vehicle: string;
  areas: string[];
  online: boolean;
  rating: number;
  appliedAt: string;
  verifiedAt?: string;
  /** Years working as a kabari, shown on the profile. */
  yearsActive: number;
}

export interface RecyclingPartner {
  id: string;
  userId: string;
  name: string;
  materials: CategoryId[];
  address: string;
  verification: Verification;
  appliedAt: string;
  verifiedAt?: string;
}

export interface PickupItem {
  category: CategoryId;
  estimatedKg: number;
  actualKg?: number;
  /** PKR per kg paid to the household. */
  ratePkr?: number;
}

export interface PickupEvent {
  status: PickupStatus;
  at: string;
  by: string;
  note?: string;
}

export interface Pickup {
  id: string;
  /** Human-friendly reference, e.g. RL-4821. */
  code: string;
  householdId: string;
  collectorId?: string;
  address: Address;
  slot: { date: string; window: TimeWindow };
  items: PickupItem[];
  notes?: string;
  /**
   * The household's photo of the materials. Demo mode: a small data-URL thumbnail.
   * Live mode: a storage path on the server, a short-lived signed URL in the browser.
   */
  photo?: string;
  /** The collector's photo of the scale reading, stored the same way as `photo`. */
  scalePhoto?: string;
  status: PickupStatus;
  events: PickupEvent[];
  createdAt: string;
  /** Collectors who declined this request; it is hidden from them. */
  declinedBy: string[];
  /** Ids of batches holding items of this pickup. */
  batchIds: string[];
  /** Categories of this pickup already received by a recycler. */
  deliveredCategories: CategoryId[];
  cashPaidPkr?: number;
  disputeId?: string;
  pointsAwarded?: number;
}

export type BatchStatus = "IN_TRANSIT" | "RECEIVED" | "FLAGGED" | "RESOLVED";

export interface BatchItem {
  pickupId: string;
  kg: number;
}

export interface Batch {
  id: string;
  /** Six-character code printed under the QR, e.g. K7Q4MD. */
  code: string;
  collectorId: string;
  recyclerId: string;
  category: CategoryId;
  items: BatchItem[];
  totalKg: number;
  status: BatchStatus;
  createdAt: string;
  receivedAt?: string;
  receivedKg?: number;
  /** Signed difference (received − total) / total, e.g. -0.07. */
  variance?: number;
  resolution?: { note: string; at: string; by: string };
}

export type RewardType = "earn" | "redeem" | "bonus" | "adjust";

export interface RewardTransaction {
  id: string;
  userId: string;
  type: RewardType;
  /** Positive for credit, negative for debit. */
  points: number;
  pickupId?: string;
  redemptionId?: string;
  at: string;
}

export interface Business {
  id: string;
  name: string;
  area: string;
  kind: "food" | "grocery" | "pharmacy" | "services" | "education" | "retail";
  joinedAt: string;
}

export interface Coupon {
  id: string;
  businessId: string;
  title: { en: string; ur: string };
  detail: { en: string; ur: string };
  costPoints: number;
  stock: number;
  validDays: number;
  active: boolean;
}

export interface Redemption {
  id: string;
  couponId: string;
  userId: string;
  code: string;
  at: string;
  expiresAt: string;
  usedAt?: string;
}

export type NotificationKind =
  | "pickup_requested"
  | "pickup_accepted"
  | "pickup_collected"
  | "pickup_confirmed"
  | "pickup_disputed"
  | "pickup_delivered"
  | "pickup_cancelled"
  | "points_ready"
  | "points_held"
  | "points_earned"
  | "dispute_resolved"
  | "batch_incoming"
  | "batch_received"
  | "batch_flagged"
  | "verification_approved"
  | "coupon_redeemed";

export interface AppNotification {
  id: string;
  userId: string;
  kind: NotificationKind;
  params: Record<string, string | number>;
  href?: string;
  at: string;
  read: boolean;
}

export const DISPUTE_REASONS = ["weight_low", "rate_wrong", "cash_short", "items_missing", "other"] as const;
export type DisputeReason = (typeof DISPUTE_REASONS)[number];

export interface Dispute {
  id: string;
  pickupId: string;
  raisedBy: string;
  reason: DisputeReason;
  details: string;
  at: string;
  status: "open" | "resolved";
  resolution?: {
    outcome: "upheld_collector" | "adjusted" | "cancelled";
    note: string;
    at: string;
    by: string;
  };
}

export interface CategoryRate {
  category: CategoryId;
  /** PKR per kg the collector pays a household. */
  householdRatePkr: number;
  /** PKR per kg a recycler pays the collector. */
  partnerRatePkr: number;
  pointsPerKg: number;
  updatedAt: string;
}

export interface PartnerInquiry {
  id: string;
  name: string;
  organisation: string;
  type: "recycler" | "business" | "collector" | "ngo" | "other";
  phone: string;
  city: string;
  message: string;
  at: string;
  handled: boolean;
}
