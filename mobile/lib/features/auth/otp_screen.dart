import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../app/app_config.dart';
import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../shared/widgets/widgets.dart';

class OtpScreen extends ConsumerStatefulWidget {
  const OtpScreen({super.key});

  @override
  ConsumerState<OtpScreen> createState() => _OtpScreenState();
}

class _OtpScreenState extends ConsumerState<OtpScreen> {
  final _otpKey = GlobalKey<OtpFieldState>();
  String _code = '';
  String? _error;
  bool _busy = false;
  int _resendIn = 30;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _startTimer();
  }

  void _startTimer() {
    _timer?.cancel();
    setState(() => _resendIn = 30);
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) return t.cancel();
      setState(() => _resendIn--);
      if (_resendIn <= 0) t.cancel();
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _verify([String? code]) async {
    final value = code ?? _code;
    if (value.length < 6 || _busy) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final existing = await ref.read(sessionProvider.notifier).verifyOtp(value);
      if (!existing && mounted) context.go('/auth/role');
    } catch (e) {
      if (mounted) {
        setState(() => _error = context.l10n.error(e, appName: AppConfig.appName));
        _otpKey.currentState?.clear();
        _code = '';
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _resend() async {
    final phone = ref.read(sessionProvider).pendingPhone;
    if (phone == null) return;
    try {
      await ref.read(sessionProvider.notifier).requestOtp(phone);
      if (mounted) {
        AppToast.show(context, context.l10n.otpResent);
        _startTimer();
      }
    } catch (e) {
      if (mounted) AppToast.show(context, context.l10n.error(e, appName: AppConfig.appName), kind: ToastKind.error);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    final phone = ref.watch(sessionProvider.select((s) => s.pendingPhone)) ?? '';
    return ScreenScaffold(
      title: l.otpTitle,
      subtitle: l.otpSubtitle('\u2066${Fmt.phone(phone)}\u2069'),
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          OtpField(
            key: _otpKey,
            hasError: _error != null,
            onChanged: (v) => setState(() {
              _code = v;
              _error = null;
            }),
            onCompleted: _verify,
          ),
          if (_error != null) ...[
            const SizedBox(height: Space.md),
            InlineError(_error!),
          ],
          const SizedBox(height: Space.xl),
          Wrap(
            spacing: Space.sm,
            runSpacing: Space.sm,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              TextButton(
                onPressed: _resendIn > 0 ? null : _resend,
                child: Text(_resendIn > 0 ? l.otpResendIn('$_resendIn') : l.otpResend),
              ),
              TextButton(onPressed: () => context.pop(), child: Text(l.otpChangeNumber)),
            ],
          ),
          if (AppConfig.demoMode) ...[
            const SizedBox(height: Space.lg),
            AppCard(
              tone: CardTone.surface,
              child: Row(
                children: [
                  Icon(Icons.sms_outlined, color: c.copperText),
                  const SizedBox(width: Space.md),
                  Expanded(child: Text(l.otpDemoHint(''), style: context.tt.bodyMedium)),
                  Text(AppConfig.demoOtp, style: AppType.code(18, color: c.text)),
                ],
              ),
            ),
          ],
        ],
      ),
      bottom: AppButton(
        key: const Key('otp-verify'),
        label: l.otpVerify,
        loading: _busy,
        onPressed: _code.length == 6 ? _verify : null,
      ),
    );
  }
}
