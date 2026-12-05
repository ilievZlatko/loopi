import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:loopi/features/explore/data/location.dart';
import 'package:loopi/features/explore/domain/departure.dart';

import '../../helpers/fakes.dart';

void main() {
  late FakeLocationService service;
  late ProviderContainer container;

  setUp(() {
    service = FakeLocationService();
    container = ProviderContainer(
      overrides: [locationServiceProvider.overrideWithValue(service)],
    );
    addTearDown(container.dispose);
  });

  Future<LocateResult> locate() =>
      container.read(myLocationProvider.notifier).locate();
  GeoPoint? point() => container.read(myLocationProvider).point;

  test('asks for access the first time, then finds the rider', () async {
    expect(await locate(), LocateResult.found);
    expect(service.requests, 1);
    expect(point(), nearCathedral);

    // Already granted: no second prompt.
    expect(await locate(), LocateResult.found);
    expect(service.requests, 1);
  });

  test('a refusal leaves the location unknown', () async {
    service.afterRequest = LocationAccess.denied;
    expect(await locate(), LocateResult.denied);
    expect(point(), isNull);
    expect(container.read(myLocationProvider).locating, isFalse);
  });

  test('a lasting refusal does not ask again', () async {
    service.accessNow = LocationAccess.deniedForever;
    expect(await locate(), LocateResult.deniedForever);
    expect(service.requests, 0);
  });

  test('location services off', () async {
    service.accessNow = LocationAccess.serviceOff;
    expect(await locate(), LocateResult.serviceOff);
    expect(service.requests, 0);
  });

  test('a rider outside Varna is not placed on the map', () async {
    service.position = const GeoPoint(42.6977, 23.3219); // Sofia
    expect(await locate(), LocateResult.outsideArea);
    expect(point(), isNull);
  });

  test('an error keeps the last known location', () async {
    await locate();
    service.error = Exception('timeout');
    expect(await locate(), LocateResult.failed);
    expect(point(), nearCathedral);
  });
}
