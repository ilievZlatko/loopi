import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

import '../../../design/components/loopi_button.dart';
import '../../../design/tokens.dart';
import '../../../l10n/app_localizations.dart';
import '../domain/auth_state.dart';
import '../domain/user.dart';
import 'auth_controller.dart';
import 'sign_in_screen.dart';

/// Account entry point until the Profile tab exists: guests go to sign-in,
/// signed-in users get a sheet with sign-out.
class AccountButton extends ConsumerWidget {
  const AccountButton({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final state = ref.watch(authControllerProvider).value;
    final user = state is SignedIn ? state.user : null;

    return IconButton(
      tooltip: user == null ? l10n.signIn : l10n.accountTitle,
      icon: Icon(
        user == null
            ? PhosphorIconsRegular.userCircle
            : PhosphorIconsFill.userCircle,
        size: 28,
      ),
      onPressed: () => user == null
          ? context.push(SignInScreen.path)
          : showModalBottomSheet<void>(
              context: context,
              showDragHandle: true,
              builder: (_) => _AccountSheet(user: user),
            ),
    );
  }
}

class _AccountSheet extends ConsumerWidget {
  const _AccountSheet({required this.user});

  final User user;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final theme = Theme.of(context);
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(
          LoopiSpacing.l,
          0,
          LoopiSpacing.l,
          LoopiSpacing.l,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              l10n.accountTitle,
              style: theme.textTheme.titleLarge?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: LoopiSpacing.s),
            if (user.label != null)
              Text(
                l10n.signedInAs(user.label!),
                style: theme.textTheme.bodyLarge,
              ),
            const SizedBox(height: LoopiSpacing.l),
            LoopiButton.outlined(
              label: l10n.signOut,
              icon: const Icon(PhosphorIconsRegular.signOut),
              onPressed: () async {
                final messenger = ScaffoldMessenger.of(context);
                Navigator.of(context).pop();
                await ref.read(authControllerProvider.notifier).signOut();
                messenger.showSnackBar(
                  SnackBar(content: Text(l10n.signedOutMessage)),
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}
