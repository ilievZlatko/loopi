import 'package:material_ui/material_ui.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

/// Shown for a moment while the saved session loads from secure storage.
/// Never waits on the network.
class SplashScreen extends StatelessWidget {
  const SplashScreen({super.key});

  static const path = '/splash';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: PhosphorIcon(
          PhosphorIconsDuotone.ticket,
          size: 96,
          color: Theme.of(context).colorScheme.primary,
          semanticLabel: 'Loopi',
        ),
      ),
    );
  }
}
