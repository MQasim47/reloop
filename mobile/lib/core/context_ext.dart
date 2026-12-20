import 'package:flutter/material.dart';

import '../data/models/models.dart';
import '../l10n/gen/app_localizations.dart';
import 'theme/tokens.dart';

extension ReloopContext on BuildContext {
  AppLocalizations get l10n => AppLocalizations.of(this);
  ReloopColors get rc => Theme.of(this).extension<ReloopColors>()!;
  TextTheme get tt => Theme.of(this).textTheme;
  bool get isUrdu => Localizations.localeOf(this).languageCode == 'ur';
  String get lang => Localizations.localeOf(this).languageCode;
  double get gutter => Space.gutter(this);
}

/// Localized labels for domain enums.
extension DomainLabels on AppLocalizations {
  String category(WasteCategory c) => switch (c) {
        WasteCategory.plastic => catPlastic,
        WasteCategory.paper => catPaper,
        WasteCategory.metal => catMetal,
        WasteCategory.glass => catGlass,
        WasteCategory.ewaste => catEwaste,
      };

  String categoryHint(WasteCategory c) => switch (c) {
        WasteCategory.plastic => catPlasticHint,
        WasteCategory.paper => catPaperHint,
        WasteCategory.metal => catMetalHint,
        WasteCategory.glass => catGlassHint,
        WasteCategory.ewaste => catEwasteHint,
      };

  String status(PickupStatus s) => switch (s) {
        PickupStatus.requested => statusRequested,
        PickupStatus.accepted => statusAccepted,
        PickupStatus.collected => statusCollected,
        PickupStatus.confirmed => statusConfirmed,
        PickupStatus.inBatch => statusInBatch,
        PickupStatus.delivered => statusDelivered,
        PickupStatus.rewarded => statusRewarded,
        PickupStatus.cancelled => statusCancelled,
        PickupStatus.disputed => statusDisputed,
      };

  String statusBody(PickupStatus s, {String? collectorName}) => switch (s) {
        PickupStatus.requested => statusRequestedBody,
        PickupStatus.accepted => statusAcceptedBody(collectorName ?? ''),
        PickupStatus.collected => statusCollectedBody,
        PickupStatus.confirmed => statusConfirmedBody,
        PickupStatus.inBatch => statusInBatchBody,
        PickupStatus.delivered => statusDeliveredBody,
        PickupStatus.rewarded => statusRewardedBody,
        PickupStatus.cancelled => statusCancelledBody,
        PickupStatus.disputed => statusDisputedBody,
      };

  String couponType(CouponType t) => switch (t) {
        CouponType.food => couponFood,
        CouponType.grocery => couponGrocery,
        CouponType.pharmacy => couponPharmacy,
        CouponType.education => couponEducation,
        CouponType.services => couponServices,
      };

  String batchStatus(BatchStatus s) => switch (s) {
        BatchStatus.ready => cBatchReady,
        BatchStatus.inTransit => cBatchTransit,
        BatchStatus.received => cBatchReceived,
      };

  /// Vehicles are stored in English; show the localized label when known.
  String vehicle(String stored) => switch (stored) {
        'Loader rickshaw' => vehicleRickshaw,
        'Donkey cart' => vehicleCart,
        'Motorcycle with cart' => vehicleBike,
        'Handcart' => vehicleHandcart,
        _ => stored,
      };

  /// Address labels are stored in English; seeded custom labels pass through.
  String addressLabel(String stored) => switch (stored) {
        'Home' => addressLabelHome,
        'Shop' => addressLabelShop,
        'Other' => addressLabelOther,
        _ => stored,
      };

  /// Maps a repository error code to a friendly message.
  String error(Object e, {required String appName}) {
    final code = e is RepoException ? e.code : 'generic';
    return switch (code) {
      'network' => errorNetwork(appName),
      'invalid_otp' => errorInvalidOtp,
      'invalid_phone' => errorInvalidPhone,
      'insufficient_points' => errorInsufficientPoints,
      'out_of_stock' => errorOutOfStock,
      'already_taken' => errorAlreadyTaken,
      'cannot_cancel' => errorCannotCancel,
      'no_items' => bookSelectAtLeastOne,
      'invalid_weight' => cWeightMissing,
      _ => errorGeneric,
    };
  }
}
