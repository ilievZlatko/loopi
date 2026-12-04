import 'package:material_ui/material_ui.dart';

import '../design/components/loopi_logo.dart';
import '../design/tokens.dart';
import '../l10n/app_localizations.dart';

/// Screen 1: shown while the saved session loads from secure storage.
/// Never waits on the network, and never holds the user here: the router
/// moves on as soon as the session is known, even mid-animation.
class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  static const path = '/splash';

  /// The ring draws itself, then the stop dot drops into the gap.
  static const animation = Duration(milliseconds: 1100);

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen>
    with SingleTickerProviderStateMixin {
  late final _controller = AnimationController(
    vsync: this,
    duration: SplashScreen.animation,
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _controller.value = 1;
    } else if (!_controller.isAnimating && _controller.value == 0) {
      _controller.forward();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final muted = theme.colorScheme.onSurfaceVariant;

    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: Center(
                child: Semantics(
                  label: 'Loopi. ${l10n.tagline}',
                  excludeSemantics: true,
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      AnimatedBuilder(
                        animation: _controller,
                        builder: (context, _) =>
                            LoopiMark(progress: _controller.value),
                      ),
                      const SizedBox(height: LoopiSpacing.l),
                      const LoopiWordmark(),
                      const SizedBox(height: LoopiSpacing.m),
                      Text(
                        l10n.tagline,
                        style: theme.textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.only(bottom: LoopiSpacing.l),
              child: Text(
                l10n.splashFooter,
                style: theme.textTheme.bodySmall?.copyWith(color: muted),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
