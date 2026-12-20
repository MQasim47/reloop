import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:reloop/data/mock/mock_store.dart';
import 'package:reloop/data/models/models.dart';
import 'package:reloop/shared/widgets/number_pad.dart';

import 'helpers.dart';

/// Walks the whole loop through the real UI on the seeded mock data:
/// household books → collector accepts and weighs → household confirms →
/// collector batches → partner receives → household is rewarded.
void main() {
  setUpAll(setUpFonts);

  Future<void> signIn(WidgetTester tester, String phone) async {
    await tester.pump(const Duration(milliseconds: 500));
    await tester.pumpAndSettle();
    await tapKey(tester, 'lang-continue');
    for (var i = 0; i < 3; i++) {
      await tapKey(tester, 'onboard-next');
    }
    await tester.enterText(find.byType(TextField).first, phone);
    await tapKey(tester, 'phone-submit');
    await tester.enterText(find.byKey(const Key('otp-input')), '246810');
    await tester.pumpAndSettle();
  }

  Future<void> tapTab(WidgetTester tester, String label) async {
    await tester.tap(find.descendant(of: find.byType(NavigationBar), matching: find.text(label)));
    await tester.pumpAndSettle();
  }

  Future<void> switchAccount(WidgetTester tester, String userId) async {
    await tapTab(tester, 'Profile');
    await tapKey(tester, 'settings-demo');
    await tapKey(tester, 'demo-account-$userId');
  }

  Future<void> padType(WidgetTester tester, String digits) async {
    for (final d in digits.split('')) {
      await tester.tap(find.descendant(of: find.byType(NumberPad), matching: find.text(d)));
      await tester.pump();
    }
    await tester.pumpAndSettle();
  }

  testWidgets('full pickup loop on mock data', (tester) async {
    reduceMotion(tester);
    setScreen(tester);
    final store = await pumpApp(tester, store: MockStore(behavior: MockBehavior.instant()));
    final pointsBefore = store.balanceOf('u_sana');

    // 1. Household books a plastic pickup.
    await signIn(tester, '0300 1234567');
    expect(find.byKey(const Key('home-active')), findsOneWidget);
    await tapKey(tester, 'home-book');
    await tapKey(tester, 'cat-plastic');
    await tapKey(tester, 'book-continue'); // what
    await tapKey(tester, 'book-continue'); // where (first saved address)
    await tester.tap(find.byWidgetPredicate((w) => w.key is ValueKey<String> && (w.key! as ValueKey<String>).value.startsWith('slot-')).first);
    await tester.pumpAndSettle();
    await tapKey(tester, 'book-continue'); // when
    await tapKey(tester, 'book-continue'); // extras
    await tapKey(tester, 'book-continue'); // review → request
    expect(find.byKey(const Key('book-track')), findsOneWidget);

    final booked = store.pickups.values.firstWhere((p) => p.userId == 'u_sana' && p.status == PickupStatus.requested);
    expect(booked.items.single.category, WasteCategory.plastic);
    await tapKey(tester, 'book-track');
    expect(find.text('Pickup ${booked.code}'), findsOneWidget);
    await tester.pageBack();
    await tester.pumpAndSettle();

    // 2. Collector accepts and weighs.
    await switchAccount(tester, 'u_ghulam');
    await tapKey(tester, 'accept-${booked.id}');
    expect(store.pickups[booked.id]!.status, PickupStatus.accepted);
    await tapKey(tester, 'start-weighing');
    await padType(tester, '64');
    await tapKey(tester, 'weigh-submit');
    final weighed = store.pickups[booked.id]!;
    expect(weighed.status, PickupStatus.collected);
    expect(weighed.items.single.actualKg, 64);
    await tester.pageBack();
    await tester.pumpAndSettle();

    // 3. Household confirms the weight from history.
    await switchAccount(tester, 'u_sana');
    await tapTab(tester, 'Pickups');
    await tapKey(tester, 'history-${booked.id}');
    await tapKey(tester, 'detail-confirm');
    expect(find.byKey(const Key('weigh-confirm')), findsOneWidget);
    await tapKey(tester, 'weigh-confirm');
    expect(store.pickups[booked.id]!.status, PickupStatus.confirmed);
    await tapKey(tester, 'weigh-done');
    await tester.pageBack();
    await tester.pumpAndSettle();

    // 4. Collector batches plastic and the partner receives it.
    await switchAccount(tester, 'u_ghulam');
    await tapTab(tester, 'Batches');
    await tapKey(tester, 'create-batch-plastic');
    await tapKey(tester, 'partner-p_poly');
    await tapKey(tester, 'batch-create');
    expect(store.pickups[booked.id]!.status, PickupStatus.inBatch);
    expect(find.byKey(const Key('batch-qr')), findsOneWidget);
    await tapKey(tester, 'batch-simulate-receipt');

    // 5. The loop is closed and points are credited.
    final done = store.pickups[booked.id]!;
    expect(done.status, PickupStatus.rewarded);
    expect(done.pointsEarned, 64 * 10 + 25);
    expect(store.balanceOf('u_sana'), pointsBefore + done.pointsEarned!);
    expect(done.history.map((e) => e.status), [
      PickupStatus.requested,
      PickupStatus.accepted,
      PickupStatus.collected,
      PickupStatus.confirmed,
      PickupStatus.inBatch,
      PickupStatus.delivered,
      PickupStatus.rewarded,
    ]);

    await tester.pageBack();
    await tester.pumpAndSettle();
    await switchAccount(tester, 'u_sana');
    await tapTab(tester, 'Pickups');
    await tapKey(tester, 'history-${booked.id}');
    expect(find.text('LOOP CLOSED'), findsOneWidget);
  });
}
