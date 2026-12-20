import 'dart:math';

import '../geo.dart';
import '../models/models.dart';
import '../repositories/repositories.dart';
import '../rules.dart';
import 'mock_store.dart';

class MockAuthRepository implements AuthRepository {
  MockAuthRepository(this.db, {required this.validOtp});
  final MockStore db;
  final String validOtp;

  @override
  Future<void> requestOtp(String phone) => db.run(() {
        if (!RegExp(r'^\+923\d{9}$').hasMatch(phone)) {
          throw const RepoException('invalid_phone');
        }
      });

  @override
  Future<AppUser?> verifyOtp(String phone, String code) => db.run(() {
        if (code != validOtp) throw const RepoException('invalid_otp');
        for (final u in db.users.values) {
          if (u.phone == phone) return u;
        }
        return null;
      });

  @override
  Future<AppUser> register({
    required String phone,
    required String name,
    required UserRole role,
    bool isBusiness = false,
    String? businessName,
  }) =>
      db.run(() {
        final id = db.nextId('u');
        final user = AppUser(
          id: id,
          name: name.trim(),
          phone: phone,
          role: role,
          isBusiness: isBusiness,
          businessName: businessName,
          joinedAt: db.now(),
        );
        db.users[id] = user;
        if (role == UserRole.household) {
          db.rewards.insert(
            0,
            RewardTransaction(id: db.nextId('rw'), userId: id, kind: RewardKind.bonus, points: Rules.welcomeBonus, at: db.now()),
          );
        }
        db.touch();
        return user;
      });

  @override
  Future<void> signOut() => db.run(() {});
}

class MockUserRepository implements UserRepository {
  MockUserRepository(this.db);
  final MockStore db;

  AppUser _get(String id) => db.users[id] ?? (throw const RepoException('not_found'));

  @override
  Future<AppUser> byId(String userId) => db.run(() => _get(userId));

  @override
  Future<AppUser> updateName(String userId, String name) => db.run(() {
        final u = _get(userId).copyWith(name: name.trim());
        db.users[userId] = u;
        db.touch();
        return u;
      });

  @override
  Future<AppUser> saveAddress(String userId, Address address) => db.run(() {
        final u = _get(userId);
        final list = [...u.addresses];
        final i = list.indexWhere((a) => a.id == address.id);
        if (i >= 0) {
          list[i] = address;
        } else {
          list.add(address);
        }
        final updated = u.copyWith(addresses: list);
        db.users[userId] = updated;
        db.touch();
        return updated;
      });

  @override
  Future<AppUser> removeAddress(String userId, String addressId) => db.run(() {
        final u = _get(userId);
        final updated = u.copyWith(addresses: u.addresses.where((a) => a.id != addressId).toList());
        db.users[userId] = updated;
        db.touch();
        return updated;
      });

  @override
  Future<ImpactSummary> impact(String userId) => db.run(() {
        final mine = db.pickups.values.where(
          (p) => p.userId == userId && p.status.loopIndex >= PickupStatus.confirmed.loopIndex,
        );
        final by = <WasteCategory, double>{};
        var co2 = 0.0;
        var cash = 0.0;
        for (final p in mine) {
          cash += p.totalAmount;
          for (final i in p.items) {
            final kg = i.actualKg ?? 0;
            by[i.category] = (by[i.category] ?? 0) + kg;
            co2 += kg * (Rules.co2PerKg[i.category] ?? 0);
          }
        }
        return ImpactSummary(
          totalKg: by.values.fold(0, (a, b) => a + b),
          byCategory: by,
          co2Kg: co2,
          pickups: mine.length,
          cashEarned: cash,
        );
      });
}

class MockPickupRepository implements PickupRepository {
  MockPickupRepository(this.db);
  final MockStore db;

  Pickup _get(String id) => db.pickups[id] ?? (throw const RepoException('not_found'));

  @override
  Future<Map<WasteCategory, double>> currentRates() => db.run(() => Rules.householdRates);

  @override
  Future<List<TimeSlot>> availableSlots(DateTime from) => db.run(() {
        final slots = <TimeSlot>[];
        for (var d = 0; d < 4; d++) {
          final day = DateTime(from.year, from.month, from.day).add(Duration(days: d));
          for (final h in const [9, 11, 14, 16]) {
            final start = DateTime(day.year, day.month, day.day, h);
            if (start.isAfter(from.add(const Duration(minutes: 90)))) {
              slots.add(TimeSlot(start, start.add(const Duration(hours: 2))));
            }
          }
        }
        return slots;
      });

  @override
  Future<Pickup> book(String userId, PickupRequest r) => db.run(() {
        if (r.items.isEmpty) throw const RepoException('no_items');
        final user = db.users[userId] ?? (throw const RepoException('not_found'));
        final id = db.nextId('pk');
        final t = db.now();
        final p = Pickup(
          id: id,
          code: db.nextPickupCode(),
          userId: userId,
          userName: user.name,
          userPhone: user.phone,
          items: r.items,
          address: r.address,
          slot: r.slot,
          photoPath: r.photoPath,
          notes: (r.notes?.trim().isEmpty ?? true) ? null : r.notes!.trim(),
          status: PickupStatus.requested,
          history: [StatusEvent(PickupStatus.requested, t)],
          createdAt: t,
        );
        db.pickups[id] = p;
        for (final c in db.collectors.values.where((c) => c.verification == CollectorVerification.verified)) {
          db.notify(AppNotification(
            id: db.nextId('n'),
            recipientId: c.userId,
            kind: NotificationKind.newRequest,
            at: t,
            pickupId: id,
            pickupCode: p.code,
          ));
        }
        db.touch();
        return p;
      });

  @override
  Future<List<Pickup>> forUser(String userId) => db.run(() {
        final list = db.pickups.values.where((p) => p.userId == userId).toList()
          ..sort((a, b) => b.createdAt.compareTo(a.createdAt));
        return list;
      });

  @override
  Future<Pickup> byId(String pickupId) => db.run(() => _get(pickupId));

  @override
  Future<Pickup> cancel(String pickupId) => db.run(() {
        final p = _get(pickupId);
        if (p.status != PickupStatus.requested && p.status != PickupStatus.accepted) {
          throw const RepoException('cannot_cancel');
        }
        final out = p.advance(PickupStatus.cancelled, db.now());
        db.pickups[pickupId] = out;
        db.touch();
        return out;
      });

  @override
  Future<Pickup> confirmWeight(String pickupId) => db.run(() {
        final p = _get(pickupId);
        if (p.status != PickupStatus.collected) throw const RepoException('invalid_state');
        final out = p.advance(PickupStatus.confirmed, db.now()).copyWith(cashPaid: true, clearDispute: true);
        db.pickups[pickupId] = out;
        final collector = db.collectors[p.collectorId];
        if (collector != null) {
          db.collectors[collector.id] = collector.copyWith(completedPickups: collector.completedPickups + 1);
          db.notify(AppNotification(
            id: db.nextId('n'),
            recipientId: collector.userId,
            kind: NotificationKind.pickupConfirmed,
            at: db.now(),
            pickupId: p.id,
            pickupCode: p.code,
            amount: p.totalAmount,
          ));
        }
        db.touch();
        return out;
      });

  @override
  Future<Pickup> dispute(String pickupId, String reason) => db.run(() {
        final p = _get(pickupId);
        if (p.status != PickupStatus.collected) throw const RepoException('invalid_state');
        final out = p.advance(PickupStatus.disputed, db.now(), note: reason).copyWith(disputeReason: reason);
        db.pickups[pickupId] = out;
        final collector = db.collectors[p.collectorId];
        if (collector != null) {
          db.notify(AppNotification(
            id: db.nextId('n'),
            recipientId: collector.userId,
            kind: NotificationKind.pickupDisputed,
            at: db.now(),
            pickupId: p.id,
            pickupCode: p.code,
          ));
        }
        db.touch();
        return out;
      });
}

class MockCollectorRepository implements CollectorRepository {
  MockCollectorRepository(this.db);
  final MockStore db;

  Collector _get(String id) => db.collectors[id] ?? (throw const RepoException('not_found'));

  @override
  Future<Collector?> forUser(String userId) => db.run(() {
        for (final c in db.collectors.values) {
          if (c.userId == userId) return c;
        }
        return null;
      });

  @override
  Future<Collector> byId(String collectorId) => db.run(() => _get(collectorId));

  @override
  Future<Collector> apply({
    required String userId,
    required String name,
    required String phone,
    required String vehicle,
    required String area,
    required String cnicLast4,
  }) =>
      db.run(() {
        final c = Collector(
          id: db.nextId('c'),
          userId: userId,
          name: name,
          phone: phone,
          verification: CollectorVerification.pending,
          vehicle: vehicle,
          area: area,
          rating: 0,
          completedPickups: 0,
          cnicLast4: cnicLast4,
          base: const GeoPoint(26.2442, 68.4100),
        );
        db.collectors[c.id] = c;
        db.notify(AppNotification(id: db.nextId('n'), recipientId: userId, kind: NotificationKind.verification, at: db.now()));
        db.touch();
        return c;
      });

  @override
  Future<Collector> setOnline(String collectorId, bool online) => db.run(() {
        final c = _get(collectorId).copyWith(isOnline: online);
        db.collectors[collectorId] = c;
        db.touch();
        return c;
      });

  @override
  Future<List<NearbyRequest>> nearbyRequests(String collectorId) => db.run(() {
        final c = _get(collectorId);
        if (c.verification != CollectorVerification.verified) return const <NearbyRequest>[];
        final hidden = db.declined[collectorId] ?? const <String>{};
        final list = db.pickups.values
            .where((p) => p.status == PickupStatus.requested && !hidden.contains(p.id))
            .map((p) => NearbyRequest(p, distanceKm(c.base, p.address.location)))
            .toList()
          ..sort((a, b) => a.distanceKm.compareTo(b.distanceKm));
        return list;
      });

  @override
  Future<Pickup> accept(String collectorId, String pickupId) => db.run(() {
        final p = db.pickups[pickupId] ?? (throw const RepoException('not_found'));
        if (p.status != PickupStatus.requested) throw const RepoException('already_taken');
        final out = p.advance(PickupStatus.accepted, db.now()).copyWith(collectorId: collectorId);
        db.pickups[pickupId] = out;
        db.notify(AppNotification(
          id: db.nextId('n'),
          recipientId: p.userId,
          kind: NotificationKind.pickupAccepted,
          at: db.now(),
          pickupId: p.id,
          pickupCode: p.code,
        ));
        db.touch();
        return out;
      });

  @override
  Future<void> decline(String collectorId, String pickupId) => db.run(() {
        (db.declined[collectorId] ??= <String>{}).add(pickupId);
        db.touch();
      });

  @override
  Future<List<Pickup>> assigned(String collectorId) => db.run(() {
        final list = db.pickups.values.where((p) => p.collectorId == collectorId).toList()
          ..sort((a, b) => (b.history.last.at).compareTo(a.history.last.at));
        return list;
      });

  @override
  Future<Pickup> recordWeights(String pickupId, List<PickupItem> items) => db.run(() {
        final p = db.pickups[pickupId] ?? (throw const RepoException('not_found'));
        if (p.status != PickupStatus.accepted && p.status != PickupStatus.disputed) {
          throw const RepoException('invalid_state');
        }
        if (items.any((i) => (i.actualKg ?? 0) <= 0 || (i.ratePerKg ?? 0) <= 0)) {
          throw const RepoException('invalid_weight');
        }
        final out = p.copyWith(items: items, clearDispute: true).advance(PickupStatus.collected, db.now());
        db.pickups[pickupId] = out;
        db.notify(AppNotification(
          id: db.nextId('n'),
          recipientId: p.userId,
          kind: NotificationKind.weightRecorded,
          at: db.now(),
          pickupId: p.id,
          pickupCode: p.code,
          amount: out.totalAmount,
        ));
        db.touch();
        return out;
      });

  @override
  Future<EarningsSummary> earnings(String collectorId, {int days = 7}) => db.run(() {
        final t = db.now();
        final start = DateTime(t.year, t.month, t.day).subtract(Duration(days: days - 1));
        final mine = db.pickups.values.where(
          (p) => p.collectorId == collectorId && p.status.loopIndex >= PickupStatus.confirmed.loopIndex,
        );
        final inRange = mine.where((p) => !(p.timeOf(PickupStatus.confirmed) ?? p.createdAt).isBefore(start));
        final paid = inRange.fold<double>(0, (s, p) => s + p.totalAmount);
        final kg = inRange.fold<double>(0, (s, p) => s + p.actualKg);
        final received = db.batches.values.where(
          (b) => b.collectorId == collectorId && b.status == BatchStatus.received && !b.receivedAt!.isBefore(start),
        );
        final income = received.fold<double>(0, (s, b) => s + (b.receivedKg ?? b.totalKg) * (b.partnerRatePerKg ?? 0));
        var pending = 0.0;
        for (final p in mine) {
          for (final i in p.items) {
            final b = db.batches[i.batchId];
            if (b == null || b.status != BatchStatus.received) {
              final best = db.partners.values
                  .map((x) => x.ratesPerKg[i.category] ?? 0)
                  .fold<double>(0, max);
              pending += (i.actualKg ?? 0) * best;
            }
          }
        }
        final dayList = <EarningsDay>[];
        for (var d = 0; d < days; d++) {
          final day = start.add(Duration(days: d));
          final next = day.add(const Duration(days: 1));
          bool inDay(DateTime? x) => x != null && !x.isBefore(day) && x.isBefore(next);
          final dp = inRange.where((p) => inDay(p.timeOf(PickupStatus.confirmed)));
          final db0 = received.where((b) => inDay(b.receivedAt));
          final inc = db0.fold<double>(0, (s, b) => s + (b.receivedKg ?? b.totalKg) * (b.partnerRatePerKg ?? 0));
          final out = dp.fold<double>(0, (s, p) => s + p.totalAmount);
          dayList.add(EarningsDay(
            day: day,
            kg: dp.fold<double>(0, (s, p) => s + p.actualKg),
            margin: inc - out,
            pickups: dp.length,
          ));
        }
        return EarningsSummary(
          kgCollected: kg,
          paidToUsers: paid,
          receivedFromPartners: income,
          pendingValue: pending,
          pickups: inRange.length,
          days: dayList,
        );
      });
}

class MockBatchRepository implements BatchRepository {
  MockBatchRepository(this.db);
  final MockStore db;

  Batch _get(String id) => db.batches[id] ?? (throw const RepoException('not_found'));

  @override
  Future<List<RecyclingPartner>> partners() => db.run(() => db.partners.values.toList());

  Map<WasteCategory, List<BatchLine>> _batchable(String collectorId) {
    final out = <WasteCategory, List<BatchLine>>{};
    for (final p in db.pickups.values) {
      if (p.collectorId != collectorId || p.status != PickupStatus.confirmed) continue;
      for (final i in p.items) {
        if (i.batchId != null) continue;
        (out[i.category] ??= []).add(BatchLine(pickupId: p.id, pickupCode: p.code, kg: i.actualKg ?? 0));
      }
    }
    return out;
  }

  @override
  Future<Map<WasteCategory, List<BatchLine>>> batchable(String collectorId) => db.run(() => _batchable(collectorId));

  @override
  Future<Batch> create(String collectorId, WasteCategory category, String partnerId) => db.run(() {
        final lines = _batchable(collectorId)[category] ?? const <BatchLine>[];
        if (lines.isEmpty) throw const RepoException('nothing_to_batch');
        final partner = db.partners[partnerId] ?? (throw const RepoException('not_found'));
        if (!partner.accepts.contains(category)) throw const RepoException('partner_rejects');
        final id = db.nextId('b');
        final batch = Batch(
          id: id,
          shortCode: db.shortCode('RL'),
          collectorId: collectorId,
          category: category,
          partnerId: partnerId,
          lines: lines,
          status: BatchStatus.ready,
          createdAt: db.now(),
        );
        db.batches[id] = batch;
        for (final l in lines) {
          final p = db.pickups[l.pickupId]!;
          db.pickups[p.id] = p.copyWith(
            items: p.items.map((i) => i.category == category && i.batchId == null ? i.copyWith(batchId: id) : i).toList(),
          );
          db.syncPickupAfterBatching(p.id);
        }
        db.touch();
        return batch;
      });

  @override
  Future<List<Batch>> forCollector(String collectorId) => db.run(() {
        final list = db.batches.values.where((b) => b.collectorId == collectorId).toList()
          ..sort((a, b) => b.createdAt.compareTo(a.createdAt));
        return list;
      });

  @override
  Future<Batch> byId(String batchId) => db.run(() => _get(batchId));

  @override
  Future<Batch> markInTransit(String batchId) => db.run(() {
        final b = _get(batchId);
        if (b.status != BatchStatus.ready) throw const RepoException('invalid_state');
        final out = b.copyWith(status: BatchStatus.inTransit);
        db.batches[batchId] = out;
        db.touch();
        return out;
      });

  @override
  Future<Batch> confirmReceipt(String batchId, {double? receivedKg}) => db.run(() {
        final b = _get(batchId);
        if (b.status == BatchStatus.received) throw const RepoException('invalid_state');
        final partner = db.partners[b.partnerId]!;
        final out = b.copyWith(
          status: BatchStatus.received,
          receivedAt: db.now(),
          receivedKg: receivedKg ?? b.totalKg,
          partnerRatePerKg: partner.ratesPerKg[b.category],
        );
        db.batches[batchId] = out;
        db.syncPickupsAfterReceipt(out);
        final collector = db.collectors[b.collectorId];
        if (collector != null) {
          db.notify(AppNotification(
            id: db.nextId('n'),
            recipientId: collector.userId,
            kind: NotificationKind.batchReceived,
            at: db.now(),
            batchId: b.id,
          ));
        }
        db.touch();
        return out;
      });
}

class MockRewardRepository implements RewardRepository {
  MockRewardRepository(this.db);
  final MockStore db;

  @override
  Future<int> balance(String userId) => db.run(() => db.balanceOf(userId));

  @override
  Future<List<RewardTransaction>> history(String userId) =>
      db.run(() => db.rewards.where((r) => r.userId == userId).toList());

  @override
  Future<List<Coupon>> catalogue() => db.run(() {
        final list = db.coupons.values.toList()..sort((a, b) => a.pointsCost.compareTo(b.pointsCost));
        return list;
      });

  @override
  Future<UserCoupon> redeem(String userId, String couponId) => db.run(() {
        final c = db.coupons[couponId] ?? (throw const RepoException('not_found'));
        if (c.stock != null && c.stock! <= 0) throw const RepoException('out_of_stock');
        if (db.balanceOf(userId) < c.pointsCost) throw const RepoException('insufficient_points');
        final t = db.now();
        final prefix = c.business.split(' ').take(2).map((w) => w[0]).join().toUpperCase();
        final uc = UserCoupon(
          id: db.nextId('uc'),
          coupon: c,
          code: db.shortCode(prefix),
          redeemedAt: t,
          expiresAt: t.add(Duration(days: c.validDays)),
        );
        (db.userCoupons[userId] ??= []).insert(0, uc);
        if (c.stock != null) {
          db.coupons[c.id] = Coupon(
            id: c.id,
            business: c.business,
            area: c.area,
            title: c.title,
            titleUr: c.titleUr,
            terms: c.terms,
            termsUr: c.termsUr,
            pointsCost: c.pointsCost,
            type: c.type,
            validDays: c.validDays,
            stock: c.stock! - 1,
          );
        }
        db.rewards.insert(
          0,
          RewardTransaction(id: db.nextId('rw'), userId: userId, kind: RewardKind.redeemed, points: -c.pointsCost, at: t, couponTitle: c.title),
        );
        db.notify(AppNotification(id: db.nextId('n'), recipientId: userId, kind: NotificationKind.couponRedeemed, at: t));
        db.touch();
        return uc;
      });

  @override
  Future<List<UserCoupon>> myCoupons(String userId) => db.run(() => [...?db.userCoupons[userId]]);
}

class MockNotificationRepository implements NotificationRepository {
  MockNotificationRepository(this.db);
  final MockStore db;

  @override
  Future<List<AppNotification>> forRecipient(String recipientId) =>
      db.run(() => db.notifications.where((n) => n.recipientId == recipientId).toList());

  @override
  Future<void> markRead(String notificationId) => db.run(() {
        final i = db.notifications.indexWhere((n) => n.id == notificationId);
        if (i >= 0) db.notifications[i] = db.notifications[i].markRead();
        db.touch();
      });

  @override
  Future<void> markAllRead(String recipientId) => db.run(() {
        for (var i = 0; i < db.notifications.length; i++) {
          if (db.notifications[i].recipientId == recipientId) {
            db.notifications[i] = db.notifications[i].markRead();
          }
        }
        db.touch();
      });
}
