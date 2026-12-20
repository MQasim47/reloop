import 'package:flutter/material.dart';

import '../../data/models/models.dart';

/// Material tints and accents from docs/DESIGN.md §2.5.
@immutable
class CategoryStyle {
  const CategoryStyle({required this.tint, required this.accent});
  final Color tint;
  final Color accent;

  static CategoryStyle of(WasteCategory c, Brightness b) {
    final dark = b == Brightness.dark;
    return switch (c) {
      WasteCategory.plastic => dark
          ? const CategoryStyle(tint: Color(0xFF1F3436), accent: Color(0xFF8FC9CC))
          : const CategoryStyle(tint: Color(0xFFDCE7E6), accent: Color(0xFF2F6F73)),
      WasteCategory.paper => dark
          ? const CategoryStyle(tint: Color(0xFF3A3125), accent: Color(0xFFD9B987))
          : const CategoryStyle(tint: Color(0xFFEADCC4), accent: Color(0xFF6E5228)),
      WasteCategory.metal => dark
          ? const CategoryStyle(tint: Color(0xFF2C3038), accent: Color(0xFFB9C0CB))
          : const CategoryStyle(tint: Color(0xFFDDDFE3), accent: Color(0xFF555E6B)),
      WasteCategory.glass => dark
          ? const CategoryStyle(tint: Color(0xFF1F3527), accent: Color(0xFF97CFAA))
          : const CategoryStyle(tint: Color(0xFFD9E8DC), accent: Color(0xFF2F6446)),
      WasteCategory.ewaste => dark
          ? const CategoryStyle(tint: Color(0xFF2E2742), accent: Color(0xFFC3B2E6))
          : const CategoryStyle(tint: Color(0xFFE2DBEA), accent: Color(0xFF5E4A86)),
    };
  }
}

extension CategoryStyleContext on BuildContext {
  CategoryStyle categoryStyle(WasteCategory c) => CategoryStyle.of(c, Theme.of(this).brightness);
}

