import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

import '../l10n/app_localizations.dart';

/// The four tabs: Explore, Lines, Tickets and Me. Each keeps its own
/// navigation stack.
class HomeShell extends StatelessWidget {
  const HomeShell({super.key, required this.shell});

  final StatefulNavigationShell shell;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      body: shell,
      bottomNavigationBar: LoopiTabBar(
        currentIndex: shell.currentIndex,
        // Tapping the open tab again takes it back to its first screen.
        onTap: (i) =>
            shell.goBranch(i, initialLocation: i == shell.currentIndex),
        items: [
          (
            PhosphorIconsRegular.compass,
            PhosphorIconsFill.compass,
            l10n.tabExplore,
          ),
          (PhosphorIconsRegular.path, PhosphorIconsFill.path, l10n.tabLines),
          (
            PhosphorIconsRegular.ticket,
            PhosphorIconsFill.ticket,
            l10n.tabTickets,
          ),
          (PhosphorIconsRegular.user, PhosphorIconsFill.user, l10n.tabMe),
        ],
      ),
    );
  }
}

/// The tab bar from the designs: Regular icons, Fill for the open tab, and
/// colour kept for content rather than chrome.
class LoopiTabBar extends StatelessWidget {
  const LoopiTabBar({
    super.key,
    required this.currentIndex,
    required this.onTap,
    required this.items,
  });

  final int currentIndex;
  final ValueChanged<int> onTap;

  /// Icon, selected icon and label for each tab.
  final List<(IconData, IconData, String)> items;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: scheme.surfaceContainer,
      child: DecoratedBox(
        decoration: BoxDecoration(
          border: Border(top: BorderSide(color: scheme.outline)),
        ),
        child: SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            child: Row(
              children: [
                for (final (i, (icon, selectedIcon, label)) in items.indexed)
                  Expanded(
                    child: _Tab(
                      icon: i == currentIndex ? selectedIcon : icon,
                      label: label,
                      selected: i == currentIndex,
                      onTap: () => onTap(i),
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

class _Tab extends StatelessWidget {
  const _Tab({
    required this.icon,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final color = selected ? scheme.onSurface : scheme.onSurfaceVariant;
    return Semantics(
      selected: selected,
      button: true,
      label: label,
      excludeSemantics: true,
      child: InkResponse(
        onTap: onTap,
        radius: 36,
        child: SizedBox(
          height: 52,
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 24, color: color),
              const SizedBox(height: 4),
              Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  color: color,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
