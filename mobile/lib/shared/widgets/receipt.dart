import 'package:flutter/material.dart';

import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';

/// Label …… value, with a dotted leader (docs/DESIGN.md §6.5).
class ReceiptRow extends StatelessWidget {
  const ReceiptRow({
    super.key,
    required this.label,
    required this.value,
    this.caption,
    this.leading,
    this.total = false,
    this.valueColor,
  });

  final String label;
  final String value;
  final String? caption;
  final Widget? leading;
  final bool total;
  final Color? valueColor;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final labelStyle = total ? context.tt.titleMedium : context.tt.bodyLarge;
    final valueStyle = total ? AppType.number(30, color: valueColor ?? c.text) : AppType.number(19, color: valueColor ?? c.text);
    return Padding(
      padding: EdgeInsets.symmetric(vertical: total ? Space.md : Space.sm),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          if (leading != null) ...[leading!, const SizedBox(width: Space.md)],
          Flexible(
            flex: 4,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(label, style: labelStyle),
                if (caption != null) Text(caption!, style: context.tt.bodySmall),
              ],
            ),
          ),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.only(left: Space.sm, right: Space.sm, bottom: 7),
              child: CustomPaint(size: const Size(double.infinity, 2), painter: _DotsPainter(c.outlineStrong)),
            ),
          ),
          Text(value, style: valueStyle),
        ],
      ),
    );
  }
}

class _DotsPainter extends CustomPainter {
  _DotsPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()..color = color;
    for (var x = 0.0; x < size.width; x += 6) {
      canvas.drawCircle(Offset(x, 1), 1, p);
    }
  }

  @override
  bool shouldRepaint(_DotsPainter old) => old.color != color;
}

/// A perforated edge, like a torn receipt.
class Perforation extends StatelessWidget {
  const Perforation({super.key, this.color, this.background});
  final Color? color;
  final Color? background;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return ExcludeSemantics(
      child: SizedBox(
        height: 12,
        width: double.infinity,
        child: CustomPaint(painter: _PerfPainter(color ?? c.raised, background ?? c.background)),
      ),
    );
  }
}

class _PerfPainter extends CustomPainter {
  _PerfPainter(this.paper, this.bg);
  final Color paper;
  final Color bg;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawRect(Offset.zero & size, Paint()..color = paper);
    final hole = Paint()..color = bg;
    for (var x = 8.0; x < size.width; x += 16) {
      canvas.drawCircle(Offset(x, 0), 5, hole);
    }
  }

  @override
  bool shouldRepaint(_PerfPainter old) => old.paper != paper || old.bg != bg;
}

/// A paper receipt container: raised surface, perforated top.
class ReceiptCard extends StatelessWidget {
  const ReceiptCard({super.key, required this.child, this.title});
  final Widget child;
  final String? title;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Column(
      children: [
        const Perforation(),
        Container(
          width: double.infinity,
          decoration: BoxDecoration(
            color: c.raised,
            borderRadius: const BorderRadius.vertical(bottom: Radius.circular(Radii.lg)),
          ),
          padding: const EdgeInsets.fromLTRB(Space.xl, Space.md, Space.xl, Space.xl),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (title != null) ...[
                Text(title!.toUpperCase(), style: context.tt.labelSmall?.copyWith(color: c.muted)),
                const SizedBox(height: Space.sm),
              ],
              child,
            ],
          ),
        ),
      ],
    );
  }
}

/// A dashed divider used between receipt sections.
class DashedDivider extends StatelessWidget {
  const DashedDivider({super.key});

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: Space.sm),
      child: CustomPaint(size: const Size(double.infinity, 1), painter: _DashPainter(c.outlineStrong)),
    );
  }
}

class _DashPainter extends CustomPainter {
  _DashPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()
      ..color = color
      ..strokeWidth = 1;
    for (var x = 0.0; x < size.width; x += 8) {
      canvas.drawLine(Offset(x, 0), Offset(x + 4, 0), p);
    }
  }

  @override
  bool shouldRepaint(_DashPainter old) => old.color != color;
}
