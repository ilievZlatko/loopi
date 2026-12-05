import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter/services.dart' show TextInput;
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

/// Which tab of the sign-in screen is showing.
enum AuthMode { signIn, createAccount }

/// Screens 4 and 4b: sign in, or create an account, with Apple, Google or an
/// email and a password. Guests can skip it. Create account also asks for a
/// name.
class SignInScreen extends ConsumerStatefulWidget {
  const SignInScreen({super.key, this.initialMode = AuthMode.signIn});

  static const path = '/sign-in';

  final AuthMode initialMode;

  @override
  ConsumerState<SignInScreen> createState() => _SignInScreenState();
}

enum _Busy { none, email, apple, google }

class _SignInScreenState extends ConsumerState<SignInScreen> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  late AuthMode _mode = widget.initialMode;
  bool _showPassword = false;
  _Busy _busy = _Busy.none;
  String? _error;

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  bool get _creating => _mode == AuthMode.createAccount;

  String get _locale => Localizations.localeOf(context).languageCode;

  void _switchTo(AuthMode mode) {
    if (mode == _mode || _busy != _Busy.none) return;
    setState(() {
      _mode = mode;
      _error = null;
      _password.clear();
    });
  }

  Future<void> _continueWithEmail() async {
    setState(() => _error = null);
    if (!_formKey.currentState!.validate()) return;
    final email = _email.text.trim().toLowerCase();
    final password = _password.text;
    await _run(_Busy.email, () async {
      final controller = ref.read(authControllerProvider.notifier);
      final session = _creating
          ? await controller.register(
              email,
              password,
              _locale,
              displayName: _name.text.trim(),
            )
          : await controller.login(email, password);
      // Lets the system offer to save the new password.
      TextInput.finishAutofillContext();
      if (mounted) showWelcome(context, session);
    });
  }

  /// Guests may visit sign-in later, so the redirect doesn't move them on;
  /// go home here.
  void _continueAsGuest() {
    ref.read(authControllerProvider.notifier).continueAsGuest();
    context.go('/');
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
    final muted = theme.colorScheme.onSurfaceVariant;
    final isGuest = switch (ref.watch(authControllerProvider).value) {
      SignedOut(isGuest: true) => true,
      _ => false,
    };
    final providers =
        ref.watch(authProvidersProvider).value ?? const AuthProviders();
    final social = ref.watch(socialSignInProvider);
    final showApple = providers.apple && social.appleAvailable;
    final showGoogle = providers.google && social.googleAvailable;
    final idle = _busy == _Busy.none;
    final caption = theme.textTheme.bodySmall?.copyWith(
      color: muted,
      fontWeight: FontWeight.w500,
    );

    return Scaffold(
      appBar: isGuest
          ? AppBar(
              automaticallyImplyLeading: false,
              actions: [
                IconButton(
                  tooltip: l10n.close,
                  icon: const Icon(PhosphorIconsRegular.x),
                  onPressed: () =>
                      context.canPop() ? context.pop() : context.go('/'),
                ),
              ],
            )
          : null,
      body: SafeArea(
        top: !isGuest,
        child: Align(
          alignment: Alignment.topCenter,
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(
              LoopiSpacing.l,
              LoopiSpacing.s,
              LoopiSpacing.l,
              LoopiSpacing.m,
            ),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 440),
              child: AutofillGroup(
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      _ModeSwitch(
                        mode: _mode,
                        signInLabel: l10n.signIn,
                        createLabel: l10n.createAccount,
                        onChanged: _switchTo,
                      ),
                      const SizedBox(height: LoopiSpacing.l),
                      _Header(
                        icon: _creating
                            ? PhosphorIconsRegular.userPlus
                            : PhosphorIconsDuotone.handWaving,
                        title: _creating
                            ? l10n.registerTitle
                            : l10n.signInTitle,
                        subtitle: _creating
                            ? l10n.registerSubtitle
                            : l10n.signInSubtitle,
                      ),
                      if (showApple) ...[
                        const SizedBox(height: LoopiSpacing.l),
                        _AppleButton(
                          label: _creating
                              ? l10n.signUpWithApple
                              : l10n.continueWithApple,
                          loading: _busy == _Busy.apple,
                          onPressed: () => _continueWith(_Busy.apple),
                        ),
                      ],
                      if (showGoogle) ...[
                        const SizedBox(height: LoopiSpacing.m),
                        LoopiButton.outlined(
                          label: _creating
                              ? l10n.signUpWithGoogle
                              : l10n.continueWithGoogle,
                          loading: _busy == _Busy.google,
                          icon: const Icon(PhosphorIconsBold.googleLogo),
                          onPressed: () => _continueWith(_Busy.google),
                        ),
                      ],
                      if (showApple || showGoogle) ...[
                        const SizedBox(height: LoopiSpacing.l),
                        _OrDivider(label: l10n.orWithEmail),
                      ],
                      const SizedBox(height: LoopiSpacing.l),
                      if (_creating) ...[
                        _LabeledField(
                          label: l10n.nameLabel,
                          child: TextFormField(
                            controller: _name,
                            enabled: idle,
                            textCapitalization: TextCapitalization.words,
                            textInputAction: TextInputAction.next,
                            autofillHints: const [AutofillHints.name],
                            maxLength: 100,
                            decoration: InputDecoration(
                              hintText: l10n.nameHint,
                              counterText: '',
                              prefixIcon: const Icon(
                                PhosphorIconsRegular.user,
                                size: 20,
                              ),
                            ),
                            validator: (value) => (value ?? '').trim().isEmpty
                                ? l10n.nameRequired
                                : null,
                          ),
                        ),
                        const SizedBox(height: LoopiSpacing.m),
                      ],
                      _LabeledField(
                        label: l10n.emailLabel,
                        child: TextFormField(
                          controller: _email,
                          enabled: idle,
                          keyboardType: TextInputType.emailAddress,
                          textInputAction: TextInputAction.next,
                          autofillHints: const [AutofillHints.email],
                          autocorrect: false,
                          decoration: InputDecoration(
                            hintText: l10n.emailHint,
                            prefixIcon: const Icon(
                              PhosphorIconsRegular.envelopeSimple,
                              size: 20,
                            ),
                          ),
                          validator: (value) => _looksLikeEmail(value ?? '')
                              ? null
                              : l10n.emailInvalid,
                        ),
                      ),
                      const SizedBox(height: LoopiSpacing.m),
                      _LabeledField(
                        label: l10n.passwordLabel,
                        child: TextFormField(
                          controller: _password,
                          enabled: idle,
                          obscureText: !_showPassword,
                          textInputAction: TextInputAction.go,
                          autofillHints: [
                            _creating
                                ? AutofillHints.newPassword
                                : AutofillHints.password,
                          ],
                          autocorrect: false,
                          enableSuggestions: false,
                          decoration: InputDecoration(
                            helperText: _creating ? l10n.passwordRule : null,
                            prefixIcon: const Icon(
                              PhosphorIconsRegular.lockSimple,
                              size: 20,
                            ),
                            suffixIcon: IconButton(
                              tooltip: _showPassword
                                  ? l10n.hidePassword
                                  : l10n.showPassword,
                              icon: Icon(
                                _showPassword
                                    ? PhosphorIconsRegular.eyeSlash
                                    : PhosphorIconsRegular.eye,
                                size: 20,
                              ),
                              onPressed: () => setState(
                                () => _showPassword = !_showPassword,
                              ),
                            ),
                          ),
                          validator: (value) {
                            final password = value ?? '';
                            if (password.isEmpty) return l10n.passwordRequired;
                            if (_creating && password.characters.length < 8) {
                              return l10n.passwordTooShort;
                            }
                            return null;
                          },
                          onFieldSubmitted: (_) => _continueWithEmail(),
                        ),
                      ),
                      const SizedBox(height: LoopiSpacing.l),
                      LoopiButton.primary(
                        label: _creating ? l10n.createAccount : l10n.signIn,
                        loading: _busy == _Busy.email,
                        onPressed: _continueWithEmail,
                      ),
                      _ErrorText(_error),
                      const SizedBox(height: LoopiSpacing.m),
                      Text(
                        l10n.demoNotice,
                        textAlign: TextAlign.center,
                        style: caption,
                      ),
                      if (!isGuest) ...[
                        const SizedBox(height: LoopiSpacing.xl),
                        Center(
                          child: TextButton(
                            onPressed: idle ? _continueAsGuest : null,
                            child: Text(l10n.continueAsGuest),
                          ),
                        ),
                      ],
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

/// Sign in | Create account. The selected side is filled with the text
/// colour: the one strong fill on the screen besides the main button.
class _ModeSwitch extends StatelessWidget {
  const _ModeSwitch({
    required this.mode,
    required this.signInLabel,
    required this.createLabel,
    required this.onChanged,
  });

  final AuthMode mode;
  final String signInLabel;
  final String createLabel;
  final ValueChanged<AuthMode> onChanged;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.all(LoopiSpacing.xs),
      decoration: BoxDecoration(
        color: scheme.surfaceContainer,
        border: Border.all(color: scheme.outline),
        borderRadius: BorderRadius.circular(LoopiRadius.control),
      ),
      child: Row(
        children: [
          for (final (value, label) in [
            (AuthMode.signIn, signInLabel),
            (AuthMode.createAccount, createLabel),
          ])
            Expanded(
              child: _Segment(
                label: label,
                selected: mode == value,
                onTap: () => onChanged(value),
              ),
            ),
        ],
      ),
    );
  }
}

class _Segment extends StatelessWidget {
  const _Segment({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    const radius = BorderRadius.all(Radius.circular(12));
    return Semantics(
      button: true,
      selected: selected,
      inMutuallyExclusiveGroup: true,
      excludeSemantics: true,
      label: label,
      onTap: onTap,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          borderRadius: radius,
          child: AnimatedContainer(
            duration: MediaQuery.disableAnimationsOf(context)
                ? Duration.zero
                : LoopiMotion.quick,
            height: 40,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: selected ? scheme.onSurface : null,
              borderRadius: radius,
            ),
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w600,
                color: selected ? scheme.surface : scheme.onSurfaceVariant,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({
    required this.icon,
    required this.title,
    required this.subtitle,
  });

  /// IconData or PhosphorDuotoneIconData, as PhosphorIcon takes.
  final Object icon;
  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 56,
          height: 56,
          decoration: BoxDecoration(
            color: scheme.surfaceContainer,
            border: Border.all(color: scheme.outline),
            borderRadius: BorderRadius.circular(18),
          ),
          child: Center(
            child: PhosphorIcon(icon, size: 28, color: scheme.onSurface),
          ),
        ),
        const SizedBox(height: LoopiSpacing.m),
        Semantics(
          header: true,
          child: Text(
            title,
            style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800),
          ),
        ),
        const SizedBox(height: 6),
        Text(
          subtitle,
          style: theme.textTheme.bodyLarge?.copyWith(
            fontSize: 15,
            color: scheme.onSurfaceVariant,
          ),
        ),
      ],
    );
  }
}

/// A field with its label above it, as in the designs. Screen readers hear
/// the label as the field's name.
class _LabeledField extends StatelessWidget {
  const _LabeledField({required this.label, required this.child});

  final String label;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        ExcludeSemantics(
          child: Text(
            label,
            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
          ),
        ),
        const SizedBox(height: 6),
        Semantics(label: label, child: child),
      ],
    );
  }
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
          padding: const EdgeInsets.symmetric(horizontal: 12),
          child: Text(
            label,
            style: theme.textTheme.bodySmall?.copyWith(
              color: theme.colorScheme.onSurfaceVariant,
              fontWeight: FontWeight.w500,
            ),
          ),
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
