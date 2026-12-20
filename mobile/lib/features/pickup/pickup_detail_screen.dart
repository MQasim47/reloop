import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../data/models/models.dart';
import '../../data/providers.dart';
import '../../data/queries.dart';
import '../../shared/action.dart';
import '../../shared/widgets/widgets.dart';

/// Household view of one pickup: ring first, people second, timeline last.
class PickupDetailScreen extends ConsumerWidget {
  const PickupDetailScreen({super.key, required this.pickupId});
  final String pickupId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final value = ref.watch(pickupProvider(pickupId));
    return ScreenScaffold(
      title: value.valueOrNull == null ? null : l.pickupTitle(value.value!.code),
      onRefresh: () async => ref.invalidate(pickupProvider(pickupId)),
      body: AsyncView<Pickup>(
        value: value,
        onRetry: () => ref.invalidate(pickupProvider(pickupId)),
        loading: const _DetailSkeleton(),
        data: (p) => _Body(pickup: p),
      ),
      bottom: switch (value.valueOrNull?.status) {
        PickupStatus.collected => AppButton(
            key: const Key('detail-confirm'),
            label: l.pickupConfirmCta,
            icon: Icons.scale_outlined,
            onPressed: () => context.push('/pickup/$pickupId/confirm'),
          ),
        PickupStatus.requested || PickupStatus.accepted => _CancelButton(pickup: value.value!),
        _ => null,
      },
    );
  }
}

class _DetailSkeleton extends StatelessWidget {
  const _DetailSkeleton();

  @override
  Widget build(BuildContext context) {
    return const Column(
      children: [
        Skeleton(width: 220, height: 220, circle: true),
        SizedBox(height: Space.xxl),
        SkeletonCard(height: 140),
        SizedBox(height: Space.md),
        SkeletonCard(),
      ],
    );
  }
}

class _Body extends ConsumerWidget {
  const _Body({required this.pickup});
  final Pickup pickup;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final c = context.rc;
    final f = Fmt.of(context);
    final p = pickup;
    final collector = p.collectorId == null ? null : ref.watch(collectorProvider(p.collectorId!)).valueOrNull;
    final weighed = p.isWeighed && p.status.loopIndex >= PickupStatus.collected.loopIndex;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Center(child: LoopTracker(status: p.status, points: p.pointsEarned, size: 236)),
        const SizedBox(height: Space.lg),
        Text(
          l.statusBody(p.status, collectorName: collector?.name.split(' ').first),
          style: context.tt.bodyLarge?.copyWith(color: c.muted),
          textAlign: TextAlign.center,
        ),
        if (p.status == PickupStatus.disputed && p.disputeReason != null) ...[
          const SizedBox(height: Space.lg),
          InlineError(l.weighDisputedBanner(p.disputeReason!)),
        ],
        const SizedBox(height: Space.xxl),
        ReceiptCard(
          title: weighed ? l.weighReceipt : l.pickupItems,
          child: Column(
            children: [
              for (final i in p.items)
                ReceiptRow(
                  leading: CategoryBadge(i.category, size: 32),
                  label: l.category(i.category),
                  caption: weighed
                      ? l.weighFormula(f.kgValue(i.actualKg ?? 0), f.rate(i.ratePerKg ?? 0))
                      : l.pickupEstimated(f.kgValue(i.estimatedKg)),
                  value: weighed ? f.pkr(i.amount) : f.kgValue(i.estimatedKg),
                ),
              if (weighed) ...[
                const DashedDivider(),
                ReceiptRow(label: l.weighTotalWeight, value: f.kgValue(p.actualKg)),
                ReceiptRow(
                  label: p.cashPaid ? l.pickupPaidCash : l.weighCashToReceive,
                  value: f.pkr(p.totalAmount),
                  total: true,
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: Space.xxl),
        SectionHeader(l.pickupCollector),
        const SizedBox(height: Space.sm),
        if (collector == null)
          AppCard(
            tone: CardTone.surface,
            child: Row(
              children: [
                Icon(Icons.person_search_outlined, color: c.muted),
                const SizedBox(width: Space.md),
                Expanded(child: Text(l.pickupCollectorPending, style: context.tt.bodyMedium?.copyWith(color: c.muted))),
              ],
            ),
          )
        else
          CollectorCard(collector: collector),
        const SizedBox(height: Space.xl),
        InfoRow(icon: Icons.schedule_rounded, label: l.pickupSlot, value: f.slot(p.slot)),
        InfoRow(
          icon: Icons.place_outlined,
          label: l.pickupAddress,
          value: [p.address.short, if (p.address.landmark != null) p.address.landmark!].join('\n'),
        ),
        if (p.notes != null) InfoRow(icon: Icons.sticky_note_2_outlined, label: l.pickupNotes, value: p.notes!),
        if (p.photoPath != null && File(p.photoPath!).existsSync()) ...[
          const SizedBox(height: Space.sm),
          ClipRRect(borderRadius: Radii.mdAll, child: Image.file(File(p.photoPath!), height: 160, fit: BoxFit.cover)),
        ],
        const SizedBox(height: Space.xxl),
        SectionHeader(l.pickupTimeline),
        const SizedBox(height: Space.md),
        LoopTimeline(pickup: p, collectorName: collector?.name.split(' ').first),
      ],
    );
  }
}

/// Collector identity with verification, stats and a call button.
class CollectorCard extends StatelessWidget {
  const CollectorCard({super.key, required this.collector});
  final Collector collector;

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    final initials = collector.name.split(' ').where((w) => w.isNotEmpty).take(2).map((w) => w[0]).join();
    return AppCard(
      child: Row(
        children: [
          Container(
            width: 52,
            height: 52,
            decoration: const BoxDecoration(color: Palette.ink900, shape: BoxShape.circle),
            alignment: Alignment.center,
            child: Text(initials, style: AppType.number(20, color: Palette.bone)),
          ),
          const SizedBox(width: Space.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(collector.name, style: context.tt.titleSmall),
                const SizedBox(height: Space.xxs),
                Row(
                  children: [
                    Icon(Icons.verified_rounded, size: 16, color: c.successText),
                    const SizedBox(width: Space.xs),
                    Flexible(child: Text(l.collectorVerified, style: context.tt.bodySmall?.copyWith(color: c.successText))),
                  ],
                ),
                Text(
                  l.collectorStats(collector.rating.toStringAsFixed(1), '${collector.completedPickups}'),
                  style: context.tt.bodySmall,
                ),
              ],
            ),
          ),
          AppIconButton(
            icon: Icons.call_outlined,
            tooltip: l.actionCall,
            filled: true,
            onPressed: () => launchUrl(Uri(scheme: 'tel', path: collector.phone)),
          ),
        ],
      ),
    );
  }
}

class _CancelButton extends ConsumerWidget {
  const _CancelButton({required this.pickup});
  final Pickup pickup;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    return AppButton(
      key: const Key('detail-cancel'),
      label: l.pickupCancel,
      variant: AppButtonVariant.secondary,
      onPressed: () async {
        final ok = await confirmSheet(
          context,
          title: l.pickupCancelTitle,
          body: l.pickupCancelBody,
          confirmLabel: l.pickupCancel,
          cancelLabel: l.pickupCancelKeep,
          destructive: true,
        );
        if (!ok || !context.mounted) return;
        await runAction(context, () => ref.read(pickupRepositoryProvider).cancel(pickup.id), success: l.pickupCancelled);
      },
    );
  }
}
