import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:reloop/app/app.dart';
import 'package:reloop/core/theme/app_theme.dart';
import 'package:reloop/data/mock/mock_store.dart';
import 'package:reloop/data/providers.dart';
import 'package:reloop/l10n/gen/app_localizations.dart';

/// Fonts come from bundled assets; never hit the network in tests.
void setUpFonts() {
  GoogleFonts.config.allowRuntimeFetching = false;
}

/// Turns reduced motion on so looping animations (pulse, shimmer) stop and
/// pumpAndSettle can finish.
void reduceMotion(WidgetTester tester) {
  tester.platformDispatcher.accessibilityFeaturesTestValue = const FakeAccessibilityFeatures(disableAnimations: true);
  addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
}

void setScreen(WidgetTester tester, {Size size = const Size(390, 844), double textScale = 1}) {
  tester.view.physicalSize = size * 3;
  tester.view.devicePixelRatio = 3;
  tester.platformDispatcher.textScaleFactorTestValue = textScale;
  addTearDown(() {
    tester.view.resetPhysicalSize();
    tester.view.resetDevicePixelRatio();
    tester.platformDispatcher.clearTextScaleFactorTestValue();
  });
}

/// Pumps the whole app on an instant, seeded mock store.
Future<MockStore> pumpApp(WidgetTester tester, {MockStore? store}) async {
  final s = store ?? MockStore(behavior: MockBehavior.instant());
  await tester.pumpWidget(
    ProviderScope(
      overrides: [mockStoreProvider.overrideWithValue(s)],
      child: const ReloopApp(),
    ),
  );
  return s;
}

/// Wraps a single widget with theme and localizations for component tests.
Widget wrap(Widget child, {Locale locale = const Locale('en'), bool dark = false}) {
  final urdu = locale.languageCode == 'ur';
  return MaterialApp(
    locale: locale,
    supportedLocales: AppLocalizations.supportedLocales,
    localizationsDelegates: const [
      AppLocalizations.delegate,
      GlobalMaterialLocalizations.delegate,
      GlobalWidgetsLocalizations.delegate,
      GlobalCupertinoLocalizations.delegate,
    ],
    theme: dark ? AppTheme.dark(urdu: urdu) : AppTheme.light(urdu: urdu),
    home: Scaffold(body: Center(child: child)),
  );
}

/// Taps the widget with [key], scrolling it into view first.
Future<void> tapKey(WidgetTester tester, String key) async {
  final f = find.byKey(Key(key));
  await tester.ensureVisible(f.first);
  await tester.pumpAndSettle();
  await tester.tap(f.first);
  await tester.pumpAndSettle();
}
