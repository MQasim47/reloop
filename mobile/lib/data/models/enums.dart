enum UserRole { household, collector }

enum WasteCategory { plastic, paper, metal, glass, ewaste }

/// Pickup lifecycle. The first seven values are the loop, in order.
enum PickupStatus {
  requested,
  accepted,
  collected,
  confirmed,
  inBatch,
  delivered,
  rewarded,
  cancelled,
  disputed;

  /// The seven steps drawn by the loop tracker.
  static const loop = [
    requested,
    accepted,
    collected,
    confirmed,
    inBatch,
    delivered,
    rewarded,
  ];

  /// Position on the loop. Disputed sits on the "collected" step because the
  /// weight has been recorded but not accepted. Cancelled has no position.
  int get loopIndex => switch (this) {
        disputed => 2,
        cancelled => -1,
        _ => loop.indexOf(this),
      };

  bool get isActive => switch (this) {
        requested || accepted || collected || disputed => true,
        _ => false,
      };

  bool get isClosed => this == rewarded;

  bool get isTerminal => this == rewarded || this == cancelled;
}

enum BatchStatus { ready, inTransit, received }

enum CollectorVerification { pending, verified, rejected }

enum RewardKind { earned, bonus, redeemed }

enum NotificationKind {
  pickupAccepted,
  weightRecorded,
  pickupConfirmed,
  pickupDisputed,
  pickupDelivered,
  pointsEarned,
  couponRedeemed,
  newRequest,
  batchReceived,
  verification,
}

enum CouponType { food, grocery, pharmacy, education, services }
