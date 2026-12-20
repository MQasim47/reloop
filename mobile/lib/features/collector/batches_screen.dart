import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/category_style.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../data/models/models.dart';
import '../../data/providers.dart';
import '../../data/queries.dart';
import '../../shared/widgets/widgets.dart';
import '../shell/shells.dart';

/// Collector tab: confirmed material waiting to be batched, then batches.
class BatchesScreen extends ConsumerWidget {
  const BatchesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final batchable = ref.watch(batchableProvider);
    final batches = ref.watch(myBatchesProvider);
    return TabPage(
      title: l.cBatchesTitle,
      onRefresh: () async {
        ref.read(dataRevisionProvider.notifier).bump();
        await ref.read(myBatchesProvider.future);
      },
      children: [
        SectionHeader(l.cBatchableTitle),
        Text(l.cBatchableBody, style: context.tt.bodySmall),
        const SizedBox(height: Space.md),
        AsyncView<Map<WasteCategory, List<BatchLine>>>(
          value: batchable,
          onRetry: () => ref.invalidate(batchableProvider),
          loading: const SkeletonList(padding: EdgeInsets.zero, count: 2),
          compactError: true,
          data: (groups) {
            if (groups.isEmpty) {
              return EmptyState(glyph: StateGlyph.batch, title: l.cBatchableEmpty, body: l.cBatchableEmptyBody, compact: true);
            }
            return Column(
              children: [
                for (final cat in WasteCategory.values)
                  if (groups[cat] != null) ...[
                    BatchableGroupCard(
                      key: Key('batchable-${cat.name}'),
                      category: cat,
                      lines: groups[cat]!,
                      onCreate: () => context.push('/c/batch/new?category=${cat.name}'),
                    ),
                    const SizedBox(height: Space.sm),
                  ],
              ],
            );
          },
        ),
        const SizedBox(height: Space.xxl),
        SectionHeader(l.cBatchesTitle),
        const SizedBox(height: Space.sm),
        AsyncView<List<Batch>>(
          value: batches,
          onRetry: () => ref.invalidate(myBatchesProvider),
          loading: const SkeletonList(padding: EdgeInsets.zero, count: 3),
          data: (list) => list.isEmpty
              ? EmptyState(glyph: StateGlyph.batch, title: l.cBatchesEmpty, body: l.cBatchesEmptyBody, compact: true)
              : Column(
                  children: [
                    for (final b in list) ...[
                      BatchRow(key: Key('batch-${b.id}'), batch: b, onTap: () => context.push('/c/batch/${b.id}')),
                      const SizedBox(height: Space.sm),
                    ],
                  ],
                ),
        ),
      ],
    );
  }
}

class BatchableGroupCard extends StatelessWidget {
  const BatchableGroupCard({super.key, required this.category, required this.lines, required this.onCreate});
  final WasteCategory category;
  final List<BatchLine> lines;
  final VoidCallback onCreate;

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    final s = context.categoryStyle(category);
    final kg = lines.fold<double>(0, (a, b) => a + b.kg);
    final count = lines.map((x) => x.pickupId).toSet().length;
    return Container(
      decoration: BoxDecoration(color: s.tint, borderRadius: Radii.lgAll),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        children: [
          Positioned.fill(child: MaterialTexture(category: category, color: s.accent, opacity: 0.12)),
          Padding(
            padding: const EdgeInsets.all(Space.lg),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    CategoryGlyph(category, size: 32, color: s.accent),
                    const SizedBox(width: Space.md),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(l.category(category), style: context.tt.titleMedium?.copyWith(color: c.text)),
                          Text(l.nPickups(count), style: context.tt.bodyMedium?.copyWith(color: c.text)),
                        ],
                      ),
                    ),
                    Text(Fmt.of(context).kgValue(kg), style: AppType.number(26, color: c.text)),
                  ],
                ),
                const SizedBox(height: Space.md),
                AppButton(
                  key: Key('create-batch-${category.name}'),
                  label: l.cCreateBatch,
                  icon: Icons.inventory_2_outlined,
                  size: AppButtonSize.lg,
                  onPressed: onCreate,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class BatchRow extends ConsumerWidget {
  const BatchRow({super.key, required this.batch, required this.onTap});
  final Batch batch;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final c = context.rc;
    final f = Fmt.of(context);
    final partner = ref.watch(partnersProvider).valueOrNull?.where((p) => p.id == batch.partnerId).firstOrNull;
    final (Color bg, Color fg) = switch (batch.status) {
      BatchStatus.ready => (c.isDark ? Palette.ink700 : Palette.copper100, c.copperText),
      BatchStatus.inTransit => (c.surface, c.info),
      BatchStatus.received => (c.spark, c.onSpark),
    };
    return AppCard(
      onTap: onTap,
      semanticLabel: '${batch.shortCode}, ${l.category(batch.category)}, ${l.batchStatus(batch.status)}',
      child: ExcludeSemantics(
        child: Row(
          children: [
            CategoryBadge(batch.category, size: 44),
            const SizedBox(width: Space.md),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Wrap(
                    spacing: Space.sm,
                    runSpacing: Space.xs,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      Text(batch.shortCode, style: AppType.code(15, color: c.text)),
                      Tag(label: l.batchStatus(batch.status), background: bg, foreground: fg),
                    ],
                  ),
                  const SizedBox(height: Space.xxs),
                  Text(partner?.name ?? '', style: context.tt.bodyMedium, maxLines: 1, overflow: TextOverflow.ellipsis),
                  Text('${l.nPickups(batch.pickupCount)} · ${f.date(batch.createdAt)}', style: context.tt.bodySmall),
                ],
              ),
            ),
            Text(f.kgValue(batch.totalKg), style: AppType.number(18, color: c.text)),
          ],
        ),
      ),
    );
  }
}
