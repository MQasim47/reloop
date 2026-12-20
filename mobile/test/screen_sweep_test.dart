import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:reloop/app/app.dart';
import 'package:reloop/app/router.dart';
import 'package:reloop/app/session.dart';

import 'helpers.dart';

/// Renders every screen across themes, languages (incl. RTL), phone and
/// tablet sizes and 1.3× text, and fails on any overflow or exception.
///
/// Screenshots: flutter test test/screen_sweep_test.dart --update-goldens --dart-define=SCREENSHOTS=true
/// writes PNGs to test/screenshots/ (git-ignored) for visual review.
const _screenshots = bool.fromEnvironment('SCREENSHOTS');

class _Config {
  const _Config(this.name, {required this.locale, required this.dark, required this.size, this.textScale = 1});
  final String name;
  final String locale;
  final bool dark;
  final Size size;
  final double textScale;
}

const _configs = [
  _Config('en-light-390', locale: 'en', dark: false, size: Size(390, 844)),
  _Config('ur-dark-360-x1.3', locale: 'ur', dark: true, size: Size(360, 720), textScale: 1.3),
  _Config('ur-light-360', locale: 'ur', dark: false, size: Size(360, 720)),
  _Config('en-dark-360-x1.3', locale: 'en', dark: true, size: Size(360, 720), textScale: 1.3),
  _Config('en-light-tablet', locale: 'en', dark: false, size: Size(800, 1280)),
];

const _household = [
  '/home',
  '/history',
  '/rewards',
  '/profile',
  '/book',
  '/pickup/pk_2398',
  '/pickup/pk_2398/confirm',
  '/pickup/pk_2252',
  '/pickup/pk_2239',
  '/pickup/pk_2240',
  '/rewards/coupons',
  '/rewards/history',
  '/notifications',
  '/profile/addresses',
  '/help',
  '/demo',
];

const _collector = [
  '/c/today',
  '/c/batches',
  '/c/earnings',
  '/c/profile',
  '/c/request/pk_2402',
  '/c/pickup/pk_2399',
  '/c/pickup/pk_2399/weigh',
  '/c/pickup/pk_2398',
  '/c/collected',
  '/c/batch/new',
  '/c/batch/b_metal_1',
  '/c/batch/b_paper_1',
  '/notifications',
];

void main() {
  setUpAll(setUpFonts);

  for (final cfg in _configs) {
    testWidgets('all screens render cleanly: ${cfg.name}', (tester) async {
      reduceMotion(tester);
      setScreen(tester, size: cfg.size, textScale: cfg.textScale);
      await pumpApp(tester);
      final container = ProviderScope.containerOf(tester.element(find.byType(ReloopApp)));
      container.read(settingsProvider.notifier)
        ..setLocale(Locale(cfg.locale))
        ..setThemeMode(cfg.dark ? ThemeMode.dark : ThemeMode.light);
      final router = container.read(routerProvider);
      final failures = <String>[];

      Future<void> check(String name) async {
        final e = tester.takeException();
        if (e != null) failures.add('$name: $e');
        if (_screenshots) {
          await expectLater(find.byType(ReloopApp), matchesGoldenFile('screenshots/${cfg.name}/$name.png'));
        }
      }

      Future<void> visit(String route) async {
        router.go(route);
        await tester.pumpAndSettle();
        await check(route.replaceAll('/', '_'));
      }

      // Signed out.
      await tester.pump(const Duration(milliseconds: 500));
      await tester.pumpAndSettle();
      await visit('/welcome/language');
      container.read(sessionProvider.notifier).chooseLanguageDone();
      await visit('/welcome/intro');
      container.read(sessionProvider.notifier).finishOnboarding();
      await visit('/auth/phone');

      // Household.
      await container.read(sessionProvider.notifier).switchToDemoAccount('u_sana');
      for (final r in _household) {
        await visit(r);
      }
      // Walk the booking steps.
      router.go('/home');
      await tester.pumpAndSettle();
      unawaited(router.push('/book'));
      await tester.pumpAndSettle();
      await tapKey(tester, 'cat-paper');
      await tapKey(tester, 'cat-ewaste');
      await check('book_1_what');
      for (final step in ['2_where', '3_when', '4_extras', '5_review']) {
        await tapKey(tester, 'book-continue');
        if (step == '3_when') {
          await tester.tap(find.byWidgetPredicate((w) => w.key is ValueKey<String> && (w.key! as ValueKey<String>).value.startsWith('slot-')).first);
          await tester.pumpAndSettle();
        }
        await check('book_$step');
      }

      // Pending collector.
      await container.read(sessionProvider.notifier).switchToDemoAccount('u_nadeem');
      await visit('/c/verify');

      // Verified collector.
      await container.read(sessionProvider.notifier).switchToDemoAccount('u_ghulam');
      for (final r in _collector) {
        await visit(r);
      }

      expect(failures, isEmpty, reason: failures.join('\n'));
    });
  }

  testWidgets('animated screens run without errors when motion is on', (tester) async {
    setScreen(tester);
    final store = await pumpApp(tester);
    await tester.pump(const Duration(milliseconds: 1600));
    final container = ProviderScope.containerOf(tester.element(find.byType(ReloopApp)));
    await container.read(sessionProvider.notifier).switchToDemoAccount('u_farah');
    final router = container.read(routerProvider);
    final requested = store.pickups.values.firstWhere((p) => p.userId == 'u_farah' && p.status.name == 'requested');
    for (final r in ['/home', '/pickup/${requested.id}', '/rewards', '/pickup/pk_2252']) {
      router.go(r);
      for (var i = 0; i < 20; i++) {
        await tester.pump(const Duration(milliseconds: 100));
      }
      expect(tester.takeException(), isNull, reason: r);
    }
    // Leave the looping pulse screen so no animation outlives the test.
    router.go('/profile');
    await tester.pumpAndSettle();
  });
}
