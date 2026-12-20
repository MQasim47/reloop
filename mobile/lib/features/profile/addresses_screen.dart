import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';
import '../../data/providers.dart';
import '../../shared/action.dart';
import '../../shared/widgets/widgets.dart';
import 'address_form.dart';

class AddressesScreen extends ConsumerWidget {
  const AddressesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final c = context.rc;
    final user = ref.watch(sessionProvider.select((s) => s.user));
    final addresses = user?.addresses ?? const [];
    return ScreenScaffold(
      title: l.addressesTitle,
      body: addresses.isEmpty
          ? EmptyState(title: l.addressesEmpty, body: l.addressesEmptyBody, glyph: StateGlyph.search)
          : Column(
              children: [
                for (final a in addresses) ...[
                  AppCard(
                    padding: EdgeInsets.zero,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        MapPreview(location: a.location, height: 96, label: a.short),
                        Padding(
                          padding: const EdgeInsetsDirectional.fromSTEB(Space.lg, Space.md, Space.xs, Space.md),
                          child: Row(
                            children: [
                              Icon(a.label == 'Shop' ? Icons.storefront_outlined : Icons.home_outlined, color: c.text),
                              const SizedBox(width: Space.md),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(l.addressLabel(a.label), style: context.tt.titleSmall),
                                    Text(a.short, style: context.tt.bodyMedium),
                                    if (a.landmark != null) Text(a.landmark!, style: context.tt.bodySmall),
                                  ],
                                ),
                              ),
                              AppIconButton(
                                icon: Icons.delete_outline_rounded,
                                tooltip: l.actionRemove,
                                onPressed: () async {
                                  final ok = await confirmSheet(
                                    context,
                                    title: l.addressRemoveTitle,
                                    body: a.short,
                                    confirmLabel: l.actionRemove,
                                    cancelLabel: l.actionCancel,
                                    destructive: true,
                                  );
                                  if (!ok || !context.mounted) return;
                                  final updated = await runAction(
                                    context,
                                    () => ref.read(userRepositoryProvider).removeAddress(user!.id, a.id),
                                  );
                                  if (updated != null) ref.read(sessionProvider.notifier).updateUser(updated);
                                },
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: Space.md),
                ],
              ],
            ),
      bottom: AppButton(
        label: l.bookAddAddress,
        icon: Icons.add_location_alt_outlined,
        onPressed: () => showAddressForm(context),
      ),
    );
  }
}
