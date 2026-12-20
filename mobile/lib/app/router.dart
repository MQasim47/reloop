import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../data/models/models.dart';
import '../features/auth/details_screen.dart';
import '../features/auth/otp_screen.dart';
import '../features/auth/phone_screen.dart';
import '../features/auth/role_screen.dart';
import '../features/booking/book_pickup_screen.dart';
import '../features/history/history_screen.dart';
import '../features/home/home_screen.dart';
import '../features/notifications/notifications_screen.dart';
import '../features/onboarding/language_screen.dart';
import '../features/onboarding/onboarding_screen.dart';
import '../features/onboarding/splash_screen.dart';
import '../features/pickup/pickup_detail_screen.dart';
import '../features/pickup/weight_confirm_screen.dart';
import '../features/profile/addresses_screen.dart';
import '../features/profile/demo_tools_screen.dart';
import '../features/profile/help_screen.dart';
import '../features/profile/profile_screen.dart';
import '../features/rewards/rewards_screen.dart';
import '../features/shell/shells.dart';
import 'collector_routes.dart';
import 'session.dart';

/// Routes available to everyone who is signed in.
const _sharedPrefixes = ['/notifications', '/help', '/demo'];

/// Computes where a session is allowed to be. Pure so it can be unit tested.
String? redirectFor(Session s, String loc) {
  bool at(String prefix) => loc == prefix || loc.startsWith('$prefix/');

  if (!s.splashDone) return loc == '/splash' ? null : '/splash';
  if (!s.languageChosen) return loc == '/welcome/language' ? null : '/welcome/language';
  if (!s.onboardingDone) return loc == '/welcome/intro' ? null : '/welcome/intro';

  if (!s.signedIn) {
    if (s.otpVerified) {
      return (loc == '/auth/role' || loc == '/auth/details') ? null : '/auth/role';
    }
    if (s.pendingPhone != null && loc == '/auth/otp') return null;
    return loc == '/auth/phone' ? null : '/auth/phone';
  }

  final onPublic = at('/splash') || at('/welcome') || at('/auth');

  if (s.isCollector) {
    final verified = s.collector?.verification == CollectorVerification.verified;
    if (!verified) {
      if (loc == '/c/verify' || _sharedPrefixes.any(at)) return null;
      return '/c/verify';
    }
    if (onPublic || !at('/c') && !_sharedPrefixes.any(at) || loc == '/c/verify') return '/c/today';
    return null;
  }

  if (onPublic || at('/c')) return '/home';
  return null;
}

final _rootKey = GlobalKey<NavigatorState>();

final routerProvider = Provider<GoRouter>((ref) {
  final refresh = ValueNotifier<int>(0);
  ref.listen(sessionProvider, (_, _) => refresh.value++);

  final router = GoRouter(
    navigatorKey: _rootKey,
    initialLocation: '/splash',
    refreshListenable: refresh,
    redirect: (context, state) => redirectFor(ref.read(sessionProvider), state.matchedLocation),
    routes: [
      GoRoute(path: '/splash', builder: (_, _) => const SplashScreen()),
      GoRoute(path: '/welcome/language', builder: (_, _) => const LanguageScreen()),
      GoRoute(path: '/welcome/intro', builder: (_, _) => const OnboardingScreen()),
      GoRoute(path: '/auth/phone', builder: (_, _) => const PhoneScreen()),
      GoRoute(path: '/auth/otp', builder: (_, _) => const OtpScreen()),
      GoRoute(path: '/auth/role', builder: (_, _) => const RoleScreen()),
      GoRoute(path: '/auth/details', builder: (_, _) => const DetailsScreen()),

      // Household app.
      StatefulShellRoute.indexedStack(
        builder: (_, _, shell) => UserShell(shell: shell),
        branches: [
          StatefulShellBranch(routes: [GoRoute(path: '/home', builder: (_, _) => const HomeScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/history', builder: (_, _) => const HistoryScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/rewards', builder: (_, _) => const RewardsScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/profile', builder: (_, _) => const ProfileScreen())]),
        ],
      ),
      GoRoute(path: '/book', parentNavigatorKey: _rootKey, builder: (_, _) => const BookPickupScreen()),
      GoRoute(
        path: '/pickup/:id',
        parentNavigatorKey: _rootKey,
        builder: (_, s) => PickupDetailScreen(pickupId: s.pathParameters['id']!),
        routes: [
          GoRoute(
            path: 'confirm',
            parentNavigatorKey: _rootKey,
            builder: (_, s) => WeightConfirmScreen(pickupId: s.pathParameters['id']!),
          ),
        ],
      ),
      GoRoute(path: '/rewards/coupons', parentNavigatorKey: _rootKey, builder: (_, _) => const MyCouponsScreen()),
      GoRoute(path: '/rewards/history', parentNavigatorKey: _rootKey, builder: (_, _) => const PointsHistoryScreen()),
      GoRoute(path: '/profile/addresses', parentNavigatorKey: _rootKey, builder: (_, _) => const AddressesScreen()),

      // Shared.
      GoRoute(path: '/notifications', parentNavigatorKey: _rootKey, builder: (_, _) => const NotificationsScreen()),
      GoRoute(path: '/help', parentNavigatorKey: _rootKey, builder: (_, _) => const HelpScreen()),
      GoRoute(path: '/demo', parentNavigatorKey: _rootKey, builder: (_, _) => const DemoToolsScreen()),

      ...collectorRoutes(_rootKey),
    ],
  );
  ref.onDispose(() {
    router.dispose();
    refresh.dispose();
  });
  return router;
});
