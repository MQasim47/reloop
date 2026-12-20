import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../data/models/models.dart';
import '../../data/rules.dart';
import '../../shared/widgets/widgets.dart';

/// Large request card for the collector feed: materials, distance, slot, and
/// two 60 dp actions.
class RequestCard extends StatelessWidget {
  const RequestCard({
    super.key,
    required this.pickup,
    required this.distanceKm,
    required this.onOpen,
    required this.onAccept,
    required this.onDecline,
    this.busy = false,
  });

  final Pickup pickup;
  final double distanceKm;
  final VoidCallback onOpen;
  final VoidCallback onAccept;
  final VoidCallback onDecline;
  final bool busy;

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final f = Fmt.of(context);
    final p = pickup;
    return AppCard(
      onTap: onOpen,
      padding: const EdgeInsets.all(Space.lg),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Wrap(spacing: Space.xs, children: [for (final cat in p.categories) CategoryBadge(cat, size: 44)]),
              const SizedBox(width: Space.md),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(p.categories.map(l.category).join(' · '), style: context.tt.titleMedium, maxLines: 2),
                    Text('${l.cEstimated} ${f.kgValue(p.estimatedKg)}', style: context.tt.bodyMedium),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: Space.md),
          IconLine(icon: Icons.place_outlined, text: '${p.address.area} · ${l.cKmAway(Fmt.num1(distanceKm))}'),
          IconLine(icon: Icons.schedule_rounded, text: f.slot(p.slot)),
          const SizedBox(height: Space.lg),
          Row(
            children: [
              Expanded(
                child: AppButton(
                  key: Key('decline-${p.id}'),
                  label: l.cDecline,
                  icon: Icons.close_rounded,
                  variant: AppButtonVariant.secondary,
                  size: AppButtonSize.lg,
                  onPressed: busy ? null : onDecline,
                ),
              ),
              const SizedBox(width: Space.sm),
              Expanded(
                child: AppButton(
                  key: Key('accept-${p.id}'),
                  label: l.cAccept,
                  icon: Icons.check_rounded,
                  size: AppButtonSize.lg,
                  loading: busy,
                  onPressed: onAccept,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// Icon + text line, the collector UI's basic unit.
class IconLine extends StatelessWidget {
  const IconLine({super.key, required this.icon, required this.text, this.style});
  final IconData icon;
  final String text;
  final TextStyle? style;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: Space.xs),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 22, color: context.rc.text),
          const SizedBox(width: Space.sm),
          Expanded(child: Text(text, style: style ?? context.tt.bodyLarge)),
        ],
      ),
    );
  }
}

/// Big square action with an icon above its label (call, directions).
class BigAction extends StatelessWidget {
  const BigAction({super.key, required this.icon, required this.label, required this.onTap, this.primary = false});
  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final bool primary;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final bg = primary ? c.copper : c.surface;
    final fg = primary ? c.onCopper : c.text;
    return Semantics(
      button: true,
      label: label,
      excludeSemantics: true,
      child: Material(
        color: bg,
        shape: const RoundedRectangleBorder(borderRadius: Radii.lgAll),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Container(
            constraints: const BoxConstraints(minHeight: 88),
            padding: const EdgeInsets.all(Space.md),
            alignment: Alignment.center,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(icon, size: 30, color: fg),
                const SizedBox(height: Space.xs),
                Text(label, style: context.tt.titleSmall?.copyWith(color: fg), textAlign: TextAlign.center),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

Future<void> callNumber(String phone) => launchUrl(Uri(scheme: 'tel', path: phone));

Future<bool> openDirections(GeoPoint to) async {
  final geo = Uri.parse('geo:${to.lat},${to.lng}?q=${to.lat},${to.lng}');
  try {
    if (await launchUrl(geo)) return true;
  } catch (_) {}
  final web = Uri.parse('https://www.google.com/maps/dir/?api=1&destination=${to.lat},${to.lng}');
  try {
    return await launchUrl(web, mode: LaunchMode.externalApplication);
  } catch (_) {
    return false;
  }
}

/// Estimated cash the collector will pay at today's household rates.
double estimatedPayout(Pickup p) =>
    p.items.fold(0, (s, i) => s + i.estimatedKg * (Rules.householdRates[i.category] ?? 0));

/// Household name with a shop tag when relevant.
class HouseholdLine extends StatelessWidget {
  const HouseholdLine({super.key, required this.pickup, required this.isBusiness});
  final Pickup pickup;
  final bool isBusiness;

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    return Row(
      children: [
        Icon(isBusiness ? Icons.storefront_outlined : Icons.home_outlined, size: 22, color: context.rc.text),
        const SizedBox(width: Space.sm),
        Flexible(child: Text(pickup.userName, style: context.tt.titleMedium)),
        const SizedBox(width: Space.sm),
        Tag(label: isBusiness ? l.cBusiness : l.cHousehold),
      ],
    );
  }
}

/// "Rs 563" in Fraunces with a caption, used in collector summaries.
class MoneyFigure extends StatelessWidget {
  const MoneyFigure({super.key, required this.label, required this.amount, this.size = 32, this.color, this.labelColor});
  final String label;
  final double amount;
  final double size;
  final Color? color;
  final Color? labelColor;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: context.tt.bodySmall?.copyWith(color: labelColor ?? c.muted)),
        Text(Fmt.of(context).pkr(amount), style: AppType.number(size, color: color ?? c.text)),
      ],
    );
  }
}
