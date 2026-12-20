import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';
import '../../data/models/models.dart';

/// Stylised street map drawn from the coordinates. Stands in for a real map
/// SDK (none is bundled yet) while still giving a sense of place: streets are
/// generated deterministically from the location, so the same address always
/// looks the same. Optionally draws a route from [from] to the pin.
class MapPreview extends StatelessWidget {
  const MapPreview({super.key, required this.location, this.from, this.height = 160, this.label});

  final GeoPoint location;
  final GeoPoint? from;
  final double height;
  final String? label;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Semantics(
      label: label,
      image: true,
      child: ClipRRect(
        borderRadius: Radii.lgAll,
        child: SizedBox(
          height: height,
          width: double.infinity,
          child: CustomPaint(painter: _MapPainter(location, from, c)),
        ),
      ),
    );
  }
}

class _MapPainter extends CustomPainter {
  _MapPainter(this.loc, this.from, this.c);
  final GeoPoint loc;
  final GeoPoint? from;
  final ReloopColors c;

  @override
  void paint(Canvas canvas, Size size) {
    final seed = ((loc.lat * 10000).round() * 31 + (loc.lng * 10000).round()) & 0x7fffffff;
    final r = math.Random(seed);
    canvas.drawRect(Offset.zero & size, Paint()..color = c.isDark ? Palette.ink800 : const Color(0xFFEDE6DA));

    // Blocks: a loose grid with slight rotation like Nawabshah's colonies.
    canvas.save();
    canvas.translate(size.width / 2, size.height / 2);
    canvas.rotate((r.nextDouble() - 0.5) * 0.5);
    canvas.translate(-size.width / 2, -size.height / 2);
    final block = Paint()..color = c.isDark ? Palette.ink750 : Palette.mist;
    for (var x = -60.0; x < size.width + 60; x += 46 + r.nextDouble() * 20) {
      for (var y = -60.0; y < size.height + 60; y += 34 + r.nextDouble() * 18) {
        if (r.nextDouble() < 0.12) continue;
        canvas.drawRRect(
          RRect.fromLTRBR(x, y, x + 36 + r.nextDouble() * 10, y + 24 + r.nextDouble() * 8, const Radius.circular(4)),
          block,
        );
      }
    }
    // One main road.
    final road = Paint()
      ..color = c.isDark ? Palette.ink600 : Palette.boneRaised
      ..strokeWidth = 12;
    final ry = size.height * (0.3 + r.nextDouble() * 0.4);
    canvas.drawLine(Offset(-80, ry), Offset(size.width + 80, ry + 20), road);
    canvas.restore();

    final pin = Offset(size.width / 2, size.height / 2);

    if (from != null) {
      // Route: a dashed copper path from the collector's side of the map.
      final dx = (from!.lng - loc.lng).sign;
      final dy = -(from!.lat - loc.lat).sign;
      final start = Offset(pin.dx + dx * size.width * 0.38, pin.dy + dy * size.height * 0.34);
      final mid = Offset(start.dx, pin.dy);
      final route = Paint()
        ..color = c.copper
        ..strokeWidth = 4
        ..strokeCap = StrokeCap.round;
      void dashed(Offset a, Offset b) {
        final len = (b - a).distance;
        final dir = (b - a) / (len == 0 ? 1 : len);
        for (var d = 0.0; d < len; d += 12) {
          canvas.drawLine(a + dir * d, a + dir * math.min(d + 7, len), route);
        }
      }

      dashed(start, mid);
      dashed(mid, pin);
      canvas.drawCircle(start, 7, Paint()..color = c.text);
      canvas.drawCircle(start, 3, Paint()..color = c.background);
    }

    // Pin: an ink teardrop with a copper core and a soft ground shadow.
    canvas.drawOval(Rect.fromCenter(center: pin.translate(0, 2), width: 18, height: 6), Paint()..color = Palette.ink900.withValues(alpha: 0.18));
    final drop = Path()
      ..moveTo(pin.dx, pin.dy)
      ..cubicTo(pin.dx - 4, pin.dy - 10, pin.dx - 14, pin.dy - 16, pin.dx - 14, pin.dy - 26)
      ..arcToPoint(Offset(pin.dx + 14, pin.dy - 26), radius: const Radius.circular(14))
      ..cubicTo(pin.dx + 14, pin.dy - 16, pin.dx + 4, pin.dy - 10, pin.dx, pin.dy)
      ..close();
    canvas.drawPath(drop, Paint()..color = c.isDark ? Palette.bone : Palette.ink900);
    canvas.drawCircle(pin.translate(0, -26), 6, Paint()..color = Palette.copper500);
  }

  @override
  bool shouldRepaint(_MapPainter old) => old.loc != loc || old.from != from || old.c != c;
}
