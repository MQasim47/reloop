import 'models/models.dart';

/// Business rules shared by mock data and UI explanations.
/// When the server exists these come from it, but the UI only reads them
/// through repositories or the explanatory screens below.
abstract final class Rules {
  /// Reward points per kg delivered to a recycler. Harder-to-recycle
  /// materials earn more so households separate them.
  static const pointsPerKg = <WasteCategory, int>{
    WasteCategory.plastic: 10,
    WasteCategory.paper: 6,
    WasteCategory.metal: 8,
    WasteCategory.glass: 5,
    WasteCategory.ewaste: 15,
  };

  /// Bonus for every pickup whose loop closes.
  static const loopBonus = 25;

  /// One-time bonus on sign-up.
  static const welcomeBonus = 50;

  /// Approximate kg CO2e avoided per kg recycled (conservative published
  /// ranges for mixed streams; shown to users as an estimate).
  static const co2PerKg = <WasteCategory, double>{
    WasteCategory.plastic: 1.5,
    WasteCategory.paper: 0.9,
    WasteCategory.metal: 1.8,
    WasteCategory.glass: 0.3,
    WasteCategory.ewaste: 2.5,
  };

  /// Default household rates in PKR per kg for the Nawabshah pilot.
  static const householdRates = <WasteCategory, double>{
    WasteCategory.plastic: 70,
    WasteCategory.paper: 40,
    WasteCategory.metal: 130,
    WasteCategory.glass: 14,
    WasteCategory.ewaste: 190,
  };

  static const double minKg = 0.5;
  static const double maxKgPerCategory = 500;

  static int pointsFor(List<PickupItem> items) {
    var p = 0.0;
    for (final i in items) {
      p += (i.actualKg ?? 0) * (pointsPerKg[i.category] ?? 0);
    }
    return p.round() + loopBonus;
  }
}
