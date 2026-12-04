import 'package:material_ui/material_ui.dart';

import 'tokens.dart';

/// Builds the light or dark Loopi theme.
ThemeData loopiTheme(Brightness brightness) {
  final isDark = brightness == Brightness.dark;
  final surface = isDark ? LoopiColors.night : LoopiColors.cloud;
  final onSurface = isDark ? LoopiColors.cloud : LoopiColors.ink;
  final line = isDark ? LoopiColors.lineDark : LoopiColors.lineLight;
  // Peach passes contrast on night; on cloud a deeper shade is needed.
  final errorText = isDark ? LoopiColors.peach : LoopiColors.coralDeep;
  // Pastel lavender is a fill colour. Text, icons and borders on a surface
  // need a shade that keeps AA contrast.
  final accentText = isDark
      ? LoopiColors.lavenderLight
      : LoopiColors.lavenderDeep;

  final scheme =
      ColorScheme.fromSeed(
        seedColor: LoopiColors.lavender,
        brightness: brightness,
      ).copyWith(
        primary: LoopiColors.lavender,
        onPrimary: LoopiColors.ink,
        primaryContainer: isDark
            ? LoopiColors.lavenderSoftDark
            : LoopiColors.lavenderSoft,
        onPrimaryContainer: accentText,
        secondary: LoopiColors.lime,
        onSecondary: LoopiColors.ink,
        tertiary: accentText,
        error: errorText,
        onError: isDark ? LoopiColors.ink : Colors.white,
        surface: surface,
        onSurface: onSurface,
        surfaceContainer: isDark ? LoopiColors.nightRaised : Colors.white,
        outline: line,
        outlineVariant: line,
      );

  const controlShape = RoundedRectangleBorder(
    borderRadius: BorderRadius.all(Radius.circular(LoopiRadius.control)),
  );
  const controlSize = Size.fromHeight(LoopiSizes.control);
  const labelStyle = TextStyle(fontSize: 16, fontWeight: FontWeight.w600);

  OutlineInputBorder border(Color color, [double width = 1]) =>
      OutlineInputBorder(
        borderRadius: const BorderRadius.all(
          Radius.circular(LoopiRadius.control),
        ),
        borderSide: BorderSide(color: color, width: width),
      );

  return ThemeData(
    colorScheme: scheme,
    scaffoldBackgroundColor: surface,
    appBarTheme: AppBarTheme(
      backgroundColor: surface,
      foregroundColor: onSurface,
      elevation: 0,
      scrolledUnderElevation: 0,
    ),
    cardTheme: const CardThemeData(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.all(Radius.circular(LoopiRadius.card)),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: scheme.surfaceContainer,
      contentPadding: const EdgeInsets.symmetric(
        horizontal: LoopiSpacing.m,
        vertical: LoopiSpacing.m,
      ),
      border: border(line),
      enabledBorder: border(line),
      focusedBorder: border(accentText, 2),
      errorBorder: border(errorText),
      focusedErrorBorder: border(errorText, 2),
      errorMaxLines: 3,
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: controlSize,
        shape: controlShape,
        textStyle: labelStyle,
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        minimumSize: controlSize,
        shape: controlShape,
        foregroundColor: onSurface,
        side: BorderSide(color: line),
        textStyle: labelStyle,
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        minimumSize: const Size(48, 48),
        foregroundColor: accentText,
        textStyle: labelStyle,
      ),
    ),
    snackBarTheme: const SnackBarThemeData(behavior: SnackBarBehavior.floating),
  );
}
