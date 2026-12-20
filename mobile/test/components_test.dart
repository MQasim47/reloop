import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:reloop/app/router.dart';
import 'package:reloop/app/session.dart';
import 'package:reloop/data/models/models.dart';
import 'package:reloop/data/rules.dart';
import 'package:reloop/shared/widgets/widgets.dart';

import 'helpers.dart';

void main() {
  setUpAll(setUpFonts);

  group('AppButton', () {
    testWidgets('fires onPressed and ignores taps while loading', (tester) async {
      var taps = 0;
      await tester.pumpWidget(wrap(AppButton(label: 'Request pickup', onPressed: () => taps++)));
      await tester.tap(find.text('Request pickup'));
      expect(taps, 1);

      await tester.pumpWidget(wrap(AppButton(label: 'Request pickup', loading: true, onPressed: () => taps++)));
      await tester.tap(find.byType(AppButton));
      expect(taps, 1);
      expect(find.byType(CircularProgressIndicator), findsOneWidget);
    });

    testWidgets('meets the 52/60 dp height targets', (tester) async {
      await tester.pumpWidget(wrap(Column(children: [
        AppButton(key: const Key('md'), label: 'A', onPressed: () {}),
        AppButton(key: const Key('lg'), label: 'B', size: AppButtonSize.lg, onPressed: () {}),
      ])));
      expect(tester.getSize(find.byKey(const Key('md'))).height, greaterThanOrEqualTo(52));
      expect(tester.getSize(find.byKey(const Key('lg'))).height, greaterThanOrEqualTo(60));
    });
  });

  testWidgets('StatusChip shows a localized label in English and Urdu', (tester) async {
    await tester.pumpWidget(wrap(const StatusChip(PickupStatus.collected)));
    expect(find.text('Weighed'), findsOneWidget);
    await tester.pumpWidget(wrap(const StatusChip(PickupStatus.collected), locale: const Locale('ur')));
    await tester.pumpAndSettle();
    expect(find.text('تولا گیا'), findsOneWidget);
  });

  group('LoopTracker', () {
    testWidgets('shows the current step', (tester) async {
      reduceMotion(tester);
      await tester.pumpWidget(wrap(const LoopTracker(status: PickupStatus.confirmed)));
      await tester.pumpAndSettle();
      expect(find.text('STEP 4 OF 7'), findsOneWidget);
      expect(find.text('Confirmed'), findsOneWidget);
    });

    testWidgets('closes the loop with points when rewarded', (tester) async {
      reduceMotion(tester);
      await tester.pumpWidget(wrap(const LoopTracker(status: PickupStatus.rewarded, points: 120), dark: true));
      await tester.pumpAndSettle();
      expect(find.text('LOOP CLOSED'), findsOneWidget);
      expect(find.text('+120 pts'), findsOneWidget);
    });

    testWidgets('pulses while finding a collector and stops under reduced motion', (tester) async {
      await tester.pumpWidget(wrap(const LoopTracker(status: PickupStatus.requested)));
      await tester.pump(const Duration(milliseconds: 500));
      expect(tester.binding.hasScheduledFrame, isTrue);
      reduceMotion(tester);
      await tester.pumpWidget(wrap(const LoopTracker(key: Key('b'), status: PickupStatus.requested)));
      await tester.pumpAndSettle();
      expect(tester.binding.hasScheduledFrame, isFalse);
    });
  });

  testWidgets('WeightDisplay settles on the recorded value', (tester) async {
    await tester.pumpWidget(wrap(const WeightDisplay(kg: 12.5, estimatedKg: 10)));
    await tester.pumpAndSettle();
    expect(find.text('12.5'), findsOneWidget);
  });

  group('NumberPad', () {
    Future<String> type(WidgetTester tester, List<String> keys) async {
      var value = '';
      await tester.pumpWidget(wrap(StatefulBuilder(
        builder: (context, setState) => SizedBox(
          width: 360,
          child: NumberPad(value: value, onChanged: (v) => setState(() => value = v)),
        ),
      )));
      for (final k in keys) {
        if (k == 'back') {
          await tester.tap(find.byIcon(Icons.backspace_outlined));
        } else {
          await tester.tap(find.text(k));
        }
        await tester.pump();
      }
      return value;
    }

    testWidgets('allows one decimal place', (tester) async {
      expect(await type(tester, ['1', '2', '.', '5', '7']), '12.5');
    });

    testWidgets('backspace removes the last digit', (tester) async {
      expect(await type(tester, ['8', '4', 'back']), '8');
    });

    testWidgets('rejects values above the maximum', (tester) async {
      expect(await type(tester, ['9', '9', '9', '9']), '999');
    });
  });

  testWidgets('QuantityStepper steps within bounds', (tester) async {
    var v = 0.5;
    await tester.pumpWidget(wrap(StatefulBuilder(
      builder: (context, setState) => QuantityStepper(value: v, min: 0.5, onChanged: (n) => setState(() => v = n)),
    )));
    await tester.tap(find.byIcon(Icons.remove_rounded));
    await tester.pump();
    expect(v, 0.5);
    await tester.tap(find.byIcon(Icons.add_rounded));
    await tester.pump();
    await tester.tap(find.byIcon(Icons.add_rounded));
    await tester.pump();
    expect(v, 1.5);
  });

  testWidgets('CategoryTile reveals the kg stepper when selected', (tester) async {
    var selected = false;
    await tester.pumpWidget(wrap(StatefulBuilder(
      builder: (context, setState) => SizedBox(
        width: 360,
        child: CategoryTile(
          category: WasteCategory.glass,
          selected: selected,
          kg: 5,
          onToggle: () => setState(() => selected = !selected),
          onKgChanged: (_) {},
        ),
      ),
    )));
    expect(find.byType(QuantityStepper), findsNothing);
    await tester.tap(find.text('Glass'));
    await tester.pumpAndSettle();
    expect(find.byType(QuantityStepper), findsOneWidget);
  });

  testWidgets('OtpField completes after six digits', (tester) async {
    String? code;
    await tester.pumpWidget(wrap(SizedBox(width: 360, child: OtpField(onCompleted: (c) => code = c))));
    await tester.enterText(find.byKey(const Key('otp-input')), '246810');
    expect(code, '246810');
  });

  testWidgets('EmptyState and ErrorState offer one action', (tester) async {
    var retried = false;
    await tester.pumpWidget(wrap(ErrorState(error: const RepoException('network'), onRetry: () => retried = true)));
    expect(find.textContaining('Check your connection'), findsOneWidget);
    await tester.tap(find.text('Try again'));
    expect(retried, isTrue);
  });

  test('PhoneField.normalize accepts common Pakistani formats', () {
    expect(PhoneField.normalize('0300 1234567'), '+923001234567');
    expect(PhoneField.normalize('300-1234567'), '+923001234567');
    expect(PhoneField.normalize('+92 300 1234567'), '+923001234567');
    expect(PhoneField.normalize('021 1234567'), isNull);
    expect(PhoneField.normalize('0300 123'), isNull);
  });

  test('points: per-kg rate by material plus the loop bonus', () {
    final items = [
      const PickupItem(category: WasteCategory.plastic, estimatedKg: 5, actualKg: 6.5, ratePerKg: 70),
      const PickupItem(category: WasteCategory.ewaste, estimatedKg: 2, actualKg: 2, ratePerKg: 190),
    ];
    expect(Rules.pointsFor(items), 65 + 30 + Rules.loopBonus);
  });

  group('redirectFor', () {
    final household = AppUser(id: 'u', name: 'Sana Memon', phone: '+923001234567', role: UserRole.household, joinedAt: DateTime(2026));
    final collectorUser = AppUser(id: 'c', name: 'Ghulam', phone: '+923017654321', role: UserRole.collector, joinedAt: DateTime(2026));
    Collector col(CollectorVerification v) => Collector(
          id: 'col',
          userId: 'c',
          name: 'Ghulam',
          phone: '+923017654321',
          verification: v,
          vehicle: 'Handcart',
          area: 'Housing Society',
          rating: 4,
          completedPickups: 1,
          cnicLast4: '1234',
          base: const GeoPoint(0, 0),
        );

    test('walks first launch in order', () {
      expect(redirectFor(const Session(), '/home'), '/splash');
      expect(redirectFor(const Session(splashDone: true), '/home'), '/welcome/language');
      expect(redirectFor(const Session(splashDone: true, languageChosen: true), '/home'), '/welcome/intro');
      expect(redirectFor(const Session(splashDone: true, languageChosen: true, onboardingDone: true), '/home'), '/auth/phone');
    });

    test('keeps roles in their own app', () {
      final h = Session(splashDone: true, languageChosen: true, onboardingDone: true, user: household);
      expect(redirectFor(h, '/c/today'), '/home');
      expect(redirectFor(h, '/rewards'), isNull);

      final c = Session(splashDone: true, languageChosen: true, onboardingDone: true, user: collectorUser, collector: col(CollectorVerification.verified));
      expect(redirectFor(c, '/home'), '/c/today');
      expect(redirectFor(c, '/c/batches'), isNull);
      expect(redirectFor(c, '/notifications'), isNull);

      final pending = Session(splashDone: true, languageChosen: true, onboardingDone: true, user: collectorUser, collector: col(CollectorVerification.pending));
      expect(redirectFor(pending, '/c/today'), '/c/verify');
      expect(redirectFor(pending, '/demo'), isNull);
    });
  });
}
