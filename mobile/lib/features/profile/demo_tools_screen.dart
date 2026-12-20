import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/tokens.dart';
import '../../data/models/models.dart';
import '../../data/providers.dart';
import '../../shared/action.dart';
import '../../shared/widgets/widgets.dart';

/// Controls that only exist on sample data. They let one phone play every
/// role in the loop: household, collector and recycling partner.
class DemoToolsScreen extends ConsumerStatefulWidget {
  const DemoToolsScreen({super.key});

  @override
  ConsumerState<DemoToolsScreen> createState() => _DemoToolsScreenState();
}

class _DemoToolsScreenState extends ConsumerState<DemoToolsScreen> {
  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    final f = Fmt.of(context);
    final store = ref.watch(mockStoreProvider);
    ref.watch(dataRevisionProvider);
    final session = ref.watch(sessionProvider);
    final open = store.batches.values.where((b) => b.status != BatchStatus.received).toList()
      ..sort((a, b) => b.createdAt.compareTo(a.createdAt));

    final accounts = [
      ('u_sana', l.demoHousehold, Icons.home_outlined),
      ('u_ghulam', l.demoCollector, Icons.local_shipping_outlined),
      ('u_nadeem', l.demoPendingCollector, Icons.hourglass_empty_rounded),
    ];

    return ScreenScaffold(
      title: l.demoTitle,
      subtitle: l.demoBody,
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SectionHeader(l.demoSwitchAccount),
          const SizedBox(height: Space.sm),
          for (final (id, label, icon) in accounts) ...[
            ChoiceRow(
              key: Key('demo-account-$id'),
              label: store.users[id]?.name ?? id,
              subtitle: label,
              leading: Icon(icon, color: c.text),
              selected: session.user?.id == id,
              onTap: () async {
                await runAction(context, () => ref.read(sessionProvider.notifier).switchToDemoAccount(id));
              },
            ),
            const SizedBox(height: Space.sm),
          ],
          if (session.collector?.verification == CollectorVerification.pending) ...[
            const SizedBox(height: Space.sm),
            AppButton(
              key: const Key('demo-approve'),
              label: l.demoApprove,
              icon: Icons.verified_outlined,
              variant: AppButtonVariant.secondary,
              onPressed: () async {
                final col = session.collector!;
                store.collectors[col.id] = col.copyWith(verification: CollectorVerification.verified, isOnline: true);
                store.touch();
                await ref.read(sessionProvider.notifier).refreshCollector();
              },
            ),
          ],
          const SizedBox(height: Space.xxl),
          SectionHeader(l.demoPartnerTitle),
          Text(l.demoPartnerBody, style: context.tt.bodySmall),
          const SizedBox(height: Space.md),
          if (open.isEmpty)
            EmptyState(title: l.cBatchesEmpty, body: l.cBatchesEmptyBody, glyph: StateGlyph.batch, compact: true)
          else
            for (final b in open) ...[
              AppCard(
                child: Row(
                  children: [
                    CategoryBadge(b.category),
                    const SizedBox(width: Space.md),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(b.shortCode, style: context.tt.titleSmall),
                          Text('${store.partners[b.partnerId]?.name} · ${f.kgValue(b.totalKg)}', style: context.tt.bodySmall),
                        ],
                      ),
                    ),
                    AppButton(
                      key: Key('demo-receive-${b.id}'),
                      label: l.cBatchReceived,
                      expand: false,
                      variant: AppButtonVariant.secondary,
                      onPressed: () => runAction(
                        context,
                        () => ref.read(batchRepositoryProvider).confirmReceipt(b.id),
                        success: l.demoBatchConfirmed(b.shortCode),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: Space.sm),
            ],
          const SizedBox(height: Space.xxl),
          SectionHeader(l.demoFailure),
          const SizedBox(height: Space.sm),
          Wrap(
            spacing: Space.sm,
            children: [
              for (final rate in const [0.0, 0.1, 0.3])
                FilterPill(
                  key: Key('demo-failure-$rate'),
                  label: rate == 0 ? l.demoFailureOff : '${(rate * 100).round()}%',
                  selected: store.behavior.failureRate == rate,
                  onTap: () => setState(() => store.behavior.failureRate = rate),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
