import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'tokens.dart';
import 'typography.dart';

/// Builds the fully custom Material 3 theme from the Ink & Copper tokens.
abstract final class AppTheme {
  static ThemeData light({required bool urdu}) => _build(ReloopColors.light, urdu: urdu);
  static ThemeData dark({required bool urdu}) => _build(ReloopColors.dark, urdu: urdu);

  static ThemeData _build(ReloopColors c, {required bool urdu}) {
    final text = AppType.textTheme(urdu: urdu, color: c.text, muted: c.muted);
    final scheme = ColorScheme(
      brightness: c.brightness,
      primary: c.copper,
      onPrimary: c.onCopper,
      primaryContainer: c.isDark ? Palette.copper800 : Palette.copper100,
      onPrimaryContainer: c.isDark ? Palette.bone : Palette.copper800,
      secondary: c.text,
      onSecondary: c.background,
      secondaryContainer: c.surface,
      onSecondaryContainer: c.text,
      tertiary: c.spark,
      onTertiary: c.onSpark,
      error: c.error,
      onError: c.onError,
      surface: c.background,
      onSurface: c.text,
      onSurfaceVariant: c.muted,
      surfaceContainerLowest: c.raised,
      surfaceContainerLow: c.raised,
      surfaceContainer: c.surface,
      surfaceContainerHigh: c.surface,
      surfaceContainerHighest: c.surface,
      outline: c.outlineStrong,
      outlineVariant: c.outline,
      shadow: Palette.ink900,
      scrim: c.scrim,
      inverseSurface: c.isDark ? Palette.bone : Palette.ink900,
      onInverseSurface: c.isDark ? Palette.ink900 : Palette.bone,
      inversePrimary: c.isDark ? Palette.copper700 : Palette.copper300,
      surfaceTint: Colors.transparent,
    );

    final hairline = BorderSide(color: c.outlineStrong, width: 1);

    return ThemeData(
      useMaterial3: true,
      brightness: c.brightness,
      colorScheme: scheme,
      scaffoldBackgroundColor: c.background,
      canvasColor: c.background,
      textTheme: text,
      extensions: [c],
      splashFactory: InkSparkle.constantTurbulenceSeedSplashFactory,
      visualDensity: VisualDensity.standard,
      materialTapTargetSize: MaterialTapTargetSize.padded,
      dividerTheme: DividerThemeData(color: c.outline, thickness: 1, space: 1),
      iconTheme: IconThemeData(color: c.text, size: 24),
      appBarTheme: AppBarTheme(
        backgroundColor: c.background,
        foregroundColor: c.text,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        titleTextStyle: text.titleMedium,
        systemOverlayStyle: c.isDark ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark,
      ),
      cardTheme: CardThemeData(
        color: c.raised,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(borderRadius: Radii.lgAll, side: BorderSide(color: c.outline)),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: c.raised,
        contentPadding: const EdgeInsets.symmetric(horizontal: Space.lg, vertical: Space.lg),
        hintStyle: text.bodyLarge?.copyWith(color: c.muted),
        labelStyle: text.bodyMedium?.copyWith(color: c.muted),
        floatingLabelBehavior: FloatingLabelBehavior.never,
        border: OutlineInputBorder(borderRadius: Radii.mdAll, borderSide: hairline),
        enabledBorder: OutlineInputBorder(borderRadius: Radii.mdAll, borderSide: hairline),
        focusedBorder: OutlineInputBorder(borderRadius: Radii.mdAll, borderSide: BorderSide(color: c.copper, width: 2)),
        errorBorder: OutlineInputBorder(borderRadius: Radii.mdAll, borderSide: BorderSide(color: c.error, width: 1.5)),
        focusedErrorBorder: OutlineInputBorder(borderRadius: Radii.mdAll, borderSide: BorderSide(color: c.error, width: 2)),
        errorStyle: text.bodySmall?.copyWith(color: c.error),
      ),
      textSelectionTheme: TextSelectionThemeData(
        cursorColor: c.copper,
        selectionColor: c.copper.withValues(alpha: 0.3),
        selectionHandleColor: c.copper,
      ),
      bottomSheetTheme: BottomSheetThemeData(
        backgroundColor: c.background,
        modalBackgroundColor: c.background,
        surfaceTintColor: Colors.transparent,
        showDragHandle: false,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(Radii.xl))),
        modalBarrierColor: c.scrim,
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: c.background,
        surfaceTintColor: Colors.transparent,
        shape: const RoundedRectangleBorder(borderRadius: Radii.xlAll),
        titleTextStyle: text.headlineMedium,
        contentTextStyle: text.bodyLarge,
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: c.raised,
        surfaceTintColor: Colors.transparent,
        indicatorColor: c.isDark ? Palette.ink700 : Palette.mist,
        height: 68,
        elevation: 0,
        labelTextStyle: WidgetStateProperty.resolveWith(
          (s) => text.labelMedium?.copyWith(
            color: s.contains(WidgetState.selected) ? c.text : c.muted,
            fontWeight: s.contains(WidgetState.selected) ? FontWeight.w700 : FontWeight.w600,
          ),
        ),
        iconTheme: WidgetStateProperty.resolveWith(
          (s) => IconThemeData(color: s.contains(WidgetState.selected) ? c.copperText : c.muted, size: 24),
        ),
      ),
      switchTheme: SwitchThemeData(
        thumbColor: WidgetStateProperty.resolveWith(
          (s) => s.contains(WidgetState.selected) ? Palette.ink900 : c.muted,
        ),
        trackColor: WidgetStateProperty.resolveWith(
          (s) => s.contains(WidgetState.selected) ? c.spark : c.surface,
        ),
        trackOutlineColor: WidgetStateProperty.resolveWith(
          (s) => s.contains(WidgetState.selected) ? c.spark : c.outlineStrong,
        ),
      ),
      checkboxTheme: CheckboxThemeData(
        fillColor: WidgetStateProperty.resolveWith((s) => s.contains(WidgetState.selected) ? c.copper : Colors.transparent),
        checkColor: WidgetStatePropertyAll(c.onCopper),
        side: BorderSide(color: c.outlineStrong, width: 1.5),
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(6))),
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(
        color: c.copper,
        linearTrackColor: c.trackFuture,
        circularTrackColor: c.trackFuture,
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: c.isDark ? Palette.bone : Palette.ink900,
        contentTextStyle: text.bodyMedium?.copyWith(color: c.isDark ? Palette.ink900 : Palette.bone),
        behavior: SnackBarBehavior.floating,
        shape: const RoundedRectangleBorder(borderRadius: Radii.pillAll),
      ),
      tooltipTheme: TooltipThemeData(
        decoration: BoxDecoration(color: c.isDark ? Palette.bone : Palette.ink900, borderRadius: Radii.smAll),
        textStyle: text.bodySmall?.copyWith(color: c.isDark ? Palette.ink900 : Palette.bone),
      ),
      listTileTheme: ListTileThemeData(
        iconColor: c.text,
        textColor: c.text,
        titleTextStyle: text.titleSmall,
        subtitleTextStyle: text.bodyMedium?.copyWith(color: c.muted),
        contentPadding: const EdgeInsetsDirectional.symmetric(horizontal: Space.lg),
        minVerticalPadding: Space.md,
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: c.copperText,
          textStyle: text.labelLarge,
          minimumSize: const Size(48, 48),
        ),
      ),
      pageTransitionsTheme: const PageTransitionsTheme(
        builders: {
          TargetPlatform.android: FadeForwardsPageTransitionsBuilder(),
          TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
        },
      ),
    );
  }
}
