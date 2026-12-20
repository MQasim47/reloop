import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/motion.dart';
import '../../core/theme/category_style.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../data/models/models.dart';
import '../../data/providers.dart';
import '../../data/queries.dart';
import '../../data/rules.dart';
import '../../shared/action.dart';
import '../../shared/widgets/widgets.dart';

/// Collector enters the scale reading for each material with a number pad.
/// Rates default to today's household rate and can be nudged with a stepper.
class WeighScreen extends ConsumerStatefulWidget {
  const WeighScreen({super.key, required this.pickupId});
  final String pickupId;

  @override
  ConsumerState<WeighScreen> createState() => _WeighScreenState();
}

class _WeighScreenState extends ConsumerState<WeighScreen> {
  final Map<WasteCategory, String> _entry = {};
  final Map<WasteCategory, double> _rate = {};
  WasteCategory? _selected;
  bool _busy = false;
  bool _initialised = false;

  void _init(Pickup p) {
    if (_initialised) return;
    _initialised = true;
    for (final i in p.items) {
      // A re-weigh starts from the previous reading.
      _entry[i.category] = i.actualKg == null ? '' : Fmt.num1(i.actualKg!);
      _rate[i.category] = i.ratePerKg ?? Rules.householdRates[i.category] ?? 0;
    }
    _selected = p.items.first.category;
  }

  double _kg(WasteCategory c) => double.tryParse(_entry[c] ?? '') ?? 0;

  Future<void> _submit(Pickup p) async {
    final items = [
      for (final i in p.items) i.copyWith(actualKg: _kg(i.category), ratePerKg: _rate[i.category]),
    ];
    setState(() => _busy = true);
    final out = await runAction(context, () => ref.read(collectorRepositoryProvider).recordWeights(p.id, items));
    if (!mounted) return;
    setState(() => _busy = false);
    if (out != null) context.pop();
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final value = ref.watch(pickupProvider(widget.pickupId));
    final p = value.valueOrNull;
    if (p != null) _init(p);

    final done = p == null ? 0 : p.items.where((i) => _kg(i.category) > 0).length;
    final total = p == null ? 0.0 : p.items.fold<double>(0, (s, i) => s + _kg(i.category) * (_rate[i.category] ?? 0));
    final complete = p != null && done == p.items.length;

    return ScreenScaffold(
      title: l.cWeighTitle,
      subtitle: l.cWeighBody,
      body: AsyncView<Pickup>(
        value: value,
        onRetry: () => ref.invalidate(pickupProvider(widget.pickupId)),
        data: (p) => _buildEntry(context, p),
      ),
      bottom: p == null
          ? null
          : Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(l.cTotalToPay, style: context.tt.bodySmall),
                          Text(Fmt.of(context).pkr(total), style: AppType.number(28, color: context.rc.text)),
                        ],
                      ),
                    ),
                    Text(l.cWeighProgress('$done', '${p.items.length}'), style: context.tt.bodyMedium),
                  ],
                ),
                const SizedBox(height: Space.md),
                AppButton(
                  key: const Key('weigh-submit'),
                  label: l.cSubmitWeights,
                  icon: Icons.send_rounded,
                  size: AppButtonSize.lg,
                  loading: _busy,
                  onPressed: complete ? () => _submit(p) : null,
                ),
              ],
            ),
    );
  }

  Widget _buildEntry(BuildContext context, Pickup p) {
    final l = context.l10n;
    final c = context.rc;
    final f = Fmt.of(context);
    final sel = _selected ?? p.items.first.category;
    final item = p.items.firstWhere((i) => i.category == sel);
    final kg = _kg(sel);
    final rate = _rate[sel] ?? 0;
    final s = context.categoryStyle(sel);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (p.items.length > 1) ...[
          SizedBox(
            height: 72,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: p.items.length,
              separatorBuilder: (_, _) => const SizedBox(width: Space.sm),
              itemBuilder: (context, i) {
                final cat = p.items[i].category;
                final selected = cat == sel;
                final entered = _kg(cat) > 0;
                final cs = context.categoryStyle(cat);
                return Semantics(
                  selected: selected,
                  button: true,
                  label: '${l.category(cat)}${entered ? ', ${f.kgValue(_kg(cat))}' : ''}',
                  excludeSemantics: true,
                  child: Material(
                    color: cs.tint,
                    shape: RoundedRectangleBorder(
                      borderRadius: Radii.lgAll,
                      side: BorderSide(color: selected ? c.copper : Colors.transparent, width: 2.5),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: InkWell(
                      key: Key('weigh-tab-${cat.name}'),
                      onTap: () => setState(() => _selected = cat),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: Space.md),
                        child: Row(
                          children: [
                            CategoryGlyph(cat, size: 28, color: cs.accent),
                            const SizedBox(width: Space.sm),
                            Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(l.category(cat), style: context.tt.labelMedium?.copyWith(color: c.text)),
                                Text(entered ? f.kgValue(_kg(cat)) : '—', style: AppType.number(16, color: c.text)),
                              ],
                            ),
                            if (entered) ...[
                              const SizedBox(width: Space.sm),
                              Icon(Icons.check_circle_rounded, size: 20, color: c.text),
                            ],
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: Space.lg),
        ],
        AnimatedContainer(
          duration: Motion.of(context).base,
          padding: const EdgeInsets.all(Space.lg),
          decoration: BoxDecoration(color: s.tint, borderRadius: Radii.xlAll),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  CategoryGlyph(sel, size: 24, color: s.accent),
                  const SizedBox(width: Space.sm),
                  Expanded(child: Text('${l.category(sel)} · ${l.cWeightKg}', style: context.tt.titleSmall?.copyWith(color: c.text))),
                ],
              ),
              const SizedBox(height: Space.sm),
              Semantics(
                liveRegion: true,
                label: l.cWeightKg,
                value: f.kgValue(kg),
                excludeSemantics: true,
                child: Directionality(
                  textDirection: TextDirection.ltr,
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.baseline,
                    textBaseline: TextBaseline.alphabetic,
                    children: [
                      Text(
                        (_entry[sel] ?? '').isEmpty ? '0' : _entry[sel]!,
                        key: const Key('weigh-readout'),
                        style: AppType.number(56, color: (_entry[sel] ?? '').isEmpty ? c.muted : c.text),
                      ),
                      const SizedBox(width: Space.xs),
                      Text(l.unitKg('').trim(), style: AppType.number(22, color: c.text, weight: FontWeight.w500)),
                    ],
                  ),
                ),
              ),
              Text(l.pickupEstimated(f.kgValue(item.estimatedKg)), style: context.tt.bodySmall?.copyWith(color: c.muted)),
            ],
          ),
        ),
        const SizedBox(height: Space.lg),
        NumberPad(
          value: _entry[sel] ?? '',
          maxValue: Rules.maxKgPerCategory,
          onChanged: (v) => setState(() => _entry[sel] = v),
        ),
        const SizedBox(height: Space.xl),
        Wrap(
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          runSpacing: Space.sm,
          spacing: Space.md,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(l.cRate, style: context.tt.titleSmall),
                Text(l.weighFormula(f.kgValue(kg), f.rate(rate)), style: context.tt.bodySmall),
              ],
            ),
            QuantityStepper(
              key: const Key('rate-stepper'),
              value: rate,
              step: 1,
              min: 1,
              max: 2000,
              large: true,
              decimals: false,
              unit: l.unitPkr('').trim(),
              semanticLabel: '${l.cRate}, ${l.category(sel)}',
              onChanged: (v) => setState(() => _rate[sel] = v),
            ),
          ],
        ),
        const SizedBox(height: Space.md),
        ReceiptRow(label: l.category(sel), value: f.pkr(kg * rate)),
      ],
    );
  }
}
