import 'package:material_ui/material_ui.dart';

import '../tokens.dart';

/// A full-width button that can show a spinner while its action runs.
class LoopiButton extends StatelessWidget {
  const LoopiButton.primary({
    super.key,
    required this.label,
    required this.onPressed,
    this.loading = false,
    this.icon,
  }) : _outlined = false;

  const LoopiButton.outlined({
    super.key,
    required this.label,
    required this.onPressed,
    this.loading = false,
    this.icon,
  }) : _outlined = true;

  final String label;
  final VoidCallback? onPressed;
  final bool loading;
  final Widget? icon;
  final bool _outlined;

  @override
  Widget build(BuildContext context) {
    final color = _outlined
        ? Theme.of(context).colorScheme.onSurface
        : Theme.of(context).colorScheme.onPrimary;
    final child = AnimatedSwitcher(
      duration: LoopiMotion.quick,
      child: loading
          ? SizedBox.square(
              key: const ValueKey('spinner'),
              dimension: 22,
              child: CircularProgressIndicator(strokeWidth: 2.5, color: color),
            )
          : Row(
              key: const ValueKey('label'),
              mainAxisSize: MainAxisSize.min,
              children: [
                if (icon != null) ...[icon!, const SizedBox(width: 10)],
                Flexible(child: Text(label, overflow: TextOverflow.ellipsis)),
              ],
            ),
    );
    // While loading, the button stays enabled-looking but ignores taps, and
    // tells screen readers it is busy.
    final pressed = loading ? () {} : onPressed;
    return Semantics(
      label: loading ? label : null,
      excludeSemantics: loading,
      child: SizedBox(
        width: double.infinity,
        child: _outlined
            ? OutlinedButton(onPressed: pressed, child: child)
            : FilledButton(onPressed: pressed, child: child),
      ),
    );
  }
}
