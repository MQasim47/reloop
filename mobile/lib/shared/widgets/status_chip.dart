import 'package:flutter/material.dart';

import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';
import '../../data/models/models.dart';

/// Status pill: icon + label, one colour pair per status (all pairs in §2.6).
class StatusChip extends StatelessWidget {
  const StatusChip(this.status, {super.key, this.dense = false});

  final PickupStatus status;
  final bool dense;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final dark = c.isDark;
    final (Color bg, Color fg, IconData icon, Color? border) = switch (status) {
      PickupStatus.requested => (c.surface, c.text, Icons.schedule_rounded, null),
      PickupStatus.accepted => (
          dark ? Palette.ink700 : Palette.copper100,
          dark ? Palette.copper300 : Palette.copper700,
          Icons.directions_walk_rounded,
          null
        ),
      PickupStatus.collected => (c.copper, c.onCopper, Icons.scale_outlined, null),
      PickupStatus.confirmed => (c.surface, c.text, Icons.payments_outlined, null),
      PickupStatus.inBatch => (c.surface, c.info, Icons.local_shipping_outlined, null),
      PickupStatus.delivered => (c.surface, c.successText, Icons.factory_outlined, null),
      PickupStatus.rewarded => (c.spark, c.onSpark, Icons.all_inclusive_rounded, null),
      PickupStatus.cancelled => (Colors.transparent, c.muted, Icons.block_rounded, c.outlineStrong),
      PickupStatus.disputed => (c.error, c.onError, Icons.report_gmailerrorred_rounded, null),
    };
    return Semantics(
      label: context.l10n.status(status),
      excludeSemantics: true,
      child: Container(
        padding: EdgeInsetsDirectional.fromSTEB(dense ? 8 : 10, dense ? 3 : 5, dense ? 10 : 12, dense ? 3 : 5),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: Radii.pillAll,
          border: border == null ? null : Border.all(color: border),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: dense ? 14 : 16, color: fg),
            const SizedBox(width: Space.xs + 1),
            Flexible(
              child: Text(
                context.l10n.status(status),
                style: context.tt.labelMedium?.copyWith(color: fg, fontWeight: FontWeight.w700, height: context.isUrdu ? 1.6 : 1.2),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Generic small tag, e.g. batch status or coupon type.
class Tag extends StatelessWidget {
  const Tag({super.key, required this.label, this.icon, this.background, this.foreground});
  final String label;
  final IconData? icon;
  final Color? background;
  final Color? foreground;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final fg = foreground ?? c.text;
    return Container(
      padding: const EdgeInsetsDirectional.fromSTEB(10, 4, 12, 4),
      decoration: BoxDecoration(color: background ?? c.surface, borderRadius: Radii.pillAll),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[Icon(icon, size: 15, color: fg), const SizedBox(width: Space.xs + 1)],
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: context.tt.labelMedium?.copyWith(color: fg, fontWeight: FontWeight.w700, height: context.isUrdu ? 1.6 : 1.2),
            ),
          ),
        ],
      ),
    );
  }
}
