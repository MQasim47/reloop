import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app/app_config.dart';
import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/motion.dart';
import '../../core/theme/category_style.dart';
import '../../core/theme/tokens.dart';
import '../../data/models/models.dart';
import '../../shared/widgets/widgets.dart';

/// Three screens, each illustrated by a real product component: the material
/// set, the scale settle and the closing loop.
class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  final _pages = PageController();
  int _index = 0;

  void _finish() => ref.read(sessionProvider.notifier).finishOnboarding();

  void _next() {
    if (_index == 2) return _finish();
    final motion = Motion.of(context);
    if (motion.reduced) {
      _pages.jumpToPage(_index + 1);
    } else {
      _pages.nextPage(duration: motion.base, curve: Motion.baseCurve);
    }
  }

  @override
  void dispose() {
    _pages.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    final pages = [
      _Page(title: l.onboard1Title, body: l.onboard1Body, art: const _MaterialsArt()),
      _Page(title: l.onboard2Title, body: l.onboard2Body, art: const _ScaleArt()),
      _Page(title: l.onboard3Title, body: l.onboard3Body(AppConfig.pilotCity), art: const _LoopArt()),
    ];
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: EdgeInsets.symmetric(horizontal: context.gutter - Space.sm, vertical: Space.xs),
              child: Row(
                children: [
                  const SizedBox(width: Space.sm),
                  Wordmark(size: 24, color: c.text),
                  const Spacer(),
                  if (_index < 2) TextButton(onPressed: _finish, child: Text(l.actionSkip)),
                ],
              ),
            ),
            Expanded(
              child: PageView(
                controller: _pages,
                onPageChanged: (i) => setState(() => _index = i),
                children: pages,
              ),
            ),
            Padding(
              padding: EdgeInsets.fromLTRB(context.gutter, Space.md, context.gutter, Space.xl),
              child: Row(
                children: [
                  _Dots(index: _index, count: 3),
                  const SizedBox(width: Space.lg),
                  Expanded(
                    child: AppButton(
                      key: const Key('onboard-next'),
                      label: _index == 2 ? l.onboardStart : l.onboardNext,
                      icon: _index == 2 ? null : Icons.arrow_forward_rounded,
                      onPressed: _next,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Page extends StatelessWidget {
  const _Page({required this.title, required this.body, required this.art});
  final String title;
  final String body;
  final Widget art;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return LayoutBuilder(
      builder: (context, box) => SingleChildScrollView(
        padding: EdgeInsets.symmetric(horizontal: context.gutter),
        child: ConstrainedBox(
          constraints: BoxConstraints(minHeight: box.maxHeight),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              SizedBox(height: (box.maxHeight * 0.45).clamp(200, 340), child: Center(child: art)),
              const SizedBox(height: Space.xxl),
              Text(title, style: context.tt.displaySmall),
              const SizedBox(height: Space.md),
              Text(body, style: context.tt.bodyLarge?.copyWith(color: c.muted)),
              const SizedBox(height: Space.lg),
            ],
          ),
        ),
      ),
    );
  }
}

class _Dots extends StatelessWidget {
  const _Dots({required this.index, required this.count});
  final int index;
  final int count;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return ExcludeSemantics(
      child: Row(
        children: [
          for (var i = 0; i < count; i++)
            AnimatedContainer(
              duration: Motion.of(context).base,
              margin: const EdgeInsetsDirectional.only(end: 6),
              width: i == index ? 22 : 8,
              height: 8,
              decoration: BoxDecoration(color: i == index ? c.copper : c.trackFuture, borderRadius: Radii.pillAll),
            ),
        ],
      ),
    );
  }
}

class _MaterialsArt extends StatelessWidget {
  const _MaterialsArt();

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 260,
      height: 260,
      child: Stack(
        alignment: Alignment.center,
        children: [
          const ReloopMark(size: 96),
          for (final (i, cat) in WasteCategory.values.indexed)
            Align(
              alignment: Alignment(
                0.9 * math.cos((i * 72 - 90) * math.pi / 180),
                0.9 * math.sin((i * 72 - 90) * math.pi / 180),
              ),
              child: CategoryBadge(cat, size: 64),
            ),
        ],
      ),
    );
  }
}

class _ScaleArt extends StatelessWidget {
  const _ScaleArt();

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final s = context.categoryStyle(WasteCategory.paper);
    return Container(
      width: 280,
      padding: const EdgeInsets.all(Space.xl),
      decoration: BoxDecoration(color: s.tint, borderRadius: Radii.xlAll),
      child: Stack(
        children: [
          Positioned.fill(child: MaterialTexture(category: WasteCategory.paper, color: s.accent, opacity: 0.12)),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                children: [
                  CategoryGlyph(WasteCategory.paper, size: 28, color: s.accent),
                  const SizedBox(width: Space.sm),
                  Expanded(child: Text(context.l10n.catPaper, style: context.tt.titleMedium?.copyWith(color: c.text))),
                ],
              ),
              const SizedBox(height: Space.lg),
              WeightDisplay(kg: 12.5, estimatedKg: 10, size: 56, label: context.l10n.catPaper),
            ],
          ),
        ],
      ),
    );
  }
}

class _LoopArt extends StatelessWidget {
  const _LoopArt();

  @override
  Widget build(BuildContext context) {
    return const LoopTracker(status: PickupStatus.rewarded, points: 164, size: 240);
  }
}
