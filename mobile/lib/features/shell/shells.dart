import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';

/// Bottom navigation for the household app.
class UserShell extends StatelessWidget {
  const UserShell({super.key, required this.shell});
  final StatefulNavigationShell shell;

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    return _Shell(
      shell: shell,
      destinations: [
        (Icons.home_outlined, Icons.home_rounded, l.navHome),
        (Icons.receipt_long_outlined, Icons.receipt_long_rounded, l.navPickups),
        (Icons.toll_outlined, Icons.toll_rounded, l.navRewards),
        (Icons.person_outline_rounded, Icons.person_rounded, l.navProfile),
      ],
    );
  }
}

/// Bottom navigation for collectors: taller bar, larger labels.
class CollectorShell extends StatelessWidget {
  const CollectorShell({super.key, required this.shell});
  final StatefulNavigationShell shell;

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    return _Shell(
      shell: shell,
      large: true,
      destinations: [
        (Icons.today_outlined, Icons.today_rounded, l.navToday),
        (Icons.inventory_2_outlined, Icons.inventory_2_rounded, l.navBatches),
        (Icons.account_balance_wallet_outlined, Icons.account_balance_wallet_rounded, l.navEarnings),
        (Icons.person_outline_rounded, Icons.person_rounded, l.navProfile),
      ],
    );
  }
}

class _Shell extends StatelessWidget {
  const _Shell({required this.shell, required this.destinations, this.large = false});
  final StatefulNavigationShell shell;
  final List<(IconData, IconData, String)> destinations;
  final bool large;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Scaffold(
      body: shell,
      bottomNavigationBar: DecoratedBox(
        decoration: BoxDecoration(border: Border(top: BorderSide(color: c.outline))),
        child: NavigationBar(
          height: large ? 76 : 68,
          selectedIndex: shell.currentIndex,
          labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
          onDestinationSelected: (i) => shell.goBranch(i, initialLocation: i == shell.currentIndex),
          destinations: [
            for (final d in destinations)
              NavigationDestination(
                icon: Icon(d.$1, size: large ? 28 : 24),
                selectedIcon: Icon(d.$2, size: large ? 28 : 24),
                label: d.$3,
              ),
          ],
        ),
      ),
    );
  }
}

/// Tab-level page with a large title row and optional actions (no back).
class TabPage extends StatelessWidget {
  const TabPage({super.key, required this.title, required this.children, this.actions, this.onRefresh, this.header});
  final String title;
  final List<Widget> children;
  final List<Widget>? actions;
  final Future<void> Function()? onRefresh;
  final Widget? header;

  @override
  Widget build(BuildContext context) {
    final g = context.gutter;
    Widget list = ListView(
      padding: EdgeInsets.fromLTRB(g, Space.lg, g, Space.xxxl),
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Expanded(child: header ?? Semantics(header: true, child: Text(title, style: context.tt.displaySmall))),
            ...?actions,
          ],
        ),
        const SizedBox(height: Space.xl),
        ...children,
      ],
    );
    if (onRefresh != null) {
      list = RefreshIndicator(onRefresh: onRefresh!, color: context.rc.copper, backgroundColor: context.rc.raised, child: list);
    }
    return Scaffold(body: SafeArea(bottom: false, child: list));
  }
}
