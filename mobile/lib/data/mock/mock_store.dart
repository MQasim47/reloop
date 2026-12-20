import 'dart:async';
import 'dart:math';

import '../models/models.dart';
import '../rules.dart';

/// Behaviour knobs for the mock layer. Tests set latency to zero.
class MockBehavior {
  MockBehavior({
    this.minLatency = const Duration(milliseconds: 350),
    this.maxLatency = const Duration(milliseconds: 900),
    this.failureRate = 0,
    int? seed,
  }) : random = Random(seed);

  Duration minLatency;
  Duration maxLatency;

  /// 0..1 probability that any call fails with a network error.
  double failureRate;
  final Random random;

  static MockBehavior instant() => MockBehavior(minLatency: Duration.zero, maxLatency: Duration.zero, seed: 7);
}

/// In-memory database shared by all mock repositories, so a booking made by a
/// household is visible to collectors and partners on the same device.
class MockStore {
  MockStore({MockBehavior? behavior, DateTime Function()? clock})
      : behavior = behavior ?? MockBehavior(),
        now = clock ?? DateTime.now {
    _seed();
  }

  final MockBehavior behavior;
  final DateTime Function() now;

  final users = <String, AppUser>{};
  final collectors = <String, Collector>{};
  final pickups = <String, Pickup>{};
  final batches = <String, Batch>{};
  final partners = <String, RecyclingPartner>{};
  final rewards = <RewardTransaction>[];
  final coupons = <String, Coupon>{};
  final userCoupons = <String, List<UserCoupon>>{};
  final notifications = <AppNotification>[];

  /// collectorId → declined pickup ids.
  final declined = <String, Set<String>>{};

  final _changes = StreamController<void>.broadcast();
  Stream<void> get changes => _changes.stream;
  void touch() => _changes.add(null);

  int _seq = 2405;
  int _idSeq = 0;
  String nextId(String prefix) => '${prefix}_${++_idSeq}_${now().microsecondsSinceEpoch % 100000}';
  String nextPickupCode() => 'PK-${_seq++}';

  static const _codeChars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  String shortCode(String prefix) {
    final r = behavior.random;
    return '$prefix-${List.generate(4, (_) => _codeChars[r.nextInt(_codeChars.length)]).join()}';
  }

  /// Runs [body] after simulated latency, failing at [MockBehavior.failureRate].
  Future<T> run<T>(T Function() body) async {
    final b = behavior;
    final span = b.maxLatency.inMilliseconds - b.minLatency.inMilliseconds;
    final ms = b.minLatency.inMilliseconds + (span > 0 ? b.random.nextInt(span) : 0);
    if (ms > 0) await Future<void>.delayed(Duration(milliseconds: ms));
    if (b.failureRate > 0 && b.random.nextDouble() < b.failureRate) {
      throw const RepoException('network');
    }
    return body();
  }

  void notify(AppNotification n) => notifications.insert(0, n);

  // ---------------------------------------------------------------------------
  // Domain helpers used by several repositories.

  /// Recomputes a pickup's batch-driven status after its lines change.
  void syncPickupAfterBatching(String pickupId) {
    final p = pickups[pickupId];
    if (p == null || p.status != PickupStatus.confirmed) return;
    if (p.items.every((i) => i.batchId != null)) {
      pickups[pickupId] = p.advance(PickupStatus.inBatch, now());
    }
  }

  /// Marks pickups delivered once every line's batch is received, then credits
  /// the reward. Returns affected pickups.
  List<Pickup> syncPickupsAfterReceipt(Batch batch) {
    final out = <Pickup>[];
    for (final id in batch.lines.map((l) => l.pickupId).toSet()) {
      final p = pickups[id];
      if (p == null || p.status != PickupStatus.inBatch) continue;
      final allReceived = p.items.every((i) => batches[i.batchId]?.status == BatchStatus.received);
      if (!allReceived) continue;
      final t = now();
      final points = Rules.pointsFor(p.items);
      final delivered = p.advance(PickupStatus.delivered, t);
      final rewarded = delivered.advance(PickupStatus.rewarded, t).copyWith(pointsEarned: points);
      pickups[id] = rewarded;
      rewards.insert(
        0,
        RewardTransaction(
          id: nextId('rw'),
          userId: p.userId,
          kind: RewardKind.earned,
          points: points,
          at: t,
          pickupId: p.id,
          pickupCode: p.code,
        ),
      );
      notify(AppNotification(
        id: nextId('n'),
        recipientId: p.userId,
        kind: NotificationKind.pointsEarned,
        at: t,
        pickupId: p.id,
        pickupCode: p.code,
        points: points,
      ));
      out.add(rewarded);
    }
    return out;
  }

  int balanceOf(String userId) =>
      rewards.where((r) => r.userId == userId).fold(0, (s, r) => s + r.points);

  // ---------------------------------------------------------------------------
  // Seed data: Nawabshah pilot.

  void _seed() {
    final t = now();
    DateTime ago({int d = 0, int h = 0, int m = 0}) => t.subtract(Duration(days: d, hours: h, minutes: m));
    DateTime dayAt(DateTime base, int hour) => DateTime(base.year, base.month, base.day, hour);
    TimeSlot slot(DateTime day, int h) => TimeSlot(dayAt(day, h), dayAt(day, h + 2));

    // Partners -----------------------------------------------------------------
    for (final p in const [
      RecyclingPartner(
        id: 'p_poly',
        name: 'Sindh Poly Recyclers',
        address: 'Plot 22, Industrial Area, Hyderabad Road',
        accepts: {WasteCategory.plastic},
        ratesPerKg: {WasteCategory.plastic: 95},
        phone: '+922449370211',
        hours: '9:00–17:00, Mon–Sat',
      ),
      RecyclingPartner(
        id: 'p_paper',
        name: 'Benazirabad Paper & Board',
        address: 'Sakrand Road Industrial Estate',
        accepts: {WasteCategory.paper},
        ratesPerKg: {WasteCategory.paper: 52},
        phone: '+922449370342',
        hours: '8:30–16:30, Mon–Sat',
      ),
      RecyclingPartner(
        id: 'p_metal',
        name: 'Mehran Metal Works',
        address: 'Lohar Gali, Mohni Bazar',
        accepts: {WasteCategory.metal},
        ratesPerKg: {WasteCategory.metal: 165},
        phone: '+923003456781',
        hours: '9:00–19:00, daily',
      ),
      RecyclingPartner(
        id: 'p_glass',
        name: 'Indus Glass Collection Point',
        address: 'Godown 4, Station Road',
        accepts: {WasteCategory.glass},
        ratesPerKg: {WasteCategory.glass: 22},
        phone: '+923133370922',
        hours: '10:00–18:00, Mon–Sat',
      ),
      RecyclingPartner(
        id: 'p_ewaste',
        name: 'SafeCycle E-Waste Desk',
        address: 'Qazi Ahmed Road, near Civil Hospital',
        accepts: {WasteCategory.ewaste, WasteCategory.metal},
        ratesPerKg: {WasteCategory.ewaste: 260, WasteCategory.metal: 150},
        phone: '+923453370418',
        hours: '10:00–17:00, Mon–Fri',
      ),
    ]) {
      partners[p.id] = p;
    }

    // Users --------------------------------------------------------------------
    const homeSana = Address(
      id: 'a_sana_home',
      label: 'Home',
      line1: 'House 14, Street 3',
      area: 'Housing Society',
      landmark: 'Near Jamia Masjid Bilal',
      location: GeoPoint(26.2442, 68.4100),
    );
    const motherSana = Address(
      id: 'a_sana_mother',
      label: "Ammi's house",
      line1: 'Flat 2B, Al-Habib Heights',
      area: 'Kehkashan Colony',
      location: GeoPoint(26.2391, 68.4032),
    );
    AppUser u(String id, String name, String phone, Address a, {bool biz = false, String? bizName, int joinedDays = 120}) =>
        AppUser(
          id: id,
          name: name,
          phone: phone,
          role: UserRole.household,
          isBusiness: biz,
          businessName: bizName,
          addresses: [a],
          joinedAt: ago(d: joinedDays),
        );
    users['u_sana'] = AppUser(
      id: 'u_sana',
      name: 'Sana Memon',
      phone: '+923001234567',
      role: UserRole.household,
      addresses: const [homeSana, motherSana],
      joinedAt: ago(d: 64),
    );
    users['u_farah'] = u('u_farah', 'Farah Abbasi', '+923332145876',
        const Address(id: 'a_farah', label: 'Home', line1: 'House 7-B, Lane 2', area: 'Gulshan-e-Ali Colony', location: GeoPoint(26.2510, 68.4155)));
    users['u_bilal'] = u('u_bilal', 'Bilal Shaikh', '+923123987654',
        const Address(id: 'a_bilal', label: 'Shop', line1: 'Shaikh General Store, Shop 12', area: 'Sakrand Road', landmark: 'Opposite HBL', location: GeoPoint(26.2475, 68.4221)),
        biz: true, bizName: 'Shaikh General Store');
    users['u_imran'] = u('u_imran', 'Imran Soomro', '+923009871234',
        const Address(id: 'a_imran', label: 'Home', line1: 'House 31, Block C', area: 'Muslim Colony', location: GeoPoint(26.2380, 68.4180)));
    users['u_rubina'] = u('u_rubina', 'Rubina Jamali', '+923459012345',
        const Address(id: 'a_rubina', label: 'Home', line1: 'Staff Quarter 18', area: 'QUEST Colony', location: GeoPoint(26.2605, 68.3961)));
    users['u_zubair'] = u('u_zubair', 'Zubair Rajput', '+923218765432',
        const Address(id: 'a_zubair', label: 'Shop', line1: 'Rajput Auto Parts, Shop 4', area: 'Station Road', location: GeoPoint(26.2490, 68.4065)),
        biz: true, bizName: 'Rajput Auto Parts');
    users['u_naila'] = u('u_naila', 'Naila Khaskheli', '+923063344556',
        const Address(id: 'a_naila', label: 'Home', line1: 'House 9, Gali 5', area: 'Ghanghra Mohalla', location: GeoPoint(26.2422, 68.4013)));

    // Collectors ---------------------------------------------------------------
    users['u_ghulam'] = AppUser(
      id: 'u_ghulam',
      name: 'Ghulam Rasool Khoso',
      phone: '+923017654321',
      role: UserRole.collector,
      joinedAt: ago(d: 210),
    );
    users['u_sattar'] = AppUser(
      id: 'u_sattar',
      name: 'Abdul Sattar Lashari',
      phone: '+923024567890',
      role: UserRole.collector,
      joinedAt: ago(d: 180),
    );
    users['u_nadeem'] = AppUser(
      id: 'u_nadeem',
      name: 'Nadeem Mallah',
      phone: '+923035551234',
      role: UserRole.collector,
      joinedAt: ago(d: 2),
    );
    collectors['c_ghulam'] = const Collector(
      id: 'c_ghulam',
      userId: 'u_ghulam',
      name: 'Ghulam Rasool Khoso',
      phone: '+923017654321',
      verification: CollectorVerification.verified,
      vehicle: 'Loader rickshaw',
      area: 'Housing Society',
      rating: 4.8,
      completedPickups: 312,
      cnicLast4: '4471',
      isOnline: true,
      base: GeoPoint(26.2455, 68.4120),
    );
    collectors['c_sattar'] = const Collector(
      id: 'c_sattar',
      userId: 'u_sattar',
      name: 'Abdul Sattar Lashari',
      phone: '+923024567890',
      verification: CollectorVerification.verified,
      vehicle: 'Donkey cart',
      area: 'Mohni Bazar',
      rating: 4.6,
      completedPickups: 188,
      cnicLast4: '9032',
      base: GeoPoint(26.2470, 68.4050),
    );
    collectors['c_nadeem'] = const Collector(
      id: 'c_nadeem',
      userId: 'u_nadeem',
      name: 'Nadeem Mallah',
      phone: '+923035551234',
      verification: CollectorVerification.pending,
      vehicle: 'Motorcycle with cart',
      area: 'Muslim Colony',
      rating: 0,
      completedPickups: 0,
      cnicLast4: '1186',
      base: GeoPoint(26.2380, 68.4180),
    );

    // Coupons ------------------------------------------------------------------
    for (final c in const [
      Coupon(
        id: 'cp_juice',
        business: 'Nawab Juice Corner',
        area: 'Mohni Bazar',
        title: 'Free large mango shake',
        titleUr: 'بڑا مینگو شیک مفت',
        terms: 'One per visit. Valid on all days after 2 pm.',
        termsUr: 'ایک وزٹ پر ایک۔ روزانہ دوپہر 2 بجے کے بعد۔',
        pointsCost: 250,
        type: CouponType.food,
        validDays: 30,
      ),
      Coupon(
        id: 'cp_medical',
        business: 'Al-Shifa Medical Store',
        area: 'Station Road',
        title: '8% off medicines',
        titleUr: 'دواؤں پر 8 فیصد رعایت',
        terms: 'Maximum discount Rs 400. Not valid on infant formula.',
        termsUr: 'زیادہ سے زیادہ رعایت 400 روپے۔ بچوں کے دودھ پر لاگو نہیں۔',
        pointsCost: 300,
        type: CouponType.pharmacy,
        validDays: 45,
      ),
      Coupon(
        id: 'cp_grocery',
        business: 'Raja General Store',
        area: 'Gulshan-e-Ali Colony',
        title: 'Rs 150 off groceries',
        titleUr: 'راشن پر 150 روپے کی چھوٹ',
        terms: 'On a bill of Rs 2,000 or more.',
        termsUr: '2,000 روپے یا زیادہ کے بل پر۔',
        pointsCost: 350,
        type: CouponType.grocery,
        validDays: 30,
      ),
      Coupon(
        id: 'cp_bakery',
        business: 'Mehran Bakers',
        area: 'Housing Society',
        title: 'Rs 200 off any cake',
        titleUr: 'کسی بھی کیک پر 200 روپے کی چھوٹ',
        terms: 'On cakes above Rs 1,500. Order a day in advance.',
        termsUr: '1,500 روپے سے زیادہ کے کیک پر۔ ایک دن پہلے آرڈر کریں۔',
        pointsCost: 400,
        type: CouponType.food,
        validDays: 30,
      ),
      Coupon(
        id: 'cp_laundry',
        business: 'Sparkle Dry Cleaners',
        area: 'Qazi Ahmed Road',
        title: '3 kg washing free',
        titleUr: '3 کلو کپڑوں کی دھلائی مفت',
        terms: 'Wash and fold only. Ready in 48 hours.',
        termsUr: 'صرف دھلائی اور تہہ۔ 48 گھنٹوں میں تیار۔',
        pointsCost: 450,
        type: CouponType.services,
        validDays: 30,
      ),
      Coupon(
        id: 'cp_books',
        business: 'Shah Latif Book Depot',
        area: 'Qazi Ahmed Road',
        title: 'Rs 300 off school books',
        titleUr: 'اسکول کی کتابوں پر 300 روپے کی چھوٹ',
        terms: 'On purchases above Rs 2,500. Stationery included.',
        termsUr: '2,500 روپے سے زیادہ کی خریداری پر۔ اسٹیشنری شامل۔',
        pointsCost: 600,
        type: CouponType.education,
        validDays: 60,
      ),
      Coupon(
        id: 'cp_karahi',
        business: 'Sindh Karahi House',
        area: 'Sakrand Road',
        title: 'Rs 500 off a family karahi',
        titleUr: 'فیملی کڑاہی پر 500 روپے کی چھوٹ',
        terms: 'Dine-in only. Full karahi, chicken or mutton.',
        termsUr: 'صرف ریسٹورنٹ میں۔ فل کڑاہی، چکن یا مٹن۔',
        pointsCost: 900,
        type: CouponType.food,
        validDays: 30,
      ),
      Coupon(
        id: 'cp_tailor',
        business: 'Chandni Tailors',
        area: 'Muslim Colony',
        title: 'One shalwar kameez stitched free',
        titleUr: 'ایک شلوار قمیض کی سلائی مفت',
        terms: 'Plain stitching. Delivery in 7 days.',
        termsUr: 'سادہ سلائی۔ 7 دن میں تیار۔',
        pointsCost: 1200,
        type: CouponType.services,
        validDays: 45,
        stock: 4,
      ),
    ]) {
      coupons[c.id] = c;
    }

    // Pickups ------------------------------------------------------------------
    var codeSeq = 2238;
    Pickup mk({
      required String userId,
      required List<PickupItem> items,
      required DateTime created,
      required PickupStatus upTo,
      String? collectorId = 'c_ghulam',
      String? notes,
      int addressIndex = 0,
      String? code,
      int slotHour = 10,
    }) {
      final user = users[userId]!;
      final history = <StatusEvent>[];
      var at = created;
      final steps = upTo == PickupStatus.cancelled
          ? [PickupStatus.requested, PickupStatus.cancelled]
          : PickupStatus.loop.sublist(0, upTo.loopIndex + 1);
      final gaps = [0, 25, 240, 30, 1440, 1440, 0];
      for (var i = 0; i < steps.length; i++) {
        at = at.add(Duration(minutes: i < gaps.length ? gaps[i] : 60));
        history.add(StatusEvent(steps[i], at));
      }
      final id = 'pk_${codeSeq + 1}';
      return Pickup(
        id: id,
        code: code ?? 'PK-${++codeSeq}',
        userId: userId,
        userName: user.name,
        userPhone: user.phone,
        collectorId: upTo == PickupStatus.requested || upTo == PickupStatus.cancelled ? null : collectorId,
        items: items,
        address: user.addresses[addressIndex],
        slot: slot(created.add(const Duration(hours: 3)), slotHour),
        notes: notes,
        status: upTo,
        history: history,
        createdAt: created,
        pointsEarned: upTo == PickupStatus.rewarded ? Rules.pointsFor(items) : null,
        cashPaid: upTo.loopIndex >= PickupStatus.confirmed.loopIndex,
      );
    }

    PickupItem w(WasteCategory c, double est, double act) =>
        PickupItem(category: c, estimatedKg: est, actualKg: act, ratePerKg: Rules.householdRates[c]);
    PickupItem e(WasteCategory c, double est) => PickupItem(category: c, estimatedKg: est);

    final seeded = <Pickup>[
      // Sana's history, oldest first.
      mk(userId: 'u_sana', created: ago(d: 49), upTo: PickupStatus.rewarded, items: [w(WasteCategory.paper, 20, 22.5)], notes: 'Old newspapers and school notebooks'),
      mk(userId: 'u_sana', created: ago(d: 36), upTo: PickupStatus.cancelled, items: [e(WasteCategory.plastic, 3)]),
      mk(userId: 'u_sana', created: ago(d: 29), upTo: PickupStatus.rewarded, items: [w(WasteCategory.ewaste, 3, 2.8)], notes: 'Two chargers, an old router and a broken mobile'),
      mk(userId: 'u_sana', created: ago(d: 15), upTo: PickupStatus.rewarded, items: [w(WasteCategory.plastic, 5, 5.4), w(WasteCategory.glass, 12, 11)], addressIndex: 1),
      mk(userId: 'u_sana', created: ago(d: 4), upTo: PickupStatus.inBatch, items: [w(WasteCategory.metal, 8, 7.6)], notes: 'Old ceiling fan body and steel utensils'),
      // Ghulam's recent work for other households.
      mk(userId: 'u_imran', created: ago(d: 6), upTo: PickupStatus.rewarded, items: [w(WasteCategory.paper, 12, 12.4)]),
      mk(userId: 'u_naila', created: ago(d: 6, h: 3), upTo: PickupStatus.rewarded, items: [w(WasteCategory.paper, 15, 18)]),
      mk(userId: 'u_bilal', created: ago(d: 5), upTo: PickupStatus.rewarded, items: [w(WasteCategory.paper, 40, 43.5)], notes: 'Flattened cartons'),
      mk(userId: 'u_rubina', created: ago(d: 5, h: 5), upTo: PickupStatus.rewarded, items: [w(WasteCategory.plastic, 6, 6.8)]),
      mk(userId: 'u_farah', created: ago(d: 4, h: 2), upTo: PickupStatus.rewarded, items: [w(WasteCategory.plastic, 8, 7.2)]),
      mk(userId: 'u_zubair', created: ago(d: 3), upTo: PickupStatus.inBatch, items: [w(WasteCategory.metal, 25, 27.3)], notes: 'Brake drums and scrap brackets'),
      mk(userId: 'u_imran', created: ago(d: 2), upTo: PickupStatus.inBatch, items: [w(WasteCategory.metal, 4, 3.9)]),
      // Confirmed today and waiting to be batched.
      mk(userId: 'u_farah', created: ago(h: 9), upTo: PickupStatus.confirmed, items: [w(WasteCategory.plastic, 5, 6.3), w(WasteCategory.paper, 8, 9)]),
      mk(userId: 'u_zubair', created: ago(h: 8), upTo: PickupStatus.confirmed, items: [w(WasteCategory.metal, 15, 18.5)]),
      mk(userId: 'u_naila', created: ago(h: 7), upTo: PickupStatus.confirmed, items: [w(WasteCategory.plastic, 4, 3.6), w(WasteCategory.glass, 6, 7.5)]),
    ];
    for (final p in seeded) {
      pickups[p.id] = p;
    }

    // Active today.
    final sanaActive = Pickup(
      id: 'pk_2398',
      code: 'PK-2398',
      userId: 'u_sana',
      userName: 'Sana Memon',
      userPhone: '+923001234567',
      collectorId: 'c_ghulam',
      items: [
        w(WasteCategory.plastic, 6, 6.5),
        w(WasteCategory.paper, 10, 11.5),
      ],
      address: homeSana,
      slot: slot(t, max(9, min(t.hour - 1, 18))),
      notes: 'Cartons are on the roof. Please ring twice.',
      status: PickupStatus.collected,
      history: [
        StatusEvent(PickupStatus.requested, ago(h: 5)),
        StatusEvent(PickupStatus.accepted, ago(h: 4, m: 40)),
        StatusEvent(PickupStatus.collected, ago(m: 12)),
      ],
      createdAt: ago(h: 5),
    );
    pickups[sanaActive.id] = sanaActive;

    final imranActive = Pickup(
      id: 'pk_2399',
      code: 'PK-2399',
      userId: 'u_imran',
      userName: 'Imran Soomro',
      userPhone: '+923009871234',
      collectorId: 'c_ghulam',
      items: [e(WasteCategory.plastic, 7), e(WasteCategory.metal, 3)],
      address: users['u_imran']!.addresses.first,
      slot: slot(t, max(9, min(t.hour, 18))),
      notes: 'Gate is blue. Call when outside.',
      status: PickupStatus.accepted,
      history: [
        StatusEvent(PickupStatus.requested, ago(h: 3)),
        StatusEvent(PickupStatus.accepted, ago(h: 2, m: 45)),
      ],
      createdAt: ago(h: 3),
    );
    pickups[imranActive.id] = imranActive;

    // Open requests near the collectors.
    Pickup req(String id, String code, String userId, List<PickupItem> items, int minsAgo, {String? notes, int dayOffset = 0}) {
      final user = users[userId]!;
      final day = t.add(Duration(days: dayOffset));
      return Pickup(
        id: id,
        code: code,
        userId: userId,
        userName: user.name,
        userPhone: user.phone,
        items: items,
        address: user.addresses.first,
        slot: slot(day, dayOffset == 0 ? max(9, min(t.hour + 1, 18)) : 11),
        notes: notes,
        status: PickupStatus.requested,
        history: [StatusEvent(PickupStatus.requested, ago(m: minsAgo))],
        createdAt: ago(m: minsAgo),
      );
    }

    for (final p in [
      req('pk_2401', 'PK-2401', 'u_bilal', [e(WasteCategory.paper, 35)], 18, notes: 'Cardboard cartons, already flattened and tied'),
      req('pk_2402', 'PK-2402', 'u_rubina', [e(WasteCategory.ewaste, 2), e(WasteCategory.metal, 5)], 42, notes: 'Old CRT monitor and a pressure cooker'),
      req('pk_2403', 'PK-2403', 'u_naila', [e(WasteCategory.glass, 9)], 65, dayOffset: 1),
      req('pk_2404', 'PK-2404', 'u_farah', [e(WasteCategory.plastic, 4), e(WasteCategory.paper, 6)], 95, dayOffset: 1),
    ]) {
      pickups[p.id] = p;
    }

    // Batches ------------------------------------------------------------------
    void batch(String id, String code, WasteCategory c, String partnerId, BatchStatus status, DateTime created, Iterable<Pickup> from) {
      final lines = <BatchLine>[];
      for (final p in from) {
        final items = p.items.map((i) {
          if (i.category != c) return i;
          lines.add(BatchLine(pickupId: p.id, pickupCode: p.code, kg: i.actualKg ?? 0));
          return i.copyWith(batchId: id);
        }).toList();
        pickups[p.id] = pickups[p.id]!.copyWith(items: items);
      }
      final partner = partners[partnerId]!;
      final kg = lines.fold<double>(0, (s, l) => s + l.kg);
      batches[id] = Batch(
        id: id,
        shortCode: code,
        collectorId: 'c_ghulam',
        category: c,
        partnerId: partnerId,
        lines: lines,
        status: status,
        createdAt: created,
        receivedAt: status == BatchStatus.received ? created.add(const Duration(hours: 5)) : null,
        receivedKg: status == BatchStatus.received ? (kg * 0.99 * 10).roundToDouble() / 10 : null,
        partnerRatePerKg: status == BatchStatus.received ? partner.ratesPerKg[c] : null,
      );
    }

    Iterable<Pickup> byUserStatus(Set<String> userIds, PickupStatus s, WasteCategory c, {DateTime? after}) =>
        pickups.values.where((p) =>
            userIds.contains(p.userId) &&
            p.status == s &&
            p.categories.contains(c) &&
            (after == null || p.createdAt.isAfter(after)));

    final everyone = users.keys.toSet();
    batch('b_paper_1', 'RL-P7K4', WasteCategory.paper, 'p_paper', BatchStatus.received, ago(d: 4),
        byUserStatus(everyone, PickupStatus.rewarded, WasteCategory.paper, after: ago(d: 8)));
    batch('b_plastic_1', 'RL-Q2MX', WasteCategory.plastic, 'p_poly', BatchStatus.received, ago(d: 3),
        byUserStatus(everyone, PickupStatus.rewarded, WasteCategory.plastic, after: ago(d: 8)));
    batch('b_metal_1', 'RL-M9TD', WasteCategory.metal, 'p_metal', BatchStatus.inTransit, ago(h: 20),
        byUserStatus(everyone, PickupStatus.inBatch, WasteCategory.metal));
    // Older rewarded pickups were delivered through earlier batches.
    batch('b_old_paper', 'RL-H3VA', WasteCategory.paper, 'p_paper', BatchStatus.received, ago(d: 45),
        [pickups.values.firstWhere((p) => p.code == 'PK-2239')]);
    batch('b_old_ewaste', 'RL-E5NB', WasteCategory.ewaste, 'p_ewaste', BatchStatus.received, ago(d: 26),
        byUserStatus({'u_sana'}, PickupStatus.rewarded, WasteCategory.ewaste));
    final sanaGlassPickup = byUserStatus({'u_sana'}, PickupStatus.rewarded, WasteCategory.glass).toList();
    batch('b_old_plastic', 'RL-C8WR', WasteCategory.plastic, 'p_poly', BatchStatus.received, ago(d: 12), sanaGlassPickup);
    batch('b_old_glass', 'RL-G4LZ', WasteCategory.glass, 'p_glass', BatchStatus.received, ago(d: 12), sanaGlassPickup);

    // Rewards ------------------------------------------------------------------
    for (final user in users.values.where((u) => u.role == UserRole.household)) {
      rewards.add(RewardTransaction(
        id: nextId('rw'),
        userId: user.id,
        kind: RewardKind.bonus,
        points: Rules.welcomeBonus,
        at: user.joinedAt,
      ));
    }
    for (final p in pickups.values.where((p) => p.status == PickupStatus.rewarded)) {
      rewards.add(RewardTransaction(
        id: nextId('rw'),
        userId: p.userId,
        kind: RewardKind.earned,
        points: p.pointsEarned!,
        at: p.timeOf(PickupStatus.rewarded)!,
        pickupId: p.id,
        pickupCode: p.code,
      ));
    }
    final juice = coupons['cp_juice']!;
    final redeemedAt = ago(d: 10);
    rewards.add(RewardTransaction(
      id: nextId('rw'),
      userId: 'u_sana',
      kind: RewardKind.redeemed,
      points: -juice.pointsCost,
      at: redeemedAt,
      couponTitle: juice.title,
    ));
    rewards.sort((a, b) => b.at.compareTo(a.at));
    userCoupons['u_sana'] = [
      UserCoupon(
        id: 'uc_1',
        coupon: juice,
        code: 'JC-7Q3M',
        redeemedAt: redeemedAt,
        expiresAt: redeemedAt.add(Duration(days: juice.validDays)),
      ),
    ];

    // Notifications --------------------------------------------------------------
    notifications.addAll([
      AppNotification(id: 'n_1', recipientId: 'u_sana', kind: NotificationKind.weightRecorded, at: ago(m: 12), pickupId: 'pk_2398', pickupCode: 'PK-2398', amount: sanaActive.totalAmount),
      AppNotification(id: 'n_2', recipientId: 'u_sana', kind: NotificationKind.pickupAccepted, at: ago(h: 4, m: 40), pickupId: 'pk_2398', pickupCode: 'PK-2398', read: true),
      AppNotification(id: 'n_3', recipientId: 'u_sana', kind: NotificationKind.couponRedeemed, at: redeemedAt, read: true),
      for (final p in pickups.values.where((p) => p.userId == 'u_sana' && p.status == PickupStatus.rewarded))
        AppNotification(id: 'n_r_${p.id}', recipientId: 'u_sana', kind: NotificationKind.pointsEarned, at: p.timeOf(PickupStatus.rewarded)!, pickupId: p.id, pickupCode: p.code, points: p.pointsEarned, read: true),
      AppNotification(id: 'n_c1', recipientId: 'u_ghulam', kind: NotificationKind.newRequest, at: ago(m: 18), pickupId: 'pk_2401', pickupCode: 'PK-2401'),
      AppNotification(id: 'n_c2', recipientId: 'u_ghulam', kind: NotificationKind.newRequest, at: ago(m: 42), pickupId: 'pk_2402', pickupCode: 'PK-2402'),
      AppNotification(id: 'n_c3', recipientId: 'u_ghulam', kind: NotificationKind.batchReceived, at: ago(d: 3, h: -5), batchId: 'b_plastic_1', read: true),
      AppNotification(id: 'n_c4', recipientId: 'u_nadeem', kind: NotificationKind.verification, at: ago(d: 2)),
    ]);
    notifications.sort((a, b) => b.at.compareTo(a.at));
  }
}
