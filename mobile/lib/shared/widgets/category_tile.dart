import 'package:flutter/material.dart';

import '../../core/context_ext.dart';
import '../../core/motion.dart';
import '../../core/theme/category_style.dart';
import '../../core/theme/tokens.dart';
import '../../data/models/models.dart';
import 'category_glyph.dart';
import 'material_texture.dart';
import 'stepper.dart';

/// Round tinted badge with the material glyph.
class CategoryBadge extends StatelessWidget {
  const CategoryBadge(this.category, {super.key, this.size = 40});
  final WasteCategory category;
  final double size;

  @override
  Widget build(BuildContext context) {
    final s = context.categoryStyle(category);
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(color: s.tint, shape: BoxShape.circle),
      alignment: Alignment.center,
      child: CategoryGlyph(category, size: size * 0.55, color: s.accent),
    );
  }
}

/// Selectable material tile with texture. When selected it reveals a kg
/// stepper for the estimate.
class CategoryTile extends StatelessWidget {
  const CategoryTile({
    super.key,
    required this.category,
    required this.selected,
    required this.onToggle,
    this.kg = 0,
    this.onKgChanged,
    this.rate,
  });

  final WasteCategory category;
  final bool selected;
  final VoidCallback onToggle;
  final double kg;
  final ValueChanged<double>? onKgChanged;

  /// Formatted rate shown on the tile, e.g. "Rs 70/kg".
  final String? rate;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final s = context.categoryStyle(category);
    final l = context.l10n;
    final motion = Motion.of(context);
    return Semantics(
      selected: selected,
      button: true,
      label: l.category(category),
      hint: l.categoryHint(category),
      child: AnimatedContainer(
        duration: motion.base,
        curve: Motion.baseCurve,
        decoration: BoxDecoration(
          color: s.tint,
          borderRadius: Radii.lgAll,
          border: Border.all(color: selected ? c.copper : Colors.transparent, width: 2),
        ),
        clipBehavior: Clip.antiAlias,
        child: Stack(
          children: [
            Positioned.fill(child: MaterialTexture(category: category, color: s.accent, opacity: 0.12)),
            Material(
              type: MaterialType.transparency,
              child: InkWell(
                onTap: onToggle,
                child: Padding(
                  padding: const EdgeInsets.all(Space.lg),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          Container(
                            width: 48,
                            height: 48,
                            decoration: BoxDecoration(color: c.raised.withValues(alpha: c.isDark ? 0.12 : 0.7), shape: BoxShape.circle),
                            alignment: Alignment.center,
                            child: CategoryGlyph(category, size: 28, color: s.accent),
                          ),
                          const SizedBox(width: Space.md),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(l.category(category), style: context.tt.titleMedium?.copyWith(color: c.text)),
                                Text(
                                  l.categoryHint(category),
                                  style: context.tt.bodySmall?.copyWith(color: c.muted),
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: Space.sm),
                          AnimatedContainer(
                            duration: motion.fast,
                            width: 28,
                            height: 28,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: selected ? c.copper : Colors.transparent,
                              border: Border.all(color: selected ? c.copper : s.accent, width: 1.5),
                            ),
                            child: selected ? Icon(Icons.check_rounded, size: 18, color: c.onCopper) : null,
                          ),
                        ],
                      ),
                      MotionSize(
                        alignment: AlignmentDirectional.topStart,
                        child: !selected || onKgChanged == null
                            ? const SizedBox(width: double.infinity)
                            : Padding(
                                padding: const EdgeInsets.only(top: Space.md),
                                child: Wrap(
                                  alignment: WrapAlignment.spaceBetween,
                                  crossAxisAlignment: WrapCrossAlignment.center,
                                  spacing: Space.md,
                                  runSpacing: Space.sm,
                                  children: [
                                    Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Text(l.bookEstimate, style: context.tt.labelMedium?.copyWith(color: c.text)),
                                        if (rate != null) Text(rate!, style: context.tt.bodySmall?.copyWith(color: c.muted)),
                                      ],
                                    ),
                                    QuantityStepper(
                                      value: kg,
                                      min: 0.5,
                                      onChanged: onKgChanged!,
                                      unit: l.unitKg('').trim(),
                                      semanticLabel: '${l.bookEstimate}, ${l.category(category)}',
                                    ),
                                  ],
                                ),
                              ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
