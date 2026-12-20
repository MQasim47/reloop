import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';

/// − value + control. Used for estimated kg and collector rates so nobody has
/// to type numbers. [large] gives 56 dp targets for the collector UI.
class QuantityStepper extends StatelessWidget {
  const QuantityStepper({
    super.key,
    required this.value,
    required this.onChanged,
    this.step = 0.5,
    this.min = 0,
    this.max = 500,
    this.large = false,
    this.unit,
    this.semanticLabel,
    this.decimals = true,
  });

  final double value;
  final ValueChanged<double> onChanged;
  final double step;
  final double min;
  final double max;
  final bool large;
  final String? unit;
  final String? semanticLabel;
  final bool decimals;

  void _set(double v) {
    final next = (v.clamp(min, max) * 10).roundToDouble() / 10;
    if (next != value) {
      HapticFeedback.selectionClick();
      onChanged(next);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final size = large ? 56.0 : 44.0;
    final text = decimals ? Fmt.num1(value) : Fmt.int0(value);
    return Semantics(
      label: semanticLabel,
      value: unit == null ? text : '$text $unit',
      increasedValue: Fmt.num1((value + step).clamp(min, max)),
      decreasedValue: Fmt.num1((value - step).clamp(min, max)),
      onIncrease: value < max ? () => _set(value + step) : null,
      onDecrease: value > min ? () => _set(value - step) : null,
      child: Container(
        decoration: BoxDecoration(color: c.raised, borderRadius: Radii.pillAll, border: Border.all(color: c.outlineStrong)),
        padding: const EdgeInsets.all(Space.xs),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            _RoundKey(icon: Icons.remove_rounded, size: size, onTap: value > min ? () => _set(value - step) : null),
            ConstrainedBox(
              constraints: BoxConstraints(minWidth: large ? 84 : 64),
              child: ExcludeSemantics(
                child: Directionality(
                  textDirection: TextDirection.ltr,
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    mainAxisAlignment: MainAxisAlignment.center,
                    crossAxisAlignment: CrossAxisAlignment.baseline,
                    textBaseline: TextBaseline.alphabetic,
                    children: [
                      Text(text, style: AppType.number(large ? 26 : 20, color: c.text)),
                      if (unit != null) ...[
                        const SizedBox(width: 3),
                        Text(unit!, style: context.tt.bodySmall),
                      ],
                    ],
                  ),
                ),
              ),
            ),
            _RoundKey(icon: Icons.add_rounded, size: size, onTap: value < max ? () => _set(value + step) : null, filled: true),
          ],
        ),
      ),
    );
  }
}

class _RoundKey extends StatelessWidget {
  const _RoundKey({required this.icon, required this.size, required this.onTap, this.filled = false});
  final IconData icon;
  final double size;
  final VoidCallback? onTap;
  final bool filled;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final enabled = onTap != null;
    return ExcludeSemantics(
      child: Material(
        color: filled && enabled ? c.text : c.surface,
        shape: const CircleBorder(),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: SizedBox(
            width: size,
            height: size,
            child: Icon(icon, size: size * 0.45, color: !enabled ? c.muted : (filled ? c.background : c.text)),
          ),
        ),
      ),
    );
  }
}
