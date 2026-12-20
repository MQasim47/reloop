import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';

import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';
import '../../shared/widgets/widgets.dart';

/// First launch: pick English or Urdu. The choice applies instantly so the
/// rest of onboarding is already in the right language and direction.
class LanguageScreen extends ConsumerWidget {
  const LanguageScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final c = context.rc;
    final settings = ref.watch(settingsProvider);
    final urduStyle = GoogleFonts.notoNastaliqUrdu(fontSize: 20, height: 1.8, fontWeight: FontWeight.w600, color: c.text);
    void pick(String code) => ref.read(settingsProvider.notifier).setLocale(Locale(code));

    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: context.gutter),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SizedBox(height: Space.huge),
              const Align(alignment: AlignmentDirectional.centerStart, child: ReloopMark(size: 56)),
              const SizedBox(height: Space.xxl),
              Text(context.l10n.languageTitle, style: context.tt.displaySmall),
              const SizedBox(height: Space.sm),
              Text(context.l10n.languageSubtitle, style: context.tt.bodyLarge?.copyWith(color: c.muted)),
              const SizedBox(height: Space.xxl),
              ChoiceRow(
                key: const Key('lang-ur'),
                label: '',
                leading: Text('اردو', style: urduStyle),
                selected: settings.isUrdu,
                onTap: () => pick('ur'),
                minHeight: 72,
              ),
              const SizedBox(height: Space.md),
              ChoiceRow(
                key: const Key('lang-en'),
                label: '',
                leading: Text('English', style: context.tt.titleLarge?.copyWith(fontFamily: GoogleFonts.plusJakartaSans().fontFamily)),
                selected: !settings.isUrdu,
                onTap: () => pick('en'),
                minHeight: 72,
              ),
              const Spacer(),
              AppButton(
                key: const Key('lang-continue'),
                label: context.l10n.actionContinue,
                icon: Icons.arrow_forward_rounded,
                onPressed: () => ref.read(sessionProvider.notifier).chooseLanguageDone(),
              ),
              const SizedBox(height: Space.xl),
            ],
          ),
        ),
      ),
    );
  }
}
