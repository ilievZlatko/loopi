import 'package:material_ui/material_ui.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

import '../../../design/components/empty_state.dart';
import '../../../l10n/app_localizations.dart';

/// Lines and timetables. A placeholder until the timetable feed is in.
class LinesScreen extends StatelessWidget {
  const LinesScreen({super.key});

  static const path = '/lines';

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(l10n.tabLines)),
      body: EmptyState(
        icon: PhosphorIconsDuotone.path,
        title: l10n.linesSoonTitle,
        message: l10n.linesSoonBody,
      ),
    );
  }
}
