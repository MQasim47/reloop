import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// Type scale from docs/DESIGN.md §3.
///
/// Latin UI uses Plus Jakarta Sans, display uses Fraunces. When the locale is
/// Urdu every text style switches to Noto Nastaliq Urdu with taller line
/// heights. Numbers (kg, PKR, points) always use Fraunces through [AppType.number].
abstract final class AppType {
  static const _tabular = [FontFeature.tabularFigures()];

  /// Number strings in Urdu carry words like روپے; Fraunces has no Arabic
  /// glyphs, so fall back to Nastaliq instead of a random system font.
  static List<String> get _urduFallback => [GoogleFonts.notoNastaliqUrdu().fontFamily!];

  static TextStyle _display(double size, double height, {bool urdu = false}) {
    if (urdu) {
      return GoogleFonts.notoNastaliqUrdu(
        fontSize: size * 0.82,
        height: 1.75,
        fontWeight: FontWeight.w600,
      );
    }
    return GoogleFonts.fraunces(
      fontSize: size,
      height: height / size,
      fontWeight: FontWeight.w600,
      letterSpacing: size >= 32 ? -0.6 : -0.2,
    );
  }

  static TextStyle _ui(
    double size,
    double height,
    FontWeight weight, {
    bool urdu = false,
    double letterSpacing = 0,
  }) {
    if (urdu) {
      return GoogleFonts.notoNastaliqUrdu(
        fontSize: size * 0.94,
        height: size <= 13 ? 1.9 : 1.85,
        fontWeight: weight == FontWeight.w800 ? FontWeight.w700 : weight,
      );
    }
    return GoogleFonts.plusJakartaSans(
      fontSize: size,
      height: height / size,
      fontWeight: weight,
      letterSpacing: letterSpacing,
    );
  }

  /// Builds the Material [TextTheme] for a language and text colour.
  static TextTheme textTheme({required bool urdu, required Color color, required Color muted}) {
    final t = TextTheme(
      displayLarge: _display(56, 60, urdu: urdu), // displayXL
      displayMedium: _display(40, 46, urdu: urdu), // displayL
      displaySmall: _display(32, 38, urdu: urdu), // displayM
      headlineMedium: _display(24, 30, urdu: urdu), // displayS
      headlineSmall: _display(20, 26, urdu: urdu),
      titleLarge: _ui(20, 28, FontWeight.w700, urdu: urdu),
      titleMedium: _ui(17, 24, FontWeight.w700, urdu: urdu),
      titleSmall: _ui(15, 22, FontWeight.w700, urdu: urdu),
      bodyLarge: _ui(16, 24, FontWeight.w500, urdu: urdu),
      bodyMedium: _ui(14, 21, FontWeight.w500, urdu: urdu),
      bodySmall: _ui(12.5, 18, FontWeight.w500, urdu: urdu),
      labelLarge: _ui(15, 20, FontWeight.w700, urdu: urdu),
      labelMedium: _ui(13, 18, FontWeight.w600, urdu: urdu),
      labelSmall: _ui(11.5, 16, FontWeight.w700, urdu: urdu, letterSpacing: urdu ? 0 : 1.2),
    );
    return t.apply(bodyColor: color, displayColor: color).copyWith(
          bodySmall: t.bodySmall!.copyWith(color: muted),
        );
  }

  /// Fraunces numerals for weights, money and points. Used in every locale.
  static TextStyle number(double size, {Color? color, FontWeight weight = FontWeight.w600}) {
    return GoogleFonts.fraunces(
      fontSize: size,
      height: 1.05,
      fontWeight: weight,
      color: color,
      letterSpacing: size >= 32 ? -1.0 : -0.3,
      fontFeatures: _tabular,
    ).copyWith(fontFamilyFallback: _urduFallback);
  }

  /// Monospace-feeling code plate for coupon and batch codes (Fraunces, tracked).
  static TextStyle code(double size, {Color? color}) {
    return GoogleFonts.fraunces(
      fontSize: size,
      height: 1.1,
      fontWeight: FontWeight.w600,
      color: color,
      letterSpacing: size * 0.18,
      fontFeatures: _tabular,
    ).copyWith(fontFamilyFallback: _urduFallback);
  }
}
