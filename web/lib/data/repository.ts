import type {
  Address,
  Batch,
  Business,
  CategoryId,
  CategoryRate,
  Coupon,
  Dispute,
  DisputeReason,
  PartnerInquiry,
  Pickup,
  Redemption,
  Role,
  TimeWindow,
  User,
  Verification,
} from "@/lib/domain/types";

/**
 * The write side of the data layer. Every method is async so an HTTP
 * implementation can replace `LocalRepository` without touching the UI.
 * Reads go through the hooks in `queries.ts`.
 */

export interface Actor {
  id: string;
  role: Role;
}

export interface BookPickupInput {
  householdId: string;
  address: Address;
  slot: { date: string; window: TimeWindow };
  items: { category: CategoryId; estimatedKg: number }[];
  notes?: string;
  photo?: string;
}

export interface WeighInput {
  category: CategoryId;
  actualKg: number;
  ratePkr: number;
}

/** Accounts only an admin can create; households and collectors sign themselves up. */
export interface CreateAccountInput {
  email: string;
  name: string;
  phone: string;
  role: "recycler" | "partner" | "admin";
  area: string;
  recycler?: { name: string; materials: CategoryId[]; address: string };
}

export interface ReceiveResult {
  batch: Batch;
  variance: number;
  flagged: boolean;
}

export class RepoError extends Error {
  constructor(
    public readonly code: string,
    public readonly params: Record<string, string | number> = {},
  ) {
    super(code);
    this.name = "RepoError";
  }
}

export interface AuthRepository {
  /** Returns the user for a phone number, creating a household account for a new number. */
  signInWithPhone(phone: string, otp: string): Promise<User>;
  demoUser(role: Role): Promise<User>;
}

export interface PickupRepository {
  book(input: BookPickupInput): Promise<Pickup>;
  cancel(pickupId: string, actor: Actor, reason?: string): Promise<Pickup>;
  accept(pickupId: string, collectorId: string): Promise<Pickup>;
  decline(pickupId: string, collectorId: string): Promise<void>;
  /** `scalePhoto`: optional photo of the scale reading (data URL; uploaded to private storage in live mode). */
  recordWeights(pickupId: string, collectorId: string, weights: WeighInput[], scalePhoto?: string): Promise<Pickup>;
  confirm(pickupId: string, householdId: string): Promise<Pickup>;
  dispute(pickupId: string, householdId: string, reason: DisputeReason, details: string): Promise<Dispute>;
  collectPoints(pickupId: string, householdId: string): Promise<number>;
}

export interface BatchRepository {
  create(collectorId: string, category: CategoryId, recyclerId: string): Promise<Batch>;
  findIncomingByCode(code: string, recyclerUserId: string): Promise<Batch>;
  receive(batchId: string, recyclerUserId: string, receivedKg: number): Promise<ReceiveResult>;
  resolveFlag(batchId: string, adminId: string, note: string): Promise<Batch>;
}

export interface AdminRepository {
  resolveDispute(
    disputeId: string,
    adminId: string,
    outcome: "upheld_collector" | "adjusted" | "cancelled",
    note: string,
    adjusted?: { category: CategoryId; actualKg: number }[],
  ): Promise<Dispute>;
  verifyCollector(userId: string, decision: Exclude<Verification, "pending">): Promise<void>;
  verifyRecycler(recyclerId: string, decision: Exclude<Verification, "pending">): Promise<void>;
  setUserStatus(userId: string, status: User["status"]): Promise<void>;
  updateRate(category: CategoryId, patch: Pick<CategoryRate, "householdRatePkr" | "partnerRatePkr" | "pointsPerKg">): Promise<CategoryRate>;
  saveCoupon(coupon: Omit<Coupon, "id"> & { id?: string }): Promise<Coupon>;
  setCouponActive(couponId: string, active: boolean): Promise<void>;
  addBusiness(business: Omit<Business, "id" | "joinedAt">): Promise<Business>;
  markInquiryHandled(inquiryId: string, handled: boolean): Promise<void>;
  /** Live mode only: creates a recycler, partner or admin account that signs in by email. */
  createAccount(input: CreateAccountInput): Promise<void>;
}

export interface AccountRepository {
  updateProfile(userId: string, patch: Partial<Pick<User, "name" | "kind">>): Promise<User>;
  saveAddress(userId: string, address: Omit<Address, "id"> & { id?: string }): Promise<Address>;
  removeAddress(userId: string, addressId: string): Promise<void>;
  setCollectorOnline(userId: string, online: boolean): Promise<void>;
}

export interface RewardRepository {
  redeem(userId: string, couponId: string): Promise<Redemption>;
  markUsed(redemptionId: string, userId: string): Promise<void>;
}

export interface NotificationRepository {
  markRead(notificationId: string): Promise<void>;
  markAllRead(userId: string): Promise<void>;
}

export interface PublicRepository {
  submitInquiry(input: Omit<PartnerInquiry, "id" | "at" | "handled">): Promise<PartnerInquiry>;
}

export interface DemoRepository {
  reset(): Promise<void>;
}

export interface Repository {
  auth: AuthRepository;
  pickups: PickupRepository;
  batches: BatchRepository;
  admin: AdminRepository;
  account: AccountRepository;
  rewards: RewardRepository;
  notifications: NotificationRepository;
  public: PublicRepository;
  demo: DemoRepository;
}
