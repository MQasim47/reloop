import 'package:flutter/material.dart';

import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../data/models/models.dart';
import '../../shared/widgets/widgets.dart';

/// List row for a pickup: mini loop, code, status, materials, amount.
class PickupCard extends StatelessWidget {
  const PickupCard({super.key, required this.pickup, required this.onTap, this.showUser = false, this.trailingText});

  final Pickup pickup;
  final VoidCallback onTap;

  /// Collector lists show the household instead of the code.
  final bool showUser;
  final String? trailingText;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final l = context.l10n;
    final f = Fmt.of(context);
    final p = pickup;
    final weighed = p.isWeighed && p.status != PickupStatus.requested && p.status != PickupStatus.accepted;
    final amount = trailingText ?? (weighed ? f.pkr(p.totalAmount) : f.kgValue(p.estimatedKg));
    final materials = p.categories.map(l.category).join(' · ');

    return AppCard(
      onTap: onTap,
      semanticLabel: '${showUser ? p.userName : l.pickupTitle(p.code)}, ${l.status(p.status)}, $materials, $amount',
      padding: const EdgeInsets.all(Space.lg),
      child: ExcludeSemantics(
        child: Row(
          children: [
            MiniLoop(status: p.status, size: 44),
            const SizedBox(width: Space.md),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Flexible(
                        child: Text(
                          showUser ? p.userName : p.code,
                          style: context.tt.titleSmall,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      const SizedBox(width: Space.sm),
                      StatusChip(p.status, dense: true),
                    ],
                  ),
                  const SizedBox(height: Space.xs),
                  Text(materials, style: context.tt.bodyMedium, maxLines: 1, overflow: TextOverflow.ellipsis),
                  Text(
                    showUser ? '${p.address.area} · ${f.slot(p.slot)}' : f.date(p.createdAt),
                    style: context.tt.bodySmall,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
            const SizedBox(width: Space.sm),
            Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Text(amount, style: AppType.number(18, color: c.text)),
                if (p.pointsEarned != null) ...[
                  const SizedBox(height: Space.xs),
                  PointsPill(points: p.pointsEarned!, size: 14, color: c.muted),
                ],
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// Row of category badges for a pickup.
class CategoryBadges extends StatelessWidget {
  const CategoryBadges(this.categories, {super.key, this.size = 32});
  final List<WasteCategory> categories;
  final double size;

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: Space.xs,
      children: [for (final c in categories) CategoryBadge(c, size: size)],
    );
  }
}
