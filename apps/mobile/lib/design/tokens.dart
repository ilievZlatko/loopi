import 'package:flutter/widgets.dart';

/// Brand colours. Widgets should read them through the theme.
abstract final class LoopiColors {
  static const violet = Color(0xFF6C4DFF);
  static const lime = Color(0xFFC6F135);
  static const coral = Color(0xFFFF6B5E);
  static const ink = Color(0xFF14121F);
  static const inkRaised = Color(0xFF1F1C2E);
  static const cloud = Color(0xFFF7F6FC);

  /// Field and outline borders.
  static const lineLight = Color(0xFFDDD9EC);
  static const lineDark = Color(0xFF3A3650);

  /// Error text that keeps AA contrast on light surfaces (coral is too light).
  static const coralDeep = Color(0xFFC2362B);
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

abstract final class LoopiMotion {
  static const quick = Duration(milliseconds: 150);
  static const standard = Duration(milliseconds: 250);
}
