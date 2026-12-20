import type {
  AppNotification,
  Batch,
  Business,
  CategoryRate,
  Collector,
  Coupon,
  Dispute,
  PartnerInquiry,
  Pickup,
  RecyclingPartner,
  Redemption,
  RewardTransaction,
  User,
} from "@/lib/domain/types";

/** Bump when the shape changes; stored data with another version is reseeded. */
export const DB_VERSION = 4;

export interface Db {
  version: number;
  seededAt: string;
  users: User[];
  collectors: Collector[];
  recyclers: RecyclingPartner[];
  pickups: Pickup[];
  batches: Batch[];
  rewards: RewardTransaction[];
  businesses: Business[];
  coupons: Coupon[];
  redemptions: Redemption[];
  notifications: AppNotification[];
  disputes: Dispute[];
  rates: CategoryRate[];
  inquiries: PartnerInquiry[];
}

/** Fixed ids of the one-click demo accounts. */
export const DEMO_USERS = {
  household: "u-h-ayesha",
  collector: "u-c-ghulam",
  recycler: "u-r-mehran",
  admin: "u-admin",
} as const;
