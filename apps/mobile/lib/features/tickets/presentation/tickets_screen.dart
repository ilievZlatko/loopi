import 'package:material_ui/material_ui.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

import '../../../design/components/empty_state.dart';
import '../../../l10n/app_localizations.dart';

/// The rider's tickets. Empty until buying tickets arrives.
class TicketsScreen extends StatelessWidget {
  const TicketsScreen({super.key});

  static const path = '/tickets';

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(l10n.tabTickets)),
      body: EmptyState(
        icon: PhosphorIconsDuotone.ticket,
        title: l10n.ticketsEmptyTitle,
        message: l10n.ticketsEmptyBody,
      ),
    );
  }
}
