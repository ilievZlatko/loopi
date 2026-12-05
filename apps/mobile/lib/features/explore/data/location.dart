import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';

import '../domain/departure.dart';

enum LocationAccess { granted, denied, deniedForever, serviceOff }

/// The device's location. Tests override [locationServiceProvider].
abstract interface class LocationService {
  /// Whether the app may read the location now, without asking.
  Future<LocationAccess> access();

  /// Asks the rider for access (the system prompt), then reports the result.
  Future<LocationAccess> requestAccess();

  Future<GeoPoint> current();

  /// Opens the app's page in system settings, where access can be granted.
  Future<void> openAppSettings();

  /// Opens the system location settings, to turn location services on.
  Future<void> openLocationSettings();
}

final locationServiceProvider = Provider<LocationService>(
  (ref) => GeolocatorLocationService(),
);

class GeolocatorLocationService implements LocationService {
  @override
  Future<LocationAccess> access() async {
    if (!await Geolocator.isLocationServiceEnabled()) {
      return LocationAccess.serviceOff;
    }
    return _access(await Geolocator.checkPermission());
  }

  @override
  Future<LocationAccess> requestAccess() async =>
      _access(await Geolocator.requestPermission());

  @override
  Future<GeoPoint> current() async {
    final position = await Geolocator.getCurrentPosition(
      locationSettings: const LocationSettings(
        accuracy: LocationAccuracy.medium,
        timeLimit: Duration(seconds: 15),
      ),
    );
    return GeoPoint(position.latitude, position.longitude);
  }

  @override
  Future<void> openAppSettings() => Geolocator.openAppSettings();

  @override
  Future<void> openLocationSettings() => Geolocator.openLocationSettings();

  static LocationAccess _access(LocationPermission permission) =>
      switch (permission) {
        LocationPermission.always ||
        LocationPermission.whileInUse => LocationAccess.granted,
        LocationPermission.deniedForever => LocationAccess.deniedForever,
        LocationPermission.denied ||
        LocationPermission.unableToDetermine => LocationAccess.denied,
      };
}

/// What happened when the rider tapped "my location".
enum LocateResult {
  found,
  outsideArea,
  denied,
  deniedForever,
  serviceOff,
  failed,
}

class MyLocationState {
  const MyLocationState({this.point, this.locating = false});

  /// The rider's location, kept only while it is inside the service area.
  final GeoPoint? point;
  final bool locating;
}

/// The rider's location, found only when they ask for it. Never logged.
final myLocationProvider =
    NotifierProvider<MyLocationController, MyLocationState>(
      MyLocationController.new,
    );

class MyLocationController extends Notifier<MyLocationState> {
  /// Loopi covers Varna: roughly the city and its suburbs.
  static bool inServiceArea(GeoPoint p) =>
      p.lat > 43.13 && p.lat < 43.30 && p.lon > 27.75 && p.lon < 28.08;

  @override
  MyLocationState build() => const MyLocationState();

  Future<LocateResult> locate() async {
    if (state.locating) return LocateResult.failed;
    final service = ref.read(locationServiceProvider);
    final previous = state.point;
    state = MyLocationState(point: previous, locating: true);
    try {
      var access = await service.access();
      if (access == LocationAccess.denied) {
        access = await service.requestAccess();
      }
      switch (access) {
        case LocationAccess.granted:
          break;
        case LocationAccess.denied:
          state = MyLocationState(point: previous);
          return LocateResult.denied;
        case LocationAccess.deniedForever:
          state = MyLocationState(point: previous);
          return LocateResult.deniedForever;
        case LocationAccess.serviceOff:
          state = MyLocationState(point: previous);
          return LocateResult.serviceOff;
      }
      final point = await service.current();
      if (!inServiceArea(point)) {
        state = const MyLocationState();
        return LocateResult.outsideArea;
      }
      state = MyLocationState(point: point);
      return LocateResult.found;
    } on Object {
      state = MyLocationState(point: previous);
      return LocateResult.failed;
    }
  }
}
