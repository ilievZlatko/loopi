import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../../../../design/tokens.dart';

/// Six digit boxes over one invisible text field, so the keyboard, paste
/// and the iOS and Android "code from email" suggestions all work.
class CodeInput extends StatelessWidget {
  const CodeInput({
    super.key,
    required this.controller,
    required this.focusNode,
    required this.label,
    required this.onCompleted,
    this.hasError = false,
    this.enabled = true,
  });

  static const length = 6;

  final TextEditingController controller;
  final FocusNode focusNode;
  final String label;
  final ValueChanged<String> onCompleted;
  final bool hasError;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 64,
      child: Stack(
        children: [
          ExcludeSemantics(
            child: ListenableBuilder(
              listenable: Listenable.merge([controller, focusNode]),
              builder: (context, _) => _Boxes(
                code: controller.text,
                focused: focusNode.hasFocus,
                hasError: hasError,
              ),
            ),
          ),
          Positioned.fill(
            child: Opacity(
              opacity: 0,
              alwaysIncludeSemantics: true,
              child: TextField(
                controller: controller,
                focusNode: focusNode,
                enabled: enabled,
                autofocus: true,
                keyboardType: TextInputType.number,
                textInputAction: TextInputAction.done,
                autofillHints: const [AutofillHints.oneTimeCode],
                inputFormatters: [
                  FilteringTextInputFormatter.digitsOnly,
                  LengthLimitingTextInputFormatter(length),
                ],
                showCursor: false,
                enableInteractiveSelection: false,
                decoration: InputDecoration(
                  labelText: label,
                  filled: false,
                  border: InputBorder.none,
                  enabledBorder: InputBorder.none,
                  focusedBorder: InputBorder.none,
                  counterText: '',
                ),
                onChanged: (value) {
                  if (value.length == length) onCompleted(value);
                },
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Boxes extends StatelessWidget {
  const _Boxes({
    required this.code,
    required this.focused,
    required this.hasError,
  });

  final String code;
  final bool focused;
  final bool hasError;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    return Row(
      children: [
        for (var i = 0; i < CodeInput.length; i++) ...[
          if (i > 0) SizedBox(width: i == 3 ? LoopiSpacing.m : LoopiSpacing.s),
          Expanded(
            child: AnimatedContainer(
              duration: LoopiMotion.quick,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: scheme.surfaceContainer,
                borderRadius: BorderRadius.circular(LoopiRadius.control - 2),
                border: Border.all(
                  color: hasError
                      ? scheme.error
                      : focused && i == code.length
                      ? scheme.primary
                      : scheme.outline,
                  width: focused && i == code.length || hasError ? 2 : 1,
                ),
              ),
              child: Text(
                i < code.length ? code[i] : '',
                style: theme.textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
        ],
      ],
    );
  }
}
