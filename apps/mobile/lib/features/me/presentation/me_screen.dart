import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

import '../../../design/components/empty_state.dart';
import '../../../design/components/loopi_button.dart';
import '../../../design/tokens.dart';
import '../../../l10n/app_localizations.dart';
import '../../auth/domain/auth_state.dart';
import '../../auth/presentation/auth_controller.dart';
import '../../auth/presentation/sign_in_screen.dart';

/// The rider's account: sign in as a guest, or see who is signed in and
/// sign out.
class MeScreen extends ConsumerWidget {
  const MeScreen({super.key});

  static const path = '/me';

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final state = ref.watch(authControllerProvider).value;
    final user = state is SignedIn ? state.user : null;

    return Scaffold(
      appBar: AppBar(title: Text(l10n.accountTitle)),
      body: user == null
          ? EmptyState(
              icon: PhosphorIconsDuotone.userCircle,
              title: l10n.meGuestTitle,
              message: l10n.meGuestBody,
              action: LoopiButton.primary(
                label: l10n.signIn,
                onPressed: () => context.push(SignInScreen.path),
              ),
            )
          : ListView(
              padding: const EdgeInsets.all(LoopiSpacing.l),
              children: [
                Row(
                  children: [
                    CircleAvatar(
                      radius: 28,
                      backgroundColor: theme.colorScheme.primary,
                      foregroundColor: theme.colorScheme.onPrimary,
                      child: const Icon(PhosphorIconsFill.user, size: 28),
                    ),
                    const SizedBox(width: LoopiSpacing.m),
                    Expanded(
                      child: Text(
                        user.label == null
                            ? l10n.accountTitle
                            : l10n.signedInAs(user.label!),
                        style: const TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: LoopiSpacing.l),
                LoopiButton.outlined(
                  label: l10n.signOut,
                  icon: const Icon(PhosphorIconsRegular.signOut),
                  onPressed: () async {
                    final messenger = ScaffoldMessenger.of(context);
                    await ref.read(authControllerProvider.notifier).signOut();
                    messenger.showSnackBar(
                      SnackBar(content: Text(l10n.signedOutMessage)),
                    );
                  },
                ),
                const SizedBox(height: LoopiSpacing.l),
                Text(
                  l10n.demoNotice,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 13,
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
    );
  }
}
