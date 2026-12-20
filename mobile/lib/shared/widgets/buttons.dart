import 'package:flutter/material.dart';

import '../../core/context_ext.dart';
import '../../core/motion.dart';
import '../../core/theme/tokens.dart';

enum AppButtonVariant { primary, secondary, ghost, danger, spark }

enum AppButtonSize {
  /// 52 dp, household UI.
  md,

  /// 60 dp, collector UI and hero actions.
  lg,
}

/// The one button. Pill shaped, with a press-scale and a width-preserving
/// loading state (docs/DESIGN.md §7).
class AppButton extends StatefulWidget {
  const AppButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.icon,
    this.variant = AppButtonVariant.primary,
    this.size = AppButtonSize.md,
    this.loading = false,
    this.expand = true,
  });

  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;
  final AppButtonVariant variant;
  final AppButtonSize size;
  final bool loading;
  final bool expand;

  @override
  State<AppButton> createState() => _AppButtonState();
}

class _AppButtonState extends State<AppButton> {
  bool _pressed = false;

  bool get _enabled => widget.onPressed != null && !widget.loading;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final motion = Motion.of(context);
    final height = widget.size == AppButtonSize.lg ? 60.0 : 52.0;

    final (Color bg, Color fg, BorderSide? border) = switch (widget.variant) {
      AppButtonVariant.primary => (c.copper, c.onCopper, null),
      AppButtonVariant.secondary => (Colors.transparent, c.text, BorderSide(color: c.text, width: 1.5)),
      AppButtonVariant.ghost => (Colors.transparent, c.copperText, null),
      AppButtonVariant.danger => (c.error, c.onError, null),
      AppButtonVariant.spark => (c.spark, c.onSpark, null),
    };

    final disabledBg = widget.variant == AppButtonVariant.ghost || widget.variant == AppButtonVariant.secondary
        ? Colors.transparent
        : c.surface;
    final effectiveBg = _enabled || widget.loading ? bg : disabledBg;
    final effectiveFg = _enabled || widget.loading ? fg : c.muted;

    final labelStyle = context.tt.labelLarge!.copyWith(
      color: effectiveFg,
      fontSize: widget.size == AppButtonSize.lg ? 17 : 15.5,
    );

    final content = Row(
      mainAxisSize: MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (widget.icon != null) ...[
          Icon(widget.icon, size: widget.size == AppButtonSize.lg ? 24 : 20, color: effectiveFg),
          const SizedBox(width: Space.sm),
        ],
        Flexible(
          child: Text(
            widget.label,
            style: labelStyle,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            textAlign: TextAlign.center,
          ),
        ),
      ],
    );

    return Semantics(
      button: true,
      enabled: _enabled,
      label: widget.loading ? '${widget.label}…' : null,
      child: AnimatedScale(
        scale: _pressed ? 0.97 : 1,
        duration: motion.fast,
        curve: Motion.fastCurve,
        child: ConstrainedBox(
          constraints: BoxConstraints(minHeight: height, minWidth: widget.expand ? double.infinity : 0),
          child: Material(
            color: effectiveBg,
            shape: StadiumBorder(side: border ?? BorderSide.none),
            clipBehavior: Clip.antiAlias,
            child: InkWell(
              onTap: _enabled ? widget.onPressed : null,
              onHighlightChanged: (v) => setState(() => _pressed = v && _enabled),
              child: Padding(
                padding: EdgeInsets.symmetric(
                  horizontal: widget.size == AppButtonSize.lg ? Space.xxl : Space.xl,
                  vertical: Space.sm,
                ),
                child: Center(
                  widthFactor: 1,
                  heightFactor: 1,
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      Opacity(opacity: widget.loading ? 0 : 1, child: content),
                      if (widget.loading)
                        SizedBox(
                          width: 22,
                          height: 22,
                          child: CircularProgressIndicator(strokeWidth: 2.4, color: effectiveFg),
                        ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Round icon button with a 48 dp target and an accessible label.
class AppIconButton extends StatelessWidget {
  const AppIconButton({
    super.key,
    required this.icon,
    required this.tooltip,
    required this.onPressed,
    this.badge = false,
    this.filled = false,
  });

  final IconData icon;
  final String tooltip;
  final VoidCallback? onPressed;
  final bool badge;
  final bool filled;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Tooltip(
      message: tooltip,
      child: Material(
        color: filled ? c.surface : Colors.transparent,
        shape: const CircleBorder(),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onPressed,
          child: SizedBox(
            width: 48,
            height: 48,
            child: Stack(
              alignment: Alignment.center,
              children: [
                Icon(icon, color: c.text, semanticLabel: tooltip),
                if (badge)
                  PositionedDirectional(
                    top: 12,
                    end: 12,
                    child: Container(
                      width: 9,
                      height: 9,
                      decoration: BoxDecoration(
                        color: c.copper,
                        shape: BoxShape.circle,
                        border: Border.all(color: filled ? c.surface : c.background, width: 1.5),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
