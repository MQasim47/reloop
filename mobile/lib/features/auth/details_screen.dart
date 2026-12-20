import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app/app_config.dart';
import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';
import '../../data/areas.dart';
import '../../data/models/models.dart';
import '../../shared/widgets/widgets.dart';

/// Account details after a new number passes OTP. Households give a name
/// (and optionally a business); collectors also give vehicle, area and CNIC.
class DetailsScreen extends ConsumerStatefulWidget {
  const DetailsScreen({super.key});

  @override
  ConsumerState<DetailsScreen> createState() => _DetailsScreenState();
}

class _DetailsScreenState extends ConsumerState<DetailsScreen> {
  final _name = TextEditingController();
  final _business = TextEditingController();
  final _cnic = TextEditingController();
  bool _isBusiness = false;
  String _vehicle = collectorVehicles.first;
  String _area = nawabshahAreas.keys.first;
  bool _busy = false;
  bool _submitted = false;
  String? _error;

  @override
  void dispose() {
    _name.dispose();
    _business.dispose();
    _cnic.dispose();
    super.dispose();
  }

  bool get _collector => ref.read(sessionProvider).chosenRole == UserRole.collector;

  Future<void> _submit() async {
    setState(() => _submitted = true);
    if (_name.text.trim().length < 2) return;
    if (_collector && _cnic.text.length != 4) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final s = ref.read(sessionProvider.notifier);
      if (_collector) {
        await s.registerCollector(name: _name.text.trim(), vehicle: _vehicle, area: _area, cnicLast4: _cnic.text);
      } else {
        await s.registerHousehold(
          name: _name.text.trim(),
          isBusiness: _isBusiness,
          businessName: _isBusiness && _business.text.trim().isNotEmpty ? _business.text.trim() : null,
        );
      }
    } catch (e) {
      if (mounted) setState(() => _error = context.l10n.error(e, appName: AppConfig.appName));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    final collector = ref.watch(sessionProvider.select((s) => s.chosenRole)) == UserRole.collector;
    final nameError = _submitted && _name.text.trim().length < 2 ? l.nameError : null;
    final cnicError = _submitted && collector && _cnic.text.length != 4 ? l.cnicError : null;

    return ScreenScaffold(
      title: collector ? l.collectorDetailsTitle : l.detailsTitle,
      subtitle: collector ? l.collectorDetailsBody : null,
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          AppTextField(
            key: const Key('details-name'),
            label: l.nameLabel,
            hint: l.nameHint,
            controller: _name,
            errorText: nameError,
            textCapitalization: TextCapitalization.words,
            textInputAction: TextInputAction.done,
            onChanged: (_) => setState(() {}),
          ),
          const SizedBox(height: Space.xl),
          if (!collector) ...[
            AppCard(
              padding: const EdgeInsets.symmetric(horizontal: Space.lg, vertical: Space.sm),
              child: Row(
                children: [
                  Icon(Icons.storefront_outlined, color: c.text),
                  const SizedBox(width: Space.md),
                  Expanded(child: Text(l.businessToggle, style: context.tt.bodyLarge)),
                  Switch(value: _isBusiness, onChanged: (v) => setState(() => _isBusiness = v)),
                ],
              ),
            ),
            if (_isBusiness) ...[
              const SizedBox(height: Space.lg),
              AppTextField(
                label: l.businessNameLabel,
                hint: l.businessNameHint,
                controller: _business,
                textCapitalization: TextCapitalization.words,
              ),
            ],
          ] else ...[
            Text(l.vehicleLabel, style: context.tt.titleSmall),
            const SizedBox(height: Space.sm),
            for (final v in collectorVehicles) ...[
              ChoiceRow(
                label: l.vehicle(v),
                leading: Icon(_vehicleIcon(v), color: c.text),
                selected: _vehicle == v,
                onTap: () => setState(() => _vehicle = v),
              ),
              const SizedBox(height: Space.sm),
            ],
            const SizedBox(height: Space.lg),
            Text(l.areaLabel, style: context.tt.titleSmall),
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
            AppTextField(
              key: const Key('details-cnic'),
              label: l.cnicLabel,
              hint: '1234',
              controller: _cnic,
              keyboardType: TextInputType.number,
              maxLength: 4,
              errorText: cnicError,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly],
              onChanged: (_) => setState(() {}),
            ),
          ],
          if (_error != null) ...[
            const SizedBox(height: Space.lg),
            InlineError(_error!),
          ],
        ],
      ),
      bottom: AppButton(
        key: const Key('details-submit'),
        label: collector ? l.submitApplication : l.createAccount,
        size: collector ? AppButtonSize.lg : AppButtonSize.md,
        loading: _busy,
        onPressed: _submit,
      ),
    );
  }

  static IconData _vehicleIcon(String v) => switch (v) {
        'Loader rickshaw' => Icons.electric_rickshaw_outlined,
        'Donkey cart' => Icons.agriculture_outlined,
        'Motorcycle with cart' => Icons.two_wheeler_outlined,
        _ => Icons.shopping_cart_outlined,
      };
}
