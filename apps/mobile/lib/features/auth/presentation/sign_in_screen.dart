import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

import '../../../design/components/loopi_button.dart';
import '../../../design/tokens.dart';
import '../../../l10n/app_localizations.dart';
import '../data/auth_providers.dart';
import '../domain/auth_state.dart';
import '../domain/session.dart';
import 'auth_controller.dart';
import 'auth_errors.dart';

/// Screen 4: sign in with email, Apple or Google, or continue as a guest.
class SignInScreen extends ConsumerStatefulWidget {
  const SignInScreen({super.key});

  static const path = '/sign-in';

  @override
  ConsumerState<SignInScreen> createState() => _SignInScreenState();
}

enum _Busy { none, email, apple, google }

class _SignInScreenState extends ConsumerState<SignInScreen> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();
  _Busy _busy = _Busy.none;
  String? _error;

  @override
  void dispose() {
    _email.dispose();
    super.dispose();
  }

  String get _locale => Localizations.localeOf(context).languageCode;

  Future<void> _continueWithEmail() async {
    setState(() => _error = null);
    if (!_formKey.currentState!.validate()) return;
    final email = _email.text.trim().toLowerCase();
    await _run(_Busy.email, () async {
      final sent = await ref
          .read(authControllerProvider.notifier)
          .requestCode(email, _locale);
      if (!mounted) return;
      context.push(
        Uri(
          path: '${SignInScreen.path}/code',
          queryParameters: {
            'email': email,
            'resend': '${sent.resendAfter.inSeconds}',
          },
        ).toString(),
      );
    });
  }

  /// Guests may visit sign-in later, so the redirect doesn't move them on;
  /// go home here.
  Future<void> _continueAsGuest() async {
    await ref.read(authControllerProvider.notifier).continueAsGuest();
    if (mounted) context.go('/');
  }

  Future<void> _continueWith(_Busy which) => _run(which, () async {
    final controller = ref.read(authControllerProvider.notifier);
    final session = which == _Busy.apple
        ? await controller.signInWithApple(_locale)
        : await controller.signInWithGoogle(_locale);
    if (session != null && mounted) showWelcome(context, session);
  });

  Future<void> _run(_Busy which, Future<void> Function() action) async {
    if (_busy != _Busy.none) return;
    setState(() {
      _busy = which;
      _error = null;
    });
    try {
      await action();
    } on Object catch (e) {
      if (mounted) {
        setState(
          () => _error = authErrorMessage(AppLocalizations.of(context), e),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = _Busy.none);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final isGuest = switch (ref.watch(authControllerProvider).value) {
      SignedOut(isGuest: true) => true,
      _ => false,
    };
    final providers =
        ref.watch(authProvidersProvider).value ?? const AuthProviders();
    final social = ref.watch(socialSignInProvider);
    final showApple = providers.apple && social.appleAvailable;
    final showGoogle = providers.google && social.googleAvailable;

    return Scaffold(
      appBar: AppBar(
        automaticallyImplyLeading: false,
        actions: [
          if (isGuest)
            IconButton(
              tooltip: l10n.close,
              icon: const Icon(PhosphorIconsRegular.x),
              onPressed: () =>
                  context.canPop() ? context.pop() : context.go('/'),
            ),
        ],
      ),
      body: SafeArea(
        top: false,
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(
              LoopiSpacing.l,
              0,
              LoopiSpacing.l,
              LoopiSpacing.l,
            ),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 440),
              child: AutofillGroup(
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      PhosphorIcon(
                        PhosphorIconsDuotone.ticket,
                        size: 56,
                        color: theme.colorScheme.primary,
                      ),
                      const SizedBox(height: LoopiSpacing.l),
                      Text(
                        l10n.signInTitle,
                        textAlign: TextAlign.center,
                        style: theme.textTheme.headlineSmall?.copyWith(
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: LoopiSpacing.s),
                      Text(
                        l10n.signInSubtitle,
                        textAlign: TextAlign.center,
                        style: theme.textTheme.bodyLarge,
                      ),
                      const SizedBox(height: LoopiSpacing.l),
                      TextFormField(
                        controller: _email,
                        enabled: _busy == _Busy.none,
                        keyboardType: TextInputType.emailAddress,
                        textInputAction: TextInputAction.go,
                        autofillHints: const [AutofillHints.email],
                        autocorrect: false,
                        decoration: InputDecoration(
                          labelText: l10n.emailLabel,
                          hintText: l10n.emailHint,
                          prefixIcon: const Icon(
                            PhosphorIconsRegular.envelopeSimple,
                          ),
                        ),
                        validator: (value) => _looksLikeEmail(value ?? '')
                            ? null
                            : l10n.emailInvalid,
                        onFieldSubmitted: (_) => _continueWithEmail(),
                      ),
                      const SizedBox(height: LoopiSpacing.m),
                      LoopiButton.primary(
                        label: l10n.continueButton,
                        loading: _busy == _Busy.email,
                        onPressed: _continueWithEmail,
                      ),
                      _ErrorText(_error),
                      if (showApple || showGoogle) ...[
                        const SizedBox(height: LoopiSpacing.l),
                        _OrDivider(label: l10n.orDivider),
                        const SizedBox(height: LoopiSpacing.l),
                      ],
                      if (showApple) ...[
                        _AppleButton(
                          label: l10n.continueWithApple,
                          loading: _busy == _Busy.apple,
                          onPressed: () => _continueWith(_Busy.apple),
                        ),
                        const SizedBox(
                          height: LoopiSpacing.s + LoopiSpacing.xs,
                        ),
                      ],
                      if (showGoogle)
                        LoopiButton.outlined(
                          label: l10n.continueWithGoogle,
                          loading: _busy == _Busy.google,
                          icon: const Icon(PhosphorIconsBold.googleLogo),
                          onPressed: () => _continueWith(_Busy.google),
                        ),
                      if (!isGuest) ...[
                        const SizedBox(height: LoopiSpacing.l),
                        TextButton(
                          onPressed: _busy == _Busy.none
                              ? _continueAsGuest
                              : null,
                          child: Text(l10n.continueAsGuest),
                        ),
                        Text(
                          l10n.guestNote,
                          textAlign: TextAlign.center,
                          style: theme.textTheme.bodySmall,
                        ),
                      ],
                      const SizedBox(height: LoopiSpacing.xl),
                      Text(
                        l10n.demoNotice,
                        textAlign: TextAlign.center,
                        style: theme.textTheme.bodySmall?.copyWith(
                          color: theme.colorScheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// A light check; the server has the final say.
bool _looksLikeEmail(String value) =>
    RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(value.trim());

/// Greets the user after sign-in. The snack bar outlives the screen, which
/// the router leaves as soon as the session is saved.
void showWelcome(BuildContext context, Session session) {
  final l10n = AppLocalizations.of(context);
  ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(
      content: Text(session.isNewUser ? l10n.welcomeNew : l10n.welcomeBack),
    ),
  );
}

class _ErrorText extends StatelessWidget {
  const _ErrorText(this.message);
  final String? message;

  @override
  Widget build(BuildContext context) {
    final message = this.message;
    return AnimatedSize(
      duration: LoopiMotion.standard,
      child: message == null
          ? const SizedBox(width: double.infinity)
          : Padding(
              padding: const EdgeInsets.only(top: LoopiSpacing.m),
              child: Semantics(
                liveRegion: true,
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(
                      PhosphorIconsRegular.warningCircle,
                      color: Theme.of(context).colorScheme.error,
                      size: 20,
                    ),
                    const SizedBox(width: LoopiSpacing.s),
                    Expanded(
                      child: Text(
                        message,
                        style: TextStyle(
                          color: Theme.of(context).colorScheme.error,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
    );
  }
}

class _OrDivider extends StatelessWidget {
  const _OrDivider({required this.label});
  final String label;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Row(
      children: [
        const Expanded(child: Divider()),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: LoopiSpacing.m),
          child: Text(label, style: theme.textTheme.bodyMedium),
        ),
        const Expanded(child: Divider()),
      ],
    );
  }
}

/// Apple's button: black on light screens, white on dark ones.
class _AppleButton extends StatelessWidget {
  const _AppleButton({
    required this.label,
    required this.loading,
    required this.onPressed,
  });

  final String label;
  final bool loading;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final background = dark ? Colors.white : Colors.black;
    final foreground = dark ? Colors.black : Colors.white;
    return Theme(
      data: Theme.of(context).copyWith(
        colorScheme: Theme.of(context).colorScheme
            .copyWith(primary: background, onPrimary: foreground),
      ),
      child: LoopiButton.primary(
        label: label,
        loading: loading,
        icon: const Icon(PhosphorIconsFill.appleLogo),
        onPressed: onPressed,
      ),
    );
  }
}
