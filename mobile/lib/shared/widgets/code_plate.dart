import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/context_ext.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';

/// A short code on a Mist plate, letter-spaced so it can be read aloud
/// (docs/DESIGN.md §6.7). Tap to copy.
class CodePlate extends StatelessWidget {
  const CodePlate({super.key, required this.code, this.size = 28, this.copiedMessage});
  final String code;
  final double size;
  final String? copiedMessage;

  @override
  Widget build(BuildContext context) {
    final c = context.rc;
    return Semantics(
      label: code.split('').join(' '),
      button: true,
      excludeSemantics: true,
      child: Material(
        color: c.surface,
        shape: RoundedRectangleBorder(borderRadius: Radii.mdAll, side: BorderSide(color: c.outlineStrong)),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () {
            Clipboard.setData(ClipboardData(text: code));
            HapticFeedback.lightImpact();
            if (copiedMessage != null) {
              ScaffoldMessenger.maybeOf(context)?.showSnackBar(SnackBar(content: Text(copiedMessage!)));
            }
          },
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: Space.xl, vertical: Space.lg),
            child: Directionality(
              textDirection: TextDirection.ltr,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Flexible(
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Text(code, style: AppType.code(size, color: c.text)),
                    ),
                  ),
                  const SizedBox(width: Space.md),
                  Icon(Icons.copy_rounded, size: 18, color: c.muted),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
