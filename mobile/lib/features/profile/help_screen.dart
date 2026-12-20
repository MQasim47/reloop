import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../app/app_config.dart';
import '../../core/context_ext.dart';
import '../../core/motion.dart';
import '../../core/theme/tokens.dart';
import '../../shared/widgets/widgets.dart';

class HelpScreen extends StatelessWidget {
  const HelpScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final city = AppConfig.pilotCity;
    final faqs = [
      (l.faq1q, l.faq1a(city)),
      (l.faq2q, l.faq2a),
      (l.faq3q, l.faq3a),
      (l.faq4q, l.faq4a),
      (l.faq5q, l.faq5a),
    ];
    final phone = AppConfig.supportPhone.replaceAll(' ', '');
    final wa = AppConfig.supportWhatsApp.replaceAll(RegExp(r'\D'), '');
    return ScreenScaffold(
      title: l.helpTitle,
      subtitle: l.helpBody(city),
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: AppButton(
                  label: l.helpCall,
                  icon: Icons.call_outlined,
                  onPressed: () => launchUrl(Uri(scheme: 'tel', path: phone)),
                ),
              ),
              const SizedBox(width: Space.sm),
              Expanded(
                child: AppButton(
                  label: l.helpWhatsApp,
                  icon: Icons.chat_outlined,
                  variant: AppButtonVariant.secondary,
                  onPressed: () => launchUrl(Uri.parse('https://wa.me/$wa'), mode: LaunchMode.externalApplication),
                ),
              ),
            ],
          ),
          const SizedBox(height: Space.xxl),
          SectionHeader(l.helpFaq),
          const SizedBox(height: Space.sm),
          for (final (q, a) in faqs) ...[
            _Faq(question: q, answer: a),
            const SizedBox(height: Space.sm),
          ],
        ],
      ),
    );
  }
}

class _Faq extends StatefulWidget {
  const _Faq({required this.question, required this.answer});
  final String question;
  final String answer;

  @override
  State<_Faq> createState() => _FaqState();
}

class _FaqState extends State<_Faq> {
  bool _open = false;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final motion = Motion.of(context);
    return AppCard(
      onTap: () => setState(() => _open = !_open),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(child: Text(widget.question, style: context.tt.titleSmall)),
              AnimatedRotation(
                turns: _open ? 0.5 : 0,
                duration: motion.fast,
                child: Icon(Icons.expand_more_rounded, color: c.muted),
              ),
            ],
          ),
          MotionSize(
            alignment: AlignmentDirectional.topStart,
            child: _open
                ? Padding(
                    padding: const EdgeInsets.only(top: Space.sm),
                    child: Text(widget.answer, style: context.tt.bodyMedium?.copyWith(color: c.muted)),
                  )
                : const SizedBox(width: double.infinity),
          ),
        ],
      ),
    );
  }
}
