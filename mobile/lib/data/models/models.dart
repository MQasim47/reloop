import 'package:flutter/foundation.dart';

import 'enums.dart';

export 'enums.dart';

@immutable
class GeoPoint {
  const GeoPoint(this.lat, this.lng);
  final double lat;
  final double lng;
}

@immutable
class Address {
  const Address({
    required this.id,
    required this.label,
    required this.line1,
    required this.area,
    this.landmark,
    this.city = 'Nawabshah',
    required this.location,
  });

  final String id;

  /// "Home", "Shop", or a custom label.
  final String label;
  final String line1;
  final String area;
  final String? landmark;
  final String city;
  final GeoPoint location;

  String get short => '$line1, $area';

  Address copyWith({String? label, String? line1, String? area, String? landmark}) => Address(
        id: id,
        label: label ?? this.label,
        line1: line1 ?? this.line1,
        area: area ?? this.area,
        landmark: landmark ?? this.landmark,
        city: city,
        location: location,
      );
}

@immutable
class AppUser {
  const AppUser({
    required this.id,
    required this.name,
    required this.phone,
    required this.role,
    this.isBusiness = false,
    this.businessName,
    this.addresses = const [],
    required this.joinedAt,
  });

  final String id;
  final String name;

  /// E.164, e.g. +923001234567.
  final String phone;
  final UserRole role;
  final bool isBusiness;
  final String? businessName;
  final List<Address> addresses;
  final DateTime joinedAt;

  String get firstName => name.split(' ').first;

  AppUser copyWith({String? name, List<Address>? addresses, UserRole? role}) => AppUser(
        id: id,
        name: name ?? this.name,
        phone: phone,
        role: role ?? this.role,
        isBusiness: isBusiness,
        businessName: businessName,
        addresses: addresses ?? this.addresses,
        joinedAt: joinedAt,
      );
}

@immutable
class Collector {
  const Collector({
    required this.id,
    required this.userId,
    required this.name,
    required this.phone,
    required this.verification,
    required this.vehicle,
    required this.area,
    required this.rating,
    required this.completedPickups,
    required this.cnicLast4,
    this.isOnline = false,
    required this.base,
  });

  final String id;
  final String userId;
  final String name;
  final String phone;
  final CollectorVerification verification;

  /// e.g. "Loader rickshaw", "Donkey cart", "Motorcycle with cart".
  final String vehicle;
  final String area;
  final double rating;
  final int completedPickups;
  final String cnicLast4;
  final bool isOnline;
  final GeoPoint base;

  Collector copyWith({bool? isOnline, CollectorVerification? verification, int? completedPickups}) =>
      Collector(
        id: id,
        userId: userId,
        name: name,
        phone: phone,
        verification: verification ?? this.verification,
        vehicle: vehicle,
        area: area,
        rating: rating,
        completedPickups: completedPickups ?? this.completedPickups,
        cnicLast4: cnicLast4,
        isOnline: isOnline ?? this.isOnline,
        base: base,
      );
}

/// One material line inside a pickup.
@immutable
class PickupItem {
  const PickupItem({
    required this.category,
    required this.estimatedKg,
    this.actualKg,
    this.ratePerKg,
    this.batchId,
  });

  final WasteCategory category;
  final double estimatedKg;

  /// Recorded by the collector on the scale.
  final double? actualKg;

  /// PKR per kg agreed at weighing time.
  final double? ratePerKg;

  /// Set when this line is grouped into a batch.
  final String? batchId;

  double get amount => (actualKg ?? 0) * (ratePerKg ?? 0);

  PickupItem copyWith({double? actualKg, double? ratePerKg, String? batchId, bool clearBatch = false}) =>
      PickupItem(
        category: category,
        estimatedKg: estimatedKg,
        actualKg: actualKg ?? this.actualKg,
        ratePerKg: ratePerKg ?? this.ratePerKg,
        batchId: clearBatch ? null : (batchId ?? this.batchId),
      );
}

@immutable
class TimeSlot {
  const TimeSlot(this.start, this.end);
  final DateTime start;
  final DateTime end;
}

@immutable
class StatusEvent {
  const StatusEvent(this.status, this.at, {this.note});
  final PickupStatus status;
  final DateTime at;
  final String? note;
}

@immutable
class Pickup {
  const Pickup({
    required this.id,
    required this.code,
    required this.userId,
    required this.userName,
    required this.userPhone,
    this.collectorId,
    required this.items,
    required this.address,
    required this.slot,
    this.photoPath,
    this.notes,
    required this.status,
    required this.history,
    required this.createdAt,
    this.disputeReason,
    this.pointsEarned,
    this.cashPaid = false,
  });

  final String id;

  /// Human-readable reference, e.g. "PK-2381".
  final String code;
  final String userId;
  final String userName;
  final String userPhone;
  final String? collectorId;
  final List<PickupItem> items;
  final Address address;
  final TimeSlot slot;
  final String? photoPath;
  final String? notes;
  final PickupStatus status;
  final List<StatusEvent> history;
  final DateTime createdAt;
  final String? disputeReason;
  final int? pointsEarned;
  final bool cashPaid;

  double get estimatedKg => items.fold(0, (s, i) => s + i.estimatedKg);
  double get actualKg => items.fold(0, (s, i) => s + (i.actualKg ?? 0));
  double get totalAmount => items.fold(0, (s, i) => s + i.amount);
  bool get isWeighed => items.every((i) => i.actualKg != null);
  List<WasteCategory> get categories => items.map((i) => i.category).toList();

  DateTime? timeOf(PickupStatus s) {
    for (final e in history.reversed) {
      if (e.status == s) return e.at;
    }
    return null;
  }

  Pickup copyWith({
    String? collectorId,
    List<PickupItem>? items,
    PickupStatus? status,
    List<StatusEvent>? history,
    String? disputeReason,
    bool clearDispute = false,
    int? pointsEarned,
    bool? cashPaid,
  }) =>
      Pickup(
        id: id,
        code: code,
        userId: userId,
        userName: userName,
        userPhone: userPhone,
        collectorId: collectorId ?? this.collectorId,
        items: items ?? this.items,
        address: address,
        slot: slot,
        photoPath: photoPath,
        notes: notes,
        status: status ?? this.status,
        history: history ?? this.history,
        createdAt: createdAt,
        disputeReason: clearDispute ? null : (disputeReason ?? this.disputeReason),
        pointsEarned: pointsEarned ?? this.pointsEarned,
        cashPaid: cashPaid ?? this.cashPaid,
      );

  /// Returns a copy moved to [next] with a history entry.
  Pickup advance(PickupStatus next, DateTime at, {String? note}) => copyWith(
        status: next,
        history: [...history, StatusEvent(next, at, note: note)],
      );
}

/// Input for booking a new pickup.
@immutable
class PickupRequest {
  const PickupRequest({
    required this.items,
    required this.address,
    required this.slot,
    this.photoPath,
    this.notes,
  });

  final List<PickupItem> items;
  final Address address;
  final TimeSlot slot;
  final String? photoPath;
  final String? notes;
}

/// A collector's line in a batch: one material from one pickup.
@immutable
class BatchLine {
  const BatchLine({required this.pickupId, required this.pickupCode, required this.kg});
  final String pickupId;
  final String pickupCode;
  final double kg;
}

@immutable
class Batch {
  const Batch({
    required this.id,
    required this.shortCode,
    required this.collectorId,
    required this.category,
    required this.partnerId,
    required this.lines,
    required this.status,
    required this.createdAt,
    this.receivedAt,
    this.receivedKg,
    this.partnerRatePerKg,
  });

  final String id;

  /// Read aloud / typed by the partner, e.g. "RL-7K4Q".
  final String shortCode;
  final String collectorId;
  final WasteCategory category;
  final String partnerId;
  final List<BatchLine> lines;
  final BatchStatus status;
  final DateTime createdAt;
  final DateTime? receivedAt;

  /// Weight measured by the partner at the gate.
  final double? receivedKg;

  /// PKR per kg the partner pays the collector.
  final double? partnerRatePerKg;

  double get totalKg => lines.fold(0, (s, l) => s + l.kg);
  int get pickupCount => lines.map((l) => l.pickupId).toSet().length;

  /// Payload encoded in the QR code. Partners scan it in the web portal.
  String get qrPayload => 'reloop://batch/$id?code=$shortCode';

  Batch copyWith({BatchStatus? status, DateTime? receivedAt, double? receivedKg, double? partnerRatePerKg}) =>
      Batch(
        id: id,
        shortCode: shortCode,
        collectorId: collectorId,
        category: category,
        partnerId: partnerId,
        lines: lines,
        status: status ?? this.status,
        createdAt: createdAt,
        receivedAt: receivedAt ?? this.receivedAt,
        receivedKg: receivedKg ?? this.receivedKg,
        partnerRatePerKg: partnerRatePerKg ?? this.partnerRatePerKg,
      );
}

@immutable
class RecyclingPartner {
  const RecyclingPartner({
    required this.id,
    required this.name,
    required this.address,
    required this.accepts,
    required this.ratesPerKg,
    required this.phone,
    required this.hours,
  });

  final String id;
  final String name;
  final String address;
  final Set<WasteCategory> accepts;
  final Map<WasteCategory, double> ratesPerKg;
  final String phone;
  final String hours;
}

@immutable
class RewardTransaction {
  const RewardTransaction({
    required this.id,
    required this.userId,
    required this.kind,
    required this.points,
    required this.at,
    this.pickupId,
    this.pickupCode,
    this.couponTitle,
  });

  final String id;
  final String userId;
  final RewardKind kind;

  /// Positive for earned/bonus, negative for redeemed.
  final int points;
  final DateTime at;
  final String? pickupId;
  final String? pickupCode;
  final String? couponTitle;
}

/// A reward offered by a local business.
@immutable
class Coupon {
  const Coupon({
    required this.id,
    required this.business,
    required this.area,
    required this.title,
    required this.titleUr,
    required this.terms,
    required this.termsUr,
    required this.pointsCost,
    required this.type,
    required this.validDays,
    this.stock,
  });

  final String id;
  final String business;
  final String area;
  final String title;
  final String titleUr;
  final String terms;
  final String termsUr;
  final int pointsCost;
  final CouponType type;
  final int validDays;

  /// Remaining coupons, null means unlimited.
  final int? stock;
}

/// A coupon the user has redeemed.
@immutable
class UserCoupon {
  const UserCoupon({
    required this.id,
    required this.coupon,
    required this.code,
    required this.redeemedAt,
    required this.expiresAt,
    this.usedAt,
  });

  final String id;
  final Coupon coupon;
  final String code;
  final DateTime redeemedAt;
  final DateTime expiresAt;
  final DateTime? usedAt;

  bool isExpired(DateTime now) => now.isAfter(expiresAt);
}

@immutable
class AppNotification {
  const AppNotification({
    required this.id,
    required this.recipientId,
    required this.kind,
    required this.at,
    this.pickupId,
    this.pickupCode,
    this.batchId,
    this.points,
    this.amount,
    this.read = false,
  });

  final String id;
  final String recipientId;
  final NotificationKind kind;
  final DateTime at;
  final String? pickupId;
  final String? pickupCode;
  final String? batchId;
  final int? points;
  final double? amount;
  final bool read;

  AppNotification markRead() => AppNotification(
        id: id,
        recipientId: recipientId,
        kind: kind,
        at: at,
        pickupId: pickupId,
        pickupCode: pickupCode,
        batchId: batchId,
        points: points,
        amount: amount,
        read: true,
      );
}

/// Aggregated environmental impact for a user.
@immutable
class ImpactSummary {
  const ImpactSummary({
    required this.totalKg,
    required this.byCategory,
    required this.co2Kg,
    required this.pickups,
    required this.cashEarned,
  });

  final double totalKg;
  final Map<WasteCategory, double> byCategory;
  final double co2Kg;
  final int pickups;
  final double cashEarned;
}

/// Collector earnings for a period.
@immutable
class EarningsSummary {
  const EarningsSummary({
    required this.kgCollected,
    required this.paidToUsers,
    required this.receivedFromPartners,
    required this.pendingValue,
    required this.pickups,
    required this.days,
  });

  final double kgCollected;
  final double paidToUsers;
  final double receivedFromPartners;

  /// Estimated partner value of confirmed but undelivered material.
  final double pendingValue;
  final int pickups;
  final List<EarningsDay> days;

  double get margin => receivedFromPartners - paidToUsers;
}

@immutable
class EarningsDay {
  const EarningsDay({required this.day, required this.kg, required this.margin, required this.pickups});
  final DateTime day;
  final double kg;
  final double margin;
  final int pickups;
}

/// Thrown by repositories. The UI shows [message] via localized mapping of [code].
class RepoException implements Exception {
  const RepoException(this.code, [this.message]);

  /// Stable error code: 'network', 'invalid_otp', 'insufficient_points', ...
  final String code;
  final String? message;

  @override
  String toString() => 'RepoException($code${message == null ? '' : ': $message'})';
}
