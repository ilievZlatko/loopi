import 'dart:math' as math;

import 'package:flutter/painting.dart' show Color;

/// A point on the map, in degrees.
class GeoPoint {
  const GeoPoint(this.lat, this.lon);

  final double lat;
  final double lon;

  /// Straight-line distance in metres (haversine).
  double distanceTo(GeoPoint other) {
    const earthRadius = 6371000.0;
    double rad(double deg) => deg * math.pi / 180;
    final dLat = rad(other.lat - lat);
    final dLon = rad(other.lon - lon);
    final a =
        math.pow(math.sin(dLat / 2), 2) +
        math.cos(rad(lat)) *
            math.cos(rad(other.lat)) *
            math.pow(math.sin(dLon / 2), 2);
    return 2 * earthRadius * math.asin(math.sqrt(a));
  }

  @override
  bool operator ==(Object other) =>
      other is GeoPoint && other.lat == lat && other.lon == lon;

  @override
  int get hashCode => Object.hash(lat, lon);
}

/// Text in each app language.
class LocalizedText {
  const LocalizedText({required this.en, required this.bg});

  final String en;
  final String bg;

  String of(String languageCode) => languageCode == 'bg' ? bg : en;
}

class Stop {
  const Stop({required this.id, required this.name, required this.location});

  final String id;
  final LocalizedText name;
  final GeoPoint location;
}

class Line {
  const Line({required this.number, required this.color});

  /// What riders call it: "9", "82", "409".
  final String number;

  /// The line's badge fill. Ink text goes on it.
  final Color color;
}

/// The next departure of a line from a nearby stop.
class Departure {
  const Departure({
    required this.line,
    required this.headsign,
    required this.stop,
    required this.at,
    this.walk,
  });

  final Line line;

  /// Where the vehicle is heading.
  final LocalizedText headsign;
  final Stop stop;

  /// When it leaves the stop (UTC).
  final DateTime at;

  /// Walking time to the stop, when the rider's location is known.
  final Duration? walk;

  /// Whole minutes until it leaves, rounded up, never below zero.
  int minutesFrom(DateTime now) {
    final seconds = at.difference(now).inSeconds;
    return seconds <= 0 ? 0 : (seconds / 60).ceil();
  }
}

/// Departures near the rider, or in the city centre when their location is
/// unknown.
class NearbyDepartures {
  const NearbyDepartures({required this.departures, required this.nearRider});

  final List<Departure> departures;

  /// True when the list is for the rider's location.
  final bool nearRider;
}
