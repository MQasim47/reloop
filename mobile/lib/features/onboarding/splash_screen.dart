import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app/app_config.dart';
import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/motion.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../shared/widgets/widgets.dart';

/// Ink splash: the loop mark closes, the name and tagline settle in.
class SplashScreen extends ConsumerStatefulWidget {
  const SplashScreen({super.key});

  @override
  ConsumerState<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends ConsumerState<SplashScreen> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this);
  Timer? _timer;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_c.duration == null) {
      final reduced = Motion.of(context).reduced;
      _c.duration = reduced ? Duration.zero : const Duration(milliseconds: 700);
      _c.forward();
      _timer = Timer(Duration(milliseconds: reduced ? 400 : 1400), () {
        if (mounted) ref.read(sessionProvider.notifier).finishSplash();
      });
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final closing = CurvedAnimation(parent: _c, curve: const Interval(0, 0.5, curve: Curves.easeOutCubic));
    final text = CurvedAnimation(parent: _c, curve: const Interval(0.4, 1, curve: Curves.easeOutCubic));
    return Scaffold(
      backgroundColor: Palette.ink900,
      body: Stack(
        children: [
          const Positioned.fill(child: MaterialTexture(category: null, color: Palette.copper300, opacity: 0.08)),
          Center(
            child: AnimatedBuilder(
              animation: _c,
              builder: (context, _) => Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  ReloopMark(size: 96, closed: closing.value),
                  const SizedBox(height: Space.xxl),
                  Opacity(
                    opacity: text.value,
                    child: Transform.translate(
                      offset: Offset(0, 12 * (1 - text.value)),
                      child: Column(
                        children: [
                          Text(AppConfig.appName, style: AppType.number(44, color: Palette.bone)),
                          const SizedBox(height: Space.sm),
                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: Space.xxxl),
                            child: Text(
                              AppConfig.tagline(context.lang),
                              textAlign: TextAlign.center,
                              style: context.tt.bodyMedium?.copyWith(color: Palette.ink300),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
