import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../app/app_config.dart';
import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/category_style.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../data/models/models.dart';
import '../../data/providers.dart';
import '../../data/queries.dart';
import '../../shared/widgets/widgets.dart';
import '../pickup/pickup_card.dart';
import '../shell/shells.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final user = ref.watch(sessionProvider.select((s) => s.user));
    final pickups = ref.watch(myPickupsProvider);
    final unread = ref.watch(unreadCountProvider);
    final hour = DateTime.now().hour;
    final name = user?.firstName ?? '';
    final greeting = hour < 12
        ? l.homeGreetingMorning(name)
        : hour < 17
            ? l.homeGreetingAfternoon(name)
            : l.homeGreetingEvening(name);

    Future<void> refresh() async {
      ref.read(dataRevisionProvider.notifier).bump();
      await ref.read(myPickupsProvider.future);
    }

    return TabPage(
      title: greeting,
      onRefresh: refresh,
      header: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(Fmt.of(context).date(DateTime.now()), style: context.tt.bodyMedium?.copyWith(color: context.rc.muted)),
          Semantics(header: true, child: Text(greeting, style: context.tt.displaySmall)),
        ],
      ),
      actions: [
        AppIconButton(
          key: const Key('home-notifications'),
          icon: Icons.notifications_none_rounded,
          tooltip: l.homeNotifications,
          badge: unread > 0,
          filled: true,
          onPressed: () => context.push('/notifications'),
        ),
      ],
      children: [
        AsyncView<List<Pickup>>(
          value: pickups,
          onRetry: () => ref.invalidate(myPickupsProvider),
          loading: const SkeletonCard(height: 220),
          compactError: true,
          data: (list) {
            final active = list.where((p) => p.status.isActive).toList()
              ..sort((a, b) => _priority(a.status).compareTo(_priority(b.status)));
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (active.isEmpty)
                  const _BookHero()
                else ...[
                  _ActivePickupHero(pickup: active.first),
                  for (final p in active.skip(1)) ...[
                    const SizedBox(height: Space.md),
                    PickupCard(pickup: p, onTap: () => context.push('/pickup/${p.id}')),
                  ],
                  const SizedBox(height: Space.md),
                  const _BookRow(),
                ],
              ],
            );
          },
        ),
        const SizedBox(height: Space.xxl),
        const _PointsCard(),
        const SizedBox(height: Space.xxl),
        const _ImpactCard(),
        const SizedBox(height: Space.xxl),
        const _RatesStrip(),
      ],
    );
  }

  /// Pickups that need the user come first.
  static int _priority(PickupStatus s) => switch (s) {
        PickupStatus.collected => 0,
        PickupStatus.disputed => 1,
        PickupStatus.accepted => 2,
        _ => 3,
      };
}

class _BookHero extends StatelessWidget {
  const _BookHero();

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    return InkCard(
      background: const MaterialTexture(category: null, color: Palette.copper300, opacity: 0.12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const ReloopMark(size: 40),
          const SizedBox(height: Space.lg),
          Text(l.homeNoActive, style: context.tt.headlineMedium?.copyWith(color: c.onInkCard)),
          const SizedBox(height: Space.xs),
          Text(l.homeNoActiveBody, style: context.tt.bodyMedium?.copyWith(color: c.onInkCardMuted)),
          const SizedBox(height: Space.xl),
          AppButton(
            key: const Key('home-book'),
            label: l.homeBookTitle,
            icon: Icons.add_rounded,
            onPressed: () => context.push('/book'),
          ),
        ],
      ),
    );
  }
}

class _BookRow extends StatelessWidget {
  const _BookRow();

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    return AppCard(
      key: const Key('home-book'),
      onTap: () => context.push('/book'),
      tone: CardTone.surface,
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(color: c.copper, shape: BoxShape.circle),
            child: Icon(Icons.add_rounded, color: c.onCopper),
          ),
          const SizedBox(width: Space.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(l.homeBookTitle, style: context.tt.titleSmall),
                Text(l.homeBookBody, style: context.tt.bodySmall),
              ],
            ),
          ),
          Icon(Directionality.of(context) == TextDirection.rtl ? Icons.chevron_left_rounded : Icons.chevron_right_rounded, color: c.muted),
        ],
      ),
    );
  }
}

class _ActivePickupHero extends ConsumerWidget {
  const _ActivePickupHero({required this.pickup});
  final Pickup pickup;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final c = context.rc;
    final f = Fmt.of(context);
    final p = pickup;
    final collector = p.collectorId == null ? null : ref.watch(collectorProvider(p.collectorId!)).valueOrNull;
    final needsYou = p.status == PickupStatus.collected;
    final firstCategory = p.categories.first;

    return InkCard(
      key: const Key('home-active'),
      onTap: () => context.push('/pickup/${p.id}'),
      background: MaterialTexture(category: firstCategory, color: Palette.copper300, opacity: 0.1),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  needsYou ? l.homeNeedsYou : l.homeActiveTitle,
                  style: context.tt.labelSmall?.copyWith(color: needsYou ? Palette.copper300 : c.onInkCardMuted),
                ),
              ),
              Text(p.code, style: AppType.code(13, color: c.onInkCardMuted)),
            ],
          ),
          const SizedBox(height: Space.lg),
          Row(
            children: [
              MiniLoop(status: p.status, size: 76, onInk: true),
              const SizedBox(width: Space.lg),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(l.status(p.status), style: context.tt.headlineMedium?.copyWith(color: c.onInkCard)),
                    const SizedBox(height: Space.xxs),
                    Text(
                      l.statusBody(p.status, collectorName: collector?.name.split(' ').first),
                      style: context.tt.bodyMedium?.copyWith(color: c.onInkCardMuted),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: Space.lg),
          Container(height: 1, color: Palette.ink700),
          const SizedBox(height: Space.md),
          Row(
            children: [
              Icon(Icons.schedule_rounded, size: 18, color: c.onInkCardMuted),
              const SizedBox(width: Space.xs + 2),
              Expanded(child: Text(f.slot(p.slot), style: context.tt.bodySmall?.copyWith(color: c.onInkCard))),
              if (needsYou)
                Text(f.pkr(p.totalAmount), style: AppType.number(22, color: c.onInkCard))
              else
                Text(f.kgValue(p.estimatedKg), style: AppType.number(18, color: c.onInkCardMuted)),
            ],
          ),
          if (needsYou || p.status == PickupStatus.disputed) ...[
            const SizedBox(height: Space.lg),
            AppButton(
              key: const Key('home-confirm'),
              label: needsYou ? l.homeConfirmCta : l.homeTrackCta,
              icon: needsYou ? Icons.scale_outlined : null,
              onPressed: () => context.push(needsYou ? '/pickup/${p.id}/confirm' : '/pickup/${p.id}'),
            ),
          ],
        ],
      ),
    );
  }
}

class _PointsCard extends ConsumerWidget {
  const _PointsCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final c = context.rc;
    final balance = ref.watch(pointsBalanceProvider);
    return AppCard(
      onTap: () => context.go('/rewards'),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(l.homePoints, style: context.tt.labelSmall?.copyWith(color: c.muted)),
                const SizedBox(height: Space.sm),
                AsyncView<int>(
                  value: balance,
                  onRetry: () => ref.invalidate(pointsBalanceProvider),
                  loading: const Skeleton(width: 120, height: 36),
                  compactError: true,
                  data: (b) => TokenBalance(points: b, size: 36),
                ),
              ],
            ),
          ),
          AppButton(
            label: l.homeRedeem,
            variant: AppButtonVariant.secondary,
            expand: false,
            onPressed: () => context.go('/rewards'),
          ),
        ],
      ),
    );
  }
}

class _ImpactCard extends ConsumerWidget {
  const _ImpactCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final c = context.rc;
    final f = Fmt.of(context);
    final impact = ref.watch(impactProvider);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SectionHeader(l.homeImpactTitle),
        const SizedBox(height: Space.sm),
        AsyncView<ImpactSummary>(
          value: impact,
          onRetry: () => ref.invalidate(impactProvider),
          loading: const SkeletonCard(height: 160),
          compactError: true,
          data: (i) => AppCard(
            tone: CardTone.surface,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                WeightDisplay(kg: i.totalKg, size: 44, showBar: false, label: l.homeImpactTitle),
                Text(l.homeImpactKg(AppConfig.appName), style: context.tt.bodyMedium?.copyWith(color: c.muted)),
                const SizedBox(height: Space.lg),
                if (i.totalKg > 0) _CategoryBar(byCategory: i.byCategory, total: i.totalKg),
                const SizedBox(height: Space.lg),
                Wrap(
                  spacing: Space.lg,
                  runSpacing: Space.sm,
                  children: [
                    _Metric(icon: Icons.eco_outlined, text: l.homeImpactCo2(Fmt.num1(i.co2Kg))),
                    _Metric(icon: Icons.payments_outlined, text: l.homeImpactCash(f.pkr(i.cashEarned))),
                    _Metric(icon: Icons.all_inclusive_rounded, text: l.nPickups(i.pickups)),
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _Metric extends StatelessWidget {
  const _Metric({required this.icon, required this.text});
  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 18, color: context.rc.text),
        const SizedBox(width: Space.xs + 2),
        Flexible(child: Text(text, style: context.tt.bodyMedium)),
      ],
    );
  }
}

/// Stacked bar of kg by material with a legend.
class _CategoryBar extends StatelessWidget {
  const _CategoryBar({required this.byCategory, required this.total});
  final Map<WasteCategory, double> byCategory;
  final double total;

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final f = Fmt.of(context);
    final entries = WasteCategory.values.where((c) => (byCategory[c] ?? 0) > 0).toList();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ClipRRect(
          borderRadius: Radii.pillAll,
          child: SizedBox(
            height: 12,
            child: Row(
              children: [
                for (final c in entries)
                  Expanded(
                    flex: ((byCategory[c]! / total) * 1000).round().clamp(1, 1000),
                    child: Container(color: context.categoryStyle(c).accent),
                  ),
              ],
            ),
          ),
        ),
        const SizedBox(height: Space.md),
        Wrap(
          spacing: Space.lg,
          runSpacing: Space.xs,
          children: [
            for (final c in entries)
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(width: 10, height: 10, decoration: BoxDecoration(color: context.categoryStyle(c).accent, shape: BoxShape.circle)),
                  const SizedBox(width: Space.xs + 2),
                  Text('${l.category(c)} ${f.kgValue(byCategory[c]!)}', style: context.tt.bodySmall?.copyWith(color: context.rc.text)),
                ],
              ),
          ],
        ),
      ],
    );
  }
}

class _RatesStrip extends ConsumerWidget {
  const _RatesStrip();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final f = Fmt.of(context);
    final rates = ref.watch(ratesProvider);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SectionHeader(l.homeRates),
        Text(l.homeRatesBody(AppConfig.pilotCity), style: context.tt.bodySmall),
        const SizedBox(height: Space.md),
        AsyncView<Map<WasteCategory, double>>(
          value: rates,
          onRetry: () => ref.invalidate(ratesProvider),
          loading: const Skeleton(height: 96, radius: Radii.lg),
          compactError: true,
          data: (r) => SizedBox(
            height: 112,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: WasteCategory.values.length,
              separatorBuilder: (_, _) => const SizedBox(width: Space.sm),
              itemBuilder: (context, i) {
                final cat = WasteCategory.values[i];
                final s = context.categoryStyle(cat);
                return Container(
                  width: 128,
                  padding: const EdgeInsets.all(Space.md),
                  decoration: BoxDecoration(color: s.tint, borderRadius: Radii.lgAll),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      CategoryGlyph(cat, size: 26, color: s.accent),
                      const Spacer(),
                      Text(l.category(cat), style: context.tt.labelMedium?.copyWith(color: context.rc.text), maxLines: 1, overflow: TextOverflow.ellipsis),
                      Text(f.rate(r[cat] ?? 0), style: AppType.number(17, color: context.rc.text)),
                    ],
                  ),
                );
              },
            ),
          ),
        ),
      ],
    );
  }
}
