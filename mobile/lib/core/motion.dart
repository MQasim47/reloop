import 'dart:math' as math;

import 'package:flutter/widgets.dart';

/// Motion tokens (docs/DESIGN.md §5). Always read durations through
/// [Motion.of] so reduced-motion settings turn every animation off.
@immutable
class Motion {
  const Motion._(this.reduced);

  final bool reduced;

  static const _fast = Duration(milliseconds: 150);
  static const _base = Duration(milliseconds: 220);
  static const _slow = Duration(milliseconds: 350);

  static Motion of(BuildContext context) {
    final mq = MediaQuery.maybeOf(context);
    return Motion._(mq?.disableAnimations ?? false);
  }

  Duration get fast => reduced ? Duration.zero : _fast;
  Duration get base => reduced ? Duration.zero : _base;
  Duration get slow => reduced ? Duration.zero : _slow;

  /// Scale settle. Bigger numbers take a little longer, capped at 700 ms.
  Duration settle({double magnitude = 1}) {
    if (reduced) return Duration.zero;
    final extra = (magnitude.clamp(0, 1) * 350).round();
    return Duration(milliseconds: 350 + extra);
  }

  static const Curve fastCurve = Curves.easeOut;
  static const Curve baseCurve = Curves.easeOutCubic;
  static const Curve settleCurve = SettleCurve();
}

/// A damped spring: overshoots about 4%, then rests at 1.
/// Feels like a needle settling on a weighing scale.
class SettleCurve extends Curve {
  const SettleCurve();

  @override
  double transformInternal(double t) {
    const damping = 7.5;
    const freq = 2.3 * math.pi;
    final env = math.exp(-damping * t);
    return 1 - env * math.cos(freq * t) * (1 - t * 0.15);
  }
}

/// AnimatedSize that respects reduced motion. A zero-duration AnimatedSize
/// trips a layout assertion, so under reduced motion the child is shown as is.
class MotionSize extends StatelessWidget {
  const MotionSize({super.key, required this.child, this.alignment = AlignmentDirectional.topStart, this.slow = false});
  final Widget child;
  final AlignmentGeometry alignment;
  final bool slow;

  @override
  Widget build(BuildContext context) {
    final motion = Motion.of(context);
    if (motion.reduced) return child;
    return AnimatedSize(
      duration: slow ? motion.base : motion.fast,
      curve: Motion.baseCurve,
      alignment: alignment,
      child: child,
    );
  }
}
