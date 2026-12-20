import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../app/app_config.dart';
import 'mock/mock_repositories.dart';
import 'mock/mock_store.dart';
import 'repositories/repositories.dart';

/// The single place that chooses data implementations.
///
/// To move to the real API: implement the interfaces in
/// `repositories/repositories.dart` with an HTTP client and return those here.
/// Nothing in `features/` or `shared/` needs to change.

final mockStoreProvider = Provider<MockStore>((ref) => MockStore());

final authRepositoryProvider = Provider<AuthRepository>(
  (ref) => MockAuthRepository(ref.watch(mockStoreProvider), validOtp: AppConfig.demoOtp),
);
final userRepositoryProvider = Provider<UserRepository>((ref) => MockUserRepository(ref.watch(mockStoreProvider)));
final pickupRepositoryProvider = Provider<PickupRepository>((ref) => MockPickupRepository(ref.watch(mockStoreProvider)));
final collectorRepositoryProvider =
    Provider<CollectorRepository>((ref) => MockCollectorRepository(ref.watch(mockStoreProvider)));
final batchRepositoryProvider = Provider<BatchRepository>((ref) => MockBatchRepository(ref.watch(mockStoreProvider)));
final rewardRepositoryProvider = Provider<RewardRepository>((ref) => MockRewardRepository(ref.watch(mockStoreProvider)));
final notificationRepositoryProvider =
    Provider<NotificationRepository>((ref) => MockNotificationRepository(ref.watch(mockStoreProvider)));

/// Emits whenever data changes anywhere (a mutation on this device, or later a
/// push from the server). Query providers watch it so every screen refreshes.
final dataChangesProvider = Provider<Stream<void>>((ref) => ref.watch(mockStoreProvider).changes);

/// Monotonic revision number derived from [dataChangesProvider].
final dataRevisionProvider = NotifierProvider<DataRevision, int>(DataRevision.new);

class DataRevision extends Notifier<int> {
  StreamSubscription<void>? _sub;

  @override
  int build() {
    _sub?.cancel();
    _sub = ref.watch(dataChangesProvider).listen((_) => state = state + 1);
    ref.onDispose(() => _sub?.cancel());
    return 0;
  }

  /// Forces every query to refetch (pull-to-refresh, retry).
  void bump() => state = state + 1;
}
