import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/motion.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';

/// An embossed copper coin with the loop mark (docs/DESIGN.md §6.3).
class CopperToken extends StatelessWidget {
  const CopperToken({super.key, this.size = 24});
  final double size;

  @override
  Widget build(BuildContext context) {
    return ExcludeSemantics(
      child: CustomPaint(size: Size.square(size), painter: _TokenPainter()),
    );
  }
}

class _TokenPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final r = size.width / 2;
    final c = Offset(r, r);
    canvas.drawCircle(c, r, Paint()..color = Palette.copper700);
    canvas.drawCircle(c, r * 0.9, Paint()..color = Palette.copper500);
    // Upper-left sheen: a lighter crescent, not a gradient.
    canvas.save();
    canvas.clipPath(Path()..addOval(Rect.fromCircle(center: c, radius: r * 0.9)));
    canvas.drawCircle(
      c.translate(-r * 0.22, -r * 0.22),
      r * 0.78,
      Paint()..color = Palette.copper300.withValues(alpha: 0.45),
    );
    canvas.drawCircle(c.translate(r * 0.05, r * 0.05), r * 0.74, Paint()..color = Palette.copper500);
    canvas.restore();
    final ring = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = math.max(1, r * 0.1)
      ..color = Palette.copper800;
    canvas.drawCircle(c, r * 0.66, ring..strokeWidth = math.max(0.8, r * 0.06));
    // Loop mark: an open arc with an arrowhead closing it.
    final mark = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = math.max(1.2, r * 0.16)
      ..strokeCap = StrokeCap.round
      ..color = Palette.copper800;
    final rr = r * 0.36;
    canvas.drawArc(Rect.fromCircle(center: c, radius: rr), -math.pi / 2 + 0.5, math.pi * 2 - 1.1, false, mark);
    final tip = c + Offset(math.cos(-math.pi / 2 + 0.5), math.sin(-math.pi / 2 + 0.5)) * rr;
    final head = Path()
      ..moveTo(tip.dx - rr * 0.55, tip.dy - rr * 0.35)
      ..lineTo(tip.dx, tip.dy)
      ..lineTo(tip.dx - rr * 0.15, tip.dy + rr * 0.6);
    canvas.drawPath(head, mark);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

/// Points balance with a token. [animate] drops the token in when it changes.
class PointsPill extends StatelessWidget {
  const PointsPill({super.key, required this.points, this.size = 20, this.color});
  final int points;
  final double size;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Semantics(
      label: Fmt.of(context).points(points),
      excludeSemantics: true,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          CopperToken(size: size),
          const SizedBox(width: Space.xs + 2),
          Text(Fmt.int0(points), style: AppType.number(size * 0.95, color: color ?? c.text)),
        ],
      ),
    );
  }
}

/// A big animated balance: the number counts and three tokens drop in.
class TokenBalance extends StatefulWidget {
  const TokenBalance({super.key, required this.points, this.color, this.size = 56});
  final int points;
  final Color? color;
  final double size;

  @override
  State<TokenBalance> createState() => _TokenBalanceState();
}

class _TokenBalanceState extends State<TokenBalance> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this);
  late Animation<double> _n;
  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_started) {
      _started = true;
      _go(widget.points * 0.85, widget.points.toDouble());
    }
  }

  @override
  void didUpdateWidget(TokenBalance old) {
    super.didUpdateWidget(old);
    if (old.points != widget.points) _go(old.points.toDouble(), widget.points.toDouble());
  }

  void _go(double from, double to) {
    _c.duration = Motion.of(context).slow;
    _n = Tween(begin: from, end: to).animate(CurvedAnimation(parent: _c, curve: Motion.baseCurve));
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
    final color = widget.color ?? context.rc.text;
    return Semantics(
      label: Fmt.of(context).points(widget.points),
      excludeSemantics: true,
      child: AnimatedBuilder(
        animation: _c,
        builder: (context, _) {
          final t = _c.value;
          return FittedBox(
            fit: BoxFit.scaleDown,
            alignment: AlignmentDirectional.centerStart,
            child: Row(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                SizedBox(
                  width: widget.size * 0.9,
                  height: widget.size * 0.9,
                  child: Stack(
                    children: [
                      for (var i = 0; i < 3; i++)
                        Positioned(
                          left: i * widget.size * 0.12,
                          top:
                              widget.size * 0.18 -
                              i * widget.size * 0.08 -
                              (1 - Curves.easeOutBack.transform(((t - i * 0.15) / 0.7).clamp(0.0, 1.0))) * 12,
                          child: Opacity(
                            opacity: ((t - i * 0.15) / 0.4).clamp(0.0, 1.0),
                            child: CopperToken(size: widget.size * 0.55),
                          ),
                        ),
                    ],
                  ),
                ),
                const SizedBox(width: Space.sm),
                Text(Fmt.int0(_n.value), style: AppType.number(widget.size, color: color)),
              ],
            ),
          );
        },
      ),
    );
  }
}
