import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../app/app_config.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';

/// The ReLoop mark: a thick copper loop with a gap that closes as [closed]
/// goes from 0 to 1. A spark dot sits in the gap.
class ReloopMark extends StatelessWidget {
  const ReloopMark({super.key, this.size = 48, this.closed = 0, this.color = Palette.copper500, this.spark = true});
  final double size;
  final double closed;
  final Color color;
  final bool spark;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: AppConfig.appName,
      image: true,
      child: CustomPaint(size: Size.square(size), painter: _MarkPainter(closed, color, spark)),
    );
  }
}

class _MarkPainter extends CustomPainter {
  _MarkPainter(this.closed, this.color, this.spark);
  final double closed;
  final Color color;
  final bool spark;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final stroke = w * 0.17;
    final r = w / 2 - stroke / 2;
    final centre = size.center(Offset.zero);
    final gap = 0.9 * (1 - closed);
    const start = -math.pi / 2;
    final p = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round
      ..color = color;
    canvas.drawArc(Rect.fromCircle(center: centre, radius: r), start + gap / 2 + 0.25, math.pi * 2 - gap - 0.5 + closed * 0.5, false, p);
    if (spark) {
      final dot = centre + Offset(math.cos(start), math.sin(start)) * r;
      canvas.drawCircle(dot, stroke * 0.45 * (1 - closed * 0.4), Paint()..color = Palette.spark);
    }
  }

  @override
  bool shouldRepaint(_MarkPainter old) => old.closed != closed || old.color != color;
}

/// Mark + wordmark.
class Wordmark extends StatelessWidget {
  const Wordmark({super.key, this.size = 28, required this.color});
  final double size;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return ExcludeSemantics(
      excluding: false,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          ReloopMark(size: size, closed: 0),
          SizedBox(width: size * 0.3),
          Text(AppConfig.appName, style: AppType.number(size * 0.95, color: color).copyWith(letterSpacing: -0.5)),
        ],
      ),
    );
  }
}
