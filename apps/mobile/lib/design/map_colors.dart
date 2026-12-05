import 'package:material_ui/material_ui.dart';

import 'tokens.dart';

/// Map colours for the current theme. Read with `MapColors.of(context)`.
@immutable
class MapColors extends ThemeExtension<MapColors> {
  const MapColors({
    required this.land,
    required this.road,
    required this.water,
    required this.park,
    required this.label,
  });

  factory MapColors.forBrightness(Brightness brightness) =>
      brightness == Brightness.dark
      ? const MapColors(
          land: LoopiMapPalette.landDark,
          road: LoopiMapPalette.roadDark,
          water: LoopiMapPalette.waterDark,
          park: LoopiMapPalette.parkDark,
          label: LoopiColors.cloudMuted,
        )
      : const MapColors(
          land: LoopiMapPalette.landLight,
          road: LoopiMapPalette.roadLight,
          water: LoopiMapPalette.waterLight,
          park: LoopiMapPalette.parkLight,
          label: LoopiColors.inkMuted,
        );

  static MapColors of(BuildContext context) =>
      Theme.of(context).extension<MapColors>() ??
      MapColors.forBrightness(Theme.of(context).brightness);

  final Color land;
  final Color road;
  final Color water;
  final Color park;
  final Color label;

  @override
  MapColors copyWith({
    Color? land,
    Color? road,
    Color? water,
    Color? park,
    Color? label,
  }) => MapColors(
    land: land ?? this.land,
    road: road ?? this.road,
    water: water ?? this.water,
    park: park ?? this.park,
    label: label ?? this.label,
  );

  @override
  MapColors lerp(MapColors? other, double t) {
    if (other == null) return this;
    return MapColors(
      land: Color.lerp(land, other.land, t)!,
      road: Color.lerp(road, other.road, t)!,
      water: Color.lerp(water, other.water, t)!,
      park: Color.lerp(park, other.park, t)!,
      label: Color.lerp(label, other.label, t)!,
    );
  }
}
