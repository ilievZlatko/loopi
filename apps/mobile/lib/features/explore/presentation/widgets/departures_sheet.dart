import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

import '../../../../core/clock.dart';
import '../../../../design/tokens.dart';
import '../../../../l10n/app_localizations.dart';
import '../../data/departures_repository.dart';
import '../../domain/departure.dart';

/// The pull-up sheet of departures over the map.
class DeparturesSheet extends StatelessWidget {
  const DeparturesSheet({super.key});

  static const initialSize = 0.44;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return DraggableScrollableSheet(
      initialChildSize: initialSize,
      minChildSize: 0.2,
      maxChildSize: 0.88,
      snap: true,
      snapSizes: const [initialSize],
      builder: (context, controller) => DecoratedBox(
        decoration: BoxDecoration(
          color: theme.colorScheme.surfaceContainer,
          borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
          boxShadow: LoopiShadows.raised(theme.brightness),
        ),
        child: ClipRRect(
          borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
          child: CustomScrollView(
            controller: controller,
            slivers: const [
              SliverToBoxAdapter(child: _Handle()),
              SliverToBoxAdapter(child: _Header()),
              _Body(),
              SliverToBoxAdapter(child: SizedBox(height: LoopiSpacing.m)),
            ],
          ),
        ),
      ),
    );
  }
}

class _Handle extends StatelessWidget {
  const _Handle();

  @override
  Widget build(BuildContext context) => Center(
    child: Container(
      margin: const EdgeInsets.only(top: 8, bottom: 4),
      width: 36,
      height: 5,
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.outline,
        borderRadius: BorderRadius.circular(999),
      ),
    ),
  );
}

class _Header extends ConsumerWidget {
  const _Header();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final nearRider =
        ref.watch(nearbyDeparturesProvider).value?.nearRider ?? false;
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 8, 20, 4),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Semantics(
                  header: true,
                  child: Text(
                    nearRider ? l10n.nearbyDepartures : l10n.centreDepartures,
                    style: const TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 4,
                ),
                decoration: BoxDecoration(
                  border: Border.all(color: theme.colorScheme.outline),
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Text(
                  l10n.sampleTimes,
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                ),
              ),
            ],
          ),
          if (!nearRider) ...[
            const SizedBox(height: 2),
            Text(
              l10n.centreHint,
              style: TextStyle(
                fontSize: 13,
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _Body extends ConsumerWidget {
  const _Body();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final async = ref.watch(nearbyDeparturesProvider);
    // Keep showing the last list while the next minute's one loads.
    final data = async.value;
    if (data != null) {
      if (data.departures.isEmpty) {
        return _Message(
          icon: PhosphorIconsDuotone.bus,
          text: l10n.departuresEmpty,
        );
      }
      return SliverList.separated(
        itemCount: data.departures.length,
        itemBuilder: (context, i) => DepartureRow(data.departures[i]),
        separatorBuilder: (_, _) => const Divider(height: 1, indent: 20),
      );
    }
    if (async.hasError) {
      return _Message(
        icon: PhosphorIconsDuotone.warningCircle,
        text: l10n.departuresError,
        action: TextButton(
          onPressed: () => ref.invalidate(nearbyDeparturesProvider),
          child: Text(l10n.retry),
        ),
      );
    }
    return const SliverToBoxAdapter(
      child: Padding(
        padding: EdgeInsets.all(LoopiSpacing.xl),
        child: Center(child: CircularProgressIndicator()),
      ),
    );
  }
}

class _Message extends StatelessWidget {
  const _Message({required this.icon, required this.text, this.action});

  final Object icon;
  final String text;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return SliverToBoxAdapter(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(24, 24, 24, 8),
        child: Column(
          children: [
            PhosphorIcon(icon, size: 48, color: theme.colorScheme.tertiary),
            const SizedBox(height: LoopiSpacing.s),
            Text(
              text,
              textAlign: TextAlign.center,
              style: theme.textTheme.bodyLarge,
            ),
            if (action != null) ...[
              const SizedBox(height: LoopiSpacing.s),
              action!,
            ],
          ],
        ),
      ),
    );
  }
}

/// One departure: line badge, where it goes, the stop, and minutes to go.
class DepartureRow extends ConsumerWidget {
  const DepartureRow(this.departure, {super.key});

  final Departure departure;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final language = Localizations.localeOf(context).languageCode;
    final now = ref.watch(nowProvider).value ?? ref.read(clockProvider)();
    final minutes = departure.minutesFrom(now);
    final stop = departure.stop.name.of(language);
    final headsign = departure.headsign.of(language);
    final walk = departure.walk;
    final muted = TextStyle(
      fontSize: 13,
      fontWeight: FontWeight.w500,
      color: theme.colorScheme.onSurfaceVariant,
    );

    return Semantics(
      label: l10n.departureSemantics(
        departure.line.number,
        headsign,
        stop,
        minutes,
      ),
      excludeSemantics: true,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  LineBadge(departure.line),
                  const SizedBox(height: 6),
                  Text(
                    '→ $headsign',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    walk == null
                        ? stop
                        : l10n.stopWithWalk(stop, walk.inMinutes),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: muted,
                  ),
                ],
              ),
            ),
            const SizedBox(width: 12),
            Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Text(
                  minutes == 0 ? l10n.departingNow : '$minutes',
                  style: TextStyle(
                    fontSize: minutes == 0 ? 32 : 44,
                    height: 1.1,
                    fontWeight: FontWeight.w800,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
                Text(
                  minutes == 0 ? l10n.scheduled : l10n.minScheduled,
                  style: muted,
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// A line number on its own colour, with ink text in either theme.
class LineBadge extends StatelessWidget {
  const LineBadge(this.line, {super.key});

  final Line line;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
    decoration: BoxDecoration(
      color: line.color,
      borderRadius: BorderRadius.circular(8),
    ),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        const Icon(PhosphorIconsFill.bus, size: 14, color: LoopiColors.ink),
        const SizedBox(width: 4),
        Text(
          line.number,
          style: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w600,
            color: LoopiColors.ink,
          ),
        ),
      ],
    ),
  );
}
