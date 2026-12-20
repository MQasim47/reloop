import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/tokens.dart';
import '../../data/models/models.dart';
import '../../data/providers.dart';
import '../../data/queries.dart';
import '../../shared/action.dart';
import '../../shared/widgets/widgets.dart';

/// Groups every confirmed line of one material into a batch for a partner.
class CreateBatchScreen extends ConsumerStatefulWidget {
  const CreateBatchScreen({super.key, this.initial});
  final WasteCategory? initial;

  @override
  ConsumerState<CreateBatchScreen> createState() => _CreateBatchScreenState();
}

class _CreateBatchScreenState extends ConsumerState<CreateBatchScreen> {
  WasteCategory? _category;
  String? _partnerId;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _category = widget.initial;
  }

  Future<void> _create() async {
    final cid = ref.read(sessionProvider).collector!.id;
    setState(() => _busy = true);
    final batch = await runAction(context, () => ref.read(batchRepositoryProvider).create(cid, _category!, _partnerId!));
    if (!mounted) return;
    setState(() => _busy = false);
    if (batch != null) {
      AppToast.show(context, context.l10n.cBatchCreated(batch.shortCode), kind: ToastKind.success);
      context.pushReplacement('/c/batch/${batch.id}');
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final f = Fmt.of(context);
    final groups = ref.watch(batchableProvider);
    final partners = ref.watch(partnersProvider);

    return ScreenScaffold(
      title: l.cCreateBatch,
      subtitle: l.cBatchableBody,
      body: AsyncView<Map<WasteCategory, List<BatchLine>>>(
        value: groups,
        onRetry: () => ref.invalidate(batchableProvider),
        data: (g) {
          if (g.isEmpty) {
            return EmptyState(glyph: StateGlyph.batch, title: l.cBatchableEmpty, body: l.cBatchableEmptyBody);
          }
          final cat = (_category != null && g.containsKey(_category)) ? _category! : g.keys.first;
          if (_category != cat) {
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (mounted) setState(() => _category = cat);
            });
          }
          final lines = g[cat]!;
          final kg = lines.fold<double>(0, (a, b) => a + b.kg);
          final eligible = (partners.valueOrNull ?? const <RecyclingPartner>[]).where((p) => p.accepts.contains(cat)).toList();
          if (_partnerId != null && !eligible.any((p) => p.id == _partnerId)) {
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (mounted) setState(() => _partnerId = null);
            });
          }
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              SectionHeader(l.cChooseMaterial),
              const SizedBox(height: Space.sm),
              Wrap(
                spacing: Space.sm,
                runSpacing: Space.sm,
                children: [
                  for (final c in WasteCategory.values)
                    if (g.containsKey(c))
                      ChoiceChipBig(
                        key: Key('batch-cat-${c.name}'),
                        category: c,
                        label: l.category(c),
                        selected: c == cat,
                        onTap: () => setState(() {
                          _category = c;
                          _partnerId = null;
                        }),
                      ),
                ],
              ),
              const SizedBox(height: Space.xl),
              ReceiptCard(
                title: l.cBatchLines,
                child: Column(
                  children: [
                    for (final line in lines) ReceiptRow(label: line.pickupCode, value: f.kgValue(line.kg)),
                    const DashedDivider(),
                    ReceiptRow(label: l.cTotalKg, value: f.kgValue(kg), total: true),
                  ],
                ),
              ),
              const SizedBox(height: Space.xl),
              SectionHeader(l.cChoosePartner),
              const SizedBox(height: Space.sm),
              if (partners.isLoading)
                const SkeletonList(padding: EdgeInsets.zero, count: 1)
              else if (eligible.isEmpty)
                InlineError(l.cNoPartner)
              else
                for (final p in eligible) ...[
                  ChoiceRow(
                    key: Key('partner-${p.id}'),
                    label: p.name,
                    subtitle: '${p.address}\n${l.cPartnerPays(f.rate(p.ratesPerKg[cat] ?? 0))} · ${l.cPartnerHours(p.hours)}',
                    leading: Icon(Icons.factory_outlined, color: context.rc.text),
                    selected: _partnerId == p.id,
                    minHeight: 72,
                    onTap: () => setState(() => _partnerId = p.id),
                  ),
                  const SizedBox(height: Space.sm),
                ],
            ],
          );
        },
      ),
      bottom: AppButton(
        key: const Key('batch-create'),
        label: l.cBatchCreate,
        icon: Icons.inventory_2_outlined,
        size: AppButtonSize.lg,
        loading: _busy,
        onPressed: _category != null && _partnerId != null ? _create : null,
      ),
    );
  }
}

/// Large material chip with glyph, for the collector UI.
class ChoiceChipBig extends StatelessWidget {
  const ChoiceChipBig({super.key, required this.category, required this.label, required this.selected, required this.onTap});
  final WasteCategory category;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Semantics(
      selected: selected,
      button: true,
      child: Material(
        color: selected ? (c.isDark ? Palette.bone : Palette.ink900) : c.raised,
        shape: RoundedRectangleBorder(borderRadius: Radii.pillAll, side: BorderSide(color: selected ? Colors.transparent : c.outlineStrong)),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Container(
            constraints: const BoxConstraints(minHeight: 56),
            padding: const EdgeInsetsDirectional.fromSTEB(Space.sm, Space.xs, Space.lg, Space.xs),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                CategoryBadge(category, size: 40),
                const SizedBox(width: Space.sm),
                Text(label, style: context.tt.titleSmall?.copyWith(color: selected ? (c.isDark ? Palette.ink900 : Palette.bone) : c.text)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
