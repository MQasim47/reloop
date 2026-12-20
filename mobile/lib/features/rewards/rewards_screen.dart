import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../app/app_config.dart';
import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../data/models/models.dart';
import '../../data/providers.dart';
import '../../data/queries.dart';
import '../../data/rules.dart';
import '../../shared/action.dart';
import '../../shared/widgets/widgets.dart';
import '../shell/shells.dart';

class RewardsScreen extends ConsumerWidget {
  const RewardsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final c = context.rc;
    final balance = ref.watch(pointsBalanceProvider);
    final catalogue = ref.watch(couponCatalogueProvider);
    final history = ref.watch(rewardHistoryProvider);
    final mine = ref.watch(myCouponsProvider).valueOrNull ?? const [];
    final points = balance.valueOrNull ?? 0;

    return TabPage(
      title: l.rewardsTitle,
      onRefresh: () async {
        ref.read(dataRevisionProvider.notifier).bump();
        await ref.read(pointsBalanceProvider.future);
      },
      children: [
        InkCard(
          background: const MaterialTexture(category: null, color: Palette.copper300, opacity: 0.12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(l.rewardsBalance.toUpperCase(), style: context.tt.labelSmall?.copyWith(color: c.onInkCardMuted)),
              const SizedBox(height: Space.md),
              AsyncView<int>(
                value: balance,
                onRetry: () => ref.invalidate(pointsBalanceProvider),
                loading: const Skeleton(width: 160, height: 56),
                compactError: true,
                data: (b) => TokenBalance(points: b, size: 56, color: c.onInkCard),
              ),
              const SizedBox(height: Space.xl),
              AppButton(
                key: const Key('rewards-my-coupons'),
                label: mine.isEmpty ? l.rewardsMyCoupons : '${l.rewardsMyCoupons} · ${mine.length}',
                icon: Icons.confirmation_number_outlined,
                onPressed: () => context.push('/rewards/coupons'),
              ),
            ],
          ),
        ),
        const SizedBox(height: Space.xxl),
        const _HowYouEarn(),
        const SizedBox(height: Space.xxl),
        SectionHeader(l.rewardsCatalogue),
        const SizedBox(height: Space.sm),
        AsyncView<List<Coupon>>(
          value: catalogue,
          onRetry: () => ref.invalidate(couponCatalogueProvider),
          loading: const SkeletonList(padding: EdgeInsets.zero, count: 3),
          data: (list) => Column(
            children: [
              for (final cp in list) ...[
                CouponCard(coupon: cp, balance: points),
                const SizedBox(height: Space.sm),
              ],
            ],
          ),
        ),
        const SizedBox(height: Space.xl),
        SectionHeader(l.rewardsHistory, action: l.actionSeeAll, onAction: () => context.push('/rewards/history')),
        AsyncView<List<RewardTransaction>>(
          value: history,
          onRetry: () => ref.invalidate(rewardHistoryProvider),
          loading: const SkeletonList(padding: EdgeInsets.zero, count: 2),
          compactError: true,
          data: (list) => list.isEmpty
              ? EmptyState(title: l.rewardsNoHistory, body: l.rewardsNoHistoryBody, compact: true)
              : Column(children: [for (final t in list.take(4)) LedgerRow(tx: t)]),
        ),
      ],
    );
  }
}

class _HowYouEarn extends StatelessWidget {
  const _HowYouEarn();

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    return AppCard(
      tone: CardTone.surface,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(l.rewardsHowTitle, style: context.tt.titleMedium),
          const SizedBox(height: Space.xs),
          Text(l.rewardsHowBody, style: context.tt.bodyMedium?.copyWith(color: context.rc.muted)),
          const SizedBox(height: Space.lg),
          for (final c in WasteCategory.values)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: Space.xs),
              child: Row(
                children: [
                  CategoryBadge(c, size: 32),
                  const SizedBox(width: Space.md),
                  Expanded(child: Text(l.category(c), style: context.tt.bodyMedium)),
                  Text(l.rewardsPerKg('${Rules.pointsPerKg[c]}'), style: context.tt.titleSmall),
                ],
              ),
            ),
          const SizedBox(height: Space.sm),
          Row(
            children: [
              const SizedBox(width: 32, child: Center(child: CopperToken(size: 24))),
              const SizedBox(width: Space.md),
              Expanded(child: Text(l.rewardsLoopBonus('${Rules.loopBonus}'), style: context.tt.titleSmall)),
            ],
          ),
        ],
      ),
    );
  }
}

/// A coupon in the catalogue. Tapping opens the redeem sheet.
class CouponCard extends ConsumerWidget {
  const CouponCard({super.key, required this.coupon, required this.balance});
  final Coupon coupon;
  final int balance;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final c = context.rc;
    final title = context.isUrdu ? coupon.titleUr : coupon.title;
    final affordable = balance >= coupon.pointsCost;
    return AppCard(
      key: Key('coupon-${coupon.id}'),
      onTap: () => showRedeemSheet(context, ref, coupon, balance),
      semanticLabel: '$title, ${coupon.business}, ${Fmt.of(context).points(coupon.pointsCost)}',
      padding: EdgeInsets.zero,
      child: ExcludeSemantics(
        child: IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                width: 86,
                color: c.surface,
                padding: const EdgeInsets.all(Space.md),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const CopperToken(size: 28),
                    const SizedBox(height: Space.xs),
                    Text(Fmt.int0(coupon.pointsCost), style: AppType.number(20, color: c.text)),
                  ],
                ),
              ),
              _TicketEdge(color: c.surface),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(Space.md, Space.md, Space.lg, Space.md),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(title, style: context.tt.titleSmall),
                      const SizedBox(height: Space.xxs),
                      Text('${coupon.business} · ${coupon.area}', style: context.tt.bodySmall),
                      const SizedBox(height: Space.sm),
                      Wrap(
                        spacing: Space.sm,
                        runSpacing: Space.xs,
                        children: [
                          Tag(label: l.couponType(coupon.type)),
                          if (coupon.stock != null) Tag(label: l.rewardsLeft(coupon.stock!), foreground: c.warning),
                          if (!affordable)
                            Tag(label: l.rewardsNeedMore(Fmt.int0(coupon.pointsCost - balance)), foreground: c.muted, background: Colors.transparent),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _TicketEdge extends StatelessWidget {
  const _TicketEdge({required this.color});
  final Color color;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 8,
      child: CustomPaint(painter: _EdgePainter(color, context.rc.raised)),
    );
  }
}

class _EdgePainter extends CustomPainter {
  _EdgePainter(this.stub, this.paper);
  final Color stub;
  final Color paper;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawRect(Offset.zero & size, Paint()..color = paper);
    final p = Paint()..color = stub;
    for (var y = 4.0; y < size.height; y += 12) {
      canvas.drawCircle(Offset(0, y), 4, p);
    }
  }

  @override
  bool shouldRepaint(_EdgePainter old) => old.stub != stub || old.paper != paper;
}

Future<void> showRedeemSheet(BuildContext context, WidgetRef ref, Coupon coupon, int balance) {
  final title = context.isUrdu ? coupon.titleUr : coupon.title;
  return showAppSheet<void>(
    context,
    title: title,
    subtitle: '${coupon.business} · ${coupon.area}',
    builder: (ctx) => _RedeemBody(coupon: coupon, balance: balance, terms: ctx.isUrdu ? coupon.termsUr : coupon.terms),
  );
}

class _RedeemBody extends ConsumerStatefulWidget {
  const _RedeemBody({required this.coupon, required this.balance, required this.terms});
  final Coupon coupon;
  final int balance;
  final String terms;

  @override
  ConsumerState<_RedeemBody> createState() => _RedeemBodyState();
}

class _RedeemBodyState extends ConsumerState<_RedeemBody> {
  bool _busy = false;
  UserCoupon? _redeemed;

  Future<void> _redeem() async {
    final uid = ref.read(sessionProvider).user!.id;
    setState(() => _busy = true);
    final uc = await runAction(context, () => ref.read(rewardRepositoryProvider).redeem(uid, widget.coupon.id));
    if (!mounted) return;
    setState(() {
      _busy = false;
      _redeemed = uc;
    });
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    final f = Fmt.of(context);
    final cp = widget.coupon;
    final affordable = widget.balance >= cp.pointsCost;

    if (_redeemed != null) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(
                width: 28,
                height: 28,
                decoration: BoxDecoration(color: c.spark, shape: BoxShape.circle),
                child: Icon(Icons.check_rounded, size: 18, color: c.onSpark),
              ),
              const SizedBox(width: Space.sm),
              Text(l.rewardsRedeemed, style: context.tt.titleMedium),
            ],
          ),
          const SizedBox(height: Space.lg),
          Center(child: CodePlate(key: const Key('redeemed-code'), code: _redeemed!.code, size: 32)),
          const SizedBox(height: Space.md),
          Text(l.rewardsShowCode(cp.business), style: context.tt.bodyMedium, textAlign: TextAlign.center),
          Text(l.rewardsValidUntil(f.longDate(_redeemed!.expiresAt)), style: context.tt.bodySmall, textAlign: TextAlign.center),
          const SizedBox(height: Space.xl),
          AppButton(label: l.actionDone, onPressed: () => Navigator.of(context).pop()),
        ],
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ReceiptCard(
          title: l.rewardsTerms,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(widget.terms, style: context.tt.bodyMedium),
              const DashedDivider(),
              ReceiptRow(label: l.rewardsBalance, value: f.points(widget.balance)),
              ReceiptRow(label: l.couponType(cp.type), value: '− ${f.points(cp.pointsCost)}'),
            ],
          ),
        ),
        const SizedBox(height: Space.md),
        Text(l.rewardsRedeemBody(Fmt.int0(cp.pointsCost), '${cp.validDays}'), style: context.tt.bodySmall),
        const SizedBox(height: Space.xl),
        AppButton(
          key: const Key('redeem-confirm'),
          label: affordable ? l.rewardsRedeem(Fmt.int0(cp.pointsCost)) : l.rewardsNeedMore(Fmt.int0(cp.pointsCost - widget.balance)),
          loading: _busy,
          onPressed: affordable && (cp.stock ?? 1) > 0 ? _redeem : null,
        ),
      ],
    );
  }
}

/// One points ledger entry.
class LedgerRow extends StatelessWidget {
  const LedgerRow({super.key, required this.tx});
  final RewardTransaction tx;

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    final f = Fmt.of(context);
    final title = switch (tx.kind) {
      RewardKind.earned => l.ledgerEarned(tx.pickupCode ?? ''),
      RewardKind.bonus => l.ledgerBonus,
      RewardKind.redeemed => tx.couponTitle ?? l.notifCoupon,
    };
    final positive = tx.points > 0;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: Space.sm),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(color: c.surface, shape: BoxShape.circle),
            child: Icon(
              switch (tx.kind) {
                RewardKind.earned => Icons.all_inclusive_rounded,
                RewardKind.bonus => Icons.waving_hand_outlined,
                RewardKind.redeemed => Icons.confirmation_number_outlined,
              },
              size: 20,
              color: c.text,
            ),
          ),
          const SizedBox(width: Space.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: context.tt.bodyLarge, maxLines: 1, overflow: TextOverflow.ellipsis),
                Text(f.longDate(tx.at), style: context.tt.bodySmall),
              ],
            ),
          ),
          Text(
            '${positive ? '+' : '−'}${Fmt.int0(tx.points.abs())}',
            style: AppType.number(19, color: positive ? c.successText : c.text),
          ),
        ],
      ),
    );
  }
}

class PointsHistoryScreen extends ConsumerWidget {
  const PointsHistoryScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    return ScreenScaffold(
      title: l.rewardsHistory,
      body: AsyncView<List<RewardTransaction>>(
        value: ref.watch(rewardHistoryProvider),
        onRetry: () => ref.invalidate(rewardHistoryProvider),
        loading: const SkeletonList(padding: EdgeInsets.zero),
        data: (list) => list.isEmpty
            ? EmptyState(title: l.rewardsNoHistory, body: l.rewardsNoHistoryBody)
            : Column(children: [for (final t in list) LedgerRow(tx: t)]),
      ),
    );
  }
}

class MyCouponsScreen extends ConsumerWidget {
  const MyCouponsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final c = context.rc;
    final f = Fmt.of(context);
    return ScreenScaffold(
      title: l.rewardsMyCoupons,
      body: AsyncView<List<UserCoupon>>(
        value: ref.watch(myCouponsProvider),
        onRetry: () => ref.invalidate(myCouponsProvider),
        loading: const SkeletonList(padding: EdgeInsets.zero, count: 2, itemHeight: 160),
        data: (list) {
          if (list.isEmpty) {
            return EmptyState(
              glyph: StateGlyph.coupon,
              title: l.rewardsNoCoupons,
              body: l.rewardsNoCouponsBody(AppConfig.pilotCity),
            );
          }
          final now = DateTime.now();
          return Column(
            children: [
              for (final uc in list) ...[
                Opacity(
                  opacity: uc.isExpired(now) ? 0.6 : 1,
                  child: AppCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(context.isUrdu ? uc.coupon.titleUr : uc.coupon.title, style: context.tt.titleMedium),
                            ),
                            Tag(
                              label: uc.isExpired(now) ? l.rewardsExpired : l.rewardsActive,
                              foreground: uc.isExpired(now) ? c.muted : c.successText,
                            ),
                          ],
                        ),
                        Text('${uc.coupon.business} · ${uc.coupon.area}', style: context.tt.bodySmall),
                        const SizedBox(height: Space.lg),
                        Center(child: CodePlate(code: uc.code)),
                        const SizedBox(height: Space.md),
                        Center(
                          child: Text(
                            uc.isExpired(now) ? l.rewardsExpired : l.rewardsValidUntil(f.longDate(uc.expiresAt)),
                            style: context.tt.bodySmall,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: Space.md),
              ],
            ],
          );
        },
      ),
    );
  }
}
