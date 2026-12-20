import 'package:flutter/material.dart';

import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';
import 'buttons.dart';

/// Standard screen (docs/DESIGN.md §9): Bone background, a large Fraunces
/// title, content, and an optional sticky bottom action bar.
class ScreenScaffold extends StatelessWidget {
  const ScreenScaffold({
    super.key,
    this.title,
    this.subtitle,
    required this.body,
    this.bottom,
    this.actions,
    this.showBack = true,
    this.onBack,
    this.scrollable = true,
    this.padBody = true,
    this.onRefresh,
    this.topBar,
  });

  final String? title;
  final String? subtitle;
  final Widget body;
  final Widget? bottom;
  final List<Widget>? actions;
  final bool showBack;
  final VoidCallback? onBack;
  final bool scrollable;
  final bool padBody;
  final Future<void> Function()? onRefresh;

  /// Replaces the default app bar row (e.g. a progress bar in flows).
  final Widget? topBar;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final g = context.gutter;
    final canPop = Navigator.of(context).canPop();

    final header = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (title != null) ...[
          Text(title!, style: context.tt.displaySmall),
          if (subtitle != null) ...[
            const SizedBox(height: Space.sm),
            Text(subtitle!, style: context.tt.bodyLarge?.copyWith(color: c.muted)),
          ],
          const SizedBox(height: Space.xxl),
        ],
      ],
    );

    Widget content;
    if (scrollable) {
      content = ListView(
        padding: EdgeInsets.fromLTRB(padBody ? g : 0, Space.sm, padBody ? g : 0, Space.xxxl),
        children: [
          Padding(padding: EdgeInsets.symmetric(horizontal: padBody ? 0 : g), child: header),
          body,
        ],
      );
      if (onRefresh != null) {
        content = RefreshIndicator(onRefresh: onRefresh!, color: c.copper, backgroundColor: c.raised, child: content);
      }
    } else {
      content = Padding(
        padding: EdgeInsets.fromLTRB(padBody ? g : 0, Space.sm, padBody ? g : 0, 0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(padding: EdgeInsets.symmetric(horizontal: padBody ? 0 : g), child: header),
            Expanded(child: body),
          ],
        ),
      );
    }

    return Scaffold(
      backgroundColor: c.background,
      body: SafeArea(
        bottom: bottom == null,
        child: Column(
          children: [
            topBar ??
                Padding(
                  padding: EdgeInsets.symmetric(horizontal: g - Space.sm, vertical: Space.xs),
                  child: SizedBox(
                    height: 52,
                    child: Row(
                      children: [
                        if (showBack && (canPop || onBack != null))
                          AppIconButton(
                            icon: Icons.arrow_back_rounded,
                            tooltip: context.l10n.actionBack,
                            onPressed: onBack ?? () => Navigator.of(context).maybePop(),
                          ),
                        const Spacer(),
                        ...?actions,
                      ],
                    ),
                  ),
                ),
            Expanded(child: content),
          ],
        ),
      ),
      bottomNavigationBar: bottom == null ? null : BottomActionBar(child: bottom!),
    );
  }
}

/// Sticky BoneRaised bar with a hairline, used for a screen's primary action.
class BottomActionBar extends StatelessWidget {
  const BottomActionBar({super.key, required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Container(
      decoration: BoxDecoration(color: c.raised, border: Border(top: BorderSide(color: c.outline))),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: EdgeInsets.fromLTRB(context.gutter, Space.md, context.gutter, Space.md),
          child: child,
        ),
      ),
    );
  }
}

/// Overline section label with an optional trailing action.
class SectionHeader extends StatelessWidget {
  const SectionHeader(this.label, {super.key, this.action, this.onAction, this.padding = EdgeInsets.zero});
  final String label;
  final String? action;
  final VoidCallback? onAction;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Padding(
      padding: padding,
      child: Row(
        children: [
          Expanded(
            child: Semantics(
              header: true,
              child: Text(
                context.isUrdu ? label : label.toUpperCase(),
                style: context.tt.labelSmall?.copyWith(color: c.muted),
              ),
            ),
          ),
          if (action != null)
            TextButton(onPressed: onAction, child: Text(action!)),
        ],
      ),
    );
  }
}

/// Thin copper progress segments for flow screens.
class FlowProgress extends StatelessWidget {
  const FlowProgress({super.key, required this.step, required this.total});
  final int step;
  final int total;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Semantics(
      label: context.l10n.bookStepOf('${step + 1}', '$total'),
      child: Row(
        children: [
          for (var i = 0; i < total; i++) ...[
            Expanded(
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 220),
                height: 4,
                decoration: BoxDecoration(color: i <= step ? c.copper : c.trackFuture, borderRadius: Radii.pillAll),
              ),
            ),
            if (i < total - 1) const SizedBox(width: Space.xs),
          ],
        ],
      ),
    );
  }
}
