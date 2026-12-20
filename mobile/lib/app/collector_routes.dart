import 'package:flutter/widgets.dart';
import 'package:go_router/go_router.dart';

import '../data/models/models.dart';
import '../features/collector/batch_detail_screen.dart';
import '../features/collector/batches_screen.dart';
import '../features/collector/collected_today_screen.dart';
import '../features/collector/collector_home_screen.dart';
import '../features/collector/collector_pickup_screen.dart';
import '../features/collector/collector_profile_screen.dart';
import '../features/collector/create_batch_screen.dart';
import '../features/collector/earnings_screen.dart';
import '../features/collector/request_detail_screen.dart';
import '../features/collector/verification_screen.dart';
import '../features/collector/weigh_screen.dart';
import '../features/shell/shells.dart';

/// Collector app routes, all under /c.
List<RouteBase> collectorRoutes(GlobalKey<NavigatorState> rootKey) => [
      GoRoute(path: '/c/verify', builder: (_, _) => const VerificationScreen()),
      StatefulShellRoute.indexedStack(
        builder: (_, _, shell) => CollectorShell(shell: shell),
        branches: [
          StatefulShellBranch(routes: [GoRoute(path: '/c/today', builder: (_, _) => const CollectorHomeScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/c/batches', builder: (_, _) => const BatchesScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/c/earnings', builder: (_, _) => const EarningsScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/c/profile', builder: (_, _) => const CollectorProfileScreen())]),
        ],
      ),
      GoRoute(
        path: '/c/request/:id',
        parentNavigatorKey: rootKey,
        builder: (_, s) => RequestDetailScreen(pickupId: s.pathParameters['id']!),
      ),
      GoRoute(
        path: '/c/pickup/:id',
        parentNavigatorKey: rootKey,
        builder: (_, s) => CollectorPickupScreen(pickupId: s.pathParameters['id']!),
        routes: [
          GoRoute(
            path: 'weigh',
            parentNavigatorKey: rootKey,
            builder: (_, s) => WeighScreen(pickupId: s.pathParameters['id']!),
          ),
        ],
      ),
      GoRoute(path: '/c/collected', parentNavigatorKey: rootKey, builder: (_, _) => const CollectedTodayScreen()),
      GoRoute(
        path: '/c/batch/new',
        parentNavigatorKey: rootKey,
        builder: (_, s) {
          final name = s.uri.queryParameters['category'];
          final cat = WasteCategory.values.where((c) => c.name == name).firstOrNull;
          return CreateBatchScreen(initial: cat);
        },
      ),
      GoRoute(
        path: '/c/batch/:id',
        parentNavigatorKey: rootKey,
        builder: (_, s) => BatchDetailScreen(batchId: s.pathParameters['id']!),
      ),
    ];
