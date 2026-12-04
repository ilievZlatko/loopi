import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

/// The "Ring stop" mark: an open ring with a stop dot in its gap.
///
/// [progress] runs from 0 (nothing drawn) to 1 (the finished mark). The ring
/// draws itself over the first 70 %, then the dot drops into the gap.
class LoopiMark extends StatelessWidget {
  const LoopiMark({super.key, this.size = 80, this.progress = 1});

  final double size;
  final double progress;

  @override
  Widget build(BuildContext context) {
    final colors = LogoColors.of(context);
    return SizedBox.square(
      dimension: size,
      child: CustomPaint(
        painter: _MarkPainter(
          ring: colors.ring,
          dot: colors.dot,
          progress: progress.clamp(0, 1),
        ),
      ),
    );
  }
}

/// The wordmark "loopi", with the i-dot drawn as the stop dot.
class LoopiWordmark extends StatelessWidget {
  const LoopiWordmark({super.key, this.fontSize = 64});

  final double fontSize;

  @override
  Widget build(BuildContext context) {
    final colors = LogoColors.of(context);
    final style = TextStyle(
      fontSize: fontSize,
      fontWeight: FontWeight.w800,
      letterSpacing: -0.04 * fontSize,
      height: 1,
      color: colors.text,
    );
    final dot = fontSize * 0.19;
    // The dotless i (ı) carries the baseline; the dot sits above it.
    return Text.rich(
      TextSpan(
        style: style,
        children: [
          const TextSpan(text: 'loop'),
          WidgetSpan(
            alignment: PlaceholderAlignment.baseline,
            baseline: TextBaseline.alphabetic,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: dot,
                  height: dot,
                  decoration: BoxDecoration(
                    color: colors.dot,
                    shape: BoxShape.circle,
                  ),
                ),
                SizedBox(height: fontSize * 0.04),
                Text('ı', style: style),
              ],
            ),
          ),
        ],
      ),
      semanticsLabel: 'loopi',
    );
  }
}

/// Logo colours: ink ring and lavender dot on light backgrounds; lavender
/// ring and lime dot on dark ones.
class LogoColors {
  const LogoColors({required this.ring, required this.dot, required this.text});

  factory LogoColors.of(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final dark = Theme.of(context).brightness == Brightness.dark;
    return LogoColors(
      ring: dark ? scheme.primary : scheme.onSurface,
      dot: dark ? scheme.secondary : scheme.primary,
      text: scheme.onSurface,
    );
  }

  final Color ring;
  final Color dot;
  final Color text;
}

class _MarkPainter extends CustomPainter {
  const _MarkPainter({
    required this.ring,
    required this.dot,
    required this.progress,
  });

  final Color ring;
  final Color dot;
  final double progress;

  // Geometry on a 96-unit grid, matching the Figma component.
  static const _grid = 96.0;
  static const _radius = 34.0;
  static const _stroke = 16.0;
  static const _dotRadius = 10.0;
  static const _start = -10 * math.pi / 180;
  static const _sweep = 290 * math.pi / 180;
  static const _dotAngle = -45 * math.pi / 180;

  @override
  void paint(Canvas canvas, Size size) {
    final scale = size.width / _grid;
    canvas.scale(scale);
    const center = Offset(_grid / 2, _grid / 2);

    final ringT = Curves.easeInOutCubic.transform(
      (progress / 0.7).clamp(0.0, 1.0),
    );
    if (ringT > 0) {
      canvas.drawArc(
        Rect.fromCircle(center: center, radius: _radius),
        _start,
        _sweep * ringT,
        false,
        Paint()
          ..color = ring
          ..style = PaintingStyle.stroke
          ..strokeWidth = _stroke
          ..strokeCap = StrokeCap.round,
      );
    }

    final dotT = ((progress - 0.7) / 0.3).clamp(0.0, 1.0);
    if (dotT > 0) {
      final drop = Curves.easeOutBack.transform(dotT);
      final target =
          center + Offset(math.cos(_dotAngle), math.sin(_dotAngle)) * _radius;
      canvas.drawCircle(
        target.translate(0, -14 * (1 - drop)),
        _dotRadius * drop.clamp(0.0, 1.2),
        Paint()..color = dot,
      );
    }
  }

  @override
  bool shouldRepaint(_MarkPainter old) =>
      old.progress != progress || old.ring != ring || old.dot != dot;
}
