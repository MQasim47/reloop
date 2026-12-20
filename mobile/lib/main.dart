import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';

import 'app/app.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  // Fonts are bundled in assets/google_fonts so cheap phones on slow networks
  // never wait for a download (docs/DESIGN.md §3).
  GoogleFonts.config.allowRuntimeFetching = false;
  runApp(const ProviderScope(child: ReloopApp()));
}
