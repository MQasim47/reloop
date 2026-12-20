import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';

import '../../app/session.dart';
import '../../core/context_ext.dart';
import '../../core/format.dart';
import '../../core/motion.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../data/models/models.dart';
import '../../data/providers.dart';
import '../../data/queries.dart';
import '../../shared/action.dart';
import '../../shared/widgets/widgets.dart';
import '../profile/address_form.dart';

/// Five-step booking flow: what, where, when, extras, review.
class BookPickupScreen extends ConsumerStatefulWidget {
  const BookPickupScreen({super.key});

  @override
  ConsumerState<BookPickupScreen> createState() => _BookPickupScreenState();
}

class _BookPickupScreenState extends ConsumerState<BookPickupScreen> {
  static const _steps = 5;
  int _step = 0;
  final Map<WasteCategory, double> _items = {};
  String? _addressId;
  TimeSlot? _slot;
  String? _photoPath;
  final _notes = TextEditingController();
  bool _busy = false;
  bool _showItemsError = false;
  Pickup? _booked;

  @override
  void initState() {
    super.initState();
    final addresses = ref.read(sessionProvider).user?.addresses ?? const [];
    if (addresses.isNotEmpty) _addressId = addresses.first.id;
  }

  @override
  void dispose() {
    _notes.dispose();
    super.dispose();
  }

  bool get _dirty => _items.isNotEmpty || _notes.text.isNotEmpty || _photoPath != null;

  bool _canContinue(List<Address> addresses) => switch (_step) {
        0 => true,
        1 => addresses.any((a) => a.id == _addressId),
        2 => _slot != null,
        _ => true,
      };

  void _next() {
    if (_step == 0 && _items.isEmpty) {
      setState(() => _showItemsError = true);
      return;
    }
    if (_step < _steps - 1) {
      setState(() => _step++);
    } else {
      _submit();
    }
  }

  Future<bool> _back() async {
    if (_step > 0) {
      setState(() => _step--);
      return false;
    }
    if (!_dirty) return true;
    final l = context.l10n;
    return confirmSheet(
      context,
      title: l.bookDiscardTitle,
      body: l.bookDiscardBody,
      confirmLabel: l.bookDiscardLeave,
      cancelLabel: l.bookDiscardStay,
      destructive: true,
    );
  }

  Future<void> _submit() async {
    final user = ref.read(sessionProvider).user!;
    final address = user.addresses.where((a) => a.id == _addressId).firstOrNull;
    if (address == null || _slot == null) return;
    setState(() => _busy = true);
    final booked = await runAction(
      context,
      () => ref.read(pickupRepositoryProvider).book(
            user.id,
            PickupRequest(
              items: [
                for (final c in WasteCategory.values)
                  if (_items.containsKey(c)) PickupItem(category: c, estimatedKg: _items[c]!),
              ],
              address: address,
              slot: _slot!,
              photoPath: _photoPath,
              notes: _notes.text,
            ),
          ),
    );
    if (!mounted) return;
    setState(() {
      _busy = false;
      _booked = booked;
    });
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final addresses = ref.watch(sessionProvider.select((s) => s.user?.addresses)) ?? const <Address>[];

    if (_booked != null) return _BookedView(pickup: _booked!);

    final titles = [l.bookStepWhat, l.bookStepWhere, l.bookStepWhen, l.bookStepExtras, l.bookStepReview];
    final motion = Motion.of(context);

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) async {
        if (didPop) return;
        final leave = await _back();
        if (leave && context.mounted) context.pop();
      },
      child: ScreenScaffold(
        topBar: Padding(
          padding: EdgeInsets.fromLTRB(context.gutter - Space.sm, Space.xs, context.gutter, Space.xs),
          child: Row(
            children: [
              AppIconButton(
                icon: _step == 0 ? Icons.close_rounded : Icons.arrow_back_rounded,
                tooltip: _step == 0 ? l.actionClose : l.actionBack,
                onPressed: () async {
                  final leave = await _back();
                  if (leave && context.mounted) context.pop();
                },
              ),
              const SizedBox(width: Space.sm),
              Expanded(child: FlowProgress(step: _step, total: _steps)),
            ],
          ),
        ),
        title: titles[_step],
        subtitle: _step == 0 ? l.bookStepWhatBody : null,
        body: AnimatedSwitcher(
          duration: motion.base,
          switchInCurve: Motion.baseCurve,
          transitionBuilder: (child, a) => FadeTransition(
            opacity: a,
            child: SlideTransition(position: Tween(begin: const Offset(0.04, 0), end: Offset.zero).animate(a), child: child),
          ),
          child: KeyedSubtree(
            key: ValueKey(_step),
            child: switch (_step) {
              0 => _WhatStep(
                  items: _items,
                  showError: _showItemsError,
                  onChanged: () => setState(() => _showItemsError = false),
                ),
              1 => _WhereStep(
                  addresses: addresses,
                  selectedId: _addressId,
                  onSelect: (id) => setState(() => _addressId = id),
                ),
              2 => _WhenStep(selected: _slot, onSelect: (s) => setState(() => _slot = s)),
              3 => _ExtrasStep(
                  photoPath: _photoPath,
                  notes: _notes,
                  onPhoto: (p) => setState(() => _photoPath = p),
                ),
              _ => _ReviewStep(
                  items: _items,
                  address: addresses.where((a) => a.id == _addressId).firstOrNull,
                  slot: _slot!,
                  notes: _notes.text,
                  photoPath: _photoPath,
                ),
            },
          ),
        ),
        bottom: AppButton(
          key: const Key('book-continue'),
          label: _step == _steps - 1 ? l.bookConfirm : l.actionContinue,
          loading: _busy,
          onPressed: _canContinue(addresses) ? _next : null,
        ),
      ),
    );
  }
}

class _WhatStep extends ConsumerWidget {
  const _WhatStep({required this.items, required this.showError, required this.onChanged});
  final Map<WasteCategory, double> items;
  final bool showError;
  final VoidCallback onChanged;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final rates = ref.watch(ratesProvider).valueOrNull;
    final f = Fmt.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (showError) ...[
          InlineError(context.l10n.bookSelectAtLeastOne),
          const SizedBox(height: Space.md),
        ],
        for (final c in WasteCategory.values) ...[
          CategoryTile(
            key: Key('cat-${c.name}'),
            category: c,
            selected: items.containsKey(c),
            kg: items[c] ?? 0,
            rate: rates == null ? null : f.rate(rates[c] ?? 0),
            onToggle: () {
              if (items.containsKey(c)) {
                items.remove(c);
              } else {
                items[c] = c == WasteCategory.ewaste ? 2 : 5;
              }
              onChanged();
            },
            onKgChanged: (v) {
              items[c] = v;
              onChanged();
            },
          ),
          const SizedBox(height: Space.md),
        ],
      ],
    );
  }
}

class _WhereStep extends StatelessWidget {
  const _WhereStep({required this.addresses, required this.selectedId, required this.onSelect});
  final List<Address> addresses;
  final String? selectedId;
  final ValueChanged<String> onSelect;

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final selected = addresses.where((a) => a.id == selectedId).firstOrNull;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (selected != null) ...[
          MapPreview(location: selected.location, height: 150, label: selected.short),
          const SizedBox(height: Space.sm),
          Text(l.bookMapHint, style: context.tt.bodySmall),
          const SizedBox(height: Space.lg),
        ],
        for (final a in addresses) ...[
          ChoiceRow(
            label: l.addressLabel(a.label),
            subtitle: [a.short, if (a.landmark != null) a.landmark!].join('\n'),
            leading: Icon(a.label == 'Shop' ? Icons.storefront_outlined : Icons.home_outlined, color: context.rc.text),
            selected: a.id == selectedId,
            onTap: () => onSelect(a.id),
          ),
          const SizedBox(height: Space.sm),
        ],
        const SizedBox(height: Space.sm),
        AppButton(
          key: const Key('book-add-address'),
          label: l.bookAddAddress,
          icon: Icons.add_location_alt_outlined,
          variant: AppButtonVariant.secondary,
          onPressed: () async {
            final a = await showAddressForm(context);
            if (a != null) onSelect(a.id);
          },
        ),
      ],
    );
  }
}

class _WhenStep extends ConsumerWidget {
  const _WhenStep({required this.selected, required this.onSelect});
  final TimeSlot? selected;
  final ValueChanged<TimeSlot> onSelect;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final f = Fmt.of(context);
    final c = context.rc;
    return AsyncView<List<TimeSlot>>(
      value: ref.watch(slotsProvider),
      onRetry: () => ref.invalidate(slotsProvider),
      loading: const SkeletonList(count: 3, padding: EdgeInsets.zero),
      data: (slots) {
        if (slots.isEmpty) {
          return EmptyState(title: context.l10n.bookStepWhen, body: context.l10n.bookNoSlots, glyph: StateGlyph.search, compact: true);
        }
        final byDay = <DateTime, List<TimeSlot>>{};
        for (final s in slots) {
          (byDay[DateTime(s.start.year, s.start.month, s.start.day)] ??= []).add(s);
        }
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            for (final e in byDay.entries) ...[
              SectionHeader(f.day(e.key) == f.date(e.key) ? f.date(e.key) : '${f.day(e.key)} · ${f.date(e.key)}'),
              const SizedBox(height: Space.sm),
              Wrap(
                spacing: Space.sm,
                runSpacing: Space.sm,
                children: [
                  for (final s in e.value)
                    _SlotChip(
                      key: Key('slot-${s.start.toIso8601String()}'),
                      label: f.slotTime(s),
                      selected: selected?.start == s.start,
                      onTap: () => onSelect(s),
                    ),
                ],
              ),
              const SizedBox(height: Space.xl),
            ],
            Text(context.l10n.homeBookBody, style: context.tt.bodySmall?.copyWith(color: c.muted)),
          ],
        );
      },
    );
  }
}

class _SlotChip extends StatelessWidget {
  const _SlotChip({super.key, required this.label, required this.selected, required this.onTap});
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
        color: selected ? (c.isDark ? Palette.bone : Palette.ink900) : c.raised,
        shape: RoundedRectangleBorder(borderRadius: Radii.mdAll, side: BorderSide(color: selected ? Colors.transparent : c.outlineStrong)),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Container(
            constraints: const BoxConstraints(minHeight: 52, minWidth: 140),
            padding: const EdgeInsets.symmetric(horizontal: Space.lg),
            alignment: Alignment.center,
            child: Text(
              label,
              style: context.tt.titleSmall?.copyWith(color: selected ? (c.isDark ? Palette.ink900 : Palette.bone) : c.text),
            ),
          ),
        ),
      ),
    );
  }
}

class _ExtrasStep extends StatelessWidget {
  const _ExtrasStep({required this.photoPath, required this.notes, required this.onPhoto});
  final String? photoPath;
  final TextEditingController notes;
  final ValueChanged<String?> onPhoto;

  Future<void> _pick(BuildContext context, ImageSource source) async {
    try {
      final file = await ImagePicker().pickImage(source: source, maxWidth: 1600, imageQuality: 80);
      if (file != null) onPhoto(file.path);
    } catch (_) {
      if (context.mounted) AppToast.show(context, context.l10n.bookPhotoFailed, kind: ToastKind.error);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (photoPath == null)
          AppCard(
            tone: CardTone.surface,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Icon(Icons.photo_camera_outlined, color: c.text),
                    const SizedBox(width: Space.md),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(l.bookPhoto, style: context.tt.titleSmall),
                          Text(l.bookPhotoBody, style: context.tt.bodySmall),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: Space.lg),
                Row(
                  children: [
                    Expanded(
                      child: AppButton(
                        label: l.bookPhotoCamera,
                        icon: Icons.photo_camera_outlined,
                        variant: AppButtonVariant.secondary,
                        onPressed: () => _pick(context, ImageSource.camera),
                      ),
                    ),
                    const SizedBox(width: Space.sm),
                    Expanded(
                      child: AppButton(
                        label: l.bookPhotoGallery,
                        icon: Icons.photo_library_outlined,
                        variant: AppButtonVariant.secondary,
                        onPressed: () => _pick(context, ImageSource.gallery),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          )
        else
          Stack(
            children: [
              ClipRRect(
                borderRadius: Radii.lgAll,
                child: Image.file(File(photoPath!), height: 200, width: double.infinity, fit: BoxFit.cover),
              ),
              PositionedDirectional(
                top: Space.sm,
                end: Space.sm,
                child: AppIconButton(icon: Icons.close_rounded, tooltip: l.bookPhotoRemove, filled: true, onPressed: () => onPhoto(null)),
              ),
            ],
          ),
        const SizedBox(height: Space.xl),
        AppTextField(
          key: const Key('book-notes'),
          label: l.bookNotes,
          hint: l.bookNotesHint,
          controller: notes,
          maxLines: 3,
          maxLength: 240,
        ),
      ],
    );
  }
}

class _ReviewStep extends ConsumerWidget {
  const _ReviewStep({required this.items, required this.address, required this.slot, required this.notes, required this.photoPath});
  final Map<WasteCategory, double> items;
  final Address? address;
  final TimeSlot slot;
  final String notes;
  final String? photoPath;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l10n;
    final f = Fmt.of(context);
    final c = context.rc;
    final rates = ref.watch(ratesProvider).valueOrNull ?? const {};
    var total = 0.0;
    for (final e in items.entries) {
      total += e.value * (rates[e.key] ?? 0);
    }
    final kg = items.values.fold<double>(0, (a, b) => a + b);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ReceiptCard(
          title: l.pickupItems,
          child: Column(
            children: [
              for (final cat in WasteCategory.values)
                if (items.containsKey(cat))
                  ReceiptRow(
                    leading: CategoryBadge(cat, size: 32),
                    label: l.category(cat),
                    caption: f.rate(rates[cat] ?? 0),
                    value: f.kgValue(items[cat]!),
                  ),
              const DashedDivider(),
              ReceiptRow(label: l.bookEstimate, value: f.kgValue(kg)),
              ReceiptRow(label: l.bookEstimatedValue, value: f.pkr(total), total: true),
              Text(l.bookEstimatedValueHint, style: context.tt.bodySmall),
            ],
          ),
        ),
        const SizedBox(height: Space.xl),
        if (address case final a?)
          InfoRow(icon: Icons.place_outlined, label: l.pickupAddress, value: [a.short, if (a.landmark != null) a.landmark!].join('\n')),
        InfoRow(icon: Icons.schedule_rounded, label: l.pickupSlot, value: f.slot(slot)),
        if (notes.trim().isNotEmpty) InfoRow(icon: Icons.sticky_note_2_outlined, label: l.pickupNotes, value: notes.trim()),
        if (photoPath != null) ...[
          const SizedBox(height: Space.sm),
          ClipRRect(borderRadius: Radii.mdAll, child: Image.file(File(photoPath!), height: 120, fit: BoxFit.cover)),
        ],
        const SizedBox(height: Space.md),
        Row(
          children: [
            Icon(Icons.payments_outlined, size: 18, color: c.muted),
            const SizedBox(width: Space.sm),
            Expanded(child: Text(l.faq5a, style: context.tt.bodySmall)),
          ],
        ),
      ],
    );
  }
}

/// Success: the ring starts with its first segment and the searching pulse.
class _BookedView extends StatelessWidget {
  const _BookedView({required this.pickup});
  final Pickup pickup;

  @override
  Widget build(BuildContext context) {
    final l = context.l10n;
    final c = context.rc;
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: context.gutter),
          child: Column(
            children: [
              const Spacer(),
              LoopTracker(status: pickup.status, size: 220),
              const SizedBox(height: Space.xxl),
              Text(l.bookSuccessTitle, style: context.tt.displaySmall, textAlign: TextAlign.center),
              const SizedBox(height: Space.sm),
              Text(l.bookSuccessBody(pickup.address.area), style: context.tt.bodyLarge?.copyWith(color: c.muted), textAlign: TextAlign.center),
              const SizedBox(height: Space.md),
              Text(pickup.code, style: AppType.code(16, color: c.muted)),
              const Spacer(),
              AppButton(
                key: const Key('book-track'),
                label: l.bookTrack,
                onPressed: () => context.pushReplacement('/pickup/${pickup.id}'),
              ),
              const SizedBox(height: Space.sm),
              AppButton(label: l.bookBackHome, variant: AppButtonVariant.ghost, onPressed: () => context.go('/home')),
              const SizedBox(height: Space.lg),
            ],
          ),
        ),
      ),
    );
  }
}
