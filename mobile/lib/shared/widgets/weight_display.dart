import 'package:flutter/material.dart';

import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/motion.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';

/// A weight that settles like a scale needle (docs/DESIGN.md §6.2).
/// Optionally shows a scale bar comparing the reading with the estimate.
class WeightDisplay extends StatefulWidget {
  const WeightDisplay({
    super.key,
    required this.kg,
    this.estimatedKg,
    this.size = 56,
    this.color,
    this.showBar = true,
    this.label,
  });

  final double kg;
  final double? estimatedKg;
  final double size;
  final Color? color;
  final bool showBar;
  final String? label;

  @override
  State<WeightDisplay> createState() => _WeightDisplayState();
}

class _WeightDisplayState extends State<WeightDisplay> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this);
  late Animation<double> _value;
  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_started) {
      _started = true;
      _run(0, widget.kg);
    }
  }

  @override
  void didUpdateWidget(WeightDisplay old) {
    super.didUpdateWidget(old);
    if (old.kg != widget.kg) _run(_value.value, widget.kg);
  }

  void _run(double from, double to) {
    final motion = Motion.of(context);
    _c.duration = motion.settle(magnitude: (to / 50).clamp(0, 1).toDouble());
    _value = Tween(begin: from, end: to).animate(CurvedAnimation(parent: _c, curve: Motion.settleCurve));
    _c
      ..reset()
      ..forward();
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final color = widget.color ?? c.text;
    final unit = context.l10n.unitKg('').trim();
    return Semantics(
      label: widget.label,
      value: Fmt.of(context).kgValue(widget.kg),
      excludeSemantics: true,
      child: AnimatedBuilder(
        animation: _c,
        builder: (context, _) {
          final v = _value.value.clamp(0, 9999).toDouble();
          return Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              FittedBox(
                fit: BoxFit.scaleDown,
                alignment: AlignmentDirectional.centerStart,
                child: Directionality(
                  textDirection: Directionality.of(context),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.baseline,
                    textBaseline: TextBaseline.alphabetic,
                    children: [
                      Text(Fmt.num1(v), style: AppType.number(widget.size, color: color)),
                      const SizedBox(width: Space.xs),
                      Text(
                        unit,
                        style: AppType.number(widget.size * 0.4, color: color, weight: FontWeight.w500),
                      ),
                    ],
                  ),
                ),
              ),
              if (widget.showBar && widget.estimatedKg != null && widget.estimatedKg! > 0) ...[
                const SizedBox(height: Space.sm),
                _ScaleBar(value: v, estimate: widget.estimatedKg!, color: color),
              ],
            ],
          );
        },
      ),
    );
  }
}

/// Thin bar with tick marks: filled to the reading, a notch at the estimate.
class _ScaleBar extends StatelessWidget {
  const _ScaleBar({required this.value, required this.estimate, required this.color});
  final double value;
  final double estimate;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final max = (estimate > value ? estimate : value) * 1.25;
    return SizedBox(
      height: 14,
      width: 180,
      child: Transform.flip(
        flipX: Directionality.of(context) == TextDirection.rtl,
        child: CustomPaint(painter: _ScaleBarPainter(value / max, estimate / max, c.copper, c.trackFuture, color)),
      ),
    );
  }
}

class _ScaleBarPainter extends CustomPainter {
  _ScaleBarPainter(this.v, this.e, this.fill, this.track, this.tick);
  final double v;
  final double e;
  final Color fill;
  final Color track;
  final Color tick;

  @override
  void paint(Canvas canvas, Size size) {
    final y = size.height / 2;
    final p = Paint()
      ..strokeWidth = 4
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(Offset(0, y), Offset(size.width, y), p..color = track);
    canvas.drawLine(Offset(0, y), Offset(size.width * v.clamp(0, 1), y), p..color = fill);
    final t = Paint()
      ..color = tick.withValues(alpha: 0.35)
      ..strokeWidth = 1;
    for (var i = 1; i < 10; i++) {
      final x = size.width * i / 10;
      canvas.drawLine(Offset(x, y + 4), Offset(x, y + 7), t);
    }
    final ex = size.width * e.clamp(0, 1);
    canvas.drawLine(
      Offset(ex, 0),
      Offset(ex, size.height),
      Paint()
        ..color = tick
        ..strokeWidth = 2,
    );
  }

  @override
  bool shouldRepaint(_ScaleBarPainter o) => o.v != v || o.e != e || o.fill != fill;
}
