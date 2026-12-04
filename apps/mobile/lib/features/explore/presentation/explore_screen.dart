import 'package:material_ui/material_ui.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

import '../../../design/tokens.dart';
import '../../../l10n/app_localizations.dart';
import '../../auth/presentation/account_button.dart';

/// Placeholder home screen until the map arrives in Phase 1.
class ExploreScreen extends StatelessWidget {
  const ExploreScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(actions: const [AccountButton(), SizedBox(width: 8)]),
      body: SafeArea(
        top: false,
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(LoopiSpacing.l),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                PhosphorIcon(
                  PhosphorIconsDuotone.ticket,
                  size: 96,
                  color: theme.colorScheme.primary,
                ),
                const SizedBox(height: LoopiSpacing.m),
                Text(
                  'Loopi',
                  style: theme.textTheme.displaySmall?.copyWith(
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: LoopiSpacing.s),
                Text(
                  l10n.tagline,
                  textAlign: TextAlign.center,
                  style: theme.textTheme.titleMedium,
                ),
                const SizedBox(height: LoopiSpacing.l),
                Text(
                  l10n.demoNotice,
                  textAlign: TextAlign.center,
                  style: theme.textTheme.bodySmall,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
