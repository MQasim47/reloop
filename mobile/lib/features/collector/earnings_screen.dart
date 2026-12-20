import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../data/models/models.dart';
import '../../data/providers.dart';
import '../../data/queries.dart';
import '../../shared/widgets/widgets.dart';
import '../shell/shells.dart';
import 'batches_screen.dart';
import 'collector_widgets.dart';

class EarningsScreen extends ConsumerWidget {
  const EarningsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final c = context.rc;
    final f = Fmt.of(context);
    final earnings = ref.watch(earningsProvider);
    final batches = ref.watch(myBatchesProvider);
    return TabPage(
      title: l.cEarningsTitle,
      onRefresh: () async {
        ref.read(dataRevisionProvider.notifier).bump();
        await ref.read(earningsProvider.future);
      },
      children: [
        AsyncView<EarningsSummary>(
          value: earnings,
          onRetry: () => ref.invalidate(earningsProvider),
          loading: const SkeletonCard(height: 220),
          data: (e) => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              InkCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(l.cEarningsWeek.toUpperCase(), style: context.tt.labelSmall?.copyWith(color: c.onInkCardMuted)),
                    const SizedBox(height: Space.sm),
                    MoneyFigure(label: l.cEarningsMargin, amount: e.margin, size: 48, color: c.onInkCard, labelColor: c.onInkCardMuted),
                    const SizedBox(height: Space.lg),
                    Row(
                      children: [
                        Expanded(child: _InkStat(label: l.cEarningsKg, value: f.kgValue(e.kgCollected))),
                        Expanded(child: _InkStat(label: l.navPickups, value: '${e.pickups}')),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: Space.xl),
              ReceiptCard(
                child: Column(
                  children: [
                    ReceiptRow(label: l.cEarningsReceived, value: f.pkr(e.receivedFromPartners)),
                    ReceiptRow(label: l.cEarningsPaid, value: '− ${f.pkr(e.paidToUsers)}'),
                    const DashedDivider(),
                    ReceiptRow(label: l.cEarningsMargin, value: f.pkr(e.margin), total: true),
                    ReceiptRow(label: l.cEarningsPending, value: f.pkr(e.pendingValue), valueColor: c.muted),
                  ],
                ),
              ),
              const SizedBox(height: Space.xxl),
              SectionHeader(l.cEarningsDaily),
              const SizedBox(height: Space.md),
              if (e.days.every((d) => d.pickups == 0 && d.margin == 0))
                EmptyState(title: l.cEarningsEmpty, body: l.cEarningsEmptyBody, compact: true)
              else
                _DailyBars(days: e.days),
            ],
          ),
        ),
        const SizedBox(height: Space.xxl),
        SectionHeader(l.cEarningsSales),
        const SizedBox(height: Space.sm),
        AsyncView<List<Batch>>(
          value: batches,
          onRetry: () => ref.invalidate(myBatchesProvider),
          loading: const SkeletonList(padding: EdgeInsets.zero, count: 2),
          compactError: true,
          data: (list) {
            final sold = list.where((b) => b.status == BatchStatus.received).toList();
            if (sold.isEmpty) return EmptyState(glyph: StateGlyph.batch, title: l.cBatchesEmpty, body: l.cBatchesEmptyBody, compact: true);
            return Column(
              children: [
                for (final b in sold.take(6)) ...[
                  BatchRow(batch: b, onTap: () => context.push('/c/batch/${b.id}')),
                  const SizedBox(height: Space.sm),
                ],
              ],
            );
          },
        ),
      ],
    );
  }
}

class _InkStat extends StatelessWidget {
  const _InkStat({required this.label, required this.value});
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: context.tt.bodySmall?.copyWith(color: c.onInkCardMuted)),
        Text(value, style: AppType.number(22, color: c.onInkCard)),
      ],
    );
  }
}

/// Seven copper bars of kg collected per day, with the day's margin below.
class _DailyBars extends StatelessWidget {
  const _DailyBars({required this.days});
  final List<EarningsDay> days;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final f = Fmt.of(context);
    final maxKg = days.fold<double>(1, (m, d) => d.kg > m ? d.kg : m);
    final today = DateTime.now();
    return AppCard(
      tone: CardTone.surface,
      child: SizedBox(
        height: 190,
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            for (final d in days)
              Expanded(
                child: Semantics(
                  label: '${f.date(d.day)}: ${f.kgValue(d.kg)}, ${f.pkr(d.margin)}',
                  excludeSemantics: true,
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: [
                      Text(d.kg == 0 ? '' : Fmt.num1(d.kg), style: AppType.number(12, color: c.text)),
                      const SizedBox(height: Space.xs),
                      Container(
                        height: 4 + 110 * (d.kg / maxKg),
                        margin: const EdgeInsets.symmetric(horizontal: 6),
                        decoration: BoxDecoration(
                          color: d.day.day == today.day && d.day.month == today.month ? c.copper : c.text,
                          borderRadius: const BorderRadius.vertical(top: Radius.circular(6)),
                        ),
                      ),
                      const SizedBox(height: Space.sm),
                      Text(
                        f.weekday(d.day),
                        style: context.tt.bodySmall?.copyWith(color: c.text),
                        maxLines: 1,
                      ),
                    ],
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
