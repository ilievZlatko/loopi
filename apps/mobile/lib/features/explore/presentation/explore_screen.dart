import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

import '../../../design/tokens.dart';
import '../../../l10n/app_localizations.dart';
import '../data/departures_repository.dart';
import '../data/location.dart';
import 'widgets/departures_sheet.dart';
import 'widgets/placeholder_map.dart';

/// Home: the map, the "Where to?" bar, saved places and nearby departures.
class ExploreScreen extends ConsumerWidget {
  const ExploreScreen({super.key});

  static const path = '/';

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final rider = ref.watch(myLocationProvider.select((s) => s.point));

    return Scaffold(
      body: Stack(
        children: [
          Positioned.fill(
            child: PlaceholderMap(
              stops: SampleDepartures.stops,
              rider: rider,
              semanticLabel: l10n.mapSemantics,
              seaLabel: l10n.mapBlackSea,
              parkLabel: l10n.mapSeaGarden,
            ),
          ),
          SafeArea(
            bottom: false,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Padding(
                  padding: EdgeInsets.fromLTRB(16, 8, 16, 12),
                  child: _WhereToBar(),
                ),
                const _SavedPlaces(),
                const SizedBox(height: 12),
                Align(
                  alignment: AlignmentDirectional.centerEnd,
                  child: Padding(
                    padding: const EdgeInsetsDirectional.only(end: 16),
                    child: const _LocateButton(),
                  ),
                ),
              ],
            ),
          ),
          const DeparturesSheet(),
        ],
      ),
    );
  }
}

void _comingSoon(BuildContext context, String message) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(message)));
}

class _WhereToBar extends ConsumerWidget {
  const _WhereToBar();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final located =
        ref.watch(myLocationProvider.select((s) => s.point)) != null;

    return DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        boxShadow: LoopiShadows.raised(theme.brightness),
      ),
      child: Material(
        color: theme.colorScheme.surfaceContainer,
        borderRadius: BorderRadius.circular(24),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => _comingSoon(context, l10n.journeysComingSoon),
          child: Padding(
            padding: const EdgeInsetsDirectional.fromSTEB(20, 10, 10, 10),
            child: Row(
              children: [
                const Icon(PhosphorIconsRegular.magnifyingGlass, size: 26),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        l10n.whereTo,
                        style: const TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      Text(
                        located ? l10n.fromMyLocation : l10n.fromCityCentre,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w500,
                          color: theme.colorScheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 14),
                Container(
                  width: 56,
                  height: 56,
                  decoration: BoxDecoration(
                    color: theme.colorScheme.primary,
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Icon(
                    PhosphorIconsRegular.arrowBendUpRight,
                    size: 26,
                    color: theme.colorScheme.onPrimary,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _SavedPlaces extends StatelessWidget {
  const _SavedPlaces();

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final places = [
      (PhosphorIconsRegular.house, l10n.placeHome),
      (PhosphorIconsRegular.graduationCap, l10n.placeSchool),
      (PhosphorIconsRegular.barbell, l10n.placeGym),
    ];
    return SizedBox(
      height: 48,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: places.length,
        separatorBuilder: (_, _) => const SizedBox(width: 8),
        itemBuilder: (context, i) => Center(
          child: _PlaceChip(
            icon: places[i].$1,
            label: places[i].$2,
            onTap: () => _comingSoon(context, l10n.placesComingSoon),
          ),
        ),
      ),
    );
  }
}

class _PlaceChip extends StatelessWidget {
  const _PlaceChip({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final shape = StadiumBorder(side: BorderSide(color: scheme.outline));
    return Material(
      color: scheme.surfaceContainer,
      shape: shape,
      child: InkWell(
        customBorder: shape,
        onTap: onTap,
        // 40 tall in the design; the tap area grows to 48.
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 40),
          child: Padding(
            padding: const EdgeInsetsDirectional.fromSTEB(14, 10, 16, 10),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(icon, size: 18),
                const SizedBox(width: 8),
                Text(
                  label,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _LocateButton extends ConsumerWidget {
  const _LocateButton();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final state = ref.watch(myLocationProvider);
    final located = state.point != null;

    return DecoratedBox(
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        boxShadow: LoopiShadows.raised(theme.brightness),
      ),
      child: Material(
        color: theme.colorScheme.surfaceContainer,
        shape: const CircleBorder(),
        child: IconButton(
          tooltip: l10n.myLocation,
          constraints: const BoxConstraints.tightFor(width: 48, height: 48),
          onPressed: state.locating ? null : () => _locate(context, ref),
          icon: state.locating
              ? const SizedBox.square(
                  dimension: 20,
                  child: CircularProgressIndicator(strokeWidth: 2.5),
                )
              : Icon(
                  located
                      ? PhosphorIconsFill.navigationArrow
                      : PhosphorIconsRegular.navigationArrow,
                  size: 22,
                  color: located
                      ? theme.colorScheme.tertiary
                      : theme.colorScheme.onSurface,
                ),
        ),
      ),
    );
  }

  Future<void> _locate(BuildContext context, WidgetRef ref) async {
    final l10n = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final service = ref.read(locationServiceProvider);
    final result = await ref.read(myLocationProvider.notifier).locate();

    final (String? message, SnackBarAction? action) = switch (result) {
      LocateResult.found => (null, null),
      LocateResult.outsideArea => (l10n.locationOutsideArea, null),
      LocateResult.denied => (l10n.locationDenied, null),
      LocateResult.deniedForever => (
        l10n.locationDenied,
        SnackBarAction(
          label: l10n.openSettings,
          onPressed: service.openAppSettings,
        ),
      ),
      LocateResult.serviceOff => (
        l10n.locationServiceOff,
        SnackBarAction(
          label: l10n.openSettings,
          onPressed: service.openLocationSettings,
        ),
      ),
      LocateResult.failed => (l10n.locationFailed, null),
    };
    if (message == null) return;
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message), action: action));
  }
}
