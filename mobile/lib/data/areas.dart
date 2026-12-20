import 'models/models.dart';

/// Pilot service areas in Nawabshah with an approximate centre for each.
/// Used for new addresses and collector applications until a map SDK and
/// geocoding are added.
const nawabshahAreas = <String, GeoPoint>{
  'Housing Society': GeoPoint(26.2442, 68.4100),
  'Gulshan-e-Ali Colony': GeoPoint(26.2510, 68.4155),
  'Muslim Colony': GeoPoint(26.2380, 68.4180),
  'Ghanghra Mohalla': GeoPoint(26.2422, 68.4013),
  'Kehkashan Colony': GeoPoint(26.2391, 68.4032),
  'Sakrand Road': GeoPoint(26.2475, 68.4221),
  'Qazi Ahmed Road': GeoPoint(26.2350, 68.4090),
  'Station Road': GeoPoint(26.2490, 68.4065),
  'Mohni Bazar': GeoPoint(26.2468, 68.4042),
  'QUEST Colony': GeoPoint(26.2605, 68.3961),
  'Bilawal Colony': GeoPoint(26.2551, 68.4232),
};

const collectorVehicles = ['Loader rickshaw', 'Donkey cart', 'Motorcycle with cart', 'Handcart'];
