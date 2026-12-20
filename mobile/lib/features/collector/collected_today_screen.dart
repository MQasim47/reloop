import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/tokens.dart';
import '../../data/models/models.dart';
import '../../data/queries.dart';
import '../../shared/widgets/widgets.dart';
import '../pickup/pickup_card.dart';
import 'collector_home_screen.dart';
import 'collector_widgets.dart';

class CollectedTodayScreen extends ConsumerWidget {
  const CollectedTodayScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final f = Fmt.of(context);
    return ScreenScaffold(
      title: l.cToday,
      onRefresh: () async => ref.invalidate(assignedPickupsProvider),
      body: AsyncView<List<Pickup>>(
        value: ref.watch(assignedPickupsProvider),
        onRetry: () => ref.invalidate(assignedPickupsProvider),
        loading: const SkeletonList(padding: EdgeInsets.zero),
        data: (all) {
          final list = collectedToday(all);
          if (list.isEmpty) {
            return EmptyState(glyph: StateGlyph.batch, title: l.cTodayEmpty, body: l.cNearbyEmptyBody);
          }
          final kg = list.fold<double>(0, (s, p) => s + p.actualKg);
          final paid = list.where((p) => p.cashPaid).fold<double>(0, (s, p) => s + p.totalAmount);
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              AppCard(
                tone: CardTone.surface,
                child: Row(
                  children: [
                    Expanded(child: WeightDisplay(kg: kg, size: 40, showBar: false, label: l.cToday)),
                    MoneyFigure(label: l.cEarningsPaid, amount: paid, size: 26),
                  ],
                ),
              ),
              const SizedBox(height: Space.sm),
              Text(l.nPickups(list.length), style: context.tt.bodyMedium),
              const SizedBox(height: Space.lg),
              for (final p in list) ...[
                PickupCard(
                  pickup: p,
                  showUser: true,
                  trailingText: f.pkr(p.totalAmount),
                  onTap: () => context.push('/c/pickup/${p.id}'),
                ),
                const SizedBox(height: Space.sm),
              ],
            ],
          );
        },
      ),
    );
  }
}
