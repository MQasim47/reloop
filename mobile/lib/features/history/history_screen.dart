import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/tokens.dart';
import '../../data/models/models.dart';
import '../../data/providers.dart';
import '../../data/queries.dart';
import '../../shared/widgets/widgets.dart';
import '../pickup/pickup_card.dart';
import '../shell/shells.dart';

enum HistoryFilter { all, active, completed, cancelled }

final historyFilterProvider = StateProvider.autoDispose<HistoryFilter>((_) => HistoryFilter.all);

class HistoryScreen extends ConsumerWidget {
  const HistoryScreen({super.key});

  static bool matches(Pickup p, HistoryFilter f) => switch (f) {
        HistoryFilter.all => true,
        HistoryFilter.active =>
          p.status != PickupStatus.rewarded && p.status != PickupStatus.delivered && p.status != PickupStatus.cancelled,
        HistoryFilter.completed => p.status == PickupStatus.rewarded || p.status == PickupStatus.delivered,
        HistoryFilter.cancelled => p.status == PickupStatus.cancelled,
      };

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final filter = ref.watch(historyFilterProvider);
    final pickups = ref.watch(myPickupsProvider);
    final labels = {
      HistoryFilter.all: l.filterAll,
      HistoryFilter.active: l.filterActive,
      HistoryFilter.completed: l.filterCompleted,
      HistoryFilter.cancelled: l.filterCancelled,
    };

    return TabPage(
      title: l.historyTitle,
      onRefresh: () async {
        ref.read(dataRevisionProvider.notifier).bump();
        await ref.read(myPickupsProvider.future);
      },
      children: [
        SizedBox(
          height: 44,
          child: ListView(
            scrollDirection: Axis.horizontal,
            children: [
              for (final e in labels.entries) ...[
                FilterPill(
                  key: Key('filter-${e.key.name}'),
                  label: e.value,
                  selected: filter == e.key,
                  onTap: () => ref.read(historyFilterProvider.notifier).state = e.key,
                ),
                const SizedBox(width: Space.sm),
              ],
            ],
          ),
        ),
        const SizedBox(height: Space.xl),
        AsyncView<List<Pickup>>(
          value: pickups,
          onRetry: () => ref.invalidate(myPickupsProvider),
          loading: const SkeletonList(padding: EdgeInsets.zero),
          data: (all) {
            if (all.isEmpty) {
              return EmptyState(
                title: l.historyEmpty,
                body: l.historyEmptyBody,
                actionLabel: l.homeBookTitle,
                onAction: () => context.push('/book'),
              );
            }
            final list = all.where((p) => matches(p, filter)).toList();
            if (list.isEmpty) {
              return EmptyState(title: l.historyEmptyFiltered, body: l.historyEmptyFilteredBody, glyph: StateGlyph.search, compact: true);
            }
            return _Grouped(pickups: list);
          },
        ),
      ],
    );
  }
}

class _Grouped extends StatelessWidget {
  const _Grouped({required this.pickups});
  final List<Pickup> pickups;

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final f = Fmt.of(context);
    final now = DateTime.now();
    final groups = <String, List<Pickup>>{};
    for (final p in pickups) {
      final d = p.createdAt;
      final days = DateTime(now.year, now.month, now.day).difference(DateTime(d.year, d.month, d.day)).inDays;
      final key = days == 0
          ? l.today
          : days < 7
              ? l.earlier
              : f.monthYear(d);
      (groups[key] ??= []).add(p);
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final e in groups.entries) ...[
          SectionHeader(e.key),
          const SizedBox(height: Space.sm),
          for (final p in e.value) ...[
            PickupCard(key: Key('history-${p.id}'), pickup: p, onTap: () => context.push('/pickup/${p.id}')),
            const SizedBox(height: Space.sm),
          ],
          const SizedBox(height: Space.lg),
        ],
      ],
    );
  }
}
