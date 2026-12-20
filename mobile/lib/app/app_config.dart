/// Product identity and build-time switches.
///
/// The product may be renamed. The name and tagline are read from here and
/// passed into localized strings as parameters, so a rename is a one-line change.
class AppConfig {
  const AppConfig._();

  static const String appName = 'ReLoop';
  static const String taglineEn = 'Your scrap, weighed fairly. Your city, closed loop.';
  static const String taglineUr = 'آپ کا کباڑ، ایمانداری سے تولا ہوا۔ آپ کا شہر، مکمل لوپ۔';

  static const String pilotCity = 'Nawabshah';
  static const String supportPhone = '+92 244 9370 100';
  static const String supportWhatsApp = '+92 300 0737 566';

  /// When true, the app runs on the in-memory mock data layer and exposes the
  /// demo tools in Profile (role switch, partner confirmation, failure rate).
  static const bool demoMode = true;

  /// One-time password accepted by the mock auth repository.
  static const String demoOtp = '246810';

  static String tagline(String languageCode) =>
      languageCode == 'ur' ? taglineUr : taglineEn;
}
