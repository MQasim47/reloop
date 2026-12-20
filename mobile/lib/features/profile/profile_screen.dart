import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';

import '../../app/app_config.dart';
import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../data/models/models.dart';
import '../../data/providers.dart';
import '../../shared/action.dart';
import '../../shared/widgets/widgets.dart';
import '../shell/shells.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final user = ref.watch(sessionProvider.select((s) => s.user));
    if (user == null) return const SizedBox.shrink();
    return TabPage(
      title: l.profileTitle,
      children: [
        ProfileHeader(user: user),
        const SizedBox(height: Space.xxl),
        SectionHeader(l.profileAccount),
        const SizedBox(height: Space.sm),
        SettingsGroup(children: [
          SettingsTile(
            icon: Icons.place_outlined,
            label: l.profileAddresses,
            value: '${user.addresses.length}',
            onTap: () => context.push('/profile/addresses'),
          ),
          SettingsTile(icon: Icons.edit_outlined, label: l.profileEditName, onTap: () => editName(context, ref, user)),
        ]),
        const SizedBox(height: Space.xxl),
        const SettingsSection(),
      ],
    );
  }
}

Future<void> editName(BuildContext context, WidgetRef ref, AppUser user) async {
  final l = context.l10n;
  final controller = TextEditingController(text: user.name);
  final name = await showAppSheet<String>(
    context,
    title: l.profileEditName,
    builder: (ctx) => Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        AppTextField(label: l.nameLabel, controller: controller, autofocus: true, textCapitalization: TextCapitalization.words),
        const SizedBox(height: Space.xl),
        AppButton(label: l.actionSave, onPressed: () => Navigator.of(ctx).pop(controller.text.trim())),
      ],
    ),
  );
  controller.dispose();
  if (name == null || name.length < 2 || !context.mounted) return;
  final updated = await runAction(context, () => ref.read(userRepositoryProvider).updateName(user.id, name), success: l.profileNameSaved);
  if (updated != null) ref.read(sessionProvider.notifier).updateUser(updated);
}

class ProfileHeader extends StatelessWidget {
  const ProfileHeader({super.key, required this.user, this.subtitle});
  final AppUser user;
  final String? subtitle;

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final f = Fmt.of(context);
    final initials = user.name.split(' ').where((w) => w.isNotEmpty).take(2).map((w) => w[0]).join();
    return Row(
      children: [
        Container(
          width: 68,
          height: 68,
          decoration: const BoxDecoration(color: Palette.ink900, shape: BoxShape.circle),
          alignment: Alignment.center,
          child: Text(initials, style: AppType.number(26, color: Palette.bone)),
        ),
        const SizedBox(width: Space.lg),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(user.name, style: context.tt.titleLarge),
              if (user.businessName != null) Text(user.businessName!, style: context.tt.bodyMedium),
              Text(Fmt.phone(user.phone), style: context.tt.bodyMedium?.copyWith(color: context.rc.muted), textDirection: TextDirection.ltr),
              Text(subtitle ?? l.profileMemberSince(f.monthYear(user.joinedAt)), style: context.tt.bodySmall),
            ],
          ),
        ),
      ],
    );
  }
}

/// Language, appearance, help, demo tools, sign out. Shared by both roles.
class SettingsSection extends ConsumerWidget {
  const SettingsSection({super.key, this.large = false});
  final bool large;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final settings = ref.watch(settingsProvider);
    final themeLabel = switch (settings.themeMode) {
      ThemeMode.light => l.themeLight,
      ThemeMode.dark => l.themeDark,
      ThemeMode.system => l.themeSystem,
    };
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SectionHeader(l.profileSettings),
        const SizedBox(height: Space.sm),
        SettingsGroup(children: [
          SettingsTile(
            key: const Key('settings-language'),
            icon: Icons.translate_rounded,
            label: l.profileLanguage,
            value: settings.isUrdu ? 'اردو' : 'English',
            large: large,
            onTap: () => _pickLanguage(context, ref),
          ),
          SettingsTile(
            key: const Key('settings-theme'),
            icon: Icons.contrast_rounded,
            label: l.profileTheme,
            value: themeLabel,
            large: large,
            onTap: () => _pickTheme(context, ref),
          ),
          SettingsTile(icon: Icons.support_agent_rounded, label: l.profileHelp, large: large, onTap: () => context.push('/help')),
          if (AppConfig.demoMode)
            SettingsTile(
              key: const Key('settings-demo'),
              icon: Icons.science_outlined,
              label: l.demoTitle,
              large: large,
              onTap: () => context.push('/demo'),
            ),
        ]),
        const SizedBox(height: Space.xl),
        AppButton(
          key: const Key('sign-out'),
          label: l.profileSignOut,
          icon: Icons.logout_rounded,
          variant: AppButtonVariant.secondary,
          size: large ? AppButtonSize.lg : AppButtonSize.md,
          onPressed: () async {
            final ok = await confirmSheet(
              context,
              title: l.profileSignOutTitle(AppConfig.appName),
              confirmLabel: l.profileSignOut,
              cancelLabel: l.actionCancel,
              destructive: true,
            );
            if (ok) await ref.read(sessionProvider.notifier).signOut();
          },
        ),
        const SizedBox(height: Space.lg),
        Center(child: Text(l.profileVersion('1.0.0 (pilot)'), style: context.tt.bodySmall)),
      ],
    );
  }

  Future<void> _pickLanguage(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    return showAppSheet<void>(
      context,
      title: l.profileLanguage,
      builder: (ctx) {
        final current = ref.read(settingsProvider).locale.languageCode;
        Widget row(String code, String label, TextStyle style) => Padding(
              padding: const EdgeInsets.only(bottom: Space.sm),
              child: ChoiceRow(
                key: Key('pick-lang-$code'),
                label: '',
                leading: Text(label, style: style),
                selected: current == code,
                minHeight: 64,
                onTap: () {
                  ref.read(settingsProvider.notifier).setLocale(Locale(code));
                  Navigator.of(ctx).pop();
                },
              ),
            );
        return Column(
          children: [
            row('ur', 'اردو', GoogleFonts.notoNastaliqUrdu(fontSize: 19, height: 1.8, fontWeight: FontWeight.w600, color: ctx.rc.text)),
            row('en', 'English', GoogleFonts.plusJakartaSans(fontSize: 17, fontWeight: FontWeight.w700, color: ctx.rc.text)),
          ],
        );
      },
    );
  }

  Future<void> _pickTheme(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    return showAppSheet<void>(
      context,
      title: l.profileTheme,
      builder: (ctx) {
        final current = ref.read(settingsProvider).themeMode;
        return Column(
          children: [
            for (final (mode, label, icon) in [
              (ThemeMode.system, l.themeSystem, Icons.phone_android_rounded),
              (ThemeMode.light, l.themeLight, Icons.light_mode_outlined),
              (ThemeMode.dark, l.themeDark, Icons.dark_mode_outlined),
            ])
              Padding(
                padding: const EdgeInsets.only(bottom: Space.sm),
                child: ChoiceRow(
                  key: Key('pick-theme-${mode.name}'),
                  label: label,
                  leading: Icon(icon, color: ctx.rc.text),
                  selected: current == mode,
                  onTap: () {
                    ref.read(settingsProvider.notifier).setThemeMode(mode);
                    Navigator.of(ctx).pop();
                  },
                ),
              ),
          ],
        );
      },
    );
  }
}

/// A rounded group of settings rows separated by hairlines.
class SettingsGroup extends StatelessWidget {
  const SettingsGroup({super.key, required this.children});
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return AppCard(
      padding: EdgeInsets.zero,
      child: Column(
        children: [
          for (var i = 0; i < children.length; i++) ...[
            children[i],
            if (i < children.length - 1) Divider(height: 1, indent: 56, color: c.outline),
          ],
        ],
      ),
    );
  }
}

class SettingsTile extends StatelessWidget {
  const SettingsTile({super.key, required this.icon, required this.label, this.value, required this.onTap, this.large = false});
  final IconData icon;
  final String label;
  final String? value;
  final VoidCallback onTap;
  final bool large;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return InkWell(
      onTap: onTap,
      child: ConstrainedBox(
        constraints: BoxConstraints(minHeight: large ? 64 : 56),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: Space.lg, vertical: Space.sm),
          child: Row(
            children: [
              Icon(icon, color: c.text, size: large ? 26 : 22),
              const SizedBox(width: Space.lg),
              Expanded(child: Text(label, style: large ? context.tt.titleMedium : context.tt.bodyLarge)),
              if (value != null) ...[
                Text(value!, style: context.tt.bodyMedium?.copyWith(color: c.muted)),
                const SizedBox(width: Space.xs),
              ],
              Icon(Directionality.of(context) == TextDirection.rtl ? Icons.chevron_left_rounded : Icons.chevron_right_rounded, color: c.muted),
            ],
          ),
        ),
      ),
    );
  }
}
