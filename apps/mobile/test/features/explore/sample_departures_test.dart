import 'package:flutter_test/flutter_test.dart';
import 'package:loopi/features/explore/data/departures_repository.dart';
import 'package:loopi/features/explore/domain/departure.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  final repo = SampleDepartures();
  final now = DateTime.utc(2026, 12, 4, 10, 0, 30);

  test('each line leaves soon, on a whole minute, in time order', () async {
    final result = await repo.nearby(now: now);

    expect(result.nearRider, isFalse);
    expect(result.departures.map((d) => d.line.number).toSet(), {
      '9',
      '82',
      '31',
      '409',
    });
    for (final d in result.departures) {
      expect(d.at.isBefore(now), isFalse);
      expect(d.at.difference(now), lessThan(const Duration(minutes: 20)));
      expect(d.at.second, 0);
      expect(d.walk, isNull);
    }
    final times = result.departures.map((d) => d.at).toList();
    expect(times, [...times]..sort());
  });

  test('times never run out or go negative as the clock moves', () async {
    for (var minute = 0; minute < 24 * 60; minute += 7) {
      final t = now.add(Duration(minutes: minute));
      final result = await repo.nearby(now: t);
      for (final d in result.departures) {
        expect(d.minutesFrom(t), inInclusiveRange(0, 20));
      }
    }
  });

  test('minutesFrom rounds up and stops at zero', () {
    final d = Departure(
      line: const Line(number: '9', color: Color(0xFFFFCBAE)),
      headsign: const LocalizedText(en: 'A', bg: 'А'),
      stop: SampleDepartures.cathedral,
      at: now.add(const Duration(seconds: 61)),
    );
    expect(d.minutesFrom(now), 2);
    expect(d.minutesFrom(now.add(const Duration(seconds: 60))), 1);
    expect(d.minutesFrom(now.add(const Duration(minutes: 5))), 0);
  });

  test('a rider near the stops gets walking times', () async {
    final result = await repo.nearby(
      from: const GeoPoint(43.2050, 27.9100),
      now: now,
    );
    expect(result.nearRider, isTrue);
    final nine = result.departures.firstWhere((d) => d.line.number == '9');
    expect(nine.walk, const Duration(minutes: 1));
  });

  test('walks over 30 minutes are not shown', () {
    // Galata, across the bay: well over 2 km.
    expect(
      SampleDepartures.walkTime(
        const GeoPoint(43.1700, 27.9300),
        SampleDepartures.opera.location,
      ),
      isNull,
    );
  });

  test('distance is about right', () {
    // The two sample stops are roughly 210 m apart.
    final d = SampleDepartures.cathedral.location.distanceTo(
      SampleDepartures.opera.location,
    );
    expect(d, closeTo(210, 20));
  });
}
