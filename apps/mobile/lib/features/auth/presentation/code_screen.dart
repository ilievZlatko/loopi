import 'dart:async';

import 'package:flutter/foundation.dart' show kDebugMode;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

import '../../../design/tokens.dart';
import '../../../l10n/app_localizations.dart';
import 'auth_controller.dart';
import 'auth_errors.dart';
import 'sign_in_screen.dart';
import 'widgets/code_input.dart';

/// Screen 5: enter the emailed code.
class CodeScreen extends ConsumerStatefulWidget {
  const CodeScreen({
    super.key,
    required this.email,
    required this.resendAfter,
    this.displayName,
  });

  static const path = '${SignInScreen.path}/code';

  final String email;
  final Duration resendAfter;

  /// The name from the create-account form, if the user came from there.
  final String? displayName;

  @override
  ConsumerState<CodeScreen> createState() => _CodeScreenState();
}

class _CodeScreenState extends ConsumerState<CodeScreen> {
  final _code = TextEditingController();
  final _focus = FocusNode();
  Timer? _ticker;
  late int _secondsLeft = widget.resendAfter.inSeconds;
  bool _verifying = false;
  bool _resending = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _startCountdown(widget.resendAfter);
  }

  @override
  void dispose() {
    _ticker?.cancel();
    _code.dispose();
    _focus.dispose();
    super.dispose();
  }

  String get _locale => Localizations.localeOf(context).languageCode;

  void _startCountdown(Duration wait) {
    _ticker?.cancel();
    setStateIfMounted(() => _secondsLeft = wait.inSeconds);
    _ticker = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (_secondsLeft <= 1) timer.cancel();
      setStateIfMounted(() => _secondsLeft = _secondsLeft - 1);
    });
  }

  void setStateIfMounted(VoidCallback fn) {
    if (mounted) setState(fn);
  }

  Future<void> _verify(String code) async {
    if (_verifying) return;
    setState(() {
      _verifying = true;
      _error = null;
    });
    try {
      final session = await ref
          .read(authControllerProvider.notifier)
          .verifyCode(
            widget.email,
            code,
            _locale,
            displayName: widget.displayName,
          );
      // The router leaves this screen once the session is saved.
      if (mounted) showWelcome(context, session);
    } on Object catch (e) {
      if (!mounted) return;
      setState(() {
        _error = authErrorMessage(AppLocalizations.of(context), e);
        _verifying = false;
      });
      if (!codeIsDead(e)) {
        _code.clear();
        _focus.requestFocus();
      }
    }
  }

  Future<void> _resend() async {
    if (_resending) return;
    setState(() {
      _resending = true;
      _error = null;
    });
    final l10n = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    try {
      final sent = await ref
          .read(authControllerProvider.notifier)
          .requestCode(widget.email, _locale);
      _code.clear();
      _focus.requestFocus();
      _startCountdown(sent.resendAfter);
      messenger.showSnackBar(SnackBar(content: Text(l10n.codeResent)));
    } on Object catch (e) {
      setStateIfMounted(() => _error = authErrorMessage(l10n, e));
    } finally {
      setStateIfMounted(() => _resending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final canResend = _secondsLeft <= 0 && !_resending;

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          tooltip: l10n.back,
          icon: const Icon(PhosphorIconsRegular.arrowLeft),
          onPressed: () => context.pop(),
        ),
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
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  PhosphorIcon(
                    PhosphorIconsDuotone.envelopeOpen,
                    size: 56,
                    color: theme.colorScheme.primary,
                  ),
                  const SizedBox(height: LoopiSpacing.l),
                  Text(
                    l10n.codeTitle,
                    textAlign: TextAlign.center,
                    style: theme.textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: LoopiSpacing.s),
                  Text(
                    l10n.codeSentTo(widget.email),
                    textAlign: TextAlign.center,
                    style: theme.textTheme.bodyLarge,
                  ),
                  const SizedBox(height: LoopiSpacing.l),
                  CodeInput(
                    controller: _code,
                    focusNode: _focus,
                    label: l10n.codeFieldLabel,
                    hasError: _error != null,
                    enabled: !_verifying,
                    onCompleted: _verify,
                  ),
                  const SizedBox(height: LoopiSpacing.m),
                  SizedBox(
                    height: 24,
                    child: Center(
                      child: _verifying
                          ? const SizedBox.square(
                              dimension: 20,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : null,
                    ),
                  ),
                  if (_error != null)
                    Semantics(
                      liveRegion: true,
                      child: Text(
                        _error!,
                        textAlign: TextAlign.center,
                        style: TextStyle(color: theme.colorScheme.error),
                      ),
                    ),
                  const SizedBox(height: LoopiSpacing.m),
                  Center(
                    child: canResend
                        ? TextButton(
                            onPressed: _resend,
                            child: Text(l10n.resendCode),
                          )
                        : Padding(
                            padding: const EdgeInsets.symmetric(
                              vertical: LoopiSpacing.m,
                            ),
                            child: Text(
                              l10n.resendIn(_clock(_secondsLeft)),
                              style: theme.textTheme.bodyMedium?.copyWith(
                                color: theme.colorScheme.onSurfaceVariant,
                              ),
                            ),
                          ),
                  ),
                  Center(
                    child: TextButton(
                      onPressed: () => context.pop(),
                      child: Text(l10n.useDifferentEmail),
                    ),
                  ),
                  if (kDebugMode) ...[
                    const SizedBox(height: LoopiSpacing.l),
                    Text(
                      l10n.devMailHint,
                      textAlign: TextAlign.center,
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// 0:42 style.
String _clock(int seconds) {
  final s = seconds.clamp(0, 3599);
  return '${s ~/ 60}:${(s % 60).toString().padLeft(2, '0')}';
}
