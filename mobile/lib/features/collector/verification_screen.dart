import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../app/app_config.dart';
import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';
import '../../data/models/models.dart';
import '../../shared/widgets/widgets.dart';
import '../profile/profile_screen.dart';

/// Shown to collectors until the field team approves them.
class VerificationScreen extends ConsumerStatefulWidget {
  const VerificationScreen({super.key});

  @override
  ConsumerState<VerificationScreen> createState() => _VerificationScreenState();
}

class _VerificationScreenState extends ConsumerState<VerificationScreen> {
  bool _busy = false;

  Future<void> _check() async {
    setState(() => _busy = true);
    try {
      await ref.read(sessionProvider.notifier).refreshCollector();
      if (!mounted) return;
      final v = ref.read(sessionProvider).collector?.verification;
      if (v != CollectorVerification.verified) {
        AppToast.show(context, context.l10n.cVerifyStillPending);
      }
    } catch (e) {
      if (mounted) AppToast.show(context, context.l10n.error(e, appName: AppConfig.appName), kind: ToastKind.error);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    final user = ref.watch(sessionProvider.select((s) => s.user));
    final steps = [
      (l.cVerifyStep1, Icons.inbox_outlined, true),
      (l.cVerifyStep2, Icons.badge_outlined, false),
      (l.cVerifyStep3, Icons.home_work_outlined, false),
      (l.cVerifyStep4, Icons.local_shipping_outlined, false),
    ];
    return ScreenScaffold(
      showBack: false,
      title: l.cVerifyTitle,
      subtitle: l.cVerifyBody,
      onRefresh: _check,
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          AppCard(
            tone: CardTone.surface,
            child: Column(
              children: [
                for (var i = 0; i < steps.length; i++)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: Space.sm),
                    child: Row(
                      children: [
                        Container(
                          width: 48,
                          height: 48,
                          decoration: BoxDecoration(
                            color: steps[i].$3 ? c.copper : c.raised,
                            shape: BoxShape.circle,
                            border: steps[i].$3 ? null : Border.all(color: c.outlineStrong),
                          ),
                          child: Icon(steps[i].$2, color: steps[i].$3 ? c.onCopper : c.muted),
                        ),
                        const SizedBox(width: Space.lg),
                        Expanded(
                          child: Text(
                            steps[i].$1,
                            style: context.tt.titleMedium?.copyWith(color: steps[i].$3 ? c.text : c.muted),
                          ),
                        ),
                        if (steps[i].$3) Icon(Icons.check_rounded, color: c.successText),
                      ],
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: Space.xl),
          AppButton(
            key: const Key('verify-check'),
            label: l.cVerifyRefresh,
            icon: Icons.refresh_rounded,
            size: AppButtonSize.lg,
            loading: _busy,
            onPressed: _check,
          ),
          const SizedBox(height: Space.sm),
          AppButton(
            label: l.cVerifyCall,
            icon: Icons.call_outlined,
            size: AppButtonSize.lg,
            variant: AppButtonVariant.secondary,
            onPressed: () => launchUrl(Uri(scheme: 'tel', path: AppConfig.supportPhone.replaceAll(' ', ''))),
          ),
          const SizedBox(height: Space.xxxl),
          if (user != null) ...[ProfileHeader(user: user), const SizedBox(height: Space.xxl)],
          const SettingsSection(large: true),
        ],
      ),
    );
  }
}
