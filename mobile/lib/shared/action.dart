import 'package:flutter/widgets.dart';

import '../app/app_config.dart';
import '../core/context_ext.dart';
import 'widgets/toast.dart';

/// Runs a mutation, shows a friendly error toast on failure and an optional
/// success toast. Returns null when it failed.
Future<T?> runAction<T>(
  BuildContext context,
  Future<T> Function() action, {
  String? success,
}) async {
  try {
    final result = await action();
    if (context.mounted && success != null) {
      AppToast.show(context, success, kind: ToastKind.success);
    }
    return result;
  } catch (e) {
    if (context.mounted) {
      AppToast.show(context, context.l10n.error(e, appName: AppConfig.appName), kind: ToastKind.error);
    }
    return null;
  }
}
