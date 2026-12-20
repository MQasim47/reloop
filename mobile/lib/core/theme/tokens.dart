import 'package:flutter/material.dart';

/// Raw palette from docs/DESIGN.md §2. Feature code should prefer the semantic
/// [ReloopColors] theme extension (`context.rc`) over these raw values.
abstract final class Palette {
  // Ink
  static const ink900 = Color(0xFF15142B);
  static const ink800 = Color(0xFF1E1C38);
  static const ink750 = Color(0xFF2A2846);
  static const ink700 = Color(0xFF34314F);
  static const ink600 = Color(0xFF4A4664);
  static const ink500 = Color(0xFF5E5A6E);
  static const ink300 = Color(0xFFA9A4B5);

  // Bone & Mist
  static const bone = Color(0xFFF4EFE6);
  static const boneRaised = Color(0xFFFAF7F1);
  static const mist = Color(0xFFE4DDD0);
  static const mistStrong = Color(0xFFD3CABA);

  // Copper
  static const copper100 = Color(0xFFF6E3D6);
  static const copper200 = Color(0xFFEDC3A6);
  static const copper300 = Color(0xFFE08A55);
  static const copper500 = Color(0xFFC8652F);
  static const copper700 = Color(0xFF9A4A1D);
  static const copper800 = Color(0xFF7A3A16);

  // Spark
  static const spark = Color(0xFFC9F26B);
  static const sparkDeep = Color(0xFF3D6B1A);

  // Semantic
  static const error = Color(0xFFA3302A);
  static const errorDark = Color(0xFFF2938C);
  static const warning = Color(0xFF85550E);
  static const warningDark = Color(0xFFE9B45C);
  static const info = Color(0xFF3E4C9B);
  static const infoDark = Color(0xFF9DB0F0);
}

/// Spacing scale (4 pt base).
abstract final class Space {
  static const double xxs = 2;
  static const double xs = 4;
  static const double sm = 8;
  static const double md = 12;
  static const double lg = 16;
  static const double xl = 20;
  static const double xxl = 24;
  static const double xxxl = 32;
  static const double huge = 48;

  /// Horizontal screen gutter: 16 below 400 dp, 20 above.
  static double gutter(BuildContext context) =>
      MediaQuery.sizeOf(context).width < 400 ? lg : xl;
}

abstract final class Radii {
  static const double sm = 8;
  static const double md = 14;
  static const double lg = 20;
  static const double xl = 28;
  static const double pill = 999;

  static const BorderRadius smAll = BorderRadius.all(Radius.circular(sm));
  static const BorderRadius mdAll = BorderRadius.all(Radius.circular(md));
  static const BorderRadius lgAll = BorderRadius.all(Radius.circular(lg));
  static const BorderRadius xlAll = BorderRadius.all(Radius.circular(xl));
  static const BorderRadius pillAll = BorderRadius.all(Radius.circular(pill));
}

/// Minimum touch targets.
abstract final class Targets {
  static const double household = 48;
  static const double collector = 56;
}

/// Semantic colour roles resolved per brightness. Access with `context.rc`.
@immutable
class ReloopColors extends ThemeExtension<ReloopColors> {
  const ReloopColors({
    required this.brightness,
    required this.background,
    required this.surface,
    required this.raised,
    required this.outline,
    required this.outlineStrong,
    required this.text,
    required this.muted,
    required this.copper,
    required this.copperText,
    required this.onCopper,
    required this.spark,
    required this.onSpark,
    required this.successText,
    required this.error,
    required this.onError,
    required this.warning,
    required this.info,
    required this.inkCard,
    required this.onInkCard,
    required this.onInkCardMuted,
    required this.inkCardBorder,
    required this.trackFuture,
    required this.scrim,
  });

  final Brightness brightness;
  final Color background;
  final Color surface;
  final Color raised;
  final Color outline;
  final Color outlineStrong;
  final Color text;
  final Color muted;
  final Color copper;
  final Color copperText;
  final Color onCopper;
  final Color spark;
  final Color onSpark;
  final Color successText;
  final Color error;
  final Color onError;
  final Color warning;
  final Color info;
  final Color inkCard;
  final Color onInkCard;
  final Color onInkCardMuted;
  final Color inkCardBorder;
  final Color trackFuture;
  final Color scrim;

  bool get isDark => brightness == Brightness.dark;

  static const light = ReloopColors(
    brightness: Brightness.light,
    background: Palette.bone,
    surface: Palette.mist,
    raised: Palette.boneRaised,
    outline: Palette.mist,
    outlineStrong: Palette.mistStrong,
    text: Palette.ink900,
    muted: Palette.ink500,
    copper: Palette.copper500,
    copperText: Palette.copper700,
    onCopper: Palette.ink900,
    spark: Palette.spark,
    onSpark: Palette.ink900,
    successText: Palette.sparkDeep,
    error: Palette.error,
    onError: Palette.bone,
    warning: Palette.warning,
    info: Palette.info,
    inkCard: Palette.ink900,
    onInkCard: Palette.bone,
    onInkCardMuted: Palette.ink300,
    inkCardBorder: Palette.ink900,
    trackFuture: Palette.mist,
    scrim: Color(0x8015142B),
  );

  static const dark = ReloopColors(
    brightness: Brightness.dark,
    background: Palette.ink900,
    surface: Palette.ink800,
    raised: Palette.ink750,
    outline: Palette.ink700,
    outlineStrong: Palette.ink600,
    text: Palette.bone,
    muted: Palette.ink300,
    copper: Palette.copper300,
    copperText: Palette.copper300,
    onCopper: Palette.ink900,
    spark: Palette.spark,
    onSpark: Palette.ink900,
    successText: Palette.spark,
    error: Palette.errorDark,
    onError: Palette.ink900,
    warning: Palette.warningDark,
    info: Palette.infoDark,
    inkCard: Palette.ink750,
    onInkCard: Palette.bone,
    onInkCardMuted: Palette.ink300,
    inkCardBorder: Color(0x66E08A55),
    trackFuture: Palette.ink700,
    scrim: Color(0xB3000000),
  );

  @override
  ReloopColors copyWith() => this;

  @override
  ReloopColors lerp(ThemeExtension<ReloopColors>? other, double t) {
    if (other is! ReloopColors) return this;
    Color l(Color a, Color b) => Color.lerp(a, b, t)!;
    return ReloopColors(
      brightness: t < 0.5 ? brightness : other.brightness,
      background: l(background, other.background),
      surface: l(surface, other.surface),
      raised: l(raised, other.raised),
      outline: l(outline, other.outline),
      outlineStrong: l(outlineStrong, other.outlineStrong),
      text: l(text, other.text),
      muted: l(muted, other.muted),
      copper: l(copper, other.copper),
      copperText: l(copperText, other.copperText),
      onCopper: l(onCopper, other.onCopper),
      spark: l(spark, other.spark),
      onSpark: l(onSpark, other.onSpark),
      successText: l(successText, other.successText),
      error: l(error, other.error),
      onError: l(onError, other.onError),
      warning: l(warning, other.warning),
      info: l(info, other.info),
      inkCard: l(inkCard, other.inkCard),
      onInkCard: l(onInkCard, other.onInkCard),
      onInkCardMuted: l(onInkCardMuted, other.onInkCardMuted),
      inkCardBorder: l(inkCardBorder, other.inkCardBorder),
      trackFuture: l(trackFuture, other.trackFuture),
      scrim: l(scrim, other.scrim),
    );
  }
}

/// Elevation tokens (§4). Light theme uses soft ink shadows; dark uses hairlines.
abstract final class Elevation {
  static List<BoxShadow> e1(ReloopColors c) => c.isDark
      ? const []
      : [
          BoxShadow(
            color: Palette.ink900.withValues(alpha: 0.08),
            blurRadius: 24,
            offset: const Offset(0, 8),
          ),
        ];

  static List<BoxShadow> e2(ReloopColors c) => c.isDark
      ? const []
      : [
          BoxShadow(
            color: Palette.ink900.withValues(alpha: 0.14),
            blurRadius: 40,
            offset: const Offset(0, 16),
          ),
        ];
}
