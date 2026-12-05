import 'package:flutter/painting.dart' show Color;
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/clock.dart';
import '../domain/departure.dart';
import 'location.dart';

/// Where departures come from. The sample one stands in until the API serves
/// real timetables.
abstract interface class DeparturesRepository {
  /// The next departure of each line near [from], or in the city centre when
  /// [from] is null.
  Future<NearbyDepartures> nearby({GeoPoint? from, required DateTime now});
}

final departuresRepositoryProvider = Provider<DeparturesRepository>(
  (ref) => SampleDepartures(),
);

/// Departures for the home screen. Reloads once a minute and when the rider's
/// location changes.
final nearbyDeparturesProvider = FutureProvider<NearbyDepartures>((ref) {
  final now = ref.watch(currentMinuteProvider);
  final from = ref.watch(myLocationProvider.select((s) => s.point));
  return ref.watch(departuresRepositoryProvider).nearby(from: from, now: now);
});

/// Made-up departures, labelled "Sample times" on screen. They repeat on
/// fixed headways, so they are always in the future and never run out.
class SampleDepartures implements DeparturesRepository {
  /// Walking speed for the "N min walk" estimate, allowing for street detours.
  static const _metresPerMinute = 65.0;

  /// Walks longer than this aren't "nearby", so the time isn't shown.
  static const maxWalk = Duration(minutes: 30);

  static const cathedral = Stop(
    id: 'sample-cathedral',
    name: LocalizedText(en: 'Cathedral', bg: 'Катедралата'),
    location: GeoPoint(43.2047, 27.9106),
  );
  static const opera = Stop(
    id: 'sample-opera',
    name: LocalizedText(en: 'Opera', bg: 'Операта'),
    location: GeoPoint(43.2046, 27.9132),
  );

  static const stops = [cathedral, opera];

  static const _services = [
    _Service(
      Line(number: '9', color: Color(0xFFFFCBAE)),
      LocalizedText(en: 'Central Post', bg: 'Централна поща'),
      cathedral,
      headway: 12,
      offset: 4,
    ),
    _Service(
      Line(number: '82', color: Color(0xFFBCD9F5)),
      LocalizedText(en: 'Sea Garden', bg: 'Морска градина'),
      cathedral,
      headway: 15,
      offset: 9,
    ),
    _Service(
      Line(number: '31', color: Color(0xFFAEE2D9)),
      LocalizedText(en: 'St Constantine', bg: 'Св. Константин'),
      opera,
      headway: 20,
      offset: 12,
    ),
    _Service(
      Line(number: '409', color: Color(0xFFF7BCD2)),
      LocalizedText(en: 'Vladislavovo', bg: 'Владиславово'),
      opera,
      headway: 20,
      offset: 15,
    ),
  ];

  @override
  Future<NearbyDepartures> nearby({
    GeoPoint? from,
    required DateTime now,
  }) async {
    final departures = [
      for (final s in _services)
        Departure(
          line: s.line,
          headsign: s.headsign,
          stop: s.stop,
          at: s.nextAfter(now),
          walk: from == null ? null : walkTime(from, s.stop.location),
        ),
    ]..sort((a, b) => a.at.compareTo(b.at));
    return NearbyDepartures(departures: departures, nearRider: from != null);
  }

  /// The walk from [from] to [to], or null when it's too long to be nearby.
  static Duration? walkTime(GeoPoint from, GeoPoint to) {
    final minutes = (from.distanceTo(to) / _metresPerMinute).ceil();
    final walk = Duration(minutes: minutes < 1 ? 1 : minutes);
    return walk > maxWalk ? null : walk;
  }
}

class _Service {
  const _Service(
    this.line,
    this.headsign,
    this.stop, {
    required this.headway,
    required this.offset,
  });

  final Line line;
  final LocalizedText headsign;
  final Stop stop;

  /// Minutes between departures.
  final int headway;

  /// Minutes past each headway when it leaves.
  final int offset;

  /// The first departure at or after [now], on a whole minute.
  DateTime nextAfter(DateTime now) {
    final minute = (now.millisecondsSinceEpoch / 60000).ceil();
    final wait = (offset - minute) % headway;
    return DateTime.fromMillisecondsSinceEpoch(
      (minute + wait) * 60000,
      isUtc: true,
    );
  }
}
