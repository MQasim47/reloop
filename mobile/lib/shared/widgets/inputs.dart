import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/context_ext.dart';
import '../../core/motion.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';

/// Labelled text field: label above, hairline field, error with icon below.
class AppTextField extends StatelessWidget {
  const AppTextField({
    super.key,
    required this.label,
    this.controller,
    this.hint,
    this.errorText,
    this.keyboardType,
    this.textInputAction,
    this.maxLines = 1,
    this.maxLength,
    this.onChanged,
    this.onSubmitted,
    this.inputFormatters,
    this.autofocus = false,
    this.prefix,
    this.textCapitalization = TextCapitalization.sentences,
  });

  final String label;
  final TextEditingController? controller;
  final String? hint;
  final String? errorText;
  final TextInputType? keyboardType;
  final TextInputAction? textInputAction;
  final int maxLines;
  final int? maxLength;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;
  final List<TextInputFormatter>? inputFormatters;
  final bool autofocus;
  final Widget? prefix;
  final TextCapitalization textCapitalization;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(label, style: context.tt.titleSmall),
        const SizedBox(height: Space.sm),
        TextField(
          controller: controller,
          keyboardType: keyboardType,
          textInputAction: textInputAction,
          maxLines: maxLines,
          maxLength: maxLength,
          onChanged: onChanged,
          onSubmitted: onSubmitted,
          inputFormatters: inputFormatters,
          autofocus: autofocus,
          textCapitalization: textCapitalization,
          style: context.tt.bodyLarge,
          decoration: InputDecoration(
            hintText: hint,
            prefixIcon: prefix,
            counterText: '',
            errorText: errorText == null ? null : '',
            errorStyle: const TextStyle(height: 0, fontSize: 0),
          ),
        ),
        MotionSize(
          alignment: AlignmentDirectional.topStart,
          child: errorText == null
              ? const SizedBox(width: double.infinity)
              : Padding(
                  padding: const EdgeInsets.only(top: Space.sm),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Icon(Icons.error_outline_rounded, size: 18, color: c.error),
                      const SizedBox(width: Space.xs + 2),
                      Expanded(
                        child: Text(errorText!, style: context.tt.bodySmall?.copyWith(color: c.error)),
                      ),
                    ],
                  ),
                ),
        ),
      ],
    );
  }
}

/// Pakistani mobile number with a fixed +92 prefix. Always laid out LTR.
class PhoneField extends StatelessWidget {
  const PhoneField({
    super.key,
    required this.controller,
    required this.label,
    this.errorText,
    this.onSubmitted,
    this.onChanged,
  });

  final TextEditingController controller;
  final String label;
  final String? errorText;
  final ValueChanged<String>? onSubmitted;
  final ValueChanged<String>? onChanged;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return AppTextField(
      label: label,
      controller: controller,
      hint: '300 1234567',
      errorText: errorText,
      keyboardType: TextInputType.phone,
      textInputAction: TextInputAction.done,
      onSubmitted: onSubmitted,
      onChanged: onChanged,
      autofocus: true,
      maxLength: 12,
      inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[0-9 ]'))],
      prefix: Directionality(
        textDirection: TextDirection.ltr,
        child: Padding(
          padding: const EdgeInsetsDirectional.only(start: Space.lg, end: Space.sm),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text('+92', style: AppType.number(17, color: c.text)),
              const SizedBox(width: Space.sm),
              Container(width: 1, height: 22, color: c.outlineStrong),
            ],
          ),
        ),
      ),
    );
  }

  /// Normalises "0300 1234567", "300-1234567" or "3001234567" to "+923001234567".
  static String? normalize(String input) {
    var d = input.replaceAll(RegExp(r'\D'), '');
    if (d.startsWith('92')) d = d.substring(2);
    if (d.startsWith('0')) d = d.substring(1);
    if (d.length != 10 || !d.startsWith('3')) return null;
    return '+92$d';
  }
}

/// Six boxes for a one-time code. Uses a single hidden field so paste and
/// SMS autofill work. Always LTR.
class OtpField extends StatefulWidget {
  const OtpField({super.key, required this.onCompleted, this.onChanged, this.hasError = false, this.length = 6});

  final ValueChanged<String> onCompleted;
  final ValueChanged<String>? onChanged;
  final bool hasError;
  final int length;

  @override
  State<OtpField> createState() => OtpFieldState();
}

class OtpFieldState extends State<OtpField> {
  final _controller = TextEditingController();
  final _focus = FocusNode();

  void clear() {
    _controller.clear();
    setState(() {});
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _focus.requestFocus();
    });
  }

  @override
  void dispose() {
    _controller.dispose();
    _focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final text = _controller.text;
    return Directionality(
      textDirection: TextDirection.ltr,
      child: GestureDetector(
        onTap: () => _focus.requestFocus(),
        child: Stack(
          children: [
            Opacity(
              opacity: 0,
              child: SizedBox(
                height: 64,
                child: TextField(
                  key: const Key('otp-input'),
                  controller: _controller,
                  focusNode: _focus,
                  keyboardType: TextInputType.number,
                  autofillHints: const [AutofillHints.oneTimeCode],
                  maxLength: widget.length,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                  showCursor: false,
                  onChanged: (v) {
                    setState(() {});
                    widget.onChanged?.call(v);
                    if (v.length == widget.length) widget.onCompleted(v);
                  },
                ),
              ),
            ),
            IgnorePointer(
              child: Row(
                children: List.generate(widget.length, (i) {
                  final filled = i < text.length;
                  final active = i == text.length && _focus.hasFocus;
                  final borderColor = widget.hasError
                      ? c.error
                      : active
                          ? c.copper
                          : filled
                              ? c.text
                              : c.outlineStrong;
                  return Expanded(
                    child: Padding(
                      padding: EdgeInsetsDirectional.only(end: i == widget.length - 1 ? 0 : Space.sm),
                      child: AnimatedContainer(
                        duration: Motion.of(context).fast,
                        height: 64,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: c.raised,
                          borderRadius: Radii.mdAll,
                          border: Border.all(color: borderColor, width: active || widget.hasError ? 2 : 1),
                        ),
                        child: Text(filled ? text[i] : '', style: AppType.number(28, color: c.text)),
                      ),
                    ),
                  );
                }),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// A selectable row with a check, used instead of radios.
class ChoiceRow extends StatelessWidget {
  const ChoiceRow({
    super.key,
    required this.label,
    required this.selected,
    required this.onTap,
    this.subtitle,
    this.leading,
    this.minHeight = 56,
  });

  final String label;
  final String? subtitle;
  final bool selected;
  final VoidCallback onTap;
  final Widget? leading;
  final double minHeight;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Semantics(
      selected: selected,
      button: true,
      child: Material(
        color: selected ? (c.isDark ? Palette.ink700 : Palette.copper100) : c.raised,
        shape: RoundedRectangleBorder(
          borderRadius: Radii.mdAll,
          side: BorderSide(color: selected ? c.copper : c.outline, width: selected ? 2 : 1),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: ConstrainedBox(
            constraints: BoxConstraints(minHeight: minHeight),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: Space.lg, vertical: Space.md),
              child: Row(
                children: [
                  if (leading != null) ...[leading!, const SizedBox(width: Space.md)],
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(label, style: context.tt.titleSmall),
                        if (subtitle != null) ...[
                          const SizedBox(height: Space.xxs),
                          Text(subtitle!, style: context.tt.bodyMedium?.copyWith(color: c.muted)),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(width: Space.sm),
                  AnimatedContainer(
                    duration: Motion.of(context).fast,
                    width: 24,
                    height: 24,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: selected ? c.copper : Colors.transparent,
                      border: Border.all(color: selected ? c.copper : c.outlineStrong, width: 1.5),
                    ),
                    child: selected ? Icon(Icons.check_rounded, size: 16, color: c.onCopper) : null,
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Horizontal filter chip.
class FilterPill extends StatelessWidget {
  const FilterPill({super.key, required this.label, required this.selected, required this.onTap});
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Semantics(
      selected: selected,
      button: true,
      child: Material(
        color: selected ? (c.isDark ? Palette.bone : Palette.ink900) : c.surface,
        shape: const StadiumBorder(),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Container(
            constraints: const BoxConstraints(minHeight: 40, minWidth: 48),
            padding: const EdgeInsets.symmetric(horizontal: Space.lg),
            alignment: Alignment.center,
            child: Text(
              label,
              style: context.tt.labelMedium?.copyWith(
                color: selected ? (c.isDark ? Palette.ink900 : Palette.bone) : c.text,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ),
      ),
    );
  }
}
