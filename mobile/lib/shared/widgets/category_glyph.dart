import 'package:flutter/material.dart';

import '../../data/models/models.dart';

/// Line glyphs drawn for each waste material. Custom, so the app never falls
/// back to generic or emoji icons for its core vocabulary.
class CategoryGlyph extends StatelessWidget {
  const CategoryGlyph(this.category, {super.key, this.size = 24, required this.color, this.semanticLabel});

  final WasteCategory category;
  final double size;
  final Color color;
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final glyph = CustomPaint(size: Size.square(size), painter: _GlyphPainter(category, color));
    if (semanticLabel == null) return ExcludeSemantics(child: glyph);
    return Semantics(label: semanticLabel, image: true, child: glyph);
  }
}

class _GlyphPainter extends CustomPainter {
  _GlyphPainter(this.category, this.color);
  final WasteCategory category;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width / 24;
    canvas.scale(s);
    final p = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.8
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    final fill = Paint()..color = color;

    switch (category) {
      case WasteCategory.plastic:
        // Bottle: cap, neck, shoulders, body, label band.
        canvas.drawRRect(RRect.fromLTRBR(10, 2, 14, 4.5, const Radius.circular(0.8)), p);
        final body = Path()
          ..moveTo(10.5, 4.5)
          ..lineTo(10.5, 7)
          ..cubicTo(8, 8.2, 7.5, 9.5, 7.5, 11.5)
          ..lineTo(7.5, 20)
          ..quadraticBezierTo(7.5, 22, 9.5, 22)
          ..lineTo(14.5, 22)
          ..quadraticBezierTo(16.5, 22, 16.5, 20)
          ..lineTo(16.5, 11.5)
          ..cubicTo(16.5, 9.5, 16, 8.2, 13.5, 7)
          ..lineTo(13.5, 4.5);
        canvas.drawPath(body, p);
        canvas.drawLine(const Offset(7.5, 14), const Offset(16.5, 14), p);
        canvas.drawLine(const Offset(7.5, 17.5), const Offset(16.5, 17.5), p);
      case WasteCategory.paper:
        // Carton with open flaps and a fold line.
        final box = Path()
          ..moveTo(4, 9)
          ..lineTo(12, 12)
          ..lineTo(20, 9)
          ..lineTo(20, 18.5)
          ..lineTo(12, 21.5)
          ..lineTo(4, 18.5)
          ..close();
        canvas.drawPath(box, p);
        canvas.drawLine(const Offset(12, 12), const Offset(12, 21.5), p);
        final flaps = Path()
          ..moveTo(4, 9)
          ..lineTo(2.5, 5.5)
          ..lineTo(10, 3)
          ..lineTo(12, 6)
          ..lineTo(14, 3)
          ..lineTo(21.5, 5.5)
          ..lineTo(20, 9);
        canvas.drawPath(flaps, p);
        canvas.drawLine(const Offset(12, 6), const Offset(12, 12), p..strokeWidth = 1.2);
      case WasteCategory.metal:
        // Can with ring pull.
        canvas.drawOval(const Rect.fromLTRB(6, 3, 18, 7), p);
        canvas.drawLine(const Offset(6, 5), const Offset(6, 19), p);
        canvas.drawLine(const Offset(18, 5), const Offset(18, 19), p);
        canvas.drawArc(const Rect.fromLTRB(6, 17, 18, 21), 0, 3.1416, false, p);
        canvas.drawLine(const Offset(6, 9.5), const Offset(18, 9.5), p..strokeWidth = 1.2);
        canvas.drawOval(const Rect.fromLTRB(11, 4.2, 14, 5.8), fill);
      case WasteCategory.glass:
        // Jar with lid and a highlight.
        canvas.drawRRect(RRect.fromLTRBR(7.5, 2.5, 16.5, 5.5, const Radius.circular(1)), p);
        final jar = Path()
          ..moveTo(8.5, 5.5)
          ..lineTo(8.5, 7)
          ..quadraticBezierTo(5, 8, 5, 11.5)
          ..lineTo(5, 19)
          ..quadraticBezierTo(5, 21.5, 7.5, 21.5)
          ..lineTo(16.5, 21.5)
          ..quadraticBezierTo(19, 21.5, 19, 19)
          ..lineTo(19, 11.5)
          ..quadraticBezierTo(19, 8, 15.5, 7)
          ..lineTo(15.5, 5.5);
        canvas.drawPath(jar, p);
        canvas.drawLine(const Offset(8.5, 12), const Offset(8.5, 17.5), p..strokeWidth = 1.4);
      case WasteCategory.ewaste:
        // Chip with pins.
        canvas.drawRRect(RRect.fromLTRBR(6, 6, 18, 18, const Radius.circular(2)), p);
        canvas.drawRRect(RRect.fromLTRBR(9.5, 9.5, 14.5, 14.5, const Radius.circular(1)), fill);
        p.strokeWidth = 1.6;
        for (final x in [9.0, 12.0, 15.0]) {
          canvas.drawLine(Offset(x, 2.5), Offset(x, 6), p);
          canvas.drawLine(Offset(x, 18), Offset(x, 21.5), p);
          canvas.drawLine(Offset(2.5, x), Offset(6, x), p);
          canvas.drawLine(Offset(18, x), Offset(21.5, x), p);
        }
    }
  }

  @override
  bool shouldRepaint(_GlyphPainter old) => old.category != category || old.color != color;
}
