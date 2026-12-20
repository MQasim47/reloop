import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/tokens.dart';
import '../../data/models/models.dart';
import '../../data/queries.dart';
import '../../shared/widgets/widgets.dart';
import 'collector_widgets.dart';

/// A collector's assigned pickup. The screen follows the status: go and weigh,
/// wait for the household, re-weigh after a dispute, or pay and batch.
class CollectorPickupScreen extends ConsumerWidget {
  const CollectorPickupScreen({super.key, required this.pickupId});
  final String pickupId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final value = ref.watch(pickupProvider(pickupId));
    final p = value.valueOrNull;

    Widget? bottom;
    if (p != null) {
      bottom = switch (p.status) {
        PickupStatus.accepted => AppButton(
            key: const Key('start-weighing'),
            label: l.cStartWeighing,
            icon: Icons.scale_outlined,
            size: AppButtonSize.lg,
            onPressed: () => context.push('/c/pickup/${p.id}/weigh'),
          ),
        PickupStatus.disputed => AppButton(
            key: const Key('reweigh'),
            label: l.cReweigh,
            icon: Icons.scale_outlined,
            size: AppButtonSize.lg,
            onPressed: () => context.push('/c/pickup/${p.id}/weigh'),
          ),
        PickupStatus.confirmed => AppButton(
            label: l.cGoToBatches,
            icon: Icons.inventory_2_outlined,
            size: AppButtonSize.lg,
            variant: AppButtonVariant.secondary,
            onPressed: () => context.go('/c/batches'),
          ),
        _ => null,
      };
    }

    return ScreenScaffold(
      title: p == null ? null : l.pickupTitle(p.code),
      onRefresh: () async => ref.invalidate(pickupProvider(pickupId)),
      body: AsyncView<Pickup>(
        value: value,
        onRetry: () => ref.invalidate(pickupProvider(pickupId)),
        data: (p) => _Body(pickup: p),
      ),
      bottom: bottom,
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
    final user = ref.watch(userByIdProvider(p.userId)).valueOrNull;
    final collector = ref.watch(sessionProvider.select((s) => s.collector));
    final firstName = p.userName.split(' ').first;
    final weighed = p.status.loopIndex >= PickupStatus.collected.loopIndex && p.isWeighed;

    final banner = switch (p.status) {
      PickupStatus.collected => _StateBanner(
          icon: Icons.hourglass_top_rounded,
          title: l.cWaitingTitle(firstName),
          body: l.cWaitingBody(f.pkr(p.totalAmount)),
        ),
      PickupStatus.disputed => _StateBanner(
          icon: Icons.report_gmailerrorred_rounded,
          title: l.cDisputedTitle,
          body: l.cDisputedBody(p.disputeReason ?? ''),
          tone: c.error,
        ),
      PickupStatus.confirmed || PickupStatus.inBatch || PickupStatus.delivered || PickupStatus.rewarded => _StateBanner(
          icon: Icons.check_rounded,
          title: l.cConfirmedTitle,
          body: l.cConfirmedBody(f.pkr(p.totalAmount)),
          spark: true,
        ),
      _ => null,
    };

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ?banner,
        if (banner != null) const SizedBox(height: Space.xl),
        HouseholdLine(pickup: p, isBusiness: user?.isBusiness ?? false),
        const SizedBox(height: Space.sm),
        IconLine(icon: Icons.place_outlined, text: [p.address.short, if (p.address.landmark != null) p.address.landmark!].join('\n')),
        IconLine(icon: Icons.schedule_rounded, text: f.slot(p.slot)),
        if (p.notes != null) IconLine(icon: Icons.sticky_note_2_outlined, text: p.notes!),
        const SizedBox(height: Space.lg),
        if (p.status == PickupStatus.accepted || p.status == PickupStatus.disputed) ...[
          MapPreview(location: p.address.location, from: collector?.base, height: 150, label: p.address.short),
          const SizedBox(height: Space.md),
        ],
        Row(
          children: [
            Expanded(
              child: BigAction(
                icon: Icons.call_outlined,
                label: l.cCallUser,
                primary: p.status == PickupStatus.accepted,
                onTap: () => callNumber(p.userPhone),
              ),
            ),
            const SizedBox(width: Space.sm),
            Expanded(
              child: BigAction(
                icon: Icons.directions_outlined,
                label: l.cDirections,
                onTap: () async {
                  final ok = await openDirections(p.address.location);
                  if (!ok && context.mounted) AppToast.show(context, l.cDirectionsFailed, kind: ToastKind.error);
                },
              ),
            ),
          ],
        ),
        const SizedBox(height: Space.xl),
        if (weighed) ...[
          Center(child: WeightDisplay(kg: p.actualKg, estimatedKg: p.estimatedKg, size: 52, label: l.cTotalKg)),
          const SizedBox(height: Space.lg),
        ],
        ReceiptCard(
          title: weighed ? l.weighReceipt : l.pickupItems,
          child: Column(
            children: [
              for (final i in p.items)
                ReceiptRow(
                  leading: CategoryBadge(i.category, size: 40),
                  label: l.category(i.category),
                  caption: weighed ? l.weighFormula(f.kgValue(i.actualKg ?? 0), f.rate(i.ratePerKg ?? 0)) : null,
                  value: weighed ? f.pkr(i.amount) : f.kgValue(i.estimatedKg),
                ),
              if (weighed) ...[
                const DashedDivider(),
                ReceiptRow(label: l.cTotalToPay, value: f.pkr(p.totalAmount), total: true),
              ] else ...[
                const DashedDivider(),
                ReceiptRow(label: l.cEstimatedValue, value: f.pkr(estimatedPayout(p)), total: true),
              ],
            ],
          ),
        ),
        const SizedBox(height: Space.xl),
        Center(child: StatusChip(p.status)),
      ],
    );
  }
}

class _StateBanner extends StatelessWidget {
  const _StateBanner({required this.icon, required this.title, required this.body, this.tone, this.spark = false});
  final IconData icon;
  final String title;
  final String body;
  final Color? tone;
  final bool spark;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final circle = spark ? c.spark : (tone ?? c.copper);
    final onCircle = spark ? c.onSpark : (tone != null ? c.onError : c.onCopper);
    return Semantics(
      liveRegion: true,
      child: AppCard(
        tone: CardTone.surface,
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 52,
              height: 52,
              decoration: BoxDecoration(color: circle, shape: BoxShape.circle),
              child: Icon(icon, color: onCircle, size: 28),
            ),
            const SizedBox(width: Space.lg),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: context.tt.titleLarge?.copyWith(color: tone ?? c.text)),
                  const SizedBox(height: Space.xs),
                  Text(body, style: context.tt.bodyLarge),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
