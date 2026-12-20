import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../app/session.dart';
import 'models/models.dart';
import 'providers.dart';
import 'repositories/repositories.dart';

/// Read-side providers shared by features. Every query watches
/// [dataRevisionProvider] so it refetches after any mutation.

String _uid(Ref ref) => ref.watch(sessionProvider.select((s) => s.user?.id)) ?? (throw const RepoException('signed_out'));
String _cid(Ref ref) => ref.watch(sessionProvider.select((s) => s.collector?.id)) ?? (throw const RepoException('not_collector'));

// ---- Household ---------------------------------------------------------------

final myPickupsProvider = FutureProvider.autoDispose<List<Pickup>>((ref) {
  ref.watch(dataRevisionProvider);
  return ref.watch(pickupRepositoryProvider).forUser(_uid(ref));
});

final pickupProvider = FutureProvider.autoDispose.family<Pickup, String>((ref, id) {
  ref.watch(dataRevisionProvider);
  return ref.watch(pickupRepositoryProvider).byId(id);
});

final impactProvider = FutureProvider.autoDispose<ImpactSummary>((ref) {
  ref.watch(dataRevisionProvider);
  return ref.watch(userRepositoryProvider).impact(_uid(ref));
});

final ratesProvider = FutureProvider.autoDispose<Map<WasteCategory, double>>((ref) {
  return ref.watch(pickupRepositoryProvider).currentRates();
});

final slotsProvider = FutureProvider.autoDispose<List<TimeSlot>>((ref) {
  return ref.watch(pickupRepositoryProvider).availableSlots(DateTime.now());
});

final pointsBalanceProvider = FutureProvider.autoDispose<int>((ref) {
  ref.watch(dataRevisionProvider);
  return ref.watch(rewardRepositoryProvider).balance(_uid(ref));
});

final rewardHistoryProvider = FutureProvider.autoDispose<List<RewardTransaction>>((ref) {
  ref.watch(dataRevisionProvider);
  return ref.watch(rewardRepositoryProvider).history(_uid(ref));
});

final couponCatalogueProvider = FutureProvider.autoDispose<List<Coupon>>((ref) {
  ref.watch(dataRevisionProvider);
  return ref.watch(rewardRepositoryProvider).catalogue();
});

final myCouponsProvider = FutureProvider.autoDispose<List<UserCoupon>>((ref) {
  ref.watch(dataRevisionProvider);
  return ref.watch(rewardRepositoryProvider).myCoupons(_uid(ref));
});

final currentUserProvider = FutureProvider.autoDispose<AppUser>((ref) {
  ref.watch(dataRevisionProvider);
  return ref.watch(userRepositoryProvider).byId(_uid(ref));
});

// ---- Shared ------------------------------------------------------------------

final notificationsProvider = FutureProvider.autoDispose<List<AppNotification>>((ref) {
  ref.watch(dataRevisionProvider);
  return ref.watch(notificationRepositoryProvider).forRecipient(_uid(ref));
});

final unreadCountProvider = Provider.autoDispose<int>((ref) {
  final list = ref.watch(notificationsProvider).valueOrNull ?? const [];
  return list.where((n) => !n.read).length;
});

final collectorProvider = FutureProvider.autoDispose.family<Collector, String>((ref, id) {
  ref.watch(dataRevisionProvider);
  return ref.watch(collectorRepositoryProvider).byId(id);
});

final partnersProvider = FutureProvider.autoDispose<List<RecyclingPartner>>((ref) {
  return ref.watch(batchRepositoryProvider).partners();
});

// ---- Collector -----------------------------------------------------------------

final nearbyRequestsProvider = FutureProvider.autoDispose<List<NearbyRequest>>((ref) {
  ref.watch(dataRevisionProvider);
  return ref.watch(collectorRepositoryProvider).nearbyRequests(_cid(ref));
});

final assignedPickupsProvider = FutureProvider.autoDispose<List<Pickup>>((ref) {
  ref.watch(dataRevisionProvider);
  return ref.watch(collectorRepositoryProvider).assigned(_cid(ref));
});

final batchableProvider = FutureProvider.autoDispose<Map<WasteCategory, List<BatchLine>>>((ref) {
  ref.watch(dataRevisionProvider);
  return ref.watch(batchRepositoryProvider).batchable(_cid(ref));
});

final myBatchesProvider = FutureProvider.autoDispose<List<Batch>>((ref) {
  ref.watch(dataRevisionProvider);
  return ref.watch(batchRepositoryProvider).forCollector(_cid(ref));
});

final batchProvider = FutureProvider.autoDispose.family<Batch, String>((ref, id) {
  ref.watch(dataRevisionProvider);
  return ref.watch(batchRepositoryProvider).byId(id);
});

final earningsProvider = FutureProvider.autoDispose<EarningsSummary>((ref) {
  ref.watch(dataRevisionProvider);
  return ref.watch(collectorRepositoryProvider).earnings(_cid(ref));
});

/// Any user by id (collectors need the household's name and business flag).
final userByIdProvider = FutureProvider.autoDispose.family<AppUser, String>((ref, id) {
  return ref.watch(userRepositoryProvider).byId(id);
});
