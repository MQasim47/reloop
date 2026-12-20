import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../data/models/models.dart';

/// Quiet background texture for a material (docs/DESIGN.md §6.4).
/// Painted at low opacity of [color]; never placed under body text that would
/// drop below the contrast table.
class MaterialTexture extends StatelessWidget {
  const MaterialTexture({super.key, required this.category, required this.color, this.opacity = 0.1});

  final WasteCategory? category;
  final Color color;
  final double opacity;

  @override
  Widget build(BuildContext context) {
    return ExcludeSemantics(
      child: RepaintBoundary(
        child: CustomPaint(painter: _TexturePainter(category, color.withValues(alpha: opacity))),
      ),
    );
  }
}

class _TexturePainter extends CustomPainter {
  _TexturePainter(this.category, this.color);
  final WasteCategory? category;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.2
      ..strokeCap = StrokeCap.round;
    switch (category) {
      case WasteCategory.plastic:
        _ripples(canvas, size, p);
      case WasteCategory.paper:
        _corrugated(canvas, size, p);
      case WasteCategory.metal:
        _brushed(canvas, size, p);
      case WasteCategory.glass:
        _facets(canvas, size, p);
      case WasteCategory.ewaste:
        _circuit(canvas, size, p);
      case null:
        _loops(canvas, size, p);
    }
  }

  void _ripples(Canvas c, Size s, Paint p) {
    for (var y = 8.0; y < s.height + 20; y += 14) {
      final path = Path()..moveTo(-10, y);
      for (var x = -10.0; x < s.width + 20; x += 4) {
        path.lineTo(x, y + math.sin((x + y * 0.6) / 18) * 4);
      }
      c.drawPath(path, p);
    }
  }

  void _corrugated(Canvas c, Size s, Paint p) {
    for (var x = 6.0; x < s.width; x += 7) {
      c.drawLine(Offset(x, 0), Offset(x, s.height), p..strokeWidth = (x ~/ 7) % 3 == 0 ? 1.8 : 0.9);
    }
  }

  void _brushed(Canvas c, Size s, Paint p) {
    final r = math.Random(11);
    for (var i = 0; i < (s.width * s.height / 260).clamp(40, 700); i++) {
      final x = r.nextDouble() * s.width;
      final y = r.nextDouble() * s.height;
      final len = 10 + r.nextDouble() * 26;
      c.drawLine(Offset(x, y), Offset(x + len, y - len * 0.35), p..strokeWidth = 0.6 + r.nextDouble() * 0.8);
    }
  }

  void _facets(Canvas c, Size s, Paint p) {
    const step = 28.0;
    final h = step * math.sqrt(3) / 2;
    for (var row = 0; row * h < s.height + h; row++) {
      final y = row * h;
      final off = row.isOdd ? step / 2 : 0.0;
      c.drawLine(Offset(0, y), Offset(s.width, y), p);
      for (var x = -step + off; x < s.width + step; x += step) {
        c.drawLine(Offset(x, y), Offset(x + step / 2, y + h), p);
        c.drawLine(Offset(x + step, y), Offset(x + step / 2, y + h), p);
      }
    }
  }

  void _circuit(Canvas c, Size s, Paint p) {
    final r = math.Random(5);
    final dot = Paint()..color = p.color;
    const grid = 22.0;
    for (var i = 0; i < (s.width * s.height / 1400).clamp(10, 160); i++) {
      var x = (r.nextInt((s.width / grid).ceil() + 1)) * grid;
      var y = (r.nextInt((s.height / grid).ceil() + 1)) * grid;
      final path = Path()..moveTo(x, y);
      for (var k = 0; k < 3; k++) {
        if (r.nextBool()) {
          x += grid * (r.nextBool() ? 1 : -1);
        } else {
          y += grid * (r.nextBool() ? 1 : -1);
        }
        path.lineTo(x, y);
      }
      c.drawPath(path, p);
      c.drawCircle(Offset(x, y), 2.4, dot);
    }
  }

  void _loops(Canvas c, Size s, Paint p) {
    // Brand texture: large concentric open arcs from the end corner.
    final centre = Offset(s.width * 0.95, s.height * 0.1);
    for (var r = 30.0; r < s.longestSide * 1.4; r += 22) {
      c.drawArc(Rect.fromCircle(center: centre, radius: r), 0.6, 4.6, false, p);
    }
  }

  @override
  bool shouldRepaint(_TexturePainter old) => old.category != category || old.color != color;
}
