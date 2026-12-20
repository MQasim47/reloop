import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';

/// Large 3×4 number pad for collectors (64 dp keys). Always LTR, with a
/// decimal key and backspace. Emits the edited string through [onChanged].
class NumberPad extends StatelessWidget {
  const NumberPad({
    super.key,
    required this.value,
    required this.onChanged,
    this.maxDecimals = 1,
    this.maxValue = 999,
    this.keyHeight = 64,
  });

  final String value;
  final ValueChanged<String> onChanged;
  final int maxDecimals;
  final double maxValue;
  final double keyHeight;

  void _press(String key) {
    HapticFeedback.selectionClick();
    var v = value;
    if (key == '⌫') {
      if (v.isNotEmpty) v = v.substring(0, v.length - 1);
    } else if (key == '.') {
      if (maxDecimals == 0 || v.contains('.')) return;
      v = v.isEmpty ? '0.' : '$v.';
    } else {
      if (v.contains('.') && v.split('.')[1].length >= maxDecimals) return;
      if (v == '0') v = '';
      final next = '$v$key';
      if ((double.tryParse(next) ?? 0) > maxValue) return;
      v = next;
    }
    onChanged(v);
  }

  @override
  Widget build(BuildContext context) {
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'];
    return Directionality(
      textDirection: TextDirection.ltr,
      child: LayoutBuilder(
        builder: (context, box) {
          final height = MediaQuery.sizeOf(context).height < 640 ? keyHeight - 8 : keyHeight;
          return Wrap(
            spacing: Space.sm,
            runSpacing: Space.sm,
            children: [
              for (final k in keys)
                SizedBox(
                  width: (box.maxWidth - Space.sm * 2) / 3,
                  height: height,
                  child: _Key(
                    label: k,
                    enabled: !(k == '.' && maxDecimals == 0),
                    onTap: () => _press(k),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}

class _Key extends StatelessWidget {
  const _Key({required this.label, required this.onTap, required this.enabled});
  final String label;
  final VoidCallback onTap;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    final isBack = label == '⌫';
    final semantic = isBack ? MaterialLocalizations.of(context).deleteButtonTooltip : (label == '.' ? 'decimal point' : label);
    return Semantics(
      button: true,
      label: semantic,
      excludeSemantics: true,
      child: Material(
        color: isBack ? c.surface : c.raised,
        shape: RoundedRectangleBorder(borderRadius: Radii.mdAll, side: BorderSide(color: c.outline)),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: enabled ? onTap : null,
          child: Center(
            child: isBack
                ? Icon(Icons.backspace_outlined, color: c.text, size: 26)
                : Text(label, style: AppType.number(28, color: enabled ? c.text : c.muted)),
          ),
        ),
      ),
    );
  }
}
