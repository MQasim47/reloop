import 'package:flutter/material.dart';

import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';

enum ToastKind { info, success, error }

/// Ink pill toast with an icon. Success shows a Spark dot (docs/DESIGN.md §7).
abstract final class AppToast {
  static void show(BuildContext context, String message, {ToastKind kind = ToastKind.info}) {
    final messenger = ScaffoldMessenger.maybeOf(context);
    if (messenger == null) return;
    final c = context.rc;
    final bg = c.isDark ? Palette.bone : Palette.ink900;
    final fg = c.isDark ? Palette.ink900 : Palette.bone;
    final Widget lead = switch (kind) {
      ToastKind.success => Container(
          width: 22,
          height: 22,
          decoration: const BoxDecoration(color: Palette.spark, shape: BoxShape.circle),
          child: const Icon(Icons.check_rounded, size: 16, color: Palette.ink900),
        ),
      ToastKind.error => Icon(Icons.error_outline_rounded, color: c.isDark ? Palette.error : Palette.errorDark, size: 22),
      ToastKind.info => Icon(Icons.info_outline_rounded, color: fg, size: 22),
    };
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          backgroundColor: bg,
          elevation: 0,
          duration: const Duration(seconds: 3),
          margin: EdgeInsets.fromLTRB(context.gutter, 0, context.gutter, Space.lg),
          padding: const EdgeInsets.symmetric(horizontal: Space.lg, vertical: Space.md),
          content: Semantics(
            liveRegion: true,
            child: Row(
              children: [
                lead,
                const SizedBox(width: Space.md),
                Expanded(child: Text(message, style: context.tt.bodyMedium?.copyWith(color: fg))),
              ],
            ),
          ),
        ),
      );
  }
}
