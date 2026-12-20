import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/motion.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../data/models/models.dart';

/// The signature tracker (docs/DESIGN.md §6.1): seven arc segments that
/// light up in copper as the pickup moves, then fuse into a continuous Spark
/// ring when the loop closes.
class LoopTracker extends StatefulWidget {
  const LoopTracker({super.key, required this.status, this.size = 220, this.points, this.collectorName});

  final PickupStatus status;
  final double size;
  final int? points;
  final String? collectorName;

  @override
  State<LoopTracker> createState() => _LoopTrackerState();
}

class _LoopTrackerState extends State<LoopTracker> with TickerProviderStateMixin {
  late final AnimationController _progress;
  late final AnimationController _pulse;
  late Animation<double> _reached;
  bool _started = false;

  static double _target(PickupStatus s) => s == PickupStatus.cancelled ? 0 : (s.loopIndex + 1).toDouble();

  @override
  void initState() {
    super.initState();
    _progress = AnimationController(vsync: this);
    _pulse = AnimationController(vsync: this, duration: const Duration(milliseconds: 1400));
    _reached = AlwaysStoppedAnimation(_target(widget.status));
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_started) {
      _started = true;
      _animateTo(_target(widget.status), initial: true);
    }
    _syncPulse();
  }

  @override
  void didUpdateWidget(LoopTracker old) {
    super.didUpdateWidget(old);
    if (old.status != widget.status) {
      _animateTo(_target(widget.status));
      _syncPulse();
    }
  }

  void _animateTo(double target, {bool initial = false}) {
    final motion = Motion.of(context);
    final start = initial ? math.max(0.0, target - 1) : _reached.value;
    final steps = (target - start).abs();
    _progress.duration = motion.reduced ? Duration.zero : Duration(milliseconds: (350 * math.max(1.0, steps * 0.6)).round().clamp(350, 900));
    _reached = Tween(begin: start, end: target).animate(CurvedAnimation(parent: _progress, curve: Motion.baseCurve));
    _progress
      ..reset()
      ..forward();
  }

  void _syncPulse() {
    final reduced = Motion.of(context).reduced;
    if (widget.status == PickupStatus.requested && !reduced) {
      if (!_pulse.isAnimating) _pulse.repeat();
    } else {
      _pulse.stop();
      _pulse.value = 0;
    }
  }

  @override
  void dispose() {
    _progress.dispose();
    _pulse.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final l = context.l10n;
    final status = widget.status;
    final step = status == PickupStatus.cancelled ? 0 : status.loopIndex + 1;
    final closed = status == PickupStatus.rewarded;
    final rtl = Directionality.of(context) == TextDirection.rtl;

    return Semantics(
      label: l.loopA11y(l.status(status), '$step'),
      excludeSemantics: true,
      child: SizedBox.square(
        dimension: widget.size,
        child: AnimatedBuilder(
          animation: Listenable.merge([_progress, _pulse]),
          builder: (context, _) {
            return CustomPaint(
              painter: _LoopPainter(
                reached: _reached.value,
                pulse: _pulse.value,
                closed: closed,
                disputed: status == PickupStatus.disputed,
                cancelled: status == PickupStatus.cancelled,
                colors: c,
                mirror: rtl,
              ),
              child: Center(
                child: Padding(
                  padding: EdgeInsets.all(widget.size * 0.16),
                  child: _Centre(
                    status: status,
                    step: step,
                    points: widget.points,
                    closed: closed,
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

class _Centre extends StatelessWidget {
  const _Centre({required this.status, required this.step, required this.points, required this.closed});
  final PickupStatus status;
  final int step;
  final int? points;
  final bool closed;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final l = context.l10n;
    final over = context.tt.labelSmall?.copyWith(color: closed ? c.successText : c.muted);
    return FittedBox(
      fit: BoxFit.scaleDown,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (status != PickupStatus.cancelled)
            Text(closed ? l.loopClosed.toUpperCase() : l.loopStep('$step').toUpperCase(), style: over),
          const SizedBox(height: Space.xs),
          if (closed && points != null)
            Text(l.pickupPointsEarned(Fmt.int0(points!)), style: AppType.number(34, color: c.text))
          else
            ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 150),
              child: Text(
                l.status(status),
                style: context.tt.headlineMedium?.copyWith(color: status == PickupStatus.disputed ? c.error : c.text),
                textAlign: TextAlign.center,
                maxLines: 2,
              ),
            ),
        ],
      ),
    );
  }
}

class _LoopPainter extends CustomPainter {
  _LoopPainter({
    required this.reached,
    required this.pulse,
    required this.closed,
    required this.disputed,
    required this.cancelled,
    required this.colors,
    required this.mirror,
  });

  /// Number of segments lit, fractional while animating (0..7).
  final double reached;
  final double pulse;
  final bool closed;
  final bool disputed;
  final bool cancelled;
  final ReloopColors colors;
  final bool mirror;

  static const _n = 7;

  @override
  void paint(Canvas canvas, Size size) {
    final stroke = size.width * 0.075;
    final rect = Rect.fromCircle(center: size.center(Offset.zero), radius: size.width / 2 - stroke / 2 - 4);
    if (mirror) {
      canvas
        ..translate(size.width, 0)
        ..scale(-1, 1);
    }

    // How far the gaps have fused (0 open, 1 continuous ring).
    final fuse = closed ? ((reached - 6).clamp(0.0, 1.0)) : 0.0;
    final gap = (math.pi * 2 / _n) * 0.12 * (1 - fuse);
    final seg = math.pi * 2 / _n;
    const start = -math.pi / 2;

    final track = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = closed && fuse >= 1 ? StrokeCap.butt : StrokeCap.round
      ..color = cancelled ? colors.outline : colors.trackFuture;

    final lit = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = track.strokeCap;

    // Round caps eat into the gap, so subtract the cap's angular size.
    final capAngle = track.strokeCap == StrokeCap.round ? (stroke / 2) / rect.width * 2 : 0.0;

    for (var i = 0; i < _n; i++) {
      final a0 = start + i * seg + gap / 2 + capAngle;
      final sweep = seg - gap - capAngle * 2;
      if (sweep <= 0) continue;
      canvas.drawArc(rect, a0, sweep, false, track);

      final fill = (reached - i).clamp(0.0, 1.0);
      if (fill <= 0 || cancelled) continue;
      final isDisputedSeg = disputed && i == 2;
      lit.color = closed
          ? Color.lerp(colors.copper, colors.spark, fuse)!
          : isDisputedSeg
              ? colors.error
              : colors.copper;
      canvas.drawArc(rect, a0, sweep * fill, false, lit);
    }

    if (closed && fuse > 0) {
      // Draw one continuous Spark ring on top as the gaps fuse.
      final ring = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = stroke
        ..color = colors.spark.withValues(alpha: fuse);
      canvas.drawArc(rect, 0, math.pi * 2, false, ring);
    }

    // Tip of the current segment.
    if (!cancelled && !closed && reached > 0) {
      final i = (reached.ceil() - 1).clamp(0, _n - 1);
      final frac = (reached - i).clamp(0.0, 1.0);
      final a = start + i * seg + gap / 2 + capAngle + (seg - gap - capAngle * 2) * frac;
      final centre = rect.center + Offset(math.cos(a), math.sin(a)) * (rect.width / 2);
      final tipColour = disputed ? colors.error : colors.copper;
      if (pulse > 0) {
        final halo = Paint()..color = tipColour.withValues(alpha: (1 - pulse) * 0.35);
        canvas.drawCircle(centre, stroke * (0.7 + pulse * 1.1), halo);
      }
      canvas.drawCircle(centre, stroke * 0.62, Paint()..color = colors.background);
      canvas.drawCircle(centre, stroke * 0.42, Paint()..color = tipColour);
    }
  }

  @override
  bool shouldRepaint(_LoopPainter old) =>
      old.reached != reached ||
      old.pulse != pulse ||
      old.closed != closed ||
      old.disputed != disputed ||
      old.cancelled != cancelled ||
      old.colors != colors ||
      old.mirror != mirror;
}

/// Compact timeline under the ring: every step reached with its time, then the
/// next expected step, faded.
class LoopTimeline extends StatelessWidget {
  const LoopTimeline({super.key, required this.pickup, this.collectorName});
  final Pickup pickup;
  final String? collectorName;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final l = context.l10n;
    final f = Fmt.of(context);
    final events = pickup.history;
    final next = _nextStep(pickup.status);

    final rows = <Widget>[];
    for (var i = 0; i < events.length; i++) {
      final e = events[i];
      final isLast = i == events.length - 1;
      rows.add(_TimelineRow(
        dotColor: switch (e.status) {
          PickupStatus.disputed => c.error,
          PickupStatus.cancelled => c.muted,
          PickupStatus.rewarded => c.spark,
          _ => c.copper,
        },
        title: l.status(e.status),
        subtitle: e.note ?? (isLast ? l.statusBody(e.status, collectorName: collectorName) : null),
        trailing: '${f.day(e.at)} · ${f.time(e.at)}',
        connector: !isLast || next != null,
        emphasise: isLast,
      ));
    }
    if (next != null) {
      rows.add(_TimelineRow(
        dotColor: c.trackFuture,
        title: l.status(next),
        subtitle: null,
        trailing: null,
        connector: false,
        faded: true,
      ));
    }
    return Column(children: rows);
  }

  static PickupStatus? _nextStep(PickupStatus s) => switch (s) {
        PickupStatus.disputed => PickupStatus.collected,
        PickupStatus.rewarded || PickupStatus.cancelled => null,
        _ => PickupStatus.loop[s.loopIndex + 1],
      };
}

class _TimelineRow extends StatelessWidget {
  const _TimelineRow({
    required this.dotColor,
    required this.title,
    required this.subtitle,
    required this.trailing,
    required this.connector,
    this.emphasise = false,
    this.faded = false,
  });

  final Color dotColor;
  final String title;
  final String? subtitle;
  final String? trailing;
  final bool connector;
  final bool emphasise;
  final bool faded;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(
            width: 24,
            child: Column(
              children: [
                const SizedBox(height: 6),
                Container(
                  width: 12,
                  height: 12,
                  decoration: BoxDecoration(
                    color: faded ? Colors.transparent : dotColor,
                    shape: BoxShape.circle,
                    border: faded ? Border.all(color: c.outlineStrong, width: 2) : null,
                  ),
                ),
                if (connector)
                  Expanded(
                    child: Container(width: 2, margin: const EdgeInsets.symmetric(vertical: 3), color: c.outline),
                  ),
              ],
            ),
          ),
          const SizedBox(width: Space.sm),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.only(bottom: Space.lg),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: (emphasise ? context.tt.titleSmall : context.tt.bodyMedium)?.copyWith(
                      color: faded ? c.muted : c.text,
                    ),
                  ),
                  if (subtitle != null)
                    Text(subtitle!, style: context.tt.bodySmall?.copyWith(color: c.muted)),
                ],
              ),
            ),
          ),
          if (trailing != null)
            Padding(
              padding: const EdgeInsetsDirectional.only(start: Space.sm, top: 2),
              child: Text(trailing!, style: context.tt.bodySmall?.copyWith(color: c.muted)),
            ),
        ],
      ),
    );
  }
}

/// A small inline version of the ring for list rows and cards.
class MiniLoop extends StatelessWidget {
  const MiniLoop({super.key, required this.status, this.size = 40, this.onInk = false});
  final PickupStatus status;
  final double size;
  final bool onInk;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return ExcludeSemantics(
      child: SizedBox.square(
        dimension: size,
        child: CustomPaint(
          painter: _LoopPainter(
            reached: status == PickupStatus.cancelled ? 0 : (status.loopIndex + 1).toDouble(),
            pulse: 0,
            closed: status == PickupStatus.rewarded,
            disputed: status == PickupStatus.disputed,
            cancelled: status == PickupStatus.cancelled,
            colors: onInk ? ReloopColors.dark : c,
            mirror: Directionality.of(context) == TextDirection.rtl,
          ),
        ),
      ),
    );
  }
}
