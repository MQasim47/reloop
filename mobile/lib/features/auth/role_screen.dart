import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../app/app_config.dart';
import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/theme/category_style.dart';
import '../../core/theme/tokens.dart';
import '../../data/models/models.dart';
import '../../shared/widgets/widgets.dart';

class RoleScreen extends ConsumerWidget {
  const RoleScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    void choose(UserRole r) {
      ref.read(sessionProvider.notifier).chooseRole(r);
      context.push('/auth/details');
    }

    return ScreenScaffold(
      title: l.roleTitle(AppConfig.appName),
      showBack: false,
      body: Column(
        children: [
          _RoleCard(
            key: const Key('role-household'),
            title: l.roleHousehold,
            body: l.roleHouseholdBody,
            category: WasteCategory.paper,
            onTap: () => choose(UserRole.household),
          ),
          const SizedBox(height: Space.lg),
          _RoleCard(
            key: const Key('role-collector'),
            title: l.roleCollector,
            body: l.roleCollectorBody,
            category: WasteCategory.metal,
            collector: true,
            onTap: () => choose(UserRole.collector),
          ),
        ],
      ),
    );
  }
}

class _RoleCard extends StatelessWidget {
  const _RoleCard({
    super.key,
    required this.title,
    required this.body,
    required this.category,
    required this.onTap,
    this.collector = false,
  });

  final String title;
  final String body;
  final WasteCategory category;
  final VoidCallback onTap;
  final bool collector;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final s = context.categoryStyle(category);
    return Semantics(
      button: true,
      label: '$title. $body',
      excludeSemantics: true,
      child: Material(
        color: s.tint,
        shape: const RoundedRectangleBorder(borderRadius: Radii.xlAll),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Stack(
            children: [
              Positioned.fill(child: MaterialTexture(category: category, color: s.accent, opacity: 0.12)),
              Padding(
                padding: const EdgeInsets.all(Space.xl),
                child: Row(
                  children: [
                    Container(
                      width: 64,
                      height: 64,
                      decoration: BoxDecoration(color: c.isDark ? Palette.ink900 : Palette.ink900, shape: BoxShape.circle),
                      child: Icon(collector ? Icons.local_shipping_outlined : Icons.home_outlined, color: Palette.bone, size: 30),
                    ),
                    const SizedBox(width: Space.lg),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(title, style: context.tt.headlineMedium?.copyWith(color: c.text)),
                          const SizedBox(height: Space.xs),
                          Text(body, style: context.tt.bodyMedium?.copyWith(color: c.muted)),
                        ],
                      ),
                    ),
                    Icon(Directionality.of(context) == TextDirection.rtl ? Icons.arrow_back_rounded : Icons.arrow_forward_rounded, color: c.text),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
