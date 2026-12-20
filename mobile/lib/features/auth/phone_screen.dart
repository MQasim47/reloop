import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../app/app_config.dart';
import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';
import '../../shared/widgets/widgets.dart';

class PhoneScreen extends ConsumerStatefulWidget {
  const PhoneScreen({super.key});

  @override
  ConsumerState<PhoneScreen> createState() => _PhoneScreenState();
}

class _PhoneScreenState extends ConsumerState<PhoneScreen> {
  final _phone = TextEditingController();
  String? _error;
  bool _busy = false;

  @override
  void dispose() {
    _phone.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final l = context.l10n;
    final phone = PhoneField.normalize(_phone.text);
    if (phone == null) {
      setState(() => _error = l.errorInvalidPhone);
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await ref.read(sessionProvider.notifier).requestOtp(phone);
      if (mounted) await context.push('/auth/otp');
    } catch (e) {
      if (mounted) setState(() => _error = l.error(e, appName: AppConfig.appName));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    return ScreenScaffold(
      title: l.phoneTitle,
      subtitle: l.phoneSubtitle,
      showBack: false,
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          PhoneField(
            controller: _phone,
            label: l.phoneLabel,
            errorText: _error,
            onSubmitted: (_) => _submit(),
            onChanged: (_) {
              if (_error != null) setState(() => _error = null);
            },
          ),
          if (AppConfig.demoMode) ...[
            const SizedBox(height: Space.xxl),
            AppCard(
              tone: CardTone.surface,
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(Icons.science_outlined, color: c.copperText, size: 22),
                  const SizedBox(width: Space.md),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(l.demoAccountsTitle, style: context.tt.titleSmall),
                        const SizedBox(height: Space.xs),
                        Text(l.demoAccountsBody, style: context.tt.bodyMedium?.copyWith(color: c.muted)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
      bottom: AppButton(
        key: const Key('phone-submit'),
        label: l.sendCode,
        loading: _busy,
        onPressed: _submit,
      ),
    );
  }
}
