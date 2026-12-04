import 'package:material_ui/material_ui.dart';

import 'tokens.dart';

/// Builds the light or dark Loopi theme.
ThemeData loopiTheme(Brightness brightness) {
  final isDark = brightness == Brightness.dark;
  final surface = isDark ? LoopiColors.ink : LoopiColors.cloud;
  final onSurface = isDark ? LoopiColors.cloud : LoopiColors.ink;

  final scheme =
      ColorScheme.fromSeed(
        seedColor: LoopiColors.violet,
        brightness: brightness,
      ).copyWith(
        primary: LoopiColors.violet,
        onPrimary: Colors.white,
        secondary: LoopiColors.lime,
        onSecondary: LoopiColors.ink,
        error: LoopiColors.coral,
        onError: LoopiColors.ink,
        surface: surface,
        onSurface: onSurface,
        surfaceContainer: isDark ? LoopiColors.inkRaised : Colors.white,
      );

  return ThemeData(
    colorScheme: scheme,
    scaffoldBackgroundColor: surface,
    cardTheme: const CardThemeData(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.all(Radius.circular(LoopiRadius.card)),
      ),
    ),
  );
}
