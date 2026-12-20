import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/tokens.dart';
import '../../data/models/models.dart';
import '../../data/providers.dart';
import '../../data/queries.dart';
import '../../l10n/gen/app_localizations.dart';
import '../../shared/widgets/widgets.dart';

class NotificationsScreen extends ConsumerWidget {
  const NotificationsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final list = ref.watch(notificationsProvider);
    final unread = ref.watch(unreadCountProvider);
    final uid = ref.watch(sessionProvider.select((s) => s.user?.id));
    return ScreenScaffold(
      title: l.notificationsTitle,
      actions: [
        if (unread > 0 && uid != null)
          TextButton(
            onPressed: () => ref.read(notificationRepositoryProvider).markAllRead(uid),
            child: Text(l.notificationsMarkAll),
          ),
      ],
      onRefresh: () async => ref.invalidate(notificationsProvider),
      body: AsyncView<List<AppNotification>>(
        value: list,
        onRetry: () => ref.invalidate(notificationsProvider),
        loading: const SkeletonList(padding: EdgeInsets.zero),
        data: (items) {
          if (items.isEmpty) {
            return EmptyState(glyph: StateGlyph.inbox, title: l.notificationsEmpty, body: l.notificationsEmptyBody);
          }
          return Column(
            children: [
              for (final n in items) ...[
                _NotificationRow(n: n),
                const SizedBox(height: Space.sm),
              ],
            ],
          );
        },
      ),
    );
  }
}

class _NotificationRow extends ConsumerWidget {
  const _NotificationRow({required this.n});
  final AppNotification n;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final c = context.rc;
    final f = Fmt.of(context);
    final collector = ref.watch(sessionProvider.select((s) => s.isCollector));
    final (title, body) = describe(l, f, n);
    final icon = switch (n.kind) {
      NotificationKind.pickupAccepted => Icons.directions_walk_rounded,
      NotificationKind.weightRecorded => Icons.scale_outlined,
      NotificationKind.pickupConfirmed => Icons.payments_outlined,
      NotificationKind.pickupDisputed => Icons.report_gmailerrorred_rounded,
      NotificationKind.pickupDelivered => Icons.factory_outlined,
      NotificationKind.pointsEarned => Icons.all_inclusive_rounded,
      NotificationKind.couponRedeemed => Icons.confirmation_number_outlined,
      NotificationKind.newRequest => Icons.add_location_alt_outlined,
      NotificationKind.batchReceived => Icons.inventory_2_outlined,
      NotificationKind.verification => Icons.badge_outlined,
    };
    final highlight = n.kind == NotificationKind.pointsEarned;

    String? target() {
      if (n.batchId != null) return '/c/batch/${n.batchId}';
      if (n.kind == NotificationKind.couponRedeemed) return '/rewards/coupons';
      if (n.pickupId != null) {
        if (!collector) return n.kind == NotificationKind.weightRecorded ? '/pickup/${n.pickupId}/confirm' : '/pickup/${n.pickupId}';
        return n.kind == NotificationKind.newRequest ? '/c/request/${n.pickupId}' : '/c/pickup/${n.pickupId}';
      }
      return null;
    }

    return AppCard(
      tone: n.read ? CardTone.raised : CardTone.surface,
      onTap: () {
        if (!n.read) ref.read(notificationRepositoryProvider).markRead(n.id);
        final t = target();
        if (t != null) context.push(t);
      },
      semanticLabel: '$title. $body. ${f.ago(n.at)}',
      child: ExcludeSemantics(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(color: highlight ? c.spark : (n.read ? c.surface : c.raised), shape: BoxShape.circle),
              child: Icon(icon, size: 22, color: highlight ? c.onSpark : c.text),
            ),
            const SizedBox(width: Space.md),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: context.tt.titleSmall),
                  const SizedBox(height: Space.xxs),
                  Text(body, style: context.tt.bodyMedium?.copyWith(color: c.muted)),
                  const SizedBox(height: Space.xs),
                  Text(f.ago(n.at), style: context.tt.bodySmall),
                ],
              ),
            ),
            if (!n.read)
              Container(
                width: 10,
                height: 10,
                margin: const EdgeInsets.only(top: 6),
                decoration: BoxDecoration(color: c.copper, shape: BoxShape.circle),
              ),
          ],
        ),
      ),
    );
  }

  static (String, String) describe(AppLocalizations l, Fmt f, AppNotification n) {
    final code = n.pickupCode ?? '';
    final amount = f.pkr(n.amount ?? 0);
    return switch (n.kind) {
      NotificationKind.pickupAccepted => (l.notifAccepted(code), l.notifAcceptedBody),
      NotificationKind.weightRecorded => (l.notifWeight(code), l.notifWeightBody(amount)),
      NotificationKind.pickupConfirmed => (l.notifConfirmed(code), l.notifConfirmedBody(amount)),
      NotificationKind.pickupDisputed => (l.notifDisputed(code), l.notifDisputedBody),
      NotificationKind.pickupDelivered => (l.notifDelivered(code), l.notifDeliveredBody),
      NotificationKind.pointsEarned => (l.notifPoints(Fmt.int0(n.points ?? 0)), l.notifPointsBody(code)),
      NotificationKind.couponRedeemed => (l.notifCoupon, l.notifCouponBody),
      NotificationKind.newRequest => (l.notifNewRequest, l.notifNewRequestBody(code)),
      NotificationKind.batchReceived => (l.notifBatch, l.notifBatchBody),
      NotificationKind.verification => (l.notifVerification, l.notifVerificationBody),
    };
  }
}
