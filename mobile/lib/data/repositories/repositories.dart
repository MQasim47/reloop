import '../models/models.dart';

/// Repository contracts. UI and providers depend only on these interfaces.
///
/// Implementations: `data/mock/` (in-memory, seeded) today, an HTTP client for
/// `/server` later. Pick the implementation in `data/providers.dart` only.

abstract interface class AuthRepository {
  /// Sends a one-time password by SMS.
  Future<void> requestOtp(String phone);

  /// Verifies the code. Returns the existing account, or null for a new number.
  /// Throws [RepoException] with code `invalid_otp` on a wrong code.
  Future<AppUser?> verifyOtp(String phone, String code);

  /// Creates an account after OTP verification.
  Future<AppUser> register({
    required String phone,
    required String name,
    required UserRole role,
    bool isBusiness = false,
    String? businessName,
  });

  Future<void> signOut();
}

abstract interface class UserRepository {
  Future<AppUser> byId(String userId);
  Future<AppUser> updateName(String userId, String name);
  Future<AppUser> saveAddress(String userId, Address address);
  Future<AppUser> removeAddress(String userId, String addressId);
  Future<ImpactSummary> impact(String userId);
}

abstract interface class PickupRepository {
  Future<Map<WasteCategory, double>> currentRates();
  Future<List<TimeSlot>> availableSlots(DateTime from);
  Future<Pickup> book(String userId, PickupRequest request);
  Future<List<Pickup>> forUser(String userId);
  Future<Pickup> byId(String pickupId);
  Future<Pickup> cancel(String pickupId);
  Future<Pickup> confirmWeight(String pickupId);
  Future<Pickup> dispute(String pickupId, String reason);
}

class NearbyRequest {
  const NearbyRequest(this.pickup, this.distanceKm);
  final Pickup pickup;
  final double distanceKm;
}

abstract interface class CollectorRepository {
  Future<Collector?> forUser(String userId);
  Future<Collector> byId(String collectorId);
  Future<Collector> apply({
    required String userId,
    required String name,
    required String phone,
    required String vehicle,
    required String area,
    required String cnicLast4,
  });
  Future<Collector> setOnline(String collectorId, bool online);
  Future<List<NearbyRequest>> nearbyRequests(String collectorId);
  Future<Pickup> accept(String collectorId, String pickupId);
  Future<void> decline(String collectorId, String pickupId);
  Future<List<Pickup>> assigned(String collectorId);
  Future<Pickup> recordWeights(String pickupId, List<PickupItem> items);
  Future<EarningsSummary> earnings(String collectorId, {int days = 7});
}

abstract interface class BatchRepository {
  Future<List<RecyclingPartner>> partners();

  /// Confirmed, not-yet-batched material lines grouped by category.
  Future<Map<WasteCategory, List<BatchLine>>> batchable(String collectorId);
  Future<Batch> create(String collectorId, WasteCategory category, String partnerId);
  Future<List<Batch>> forCollector(String collectorId);
  Future<Batch> byId(String batchId);
  Future<Batch> markInTransit(String batchId);

  /// Partner-side action (web portal). Exposed so the demo can close the loop.
  Future<Batch> confirmReceipt(String batchId, {double? receivedKg});
}

abstract interface class RewardRepository {
  Future<int> balance(String userId);
  Future<List<RewardTransaction>> history(String userId);
  Future<List<Coupon>> catalogue();
  Future<UserCoupon> redeem(String userId, String couponId);
  Future<List<UserCoupon>> myCoupons(String userId);
}

abstract interface class NotificationRepository {
  Future<List<AppNotification>> forRecipient(String recipientId);
  Future<void> markRead(String notificationId);
  Future<void> markAllRead(String recipientId);
}
