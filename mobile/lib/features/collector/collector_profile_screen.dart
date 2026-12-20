import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';
import '../../shared/widgets/widgets.dart';
import '../profile/profile_screen.dart';
import '../shell/shells.dart';

class CollectorProfileScreen extends ConsumerWidget {
  const CollectorProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final c = context.rc;
    final session = ref.watch(sessionProvider);
    final user = session.user;
    final col = session.collector;
    if (user == null || col == null) return const SizedBox.shrink();
    return TabPage(
      title: l.profileTitle,
      children: [
        ProfileHeader(user: user),
        const SizedBox(height: Space.lg),
        Row(
          children: [
            Icon(Icons.verified_rounded, color: c.successText),
            const SizedBox(width: Space.xs),
            Text(l.collectorVerified, style: context.tt.titleSmall?.copyWith(color: c.successText)),
          ],
        ),
        const SizedBox(height: Space.xl),
        AppCard(
          child: Column(
            children: [
              InfoRow(icon: Icons.local_shipping_outlined, label: l.cProfileVehicle, value: l.vehicle(col.vehicle)),
              InfoRow(icon: Icons.place_outlined, label: l.cProfileArea, value: col.area),
              InfoRow(icon: Icons.star_outline_rounded, label: l.cProfileRating, value: col.rating.toStringAsFixed(1)),
              InfoRow(icon: Icons.all_inclusive_rounded, label: l.cProfilePickups, value: '${col.completedPickups}'),
              InfoRow(icon: Icons.badge_outlined, label: l.collectorVerified, value: l.cProfileCnic(col.cnicLast4)),
            ],
          ),
        ),
        const SizedBox(height: Space.xxl),
        const SettingsSection(large: true),
      ],
    );
  }
}
