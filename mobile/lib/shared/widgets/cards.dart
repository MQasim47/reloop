import 'package:flutter/material.dart';

import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';

/// Flat grouping surface. `tone: surface` uses Mist, `raised` uses BoneRaised
/// with a hairline.
enum CardTone { surface, raised }

class AppCard extends StatelessWidget {
  const AppCard({
    super.key,
    required this.child,
    this.onTap,
    this.padding = const EdgeInsets.all(Space.lg),
    this.tone = CardTone.raised,
    this.color,
    this.radius = Radii.lgAll,
    this.semanticLabel,
  });

  final Widget child;
  final VoidCallback? onTap;
  final EdgeInsetsGeometry padding;
  final CardTone tone;
  final Color? color;
  final BorderRadius radius;
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final bg = color ?? (tone == CardTone.surface ? c.surface : c.raised);
    final side = tone == CardTone.raised && color == null ? BorderSide(color: c.outline) : BorderSide.none;
    final card = Material(
      color: bg,
      shape: RoundedRectangleBorder(borderRadius: radius, side: side),
      clipBehavior: Clip.antiAlias,
      child: onTap == null ? Padding(padding: padding, child: child) : InkWell(onTap: onTap, child: Padding(padding: padding, child: child)),
    );
    if (semanticLabel == null) return card;
    return Semantics(label: semanticLabel, button: onTap != null, child: card);
  }
}

/// The hero card: Ink background, Bone text, copper accents (§6.6).
/// [background] lets callers paint a material texture behind the content.
class InkCard extends StatelessWidget {
  const InkCard({
    super.key,
    required this.child,
    this.onTap,
    this.padding = const EdgeInsets.all(Space.xl),
    this.background,
  });

  final Widget child;
  final VoidCallback? onTap;
  final EdgeInsetsGeometry padding;
  final Widget? background;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final content = Padding(padding: padding, child: child);
    return Material(
      color: c.inkCard,
      shape: RoundedRectangleBorder(
        borderRadius: Radii.xlAll,
        side: c.isDark ? BorderSide(color: c.inkCardBorder) : BorderSide.none,
      ),
      clipBehavior: Clip.antiAlias,
      child: DefaultTextStyle.merge(
        style: TextStyle(color: c.onInkCard),
        child: IconTheme.merge(
          data: IconThemeData(color: c.onInkCard),
          child: Stack(
            children: [
              if (background != null) Positioned.fill(child: background!),
              if (onTap == null) content else InkWell(onTap: onTap, child: content),
            ],
          ),
        ),
      ),
    );
  }
}

/// Small label/value pair used in detail screens.
class InfoRow extends StatelessWidget {
  const InfoRow({super.key, required this.icon, required this.label, required this.value, this.trailing});
  final IconData icon;
  final String label;
  final String value;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: Space.sm),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(color: c.surface, borderRadius: Radii.mdAll),
            child: Icon(icon, size: 20, color: c.text),
          ),
          const SizedBox(width: Space.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: context.tt.bodySmall),
                const SizedBox(height: Space.xxs),
                Text(value, style: context.tt.bodyLarge),
              ],
            ),
          ),
          ?trailing,
        ],
      ),
    );
  }
}
