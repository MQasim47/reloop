import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/motion.dart';
import '../../core/theme/tokens.dart';
import '../../data/models/models.dart';
import '../../data/providers.dart';
import '../../data/queries.dart';
import '../../shared/action.dart';
import '../../shared/widgets/widgets.dart';

/// The household checks the collector's scale reading before taking cash.
class WeightConfirmScreen extends ConsumerStatefulWidget {
  const WeightConfirmScreen({super.key, required this.pickupId});
  final String pickupId;

  @override
  ConsumerState<WeightConfirmScreen> createState() => _WeightConfirmScreenState();
}

class _WeightConfirmScreenState extends ConsumerState<WeightConfirmScreen> {
  bool _busy = false;
  Pickup? _confirmed;

  Future<void> _confirm() async {
    setState(() => _busy = true);
    final p = await runAction(context, () => ref.read(pickupRepositoryProvider).confirmWeight(widget.pickupId));
    if (!mounted) return;
    setState(() {
      _busy = false;
      _confirmed = p;
    });
  }

  Future<void> _dispute() async {
    final reason = await showDisputeSheet(context);
    if (reason == null || !mounted) return;
    final p = await runAction(
      context,
      () => ref.read(pickupRepositoryProvider).dispute(widget.pickupId, reason),
      success: context.l10n.disputeSent,
    );
    if (p != null && mounted) context.pop();
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final value = ref.watch(pickupProvider(widget.pickupId));
    final pickup = value.valueOrNull;
    final collector = pickup?.collectorId == null ? null : ref.watch(collectorProvider(pickup!.collectorId!)).valueOrNull;
    final name = collector?.name.split(' ').first ?? '';

    if (_confirmed != null) return _ConfirmedView(pickup: _confirmed!, collectorName: name);

    final canAct = pickup?.status == PickupStatus.collected;
    return ScreenScaffold(
      title: l.weighTitle,
      subtitle: collector == null ? null : l.weighSubtitle(name),
      body: AsyncView<Pickup>(
        value: value,
        onRetry: () => ref.invalidate(pickupProvider(widget.pickupId)),
        data: (p) => _Receipt(pickup: p),
      ),
      bottom: !canAct
          ? null
          : Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                AppButton(
                  key: const Key('weigh-confirm'),
                  label: l.weighConfirm,
                  icon: Icons.check_rounded,
                  size: AppButtonSize.lg,
                  loading: _busy,
                  onPressed: _confirm,
                ),
                const SizedBox(height: Space.sm),
                AppButton(
                  key: const Key('weigh-dispute'),
                  label: l.weighDispute,
                  variant: AppButtonVariant.secondary,
                  onPressed: _busy ? null : _dispute,
                ),
              ],
            ),
    );
  }
}

class _Receipt extends StatelessWidget {
  const _Receipt({required this.pickup});
  final Pickup pickup;

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    final f = Fmt.of(context);
    final p = pickup;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        AppCard(
          tone: CardTone.surface,
          padding: const EdgeInsets.all(Space.xl),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(child: Text(l.weighTotalWeight.toUpperCase(), style: context.tt.labelSmall?.copyWith(color: c.muted))),
                  StatusChip(p.status, dense: true),
                ],
              ),
              const SizedBox(height: Space.md),
              WeightDisplay(kg: p.actualKg, estimatedKg: p.estimatedKg, size: 64, label: l.weighTotalWeight),
              const SizedBox(height: Space.sm),
              Text(l.weighEstimate(f.kgValue(p.estimatedKg)), style: context.tt.bodyMedium?.copyWith(color: c.muted)),
            ],
          ),
        ),
        const SizedBox(height: Space.xl),
        ReceiptCard(
          title: '${l.weighReceipt} · ${p.code}',
          child: Column(
            children: [
              for (final i in p.items)
                ReceiptRow(
                  leading: CategoryBadge(i.category, size: 32),
                  label: l.category(i.category),
                  caption: l.weighFormula(f.kgValue(i.actualKg ?? 0), f.rate(i.ratePerKg ?? 0)),
                  value: f.pkr(i.amount),
                ),
              const DashedDivider(),
              ReceiptRow(label: l.weighCashToReceive, value: f.pkr(p.totalAmount), total: true),
            ],
          ),
        ),
        const SizedBox(height: Space.lg),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(Icons.info_outline_rounded, size: 18, color: c.muted),
            const SizedBox(width: Space.sm),
            Expanded(child: Text(l.disputeBody, style: context.tt.bodySmall)),
          ],
        ),
      ],
    );
  }
}

/// Asks why the weight is wrong. Returns the reason text.
Future<String?> showDisputeSheet(BuildContext context) {
  final l = context.l10n;
  return showAppSheet<String>(
    context,
    title: l.disputeTitle,
    subtitle: l.disputeBody,
    builder: (_) => const _DisputeForm(),
  );
}

class _DisputeForm extends StatefulWidget {
  const _DisputeForm();

  @override
  State<_DisputeForm> createState() => _DisputeFormState();
}

class _DisputeFormState extends State<_DisputeForm> {
  int? _choice;
  final _other = TextEditingController();

  @override
  void dispose() {
    _other.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final reasons = [l.disputeReasonLower, l.disputeReasonRate, l.disputeReasonItems, l.disputeReasonOther];
    final isOther = _choice == 3;
    final reason = _choice == null ? null : (isOther ? _other.text.trim() : reasons[_choice!]);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (var i = 0; i < reasons.length; i++) ...[
          ChoiceRow(
            key: Key('dispute-$i'),
            label: reasons[i],
            selected: _choice == i,
            onTap: () => setState(() => _choice = i),
          ),
          const SizedBox(height: Space.sm),
        ],
        MotionSize(
          child: isOther
              ? Padding(
                  padding: const EdgeInsets.only(top: Space.sm),
                  child: AppTextField(
                    label: l.disputeReasonOther,
                    hint: l.disputeOtherHint,
                    controller: _other,
                    maxLines: 3,
                    autofocus: true,
                    onChanged: (_) => setState(() {}),
                  ),
                )
              : const SizedBox(width: double.infinity),
        ),
        const SizedBox(height: Space.xl),
        AppButton(
          key: const Key('dispute-submit'),
          label: l.disputeSubmit,
          variant: AppButtonVariant.danger,
          onPressed: reason == null || reason.isEmpty ? null : () => Navigator.of(context).pop(reason),
        ),
      ],
    );
  }
}

class _ConfirmedView extends StatelessWidget {
  const _ConfirmedView({required this.pickup, required this.collectorName});
  final Pickup pickup;
  final String collectorName;

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    final f = Fmt.of(context);
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: context.gutter),
          child: Column(
            children: [
              const Spacer(),
              Container(
                width: 96,
                height: 96,
                decoration: BoxDecoration(color: c.spark, shape: BoxShape.circle),
                child: Icon(Icons.check_rounded, size: 52, color: c.onSpark),
              ),
              const SizedBox(height: Space.xxl),
              Text(l.weighConfirmedTitle, style: context.tt.displaySmall, textAlign: TextAlign.center),
              const SizedBox(height: Space.md),
              WeightDisplay(kg: pickup.actualKg, size: 40, showBar: false),
              const SizedBox(height: Space.lg),
              Text(
                l.weighConfirmedBody(f.pkr(pickup.totalAmount), collectorName),
                style: context.tt.bodyLarge?.copyWith(color: c.muted),
                textAlign: TextAlign.center,
              ),
              const Spacer(),
              AppButton(
                key: const Key('weigh-done'),
                label: l.actionDone,
                onPressed: () => context.pop(),
              ),
              const SizedBox(height: Space.lg),
            ],
          ),
        ),
      ),
    );
  }
}
