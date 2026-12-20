import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../data/models/models.dart';
import '../../data/providers.dart';
import '../../data/queries.dart';
import '../../data/repositories/repositories.dart';
import '../../shared/action.dart';
import '../../shared/widgets/widgets.dart';
import '../pickup/pickup_card.dart';
import '../shell/shells.dart';
import 'collector_widgets.dart';

/// Pickups whose last event happened today and that the collector finished
/// weighing (collected or later).
List<Pickup> collectedToday(List<Pickup> assigned) {
  final now = DateTime.now();
  final start = DateTime(now.year, now.month, now.day);
  return assigned.where((p) {
    if (p.status.loopIndex < PickupStatus.collected.loopIndex || p.status == PickupStatus.cancelled) return false;
    final t = p.timeOf(PickupStatus.collected);
    return t != null && !t.isBefore(start);
  }).toList();
}

class CollectorHomeScreen extends ConsumerWidget {
  const CollectorHomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final collector = ref.watch(sessionProvider.select((s) => s.collector));
    final unread = ref.watch(unreadCountProvider);
    final assigned = ref.watch(assignedPickupsProvider);
    if (collector == null) return const SizedBox.shrink();

    return TabPage(
      title: collector.name.split(' ').first,
      onRefresh: () async {
        ref.read(dataRevisionProvider.notifier).bump();
        await ref.read(assignedPickupsProvider.future);
      },
      header: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(Fmt.of(context).date(DateTime.now()), style: context.tt.bodyMedium?.copyWith(color: context.rc.muted)),
          Semantics(header: true, child: Text(collector.name, style: context.tt.displaySmall)),
        ],
      ),
      actions: [
        AppIconButton(
          icon: Icons.notifications_none_rounded,
          tooltip: l.homeNotifications,
          badge: unread > 0,
          filled: true,
          onPressed: () => context.push('/notifications'),
        ),
      ],
      children: [
        _OnlineCard(collector: collector),
        const SizedBox(height: Space.xxl),
        AsyncView<List<Pickup>>(
          value: assigned,
          onRetry: () => ref.invalidate(assignedPickupsProvider),
          loading: const SkeletonList(padding: EdgeInsets.zero, count: 2),
          compactError: true,
          data: (list) {
            final active = list.where((p) => p.status.isActive).toList();
            final today = collectedToday(list);
            final kg = today.fold<double>(0, (s, p) => s + p.actualKg);
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (active.isNotEmpty) ...[
                  SectionHeader(l.cMyPickups),
                  const SizedBox(height: Space.sm),
                  for (final p in active) ...[
                    PickupCard(
                      key: Key('assigned-${p.id}'),
                      pickup: p,
                      showUser: true,
                      onTap: () => context.push('/c/pickup/${p.id}'),
                    ),
                    const SizedBox(height: Space.sm),
                  ],
                  const SizedBox(height: Space.xl),
                ],
                AppCard(
                  key: const Key('collected-today'),
                  tone: CardTone.surface,
                  onTap: () => context.push('/c/collected'),
                  child: Row(
                    children: [
                      const Icon(Icons.scale_outlined, size: 30),
                      const SizedBox(width: Space.md),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(l.cToday, style: context.tt.titleMedium),
                            Text(today.isEmpty ? l.cTodayEmpty : l.nPickups(today.length), style: context.tt.bodyMedium),
                          ],
                        ),
                      ),
                      Text(Fmt.of(context).kgValue(kg), style: AppType.number(24, color: context.rc.text)),
                    ],
                  ),
                ),
              ],
            );
          },
        ),
        const SizedBox(height: Space.xxl),
        if (collector.isOnline) const _NearbyRequests(),
      ],
    );
  }
}

class _OnlineCard extends ConsumerStatefulWidget {
  const _OnlineCard({required this.collector});
  final Collector collector;

  @override
  ConsumerState<_OnlineCard> createState() => _OnlineCardState();
}

class _OnlineCardState extends ConsumerState<_OnlineCard> {
  bool _busy = false;

  Future<void> _toggle(bool v) async {
    setState(() => _busy = true);
    final updated = await runAction(context, () => ref.read(collectorRepositoryProvider).setOnline(widget.collector.id, v));
    if (updated != null) ref.read(sessionProvider.notifier).updateCollector(updated);
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    final online = widget.collector.isOnline;
    return InkCard(
      onTap: _busy ? null : () => _toggle(!online),
      child: Semantics(
        toggled: online,
        label: l.cOnlineToggle,
        child: Row(
          children: [
            AnimatedContainer(
              duration: const Duration(milliseconds: 220),
              width: 56,
              height: 56,
              decoration: BoxDecoration(color: online ? c.spark : Palette.ink700, shape: BoxShape.circle),
              child: Icon(online ? Icons.wifi_tethering_rounded : Icons.wifi_tethering_off_rounded, color: online ? c.onSpark : Palette.bone, size: 28),
            ),
            const SizedBox(width: Space.lg),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(online ? l.cOnline : l.cOffline, style: context.tt.headlineMedium?.copyWith(color: c.onInkCard)),
                  Text(online ? l.cOnlineBody : l.cOfflineBody, style: context.tt.bodyMedium?.copyWith(color: c.onInkCardMuted)),
                ],
              ),
            ),
            ExcludeSemantics(
              child: Transform.scale(
                scale: 1.25,
                child: Switch(key: const Key('online-switch'), value: online, onChanged: _busy ? null : _toggle),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _NearbyRequests extends ConsumerStatefulWidget {
  const _NearbyRequests();

  @override
  ConsumerState<_NearbyRequests> createState() => _NearbyRequestsState();
}

class _NearbyRequestsState extends ConsumerState<_NearbyRequests> {
  String? _busyId;

  Future<void> _accept(Pickup p) async {
    final cid = ref.read(sessionProvider).collector!.id;
    setState(() => _busyId = p.id);
    final ok = await runAction(
      context,
      () => ref.read(collectorRepositoryProvider).accept(cid, p.id),
      success: context.l10n.cAccepted(p.address.area),
    );
    if (!mounted) return;
    setState(() => _busyId = null);
    if (ok != null) unawaited(context.push('/c/pickup/${p.id}'));
  }

  Future<void> _decline(Pickup p) async {
    final cid = ref.read(sessionProvider).collector!.id;
    await runAction(context, () => ref.read(collectorRepositoryProvider).decline(cid, p.id));
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SectionHeader(l.cNearby),
        const SizedBox(height: Space.sm),
        AsyncView<List<NearbyRequest>>(
          value: ref.watch(nearbyRequestsProvider),
          onRetry: () => ref.invalidate(nearbyRequestsProvider),
          loading: const SkeletonList(padding: EdgeInsets.zero, count: 2, itemHeight: 180),
          data: (list) {
            if (list.isEmpty) {
              return EmptyState(title: l.cNearbyEmpty, body: l.cNearbyEmptyBody, glyph: StateGlyph.search, compact: true);
            }
            return Column(
              children: [
                for (final r in list) ...[
                  RequestCard(
                    key: Key('request-${r.pickup.id}'),
                    pickup: r.pickup,
                    distanceKm: r.distanceKm,
                    busy: _busyId == r.pickup.id,
                    onOpen: () => context.push('/c/request/${r.pickup.id}'),
                    onAccept: () => _accept(r.pickup),
                    onDecline: () => _decline(r.pickup),
                  ),
                  const SizedBox(height: Space.md),
                ],
              ],
            );
          },
        ),
      ],
    );
  }
}
