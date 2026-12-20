import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/models/models.dart';
import '../data/providers.dart';

@immutable
class Session {
  const Session({
    this.splashDone = false,
    this.languageChosen = false,
    this.onboardingDone = false,
    this.pendingPhone,
    this.otpVerified = false,
    this.chosenRole,
    this.user,
    this.collector,
  });

  final bool splashDone;
  final bool languageChosen;
  final bool onboardingDone;

  /// Phone number waiting for OTP or registration.
  final String? pendingPhone;

  /// True once a new number has passed OTP and needs registration.
  final bool otpVerified;
  final UserRole? chosenRole;
  final AppUser? user;
  final Collector? collector;

  bool get signedIn => user != null;
  bool get isCollector => user?.role == UserRole.collector;

  Session copyWith({
    bool? splashDone,
    bool? languageChosen,
    bool? onboardingDone,
    String? pendingPhone,
    bool? otpVerified,
    UserRole? chosenRole,
    AppUser? user,
    Collector? collector,
    bool clearUser = false,
    bool clearPending = false,
  }) =>
      Session(
        splashDone: splashDone ?? this.splashDone,
        languageChosen: languageChosen ?? this.languageChosen,
        onboardingDone: onboardingDone ?? this.onboardingDone,
        pendingPhone: clearPending ? null : (pendingPhone ?? this.pendingPhone),
        otpVerified: clearPending ? false : (otpVerified ?? this.otpVerified),
        chosenRole: clearPending ? null : (chosenRole ?? this.chosenRole),
        user: clearUser ? null : (user ?? this.user),
        collector: clearUser ? null : (collector ?? this.collector),
      );
}

final sessionProvider = NotifierProvider<SessionController, Session>(SessionController.new);

class SessionController extends Notifier<Session> {
  @override
  Session build() => const Session();

  void finishSplash() => state = state.copyWith(splashDone: true);
  void chooseLanguageDone() => state = state.copyWith(languageChosen: true);
  void finishOnboarding() => state = state.copyWith(onboardingDone: true);

  Future<void> requestOtp(String phone) async {
    await ref.read(authRepositoryProvider).requestOtp(phone);
    state = state.copyWith(pendingPhone: phone, otpVerified: false);
  }

  /// Returns true if an existing account signed in, false if registration is needed.
  Future<bool> verifyOtp(String code) async {
    final phone = state.pendingPhone!;
    final user = await ref.read(authRepositoryProvider).verifyOtp(phone, code);
    if (user == null) {
      state = state.copyWith(otpVerified: true);
      return false;
    }
    await _signIn(user);
    return true;
  }

  void chooseRole(UserRole role) => state = state.copyWith(chosenRole: role);

  Future<void> registerHousehold({required String name, bool isBusiness = false, String? businessName}) async {
    final user = await ref.read(authRepositoryProvider).register(
          phone: state.pendingPhone!,
          name: name,
          role: UserRole.household,
          isBusiness: isBusiness,
          businessName: businessName,
        );
    await _signIn(user);
  }

  Future<void> registerCollector({
    required String name,
    required String vehicle,
    required String area,
    required String cnicLast4,
  }) async {
    final phone = state.pendingPhone!;
    final user = await ref.read(authRepositoryProvider).register(phone: phone, name: name, role: UserRole.collector);
    await ref.read(collectorRepositoryProvider).apply(
          userId: user.id,
          name: name,
          phone: phone,
          vehicle: vehicle,
          area: area,
          cnicLast4: cnicLast4,
        );
    await _signIn(user);
  }

  Future<void> _signIn(AppUser user) async {
    Collector? collector;
    if (user.role == UserRole.collector) {
      collector = await ref.read(collectorRepositoryProvider).forUser(user.id);
    }
    state = Session(
      splashDone: true,
      languageChosen: true,
      onboardingDone: true,
      user: user,
      collector: collector,
    );
  }

  /// Keeps the cached user/collector in sync after profile changes.
  void updateUser(AppUser user) => state = state.copyWith(user: user);
  void updateCollector(Collector collector) => state = state.copyWith(collector: collector);

  Future<void> refreshCollector() async {
    final user = state.user;
    if (user == null || user.role != UserRole.collector) return;
    final c = await ref.read(collectorRepositoryProvider).forUser(user.id);
    if (c != null) state = state.copyWith(collector: c);
  }

  /// Demo tools: sign in as a seeded account without OTP.
  Future<void> switchToDemoAccount(String userId) async {
    final user = await ref.read(userRepositoryProvider).byId(userId);
    await _signIn(user);
  }

  Future<void> signOut() async {
    await ref.read(authRepositoryProvider).signOut();
    state = state.copyWith(clearUser: true, clearPending: true);
  }
}

@immutable
class AppSettings {
  const AppSettings({this.locale = const Locale('en'), this.themeMode = ThemeMode.system});
  final Locale locale;
  final ThemeMode themeMode;

  bool get isUrdu => locale.languageCode == 'ur';

  AppSettings copyWith({Locale? locale, ThemeMode? themeMode}) =>
      AppSettings(locale: locale ?? this.locale, themeMode: themeMode ?? this.themeMode);
}

final settingsProvider = NotifierProvider<SettingsController, AppSettings>(SettingsController.new);

class SettingsController extends Notifier<AppSettings> {
  @override
  AppSettings build() => const AppSettings();

  void setLocale(Locale locale) => state = state.copyWith(locale: locale);
  void setThemeMode(ThemeMode mode) => state = state.copyWith(themeMode: mode);
}
