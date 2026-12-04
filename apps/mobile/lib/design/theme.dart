import 'package:material_ui/material_ui.dart';

import 'tokens.dart';

/// Builds the light or dark Loopi theme.
ThemeData loopiTheme(Brightness brightness) {
  final isDark = brightness == Brightness.dark;
  final surface = isDark ? LoopiColors.ink : LoopiColors.cloud;
  final onSurface = isDark ? LoopiColors.cloud : LoopiColors.ink;
  final line = isDark ? LoopiColors.lineDark : LoopiColors.lineLight;
  // Coral passes contrast on ink; on cloud a deeper shade is needed.
  final errorText = isDark ? LoopiColors.coral : LoopiColors.coralDeep;

  final scheme =
      ColorScheme.fromSeed(
        seedColor: LoopiColors.violet,
        brightness: brightness,
      ).copyWith(
        primary: LoopiColors.violet,
        onPrimary: Colors.white,
        secondary: LoopiColors.lime,
        onSecondary: LoopiColors.ink,
        error: errorText,
        onError: isDark ? LoopiColors.ink : Colors.white,
        surface: surface,
        onSurface: onSurface,
        surfaceContainer: isDark ? LoopiColors.inkRaised : Colors.white,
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
      focusedBorder: border(LoopiColors.violet, 2),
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
        textStyle: labelStyle,
      ),
    ),
    snackBarTheme: const SnackBarThemeData(behavior: SnackBarBehavior.floating),
  );
}
