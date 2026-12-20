import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';
import '../../data/areas.dart';
import '../../data/models/models.dart';
import '../../data/providers.dart';
import '../../shared/action.dart';
import '../../shared/widgets/widgets.dart';

/// Opens the new-address sheet. Returns the saved address.
Future<Address?> showAddressForm(BuildContext context) {
  return showAppSheet<Address>(
    context,
    title: context.l10n.addressTitle,
    builder: (_) => const _AddressForm(),
  );
}

class _AddressForm extends ConsumerStatefulWidget {
  const _AddressForm();

  @override
  ConsumerState<_AddressForm> createState() => _AddressFormState();
}

class _AddressFormState extends ConsumerState<_AddressForm> {
  final _line = TextEditingController();
  final _landmark = TextEditingController();
  String _label = 'Home';
  String _area = nawabshahAreas.keys.first;
  bool _submitted = false;
  bool _busy = false;

  @override
  void dispose() {
    _line.dispose();
    _landmark.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    setState(() => _submitted = true);
    if (_line.text.trim().length < 3) return;
    final user = ref.read(sessionProvider).user!;
    final base = nawabshahAreas[_area]!;
    // Small deterministic offset so two addresses in one area don't overlap.
    final jitter = (_line.text.hashCode % 100) / 100000;
    final address = Address(
      id: 'a_${DateTime.now().microsecondsSinceEpoch}',
      label: _label,
      line1: _line.text.trim(),
      area: _area,
      landmark: _landmark.text.trim().isEmpty ? null : _landmark.text.trim(),
      location: GeoPoint(base.lat + jitter, base.lng - jitter),
    );
    setState(() => _busy = true);
    final updated = await runAction(
      context,
      () => ref.read(userRepositoryProvider).saveAddress(user.id, address),
      success: context.l10n.addressSaved,
    );
    if (!mounted) return;
    setState(() => _busy = false);
    if (updated != null) {
      ref.read(sessionProvider.notifier).updateUser(updated);
      Navigator.of(context).pop(address);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final labels = {'Home': l.addressLabelHome, 'Shop': l.addressLabelShop, 'Other': l.addressLabelOther};
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(l.addressLabelField, style: context.tt.titleSmall),
        const SizedBox(height: Space.sm),
        Wrap(
          spacing: Space.sm,
          children: [
            for (final e in labels.entries)
              FilterPill(label: e.value, selected: _label == e.key, onTap: () => setState(() => _label = e.key)),
          ],
        ),
        const SizedBox(height: Space.xl),
        AppTextField(
          key: const Key('address-line'),
          label: l.addressLine,
          hint: l.addressLineHint,
          controller: _line,
          errorText: _submitted && _line.text.trim().length < 3 ? l.addressLineError : null,
          onChanged: (_) => setState(() {}),
        ),
        const SizedBox(height: Space.xl),
        Text(l.addressArea, style: context.tt.titleSmall),
        const SizedBox(height: Space.sm),
        Wrap(
          spacing: Space.sm,
          runSpacing: Space.sm,
          children: [
            for (final a in nawabshahAreas.keys)
              FilterPill(label: a, selected: _area == a, onTap: () => setState(() => _area = a)),
          ],
        ),
        const SizedBox(height: Space.xl),
        AppTextField(label: l.addressLandmark, hint: l.addressLandmarkHint, controller: _landmark),
        const SizedBox(height: Space.xl),
        MapPreview(location: nawabshahAreas[_area]!, height: 120, label: _area),
        const SizedBox(height: Space.xl),
        AppButton(key: const Key('address-save'), label: l.addressSave, loading: _busy, onPressed: _save),
      ],
    );
  }
}
