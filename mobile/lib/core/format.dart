import 'package:flutter/widgets.dart';
import 'package:intl/intl.dart';

import '../data/models/models.dart';
import 'context_ext.dart';

/// Number, money, weight and date formatting (docs/DESIGN.md §10).
/// Digits are always Western, as on Pakistani receipts.
class Fmt {
  Fmt(this.context);
  final BuildContext context;

  static Fmt of(BuildContext context) => Fmt(context);

  String get _locale => context.lang;

  static final _int = NumberFormat('#,##0', 'en');
  static final _one = NumberFormat('#,##0.#', 'en');

  /// "12.5" or "12" (no trailing .0).
  static String num1(double v) => _one.format(v);
  static String int0(num v) => _int.format(v.round());

  String kgValue(double kg) => context.l10n.unitKg(num1(kg));
  String pkr(double amount) => context.l10n.unitPkr(int0(amount));
  String points(int p) => context.l10n.unitPoints(int0(p));
  String rate(double r) => context.l10n.unitRate(int0(r));

  DateFormat _df(String pattern) => DateFormat(pattern, _locale);

  /// "Sat 14 Nov"
  String date(DateTime d) => _df('EEE d MMM').format(d);

  /// "14 Nov 2026"
  String longDate(DateTime d) => _df('d MMM y').format(d);

  /// "Sat"
  String weekday(DateTime d) => _df('EEE').format(d);

  /// "November 2026"
  String monthYear(DateTime d) => _df('MMMM y').format(d);

  /// "4:30 pm"
  String time(DateTime d) => _df('h:mm a').format(d);

  /// "Today", "Tomorrow" or "Sat 14 Nov".
  String day(DateTime d) {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final that = DateTime(d.year, d.month, d.day);
    final diff = that.difference(today).inDays;
    if (diff == 0) return context.l10n.today;
    if (diff == 1) return context.l10n.tomorrow;
    if (diff == -1) return context.l10n.yesterday;
    return date(d);
  }

  /// "Today · 4:00–6:00 pm"
  String slot(TimeSlot s) {
    final start = _df('h:mm').format(s.start);
    final end = _df('h:mm a').format(s.end);
    return '${day(s.start)} · $start–$end';
  }

  String slotTime(TimeSlot s) => '${_df('h:mm').format(s.start)}–${_df('h:mm a').format(s.end)}';

  /// "12 min ago", "3 hours ago", or a date for older events.
  String ago(DateTime d) {
    final diff = DateTime.now().difference(d);
    final l = context.l10n;
    if (diff.inMinutes < 1) return l.justNow;
    if (diff.inMinutes < 60) return l.minutesAgo(diff.inMinutes);
    if (diff.inHours < 24) return l.hoursAgo(diff.inHours);
    if (diff.inDays < 7) return l.daysAgo(diff.inDays);
    return date(d);
  }

  /// Formats a stored E.164 number for display: "0300 123 4567".
  static String phone(String e164) {
    final digits = e164.replaceAll(RegExp(r'\D'), '');
    final local = digits.startsWith('92') ? '0${digits.substring(2)}' : digits;
    if (local.length != 11) return e164;
    return '${local.substring(0, 4)} ${local.substring(4, 7)} ${local.substring(7)}';
  }
}
