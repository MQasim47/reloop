import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/tokens.dart';
import '../../data/geo.dart';
import '../../data/models/models.dart';
import '../../data/providers.dart';
import '../../data/queries.dart';
import '../../shared/action.dart';
import '../../shared/widgets/widgets.dart';
import 'collector_widgets.dart';

class RequestDetailScreen extends ConsumerStatefulWidget {
  const RequestDetailScreen({super.key, required this.pickupId});
  final String pickupId;

  @override
  ConsumerState<RequestDetailScreen> createState() => _RequestDetailScreenState();
}

class _RequestDetailScreenState extends ConsumerState<RequestDetailScreen> {
  bool _busy = false;

  Future<void> _accept(Pickup p) async {
    final cid = ref.read(sessionProvider).collector!.id;
    setState(() => _busy = true);
    final ok = await runAction(
      context,
      () => ref.read(collectorRepositoryProvider).accept(cid, p.id),
      success: context.l10n.cAccepted(p.address.area),
    );
    if (!mounted) return;
    setState(() => _busy = false);
    if (ok != null) context.pushReplacement('/c/pickup/${p.id}');
  }

  Future<void> _decline(Pickup p) async {
    final cid = ref.read(sessionProvider).collector!.id;
    final ok = await runAction(context, () async {
      await ref.read(collectorRepositoryProvider).decline(cid, p.id);
      return true;
    });
    if (ok != null && mounted) context.pop();
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final f = Fmt.of(context);
    final value = ref.watch(pickupProvider(widget.pickupId));
    final collector = ref.watch(sessionProvider.select((s) => s.collector));
    final p = value.valueOrNull;
    final open = p?.status == PickupStatus.requested;

    return ScreenScaffold(
      title: p == null ? null : l.cRequestTitle(p.code),
      body: AsyncView<Pickup>(
        value: value,
        onRetry: () => ref.invalidate(pickupProvider(widget.pickupId)),
        data: (p) {
          final user = ref.watch(userByIdProvider(p.userId)).valueOrNull;
          final km = collector == null ? null : distanceKm(collector.base, p.address.location);
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              MapPreview(location: p.address.location, from: collector?.base, height: 170, label: p.address.short),
              const SizedBox(height: Space.lg),
              HouseholdLine(pickup: p, isBusiness: user?.isBusiness ?? false),
              const SizedBox(height: Space.sm),
              IconLine(icon: Icons.place_outlined, text: [p.address.short, if (km != null) l.cKmAway(Fmt.num1(km))].join(' · ')),
              if (p.address.landmark != null) IconLine(icon: Icons.flag_outlined, text: p.address.landmark!),
              IconLine(icon: Icons.schedule_rounded, text: '${l.cSlot}: ${f.slot(p.slot)}'),
              if (p.notes != null) IconLine(icon: Icons.sticky_note_2_outlined, text: p.notes!),
              const SizedBox(height: Space.xl),
              ReceiptCard(
                title: l.pickupItems,
                child: Column(
                  children: [
                    for (final i in p.items)
                      ReceiptRow(
                        leading: CategoryBadge(i.category, size: 40),
                        label: l.category(i.category),
                        value: f.kgValue(i.estimatedKg),
                      ),
                    const DashedDivider(),
                    ReceiptRow(label: l.cEstimatedValue, value: f.pkr(estimatedPayout(p)), total: true),
                  ],
                ),
              ),
              if (!open) ...[
                const SizedBox(height: Space.xl),
                Center(child: StatusChip(p.status)),
              ],
            ],
          );
        },
      ),
      bottom: !open
          ? null
          : Row(
              children: [
                Expanded(
                  child: AppButton(
                    label: l.cDecline,
                    icon: Icons.close_rounded,
                    variant: AppButtonVariant.secondary,
                    size: AppButtonSize.lg,
                    onPressed: _busy ? null : () => _decline(p!),
                  ),
                ),
                const SizedBox(width: Space.sm),
                Expanded(
                  child: AppButton(
                    key: const Key('request-accept'),
                    label: l.cAccept,
                    icon: Icons.check_rounded,
                    size: AppButtonSize.lg,
                    loading: _busy,
                    onPressed: () => _accept(p!),
                  ),
                ),
              ],
            ),
    );
  }
}
