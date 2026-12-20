import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../app/app_config.dart';
import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';
import 'buttons.dart';

enum StateGlyph { emptyLoop, noConnection, inbox, coupon, batch, search }

/// Empty state: drawn glyph, title, body, one optional action.
class EmptyState extends StatelessWidget {
  const EmptyState({
    super.key,
    required this.title,
    required this.body,
    this.glyph = StateGlyph.emptyLoop,
    this.actionLabel,
    this.onAction,
    this.compact = false,
  });

  final String title;
  final String body;
  final StateGlyph glyph;
  final String? actionLabel;
  final VoidCallback? onAction;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Center(
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: context.gutter + Space.sm, vertical: compact ? Space.xl : Space.huge),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _Glyph(glyph: glyph, size: compact ? 72 : 104),
            SizedBox(height: compact ? Space.lg : Space.xxl),
            Text(title, style: compact ? context.tt.titleMedium : context.tt.headlineMedium, textAlign: TextAlign.center),
            const SizedBox(height: Space.sm),
            Text(body, style: context.tt.bodyMedium?.copyWith(color: c.muted), textAlign: TextAlign.center),
            if (actionLabel != null && onAction != null) ...[
              const SizedBox(height: Space.xl),
              AppButton(label: actionLabel!, onPressed: onAction, expand: false),
            ],
          ],
        ),
      ),
    );
  }
}

/// Error state with a retry action. Message is mapped from the error code.
class ErrorState extends StatelessWidget {
  const ErrorState({super.key, required this.error, required this.onRetry, this.compact = false});
  final Object error;
  final VoidCallback onRetry;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    return EmptyState(
      glyph: StateGlyph.noConnection,
      title: l.errorTitle,
      body: l.error(error, appName: AppConfig.appName),
      actionLabel: l.actionRetry,
      onAction: onRetry,
      compact: compact,
    );
  }
}

class _Glyph extends StatelessWidget {
  const _Glyph({required this.glyph, required this.size});
  final StateGlyph glyph;
  final double size;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return ExcludeSemantics(
      child: SizedBox.square(
        dimension: size,
        child: CustomPaint(painter: _StateGlyphPainter(glyph, c)),
      ),
    );
  }
}

class _StateGlyphPainter extends CustomPainter {
  _StateGlyphPainter(this.glyph, this.c);
  final StateGlyph glyph;
  final ReloopColors c;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final centre = size.center(Offset.zero);
    canvas.drawCircle(centre, w / 2, Paint()..color = c.surface);
    final line = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = w * 0.045
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round
      ..color = c.text;
    final accent = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = w * 0.06
      ..strokeCap = StrokeCap.round
      ..color = c.copper;

    switch (glyph) {
      case StateGlyph.emptyLoop:
        // An open loop waiting to close.
        canvas.drawArc(Rect.fromCircle(center: centre, radius: w * 0.26), -math.pi / 2 + 0.7, math.pi * 2 - 1.4, false, accent);
        canvas.drawCircle(centre + Offset(math.cos(-math.pi / 2 + 0.7), math.sin(-math.pi / 2 + 0.7)) * w * 0.26, w * 0.04, Paint()..color = c.copper);
      case StateGlyph.noConnection:
        // A loop broken in two with a gap.
        final r = Rect.fromCircle(center: centre, radius: w * 0.26);
        canvas.drawArc(r, -math.pi * 0.9, math.pi * 0.7, false, line);
        canvas.drawArc(r, math.pi * 0.1, math.pi * 0.7, false, accent);
        canvas.drawLine(centre + Offset(-w * 0.05, -w * 0.05), centre + Offset(w * 0.05, w * 0.05), line);
      case StateGlyph.inbox:
        final tray = Path()
          ..moveTo(w * 0.26, w * 0.5)
          ..lineTo(w * 0.36, w * 0.3)
          ..lineTo(w * 0.64, w * 0.3)
          ..lineTo(w * 0.74, w * 0.5)
          ..lineTo(w * 0.74, w * 0.68)
          ..lineTo(w * 0.26, w * 0.68)
          ..close();
        canvas.drawPath(tray, line);
        final dip = Path()
          ..moveTo(w * 0.26, w * 0.5)
          ..lineTo(w * 0.42, w * 0.5)
          ..quadraticBezierTo(w * 0.5, w * 0.6, w * 0.58, w * 0.5)
          ..lineTo(w * 0.74, w * 0.5);
        canvas.drawPath(dip, accent);
      case StateGlyph.coupon:
        final rr = RRect.fromLTRBR(w * 0.22, w * 0.34, w * 0.78, w * 0.66, Radius.circular(w * 0.05));
        canvas.drawRRect(rr, line);
        for (var y = w * 0.38; y < w * 0.64; y += w * 0.06) {
          canvas.drawLine(Offset(w * 0.6, y), Offset(w * 0.6, y + w * 0.025), line..strokeWidth = w * 0.03);
        }
        canvas.drawCircle(Offset(w * 0.4, w * 0.5), w * 0.07, accent);
      case StateGlyph.batch:
        for (var i = 0; i < 3; i++) {
          final y = w * (0.62 - i * 0.12);
          canvas.drawRRect(RRect.fromLTRBR(w * (0.28 + i * 0.03), y - w * 0.1, w * (0.72 - i * 0.03), y, Radius.circular(w * 0.03)), i == 2 ? accent : line);
        }
      case StateGlyph.search:
        canvas.drawCircle(centre.translate(-w * 0.04, -w * 0.04), w * 0.16, line);
        canvas.drawLine(centre.translate(w * 0.08, w * 0.08), centre.translate(w * 0.2, w * 0.2), accent);
    }
  }

  @override
  bool shouldRepaint(_StateGlyphPainter old) => old.glyph != glyph || old.c != c;
}

/// Inline error banner for failed actions inside a form.
class InlineError extends StatelessWidget {
  const InlineError(this.message, {super.key});
  final String message;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Semantics(
      liveRegion: true,
      child: Container(
        padding: const EdgeInsets.all(Space.md),
        decoration: BoxDecoration(
          color: c.isDark ? Palette.ink800 : Palette.boneRaised,
          borderRadius: Radii.mdAll,
          border: Border.all(color: c.error),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(Icons.error_outline_rounded, color: c.error, size: 20),
            const SizedBox(width: Space.sm),
            Expanded(child: Text(message, style: context.tt.bodyMedium?.copyWith(color: c.error))),
          ],
        ),
      ),
    );
  }
}
