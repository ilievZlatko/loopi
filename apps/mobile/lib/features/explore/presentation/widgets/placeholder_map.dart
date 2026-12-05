import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../../../../design/map_colors.dart';
import '../../domain/departure.dart';

/// A hand-drawn sketch of central Varna, standing in for the real map until
/// a map package is chosen. Shows the sample stops and the rider's dot.
class PlaceholderMap extends StatelessWidget {
  const PlaceholderMap({
    super.key,
    required this.stops,
    required this.semanticLabel,
    required this.seaLabel,
    required this.parkLabel,
    this.rider,
  });

  final List<Stop> stops;
  final GeoPoint? rider;
  final String semanticLabel;
  final String seaLabel;
  final String parkLabel;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Semantics(
      label: semanticLabel,
      image: true,
      child: CustomPaint(
        size: Size.infinite,
        painter: _MapPainter(
          colors: MapColors.of(context),
          stopFill: scheme.surfaceContainer,
          stopStroke: scheme.onSurface,
          rider: rider,
          riderColor: scheme.tertiary,
          stops: [for (final s in stops) s.location],
          seaLabel: seaLabel,
          parkLabel: parkLabel,
          textDirection: Directionality.of(context),
        ),
      ),
    );
  }
}

class _MapPainter extends CustomPainter {
  _MapPainter({
    required this.colors,
    required this.stopFill,
    required this.stopStroke,
    required this.rider,
    required this.riderColor,
    required this.stops,
    required this.seaLabel,
    required this.parkLabel,
    required this.textDirection,
  });

  final MapColors colors;
  final Color stopFill;
  final Color stopStroke;
  final GeoPoint? rider;
  final Color riderColor;
  final List<GeoPoint> stops;
  final String seaLabel;
  final String parkLabel;
  final TextDirection textDirection;

  /// The map centres here: east of the sample stops, so the coast shows.
  static const _centre = GeoPoint(43.2035, 27.9185);

  /// Metres per degree at Varna's latitude.
  static const _mPerLat = 111000.0;
  static final _mPerLon = 111320.0 * math.cos(43.2 * math.pi / 180);

  static const _sea = [
    GeoPoint(43.240, 27.948),
    GeoPoint(43.212, 27.938),
    GeoPoint(43.203, 27.931),
    GeoPoint(43.197, 27.922),
    GeoPoint(43.194, 27.910),
    GeoPoint(43.192, 27.895),
    GeoPoint(43.189, 27.870),
    GeoPoint(43.150, 27.850),
    GeoPoint(43.150, 28.050),
    GeoPoint(43.240, 28.050),
  ];

  static const _park = [
    GeoPoint(43.218, 27.940),
    GeoPoint(43.212, 27.938),
    GeoPoint(43.203, 27.931),
    GeoPoint(43.197, 27.922),
    GeoPoint(43.1985, 27.9185),
    GeoPoint(43.2045, 27.9245),
    GeoPoint(43.2125, 27.9305),
    GeoPoint(43.218, 27.933),
  ];

  static const _mainRoads = [
    [GeoPoint(43.2052, 27.880), GeoPoint(43.2052, 27.9255)],
    [GeoPoint(43.225, 27.9106), GeoPoint(43.1965, 27.9106)],
    [GeoPoint(43.2047, 27.9106), GeoPoint(43.220, 27.931)],
    [GeoPoint(43.2135, 27.880), GeoPoint(43.2125, 27.9305)],
    [GeoPoint(43.1955, 27.880), GeoPoint(43.1985, 27.9185)],
  ];

  static const _minorRoads = [
    [GeoPoint(43.2005, 27.888), GeoPoint(43.2005, 27.9200)],
    [GeoPoint(43.2090, 27.885), GeoPoint(43.2090, 27.9270)],
    [GeoPoint(43.2170, 27.890), GeoPoint(43.2170, 27.9340)],
    [GeoPoint(43.225, 27.9000), GeoPoint(43.1960, 27.9000)],
    [GeoPoint(43.225, 27.9200), GeoPoint(43.2000, 27.9200)],
    [GeoPoint(43.225, 27.8900), GeoPoint(43.1950, 27.8900)],
    [GeoPoint(43.2047, 27.9106), GeoPoint(43.1960, 27.9010)],
  ];

  late Offset Function(GeoPoint) _project;

  @override
  void paint(Canvas canvas, Size size) {
    // About 2.4 km across the screen, centred above the departures sheet.
    final pxPerMetre = size.width / 2400;
    final origin = Offset(size.width / 2, size.height * 0.34);
    _project = (p) =>
        origin +
        Offset(
          (p.lon - _centre.lon) * _mPerLon * pxPerMetre,
          (_centre.lat - p.lat) * _mPerLat * pxPerMetre,
        );

    canvas.drawRect(Offset.zero & size, Paint()..color = colors.land);
    canvas.drawPath(_polygon(_sea), Paint()..color = colors.water);
    canvas.drawPath(_polygon(_park), Paint()..color = colors.park);

    final road = Paint()
      ..color = colors.road
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round;
    for (final line in _minorRoads) {
      canvas.drawPath(_polyline(line), road..strokeWidth = 5);
    }
    for (final line in _mainRoads) {
      canvas.drawPath(_polyline(line), road..strokeWidth = 10);
    }

    _label(canvas, parkLabel, _project(const GeoPoint(43.2010, 27.9235)));
    _label(
      canvas,
      seaLabel,
      _project(const GeoPoint(43.1975, 27.9290)),
      italic: true,
    );

    for (final stop in stops) {
      final c = _project(stop);
      canvas
        ..drawCircle(c, 7, Paint()..color = stopFill)
        ..drawCircle(
          c,
          7,
          Paint()
            ..color = stopStroke
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2.5,
        );
    }

    final r = rider;
    if (r != null) {
      final c = _project(r);
      canvas
        ..drawCircle(c, 22, Paint()..color = riderColor.withValues(alpha: 0.18))
        ..drawCircle(c, 10, Paint()..color = stopFill)
        ..drawCircle(c, 7, Paint()..color = riderColor);
    }
  }

  Path _polygon(List<GeoPoint> points) => _polyline(points)..close();

  Path _polyline(List<GeoPoint> points) {
    final path = Path();
    for (final (i, p) in points.indexed) {
      final o = _project(p);
      i == 0 ? path.moveTo(o.dx, o.dy) : path.lineTo(o.dx, o.dy);
    }
    return path;
  }

  void _label(Canvas canvas, String text, Offset at, {bool italic = false}) {
    final painter = TextPainter(
      text: TextSpan(
        text: text,
        style: TextStyle(
          color: colors.label,
          fontSize: 12,
          fontWeight: FontWeight.w600,
          fontStyle: italic ? FontStyle.italic : FontStyle.normal,
        ),
      ),
      textDirection: textDirection,
    )..layout();
    painter.paint(canvas, at - Offset(painter.width / 2, painter.height / 2));
    painter.dispose();
  }

  @override
  bool shouldRepaint(_MapPainter old) =>
      old.colors != colors ||
      old.rider != rider ||
      old.riderColor != riderColor ||
      old.seaLabel != seaLabel ||
      old.parkLabel != parkLabel;
}
