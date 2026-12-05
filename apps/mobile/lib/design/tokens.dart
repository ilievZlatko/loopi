import 'package:flutter/widgets.dart';

/// Brand colours: a soft pastel palette with dark ink text on every pastel.
/// Widgets should read them through the theme.
abstract final class LoopiColors {
  /// Primary fills: buttons, selected states, brand moments. Ink text on it.
  static const lavender = Color(0xFFB5A8FF);

  /// Lavender for text, icons and borders on light surfaces (AA on white).
  static const lavenderDeep = Color(0xFF5A4BC2);

  /// Lavender for text and icons on dark surfaces.
  static const lavenderLight = Color(0xFFCFC6FF);

  /// Tinted backgrounds: selected tab, chips, info rows.
  static const lavenderSoft = Color(0xFFEFEBFF);
  static const lavenderSoftDark = Color(0xFF2D2845);

  /// Success and the active ticket. Ink text on it.
  static const lime = Color(0xFFDCF2A4);

  /// Warnings and expiry. Ink text on it.
  static const peach = Color(0xFFFFC2B8);

  /// Text on light surfaces and on every pastel.
  static const ink = Color(0xFF2A2738);

  /// Dark theme background and raised surfaces.
  static const night = Color(0xFF17151F);
  static const nightRaised = Color(0xFF211E2C);

  /// Light theme background, and text on dark surfaces.
  static const cloud = Color(0xFFF8F6FB);

  /// Secondary text: subtitles, hints, captions.
  static const inkMuted = Color(0xFF6B6780);
  static const cloudMuted = Color(0xFFB4AFC4);

  /// Field and outline borders.
  static const lineLight = Color(0xFFE7E3F0);
  static const lineDark = Color(0xFF363244);

  /// Error text that keeps AA contrast on light surfaces (peach is too light).
  static const coralDeep = Color(0xFFC2362B);
}

/// Muted map colours, so line badges and the rider's dot stand out.
abstract final class LoopiMapPalette {
  static const landLight = Color(0xFFF2F0F6);
  static const landDark = Color(0xFF1D1A27);
  static const roadLight = Color(0xFFFFFFFF);
  static const roadDark = Color(0xFF2E2A3D);
  static const waterLight = Color(0xFFD3E8F3);
  static const waterDark = Color(0xFF1C3442);
  static const parkLight = Color(0xFFE5F1D6);
  static const parkDark = Color(0xFF233229);
}

abstract final class LoopiSpacing {
  static const xs = 4.0;
  static const s = 8.0;
  static const m = 16.0;
  static const l = 24.0;
  static const xl = 32.0;
}

abstract final class LoopiRadius {
  static const control = 16.0;
  static const card = 20.0;
}

abstract final class LoopiSizes {
  /// Height of primary buttons and text fields; above the 48 dp minimum.
  static const control = 56.0;
}

abstract final class LoopiShadows {
  /// Controls floating over the map: the search bar, buttons, the sheet.
  static List<BoxShadow> raised(Brightness brightness) => [
    BoxShadow(
      color: brightness == Brightness.dark
          ? const Color(0x66000000)
          : const Color(0x1F14121F),
      offset: const Offset(0, 4),
      blurRadius: 16,
    ),
  ];
}

abstract final class LoopiMotion {
  static const quick = Duration(milliseconds: 150);
  static const standard = Duration(milliseconds: 250);
}
