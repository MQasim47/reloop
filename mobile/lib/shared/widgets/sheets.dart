import 'package:flutter/material.dart';

import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';
import 'buttons.dart';

/// Bone bottom sheet with a grab handle and a Fraunces title.
Future<T?> showAppSheet<T>(
  BuildContext context, {
  required String title,
  String? subtitle,
  required WidgetBuilder builder,
  bool scrollable = true,
}) {
  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (ctx) {
      final c = ctx.rc;
      final bottom = MediaQuery.viewInsetsOf(ctx).bottom;
      final content = Padding(
        padding: EdgeInsets.fromLTRB(ctx.gutter, Space.sm, ctx.gutter, Space.xl + bottom),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                margin: const EdgeInsets.only(bottom: Space.lg),
                decoration: BoxDecoration(color: c.outlineStrong, borderRadius: Radii.pillAll),
              ),
            ),
            Text(title, style: ctx.tt.headlineMedium),
            if (subtitle != null) ...[
              const SizedBox(height: Space.sm),
              Text(subtitle, style: ctx.tt.bodyLarge?.copyWith(color: c.muted)),
            ],
            const SizedBox(height: Space.xl),
            builder(ctx),
          ],
        ),
      );
      return scrollable ? SingleChildScrollView(child: content) : content;
    },
  );
}

/// Confirmation sheet with a primary and secondary action. Returns true if
/// the primary action was chosen.
Future<bool> confirmSheet(
  BuildContext context, {
  required String title,
  String? body,
  required String confirmLabel,
  required String cancelLabel,
  bool destructive = false,
  IconData? icon,
}) async {
  final result = await showAppSheet<bool>(
    context,
    title: title,
    subtitle: body,
    builder: (ctx) => Column(
      children: [
        AppButton(
          label: confirmLabel,
          icon: icon,
          variant: destructive ? AppButtonVariant.danger : AppButtonVariant.primary,
          onPressed: () => Navigator.of(ctx).pop(true),
        ),
        const SizedBox(height: Space.sm),
        AppButton(
          label: cancelLabel,
          variant: AppButtonVariant.ghost,
          onPressed: () => Navigator.of(ctx).pop(false),
        ),
      ],
    ),
  );
  return result ?? false;
}
