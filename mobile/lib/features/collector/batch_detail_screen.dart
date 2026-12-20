import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:qr_flutter/qr_flutter.dart';

import '../../app/app_config.dart';
import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/tokens.dart';
import '../../data/models/models.dart';
import '../../data/providers.dart';
import '../../data/queries.dart';
import '../../shared/action.dart';
import '../../shared/widgets/widgets.dart';
import 'collector_widgets.dart';

class BatchDetailScreen extends ConsumerStatefulWidget {
  const BatchDetailScreen({super.key, required this.batchId});
  final String batchId;

  @override
  ConsumerState<BatchDetailScreen> createState() => _BatchDetailScreenState();
}

class _BatchDetailScreenState extends ConsumerState<BatchDetailScreen> {
  bool _busy = false;

  Future<void> _transit() async {
    setState(() => _busy = true);
    await runAction(context, () => ref.read(batchRepositoryProvider).markInTransit(widget.batchId));
    if (mounted) setState(() => _busy = false);
  }

  Future<void> _simulateReceipt(Batch b) async {
    setState(() => _busy = true);
    await runAction(
      context,
      () => ref.read(batchRepositoryProvider).confirmReceipt(b.id),
      success: context.l10n.demoBatchConfirmed(b.shortCode),
    );
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final value = ref.watch(batchProvider(widget.batchId));
    final b = value.valueOrNull;

    Widget? bottom;
    if (b != null && b.status != BatchStatus.received) {
      bottom = Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (b.status == BatchStatus.ready)
            AppButton(
              key: const Key('batch-transit'),
              label: l.cBatchMarkTransit,
              icon: Icons.local_shipping_outlined,
              size: AppButtonSize.lg,
              loading: _busy,
              onPressed: _transit,
            ),
          if (AppConfig.demoMode) ...[
            if (b.status == BatchStatus.ready) const SizedBox(height: Space.sm),
            AppButton(
              key: const Key('batch-simulate-receipt'),
              label: l.demoConfirmBatch,
              icon: Icons.science_outlined,
              variant: AppButtonVariant.secondary,
              onPressed: _busy ? null : () => _simulateReceipt(b),
            ),
          ],
        ],
      );
    }

    return ScreenScaffold(
      title: b == null ? null : l.cBatchTitle(b.shortCode),
      onRefresh: () async => ref.invalidate(batchProvider(widget.batchId)),
      body: AsyncView<Batch>(
        value: value,
        onRetry: () => ref.invalidate(batchProvider(widget.batchId)),
        data: (b) => _Body(batch: b),
      ),
      bottom: bottom,
    );
  }
}

class _Body extends ConsumerWidget {
  const _Body({required this.batch});
  final Batch batch;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final c = context.rc;
    final f = Fmt.of(context);
    final b = batch;
    final partner = ref.watch(partnersProvider).valueOrNull?.where((p) => p.id == b.partnerId).firstOrNull;
    final received = b.status == BatchStatus.received;
    final rate = b.partnerRatePerKg ?? partner?.ratesPerKg[b.category] ?? 0;
    final value = (b.receivedKg ?? b.totalKg) * rate;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _HandoverTrack(status: b.status),
        const SizedBox(height: Space.xl),
        if (!received) ...[
          Text(l.cBatchShowCode, style: context.tt.titleMedium, textAlign: TextAlign.center),
          const SizedBox(height: Space.md),
          Center(
            child: Container(
              padding: const EdgeInsets.all(Space.lg),
              decoration: BoxDecoration(
                color: Palette.boneRaised,
                borderRadius: Radii.xlAll,
                border: Border.all(color: c.outlineStrong),
              ),
              child: Semantics(
                label: '${l.cBatchShowCode}: ${b.shortCode}',
                image: true,
                child: QrImageView(
                  key: const Key('batch-qr'),
                  data: b.qrPayload,
                  size: 200,
                  backgroundColor: Palette.boneRaised,
                  eyeStyle: const QrEyeStyle(eyeShape: QrEyeShape.square, color: Palette.ink900),
                  dataModuleStyle: const QrDataModuleStyle(dataModuleShape: QrDataModuleShape.square, color: Palette.ink900),
                ),
              ),
            ),
          ),
          const SizedBox(height: Space.lg),
          Text(l.cBatchShortCode, style: context.tt.bodyMedium?.copyWith(color: c.muted), textAlign: TextAlign.center),
          const SizedBox(height: Space.sm),
          Center(child: CodePlate(key: const Key('batch-code'), code: b.shortCode, size: 34)),
          const SizedBox(height: Space.xxl),
        ] else ...[
          AppCard(
            tone: CardTone.surface,
            child: Row(
              children: [
                Container(
                  width: 52,
                  height: 52,
                  decoration: BoxDecoration(color: c.spark, shape: BoxShape.circle),
                  child: Icon(Icons.check_rounded, color: c.onSpark, size: 30),
                ),
                const SizedBox(width: Space.lg),
                Expanded(
                  child: Text(
                    l.cBatchReceivedOn(f.date(b.receivedAt!), f.kgValue(b.receivedKg ?? b.totalKg)),
                    style: context.tt.titleMedium,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: Space.xl),
        ],
        if (partner != null) ...[
          AppCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    CategoryBadge(b.category, size: 44),
                    const SizedBox(width: Space.md),
                    Expanded(child: Text(partner.name, style: context.tt.titleMedium)),
                    AppIconButton(
                      icon: Icons.call_outlined,
                      tooltip: l.actionCall,
                      filled: true,
                      onPressed: () => callNumber(partner.phone),
                    ),
                  ],
                ),
                const SizedBox(height: Space.sm),
                IconLine(icon: Icons.place_outlined, text: partner.address),
                IconLine(icon: Icons.schedule_rounded, text: l.cPartnerHours(partner.hours)),
              ],
            ),
          ),
          const SizedBox(height: Space.xl),
        ],
        ReceiptCard(
          title: l.cBatchLines,
          child: Column(
            children: [
              for (final line in b.lines) ReceiptRow(label: line.pickupCode, value: f.kgValue(line.kg)),
              const DashedDivider(),
              ReceiptRow(label: l.cTotalKg, value: f.kgValue(b.totalKg)),
              ReceiptRow(
                label: l.cBatchValue,
                caption: l.weighFormula(f.kgValue(b.receivedKg ?? b.totalKg), f.rate(rate)),
                value: f.pkr(value),
                total: true,
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Three-step handover track: ready, on the way, received.
class _HandoverTrack extends StatelessWidget {
  const _HandoverTrack({required this.status});
  final BatchStatus status;

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    final steps = [
      (BatchStatus.ready, Icons.inventory_2_outlined),
      (BatchStatus.inTransit, Icons.local_shipping_outlined),
      (BatchStatus.received, Icons.factory_outlined),
    ];
    final current = status.index;
    return Semantics(
      label: '${l.cBatchSteps}: ${l.batchStatus(status)}',
      excludeSemantics: true,
      child: Row(
        children: [
          for (var i = 0; i < steps.length; i++) ...[
            Expanded(
              child: Column(
                children: [
                  Container(
                    width: 52,
                    height: 52,
                    decoration: BoxDecoration(
                      color: i < current || (i == current && status == BatchStatus.received)
                          ? c.spark
                          : i == current
                              ? c.copper
                              : c.surface,
                      shape: BoxShape.circle,
                    ),
                    child: Icon(
                      steps[i].$2,
                      color: i < current || (i == current && status == BatchStatus.received)
                          ? c.onSpark
                          : i == current
                              ? c.onCopper
                              : c.muted,
                    ),
                  ),
                  const SizedBox(height: Space.xs),
                  Text(
                    l.batchStatus(steps[i].$1),
                    style: context.tt.labelMedium?.copyWith(color: i <= current ? c.text : c.muted),
                    textAlign: TextAlign.center,
                  ),
                ],
              ),
            ),
            if (i < steps.length - 1)
              Container(
                width: 24,
                height: 3,
                margin: const EdgeInsets.only(bottom: 24),
                color: i < current ? c.copper : c.trackFuture,
              ),
          ],
        ],
      ),
    );
  }
}
