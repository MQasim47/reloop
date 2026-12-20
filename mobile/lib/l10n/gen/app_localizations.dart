import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_en.dart';
import 'app_localizations_ur.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'gen/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations)!;
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('en'),
    Locale('ur'),
  ];

  /// No description provided for @actionContinue.
  ///
  /// In en, this message translates to:
  /// **'Continue'**
  String get actionContinue;

  /// No description provided for @actionBack.
  ///
  /// In en, this message translates to:
  /// **'Back'**
  String get actionBack;

  /// No description provided for @actionCancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get actionCancel;

  /// No description provided for @actionRetry.
  ///
  /// In en, this message translates to:
  /// **'Try again'**
  String get actionRetry;

  /// No description provided for @actionDone.
  ///
  /// In en, this message translates to:
  /// **'Done'**
  String get actionDone;

  /// No description provided for @actionSave.
  ///
  /// In en, this message translates to:
  /// **'Save'**
  String get actionSave;

  /// No description provided for @actionClose.
  ///
  /// In en, this message translates to:
  /// **'Close'**
  String get actionClose;

  /// No description provided for @actionSkip.
  ///
  /// In en, this message translates to:
  /// **'Skip'**
  String get actionSkip;

  /// No description provided for @actionEdit.
  ///
  /// In en, this message translates to:
  /// **'Edit'**
  String get actionEdit;

  /// No description provided for @actionRemove.
  ///
  /// In en, this message translates to:
  /// **'Remove'**
  String get actionRemove;

  /// No description provided for @actionCall.
  ///
  /// In en, this message translates to:
  /// **'Call'**
  String get actionCall;

  /// No description provided for @actionSeeAll.
  ///
  /// In en, this message translates to:
  /// **'See all'**
  String get actionSeeAll;

  /// No description provided for @unitKg.
  ///
  /// In en, this message translates to:
  /// **'{value} kg'**
  String unitKg(String value);

  /// No description provided for @unitPkr.
  ///
  /// In en, this message translates to:
  /// **'Rs {value}'**
  String unitPkr(String value);

  /// No description provided for @unitPoints.
  ///
  /// In en, this message translates to:
  /// **'{value} pts'**
  String unitPoints(String value);

  /// No description provided for @unitRate.
  ///
  /// In en, this message translates to:
  /// **'Rs {rate}/kg'**
  String unitRate(String rate);

  /// No description provided for @today.
  ///
  /// In en, this message translates to:
  /// **'Today'**
  String get today;

  /// No description provided for @tomorrow.
  ///
  /// In en, this message translates to:
  /// **'Tomorrow'**
  String get tomorrow;

  /// No description provided for @yesterday.
  ///
  /// In en, this message translates to:
  /// **'Yesterday'**
  String get yesterday;

  /// No description provided for @earlier.
  ///
  /// In en, this message translates to:
  /// **'Earlier'**
  String get earlier;

  /// No description provided for @justNow.
  ///
  /// In en, this message translates to:
  /// **'Just now'**
  String get justNow;

  /// No description provided for @minutesAgo.
  ///
  /// In en, this message translates to:
  /// **'{n, plural, =1{1 min ago} other{{n} min ago}}'**
  String minutesAgo(int n);

  /// No description provided for @hoursAgo.
  ///
  /// In en, this message translates to:
  /// **'{n, plural, =1{1 hour ago} other{{n} hours ago}}'**
  String hoursAgo(int n);

  /// No description provided for @daysAgo.
  ///
  /// In en, this message translates to:
  /// **'{n, plural, =1{1 day ago} other{{n} days ago}}'**
  String daysAgo(int n);

  /// No description provided for @nPickups.
  ///
  /// In en, this message translates to:
  /// **'{n, plural, =0{No pickups} =1{1 pickup} other{{n} pickups}}'**
  String nPickups(int n);

  /// No description provided for @errorTitle.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t load this'**
  String get errorTitle;

  /// No description provided for @errorNetwork.
  ///
  /// In en, this message translates to:
  /// **'We couldn\'t reach {appName}. Check your connection and try again.'**
  String errorNetwork(String appName);

  /// No description provided for @errorGeneric.
  ///
  /// In en, this message translates to:
  /// **'Something went wrong. Please try again.'**
  String get errorGeneric;

  /// No description provided for @errorInvalidOtp.
  ///
  /// In en, this message translates to:
  /// **'That code doesn\'t match. Check the SMS and try again.'**
  String get errorInvalidOtp;

  /// No description provided for @errorInvalidPhone.
  ///
  /// In en, this message translates to:
  /// **'Enter a valid mobile number, like 0300 1234567.'**
  String get errorInvalidPhone;

  /// No description provided for @errorInsufficientPoints.
  ///
  /// In en, this message translates to:
  /// **'You don\'t have enough points for this coupon yet.'**
  String get errorInsufficientPoints;

  /// No description provided for @errorOutOfStock.
  ///
  /// In en, this message translates to:
  /// **'This coupon has run out.'**
  String get errorOutOfStock;

  /// No description provided for @errorAlreadyTaken.
  ///
  /// In en, this message translates to:
  /// **'Another collector accepted this pickup first.'**
  String get errorAlreadyTaken;

  /// No description provided for @errorCannotCancel.
  ///
  /// In en, this message translates to:
  /// **'This pickup can no longer be cancelled.'**
  String get errorCannotCancel;

  /// No description provided for @languageTitle.
  ///
  /// In en, this message translates to:
  /// **'Choose your language'**
  String get languageTitle;

  /// No description provided for @languageSubtitle.
  ///
  /// In en, this message translates to:
  /// **'You can change this any time in Profile.'**
  String get languageSubtitle;

  /// No description provided for @languageEnglish.
  ///
  /// In en, this message translates to:
  /// **'English'**
  String get languageEnglish;

  /// No description provided for @languageUrdu.
  ///
  /// In en, this message translates to:
  /// **'اردو'**
  String get languageUrdu;

  /// No description provided for @onboard1Title.
  ///
  /// In en, this message translates to:
  /// **'Your scrap has value'**
  String get onboard1Title;

  /// No description provided for @onboard1Body.
  ///
  /// In en, this message translates to:
  /// **'Book a pickup for plastic, paper, metal, glass or e-waste. A verified kabari comes to your door.'**
  String get onboard1Body;

  /// No description provided for @onboard2Title.
  ///
  /// In en, this message translates to:
  /// **'Weighed in front of you'**
  String get onboard2Title;

  /// No description provided for @onboard2Body.
  ///
  /// In en, this message translates to:
  /// **'Your collector weighs everything on the spot. You check the weight in the app before you\'re paid in cash.'**
  String get onboard2Body;

  /// No description provided for @onboard3Title.
  ///
  /// In en, this message translates to:
  /// **'Close the loop, earn rewards'**
  String get onboard3Title;

  /// No description provided for @onboard3Body.
  ///
  /// In en, this message translates to:
  /// **'Follow your waste until it reaches a recycler. When the loop closes, you earn points for coupons from shops in {city}.'**
  String onboard3Body(String city);

  /// No description provided for @onboardNext.
  ///
  /// In en, this message translates to:
  /// **'Next'**
  String get onboardNext;

  /// No description provided for @onboardStart.
  ///
  /// In en, this message translates to:
  /// **'Get started'**
  String get onboardStart;

  /// No description provided for @phoneTitle.
  ///
  /// In en, this message translates to:
  /// **'Your mobile number'**
  String get phoneTitle;

  /// No description provided for @phoneSubtitle.
  ///
  /// In en, this message translates to:
  /// **'We\'ll send a 6-digit code by SMS.'**
  String get phoneSubtitle;

  /// No description provided for @phoneLabel.
  ///
  /// In en, this message translates to:
  /// **'Mobile number'**
  String get phoneLabel;

  /// No description provided for @sendCode.
  ///
  /// In en, this message translates to:
  /// **'Send code'**
  String get sendCode;

  /// No description provided for @demoAccountsTitle.
  ///
  /// In en, this message translates to:
  /// **'Sample accounts'**
  String get demoAccountsTitle;

  /// No description provided for @demoAccountsBody.
  ///
  /// In en, this message translates to:
  /// **'Household 0300 1234567 · Collector 0301 7654321 · Pending collector 0303 5551234. Any other number creates a new account.'**
  String get demoAccountsBody;

  /// No description provided for @otpTitle.
  ///
  /// In en, this message translates to:
  /// **'Enter the code'**
  String get otpTitle;

  /// No description provided for @otpSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Sent to {phone}.'**
  String otpSubtitle(String phone);

  /// No description provided for @otpDemoHint.
  ///
  /// In en, this message translates to:
  /// **'Sample code: {code}'**
  String otpDemoHint(String code);

  /// No description provided for @otpResend.
  ///
  /// In en, this message translates to:
  /// **'Resend code'**
  String get otpResend;

  /// No description provided for @otpResendIn.
  ///
  /// In en, this message translates to:
  /// **'Resend in {seconds}s'**
  String otpResendIn(String seconds);

  /// No description provided for @otpResent.
  ///
  /// In en, this message translates to:
  /// **'A new code is on its way.'**
  String get otpResent;

  /// No description provided for @otpVerify.
  ///
  /// In en, this message translates to:
  /// **'Verify'**
  String get otpVerify;

  /// No description provided for @otpChangeNumber.
  ///
  /// In en, this message translates to:
  /// **'Change number'**
  String get otpChangeNumber;

  /// No description provided for @roleTitle.
  ///
  /// In en, this message translates to:
  /// **'How will you use {appName}?'**
  String roleTitle(String appName);

  /// No description provided for @roleHousehold.
  ///
  /// In en, this message translates to:
  /// **'I have waste'**
  String get roleHousehold;

  /// No description provided for @roleHouseholdBody.
  ///
  /// In en, this message translates to:
  /// **'Book pickups for my home or shop and earn rewards.'**
  String get roleHouseholdBody;

  /// No description provided for @roleCollector.
  ///
  /// In en, this message translates to:
  /// **'I am a collector'**
  String get roleCollector;

  /// No description provided for @roleCollectorBody.
  ///
  /// In en, this message translates to:
  /// **'Collect from households near me and deliver batches to recyclers.'**
  String get roleCollectorBody;

  /// No description provided for @detailsTitle.
  ///
  /// In en, this message translates to:
  /// **'About you'**
  String get detailsTitle;

  /// No description provided for @nameLabel.
  ///
  /// In en, this message translates to:
  /// **'Full name'**
  String get nameLabel;

  /// No description provided for @nameHint.
  ///
  /// In en, this message translates to:
  /// **'e.g. Sana Memon'**
  String get nameHint;

  /// No description provided for @nameError.
  ///
  /// In en, this message translates to:
  /// **'Please enter your name.'**
  String get nameError;

  /// No description provided for @businessToggle.
  ///
  /// In en, this message translates to:
  /// **'This is a shop or business'**
  String get businessToggle;

  /// No description provided for @businessNameLabel.
  ///
  /// In en, this message translates to:
  /// **'Business name'**
  String get businessNameLabel;

  /// No description provided for @businessNameHint.
  ///
  /// In en, this message translates to:
  /// **'e.g. Shaikh General Store'**
  String get businessNameHint;

  /// No description provided for @createAccount.
  ///
  /// In en, this message translates to:
  /// **'Create account'**
  String get createAccount;

  /// No description provided for @collectorDetailsTitle.
  ///
  /// In en, this message translates to:
  /// **'Collector details'**
  String get collectorDetailsTitle;

  /// No description provided for @collectorDetailsBody.
  ///
  /// In en, this message translates to:
  /// **'We verify every collector before they can accept pickups. This usually takes one working day.'**
  String get collectorDetailsBody;

  /// No description provided for @vehicleLabel.
  ///
  /// In en, this message translates to:
  /// **'How do you carry waste?'**
  String get vehicleLabel;

  /// No description provided for @vehicleRickshaw.
  ///
  /// In en, this message translates to:
  /// **'Loader rickshaw'**
  String get vehicleRickshaw;

  /// No description provided for @vehicleCart.
  ///
  /// In en, this message translates to:
  /// **'Donkey cart'**
  String get vehicleCart;

  /// No description provided for @vehicleBike.
  ///
  /// In en, this message translates to:
  /// **'Motorcycle with cart'**
  String get vehicleBike;

  /// No description provided for @vehicleHandcart.
  ///
  /// In en, this message translates to:
  /// **'Handcart'**
  String get vehicleHandcart;

  /// No description provided for @areaLabel.
  ///
  /// In en, this message translates to:
  /// **'Main area'**
  String get areaLabel;

  /// No description provided for @cnicLabel.
  ///
  /// In en, this message translates to:
  /// **'Last 4 digits of your CNIC'**
  String get cnicLabel;

  /// No description provided for @cnicError.
  ///
  /// In en, this message translates to:
  /// **'Enter 4 digits.'**
  String get cnicError;

  /// No description provided for @submitApplication.
  ///
  /// In en, this message translates to:
  /// **'Submit for verification'**
  String get submitApplication;

  /// No description provided for @navHome.
  ///
  /// In en, this message translates to:
  /// **'Home'**
  String get navHome;

  /// No description provided for @navPickups.
  ///
  /// In en, this message translates to:
  /// **'Pickups'**
  String get navPickups;

  /// No description provided for @navRewards.
  ///
  /// In en, this message translates to:
  /// **'Rewards'**
  String get navRewards;

  /// No description provided for @navProfile.
  ///
  /// In en, this message translates to:
  /// **'Profile'**
  String get navProfile;

  /// No description provided for @navToday.
  ///
  /// In en, this message translates to:
  /// **'Today'**
  String get navToday;

  /// No description provided for @navBatches.
  ///
  /// In en, this message translates to:
  /// **'Batches'**
  String get navBatches;

  /// No description provided for @navEarnings.
  ///
  /// In en, this message translates to:
  /// **'Earnings'**
  String get navEarnings;

  /// No description provided for @catPlastic.
  ///
  /// In en, this message translates to:
  /// **'Plastic'**
  String get catPlastic;

  /// No description provided for @catPaper.
  ///
  /// In en, this message translates to:
  /// **'Paper & cardboard'**
  String get catPaper;

  /// No description provided for @catMetal.
  ///
  /// In en, this message translates to:
  /// **'Metal'**
  String get catMetal;

  /// No description provided for @catGlass.
  ///
  /// In en, this message translates to:
  /// **'Glass'**
  String get catGlass;

  /// No description provided for @catEwaste.
  ///
  /// In en, this message translates to:
  /// **'E-waste'**
  String get catEwaste;

  /// No description provided for @catPlasticHint.
  ///
  /// In en, this message translates to:
  /// **'Bottles, containers, shoppers'**
  String get catPlasticHint;

  /// No description provided for @catPaperHint.
  ///
  /// In en, this message translates to:
  /// **'Newspaper, books, cartons'**
  String get catPaperHint;

  /// No description provided for @catMetalHint.
  ///
  /// In en, this message translates to:
  /// **'Iron, steel, aluminium, utensils'**
  String get catMetalHint;

  /// No description provided for @catGlassHint.
  ///
  /// In en, this message translates to:
  /// **'Bottles and jars'**
  String get catGlassHint;

  /// No description provided for @catEwasteHint.
  ///
  /// In en, this message translates to:
  /// **'Phones, chargers, cables, small appliances'**
  String get catEwasteHint;

  /// No description provided for @statusRequested.
  ///
  /// In en, this message translates to:
  /// **'Requested'**
  String get statusRequested;

  /// No description provided for @statusAccepted.
  ///
  /// In en, this message translates to:
  /// **'Accepted'**
  String get statusAccepted;

  /// No description provided for @statusCollected.
  ///
  /// In en, this message translates to:
  /// **'Weighed'**
  String get statusCollected;

  /// No description provided for @statusConfirmed.
  ///
  /// In en, this message translates to:
  /// **'Confirmed'**
  String get statusConfirmed;

  /// No description provided for @statusInBatch.
  ///
  /// In en, this message translates to:
  /// **'In batch'**
  String get statusInBatch;

  /// No description provided for @statusDelivered.
  ///
  /// In en, this message translates to:
  /// **'Delivered'**
  String get statusDelivered;

  /// No description provided for @statusRewarded.
  ///
  /// In en, this message translates to:
  /// **'Rewarded'**
  String get statusRewarded;

  /// No description provided for @statusCancelled.
  ///
  /// In en, this message translates to:
  /// **'Cancelled'**
  String get statusCancelled;

  /// No description provided for @statusDisputed.
  ///
  /// In en, this message translates to:
  /// **'Disputed'**
  String get statusDisputed;

  /// No description provided for @statusRequestedBody.
  ///
  /// In en, this message translates to:
  /// **'Finding a collector near you'**
  String get statusRequestedBody;

  /// No description provided for @statusAcceptedBody.
  ///
  /// In en, this message translates to:
  /// **'{name} will come in your time slot'**
  String statusAcceptedBody(String name);

  /// No description provided for @statusCollectedBody.
  ///
  /// In en, this message translates to:
  /// **'Check the weight and confirm'**
  String get statusCollectedBody;

  /// No description provided for @statusConfirmedBody.
  ///
  /// In en, this message translates to:
  /// **'Paid in cash. Waiting to be batched'**
  String get statusConfirmedBody;

  /// No description provided for @statusInBatchBody.
  ///
  /// In en, this message translates to:
  /// **'On its way to a recycler with other pickups'**
  String get statusInBatchBody;

  /// No description provided for @statusDeliveredBody.
  ///
  /// In en, this message translates to:
  /// **'Received by the recycler'**
  String get statusDeliveredBody;

  /// No description provided for @statusRewardedBody.
  ///
  /// In en, this message translates to:
  /// **'Loop closed. Points added'**
  String get statusRewardedBody;

  /// No description provided for @statusCancelledBody.
  ///
  /// In en, this message translates to:
  /// **'This pickup was cancelled'**
  String get statusCancelledBody;

  /// No description provided for @statusDisputedBody.
  ///
  /// In en, this message translates to:
  /// **'You asked for a re-weigh'**
  String get statusDisputedBody;

  /// No description provided for @loopStep.
  ///
  /// In en, this message translates to:
  /// **'Step {step} of 7'**
  String loopStep(String step);

  /// No description provided for @loopClosed.
  ///
  /// In en, this message translates to:
  /// **'Loop closed'**
  String get loopClosed;

  /// No description provided for @loopA11y.
  ///
  /// In en, this message translates to:
  /// **'Pickup progress: {status}, step {step} of 7'**
  String loopA11y(String status, String step);

  /// No description provided for @homeGreetingMorning.
  ///
  /// In en, this message translates to:
  /// **'Good morning, {name}'**
  String homeGreetingMorning(String name);

  /// No description provided for @homeGreetingAfternoon.
  ///
  /// In en, this message translates to:
  /// **'Good afternoon, {name}'**
  String homeGreetingAfternoon(String name);

  /// No description provided for @homeGreetingEvening.
  ///
  /// In en, this message translates to:
  /// **'Good evening, {name}'**
  String homeGreetingEvening(String name);

  /// No description provided for @homeBookTitle.
  ///
  /// In en, this message translates to:
  /// **'Book a pickup'**
  String get homeBookTitle;

  /// No description provided for @homeBookBody.
  ///
  /// In en, this message translates to:
  /// **'We\'ll find a verified collector nearby.'**
  String get homeBookBody;

  /// No description provided for @homeActiveTitle.
  ///
  /// In en, this message translates to:
  /// **'In progress'**
  String get homeActiveTitle;

  /// No description provided for @homeNeedsYou.
  ///
  /// In en, this message translates to:
  /// **'Needs your confirmation'**
  String get homeNeedsYou;

  /// No description provided for @homeConfirmCta.
  ///
  /// In en, this message translates to:
  /// **'Check weight'**
  String get homeConfirmCta;

  /// No description provided for @homeTrackCta.
  ///
  /// In en, this message translates to:
  /// **'Track'**
  String get homeTrackCta;

  /// No description provided for @homePoints.
  ///
  /// In en, this message translates to:
  /// **'Your points'**
  String get homePoints;

  /// No description provided for @homeRedeem.
  ///
  /// In en, this message translates to:
  /// **'Redeem'**
  String get homeRedeem;

  /// No description provided for @homeImpactTitle.
  ///
  /// In en, this message translates to:
  /// **'Your impact'**
  String get homeImpactTitle;

  /// No description provided for @homeImpactKg.
  ///
  /// In en, this message translates to:
  /// **'recycled with {appName}'**
  String homeImpactKg(String appName);

  /// No description provided for @homeImpactCo2.
  ///
  /// In en, this message translates to:
  /// **'≈ {value} kg CO₂ avoided'**
  String homeImpactCo2(String value);

  /// No description provided for @homeImpactCash.
  ///
  /// In en, this message translates to:
  /// **'{value} earned in cash'**
  String homeImpactCash(String value);

  /// No description provided for @homeNoActive.
  ///
  /// In en, this message translates to:
  /// **'Nothing in progress'**
  String get homeNoActive;

  /// No description provided for @homeNoActiveBody.
  ///
  /// In en, this message translates to:
  /// **'Book a pickup when your scrap is ready. Most are collected the same day.'**
  String get homeNoActiveBody;

  /// No description provided for @homeRates.
  ///
  /// In en, this message translates to:
  /// **'Today\'s rates'**
  String get homeRates;

  /// No description provided for @homeRatesBody.
  ///
  /// In en, this message translates to:
  /// **'What collectors pay in {city}, per kg'**
  String homeRatesBody(String city);

  /// No description provided for @homeNotifications.
  ///
  /// In en, this message translates to:
  /// **'Notifications'**
  String get homeNotifications;

  /// No description provided for @bookTitle.
  ///
  /// In en, this message translates to:
  /// **'Book a pickup'**
  String get bookTitle;

  /// No description provided for @bookStepWhat.
  ///
  /// In en, this message translates to:
  /// **'What do you have?'**
  String get bookStepWhat;

  /// No description provided for @bookStepWhatBody.
  ///
  /// In en, this message translates to:
  /// **'Pick one or more and estimate the weight. The collector weighs it exactly.'**
  String get bookStepWhatBody;

  /// No description provided for @bookStepWhere.
  ///
  /// In en, this message translates to:
  /// **'Where should we come?'**
  String get bookStepWhere;

  /// No description provided for @bookStepWhen.
  ///
  /// In en, this message translates to:
  /// **'When suits you?'**
  String get bookStepWhen;

  /// No description provided for @bookStepExtras.
  ///
  /// In en, this message translates to:
  /// **'Anything else?'**
  String get bookStepExtras;

  /// No description provided for @bookStepReview.
  ///
  /// In en, this message translates to:
  /// **'Review your pickup'**
  String get bookStepReview;

  /// No description provided for @bookStepOf.
  ///
  /// In en, this message translates to:
  /// **'Step {step} of {total}'**
  String bookStepOf(String step, String total);

  /// No description provided for @bookEstimate.
  ///
  /// In en, this message translates to:
  /// **'Estimated weight'**
  String get bookEstimate;

  /// No description provided for @bookEstimatedValue.
  ///
  /// In en, this message translates to:
  /// **'Estimated value'**
  String get bookEstimatedValue;

  /// No description provided for @bookEstimatedValueHint.
  ///
  /// In en, this message translates to:
  /// **'The final amount depends on the weight measured at your door.'**
  String get bookEstimatedValueHint;

  /// No description provided for @bookSelectAtLeastOne.
  ///
  /// In en, this message translates to:
  /// **'Choose at least one material.'**
  String get bookSelectAtLeastOne;

  /// No description provided for @bookAddAddress.
  ///
  /// In en, this message translates to:
  /// **'Add a new address'**
  String get bookAddAddress;

  /// No description provided for @bookMapHint.
  ///
  /// In en, this message translates to:
  /// **'The collector gets directions to this pin.'**
  String get bookMapHint;

  /// No description provided for @bookNoSlots.
  ///
  /// In en, this message translates to:
  /// **'No time slots left in the next few days. Please try again tomorrow.'**
  String get bookNoSlots;

  /// No description provided for @bookPhoto.
  ///
  /// In en, this message translates to:
  /// **'Add a photo'**
  String get bookPhoto;

  /// No description provided for @bookPhotoBody.
  ///
  /// In en, this message translates to:
  /// **'Helps the collector bring the right vehicle.'**
  String get bookPhotoBody;

  /// No description provided for @bookPhotoCamera.
  ///
  /// In en, this message translates to:
  /// **'Take a photo'**
  String get bookPhotoCamera;

  /// No description provided for @bookPhotoGallery.
  ///
  /// In en, this message translates to:
  /// **'Choose from gallery'**
  String get bookPhotoGallery;

  /// No description provided for @bookPhotoRemove.
  ///
  /// In en, this message translates to:
  /// **'Remove photo'**
  String get bookPhotoRemove;

  /// No description provided for @bookPhotoFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t open the camera or gallery.'**
  String get bookPhotoFailed;

  /// No description provided for @bookNotes.
  ///
  /// In en, this message translates to:
  /// **'Notes for the collector'**
  String get bookNotes;

  /// No description provided for @bookNotesHint.
  ///
  /// In en, this message translates to:
  /// **'e.g. Cartons are on the roof. Ring twice.'**
  String get bookNotesHint;

  /// No description provided for @bookConfirm.
  ///
  /// In en, this message translates to:
  /// **'Request pickup'**
  String get bookConfirm;

  /// No description provided for @bookSuccessTitle.
  ///
  /// In en, this message translates to:
  /// **'Pickup requested'**
  String get bookSuccessTitle;

  /// No description provided for @bookSuccessBody.
  ///
  /// In en, this message translates to:
  /// **'We\'re finding a collector near {area}. You\'ll get a notification when someone accepts.'**
  String bookSuccessBody(String area);

  /// No description provided for @bookTrack.
  ///
  /// In en, this message translates to:
  /// **'Track pickup'**
  String get bookTrack;

  /// No description provided for @bookBackHome.
  ///
  /// In en, this message translates to:
  /// **'Back to home'**
  String get bookBackHome;

  /// No description provided for @bookDiscardTitle.
  ///
  /// In en, this message translates to:
  /// **'Leave without booking?'**
  String get bookDiscardTitle;

  /// No description provided for @bookDiscardBody.
  ///
  /// In en, this message translates to:
  /// **'What you\'ve entered will be lost.'**
  String get bookDiscardBody;

  /// No description provided for @bookDiscardLeave.
  ///
  /// In en, this message translates to:
  /// **'Leave'**
  String get bookDiscardLeave;

  /// No description provided for @bookDiscardStay.
  ///
  /// In en, this message translates to:
  /// **'Keep booking'**
  String get bookDiscardStay;

  /// No description provided for @addressTitle.
  ///
  /// In en, this message translates to:
  /// **'New address'**
  String get addressTitle;

  /// No description provided for @addressLabelField.
  ///
  /// In en, this message translates to:
  /// **'Save as'**
  String get addressLabelField;

  /// No description provided for @addressLabelHome.
  ///
  /// In en, this message translates to:
  /// **'Home'**
  String get addressLabelHome;

  /// No description provided for @addressLabelShop.
  ///
  /// In en, this message translates to:
  /// **'Shop'**
  String get addressLabelShop;

  /// No description provided for @addressLabelOther.
  ///
  /// In en, this message translates to:
  /// **'Other'**
  String get addressLabelOther;

  /// No description provided for @addressLine.
  ///
  /// In en, this message translates to:
  /// **'House / shop and street'**
  String get addressLine;

  /// No description provided for @addressLineHint.
  ///
  /// In en, this message translates to:
  /// **'e.g. House 14, Street 3'**
  String get addressLineHint;

  /// No description provided for @addressLineError.
  ///
  /// In en, this message translates to:
  /// **'Enter your house or shop and street.'**
  String get addressLineError;

  /// No description provided for @addressArea.
  ///
  /// In en, this message translates to:
  /// **'Area'**
  String get addressArea;

  /// No description provided for @addressLandmark.
  ///
  /// In en, this message translates to:
  /// **'Nearby landmark (optional)'**
  String get addressLandmark;

  /// No description provided for @addressLandmarkHint.
  ///
  /// In en, this message translates to:
  /// **'e.g. Near Jamia Masjid Bilal'**
  String get addressLandmarkHint;

  /// No description provided for @addressSave.
  ///
  /// In en, this message translates to:
  /// **'Save address'**
  String get addressSave;

  /// No description provided for @addressesTitle.
  ///
  /// In en, this message translates to:
  /// **'Saved addresses'**
  String get addressesTitle;

  /// No description provided for @addressesEmpty.
  ///
  /// In en, this message translates to:
  /// **'No saved addresses'**
  String get addressesEmpty;

  /// No description provided for @addressesEmptyBody.
  ///
  /// In en, this message translates to:
  /// **'Add your home or shop so booking takes seconds.'**
  String get addressesEmptyBody;

  /// No description provided for @addressRemoveTitle.
  ///
  /// In en, this message translates to:
  /// **'Remove this address?'**
  String get addressRemoveTitle;

  /// No description provided for @addressSaved.
  ///
  /// In en, this message translates to:
  /// **'Address saved'**
  String get addressSaved;

  /// No description provided for @pickupTitle.
  ///
  /// In en, this message translates to:
  /// **'Pickup {code}'**
  String pickupTitle(String code);

  /// No description provided for @pickupItems.
  ///
  /// In en, this message translates to:
  /// **'Materials'**
  String get pickupItems;

  /// No description provided for @pickupEstimated.
  ///
  /// In en, this message translates to:
  /// **'Estimated {kg}'**
  String pickupEstimated(String kg);

  /// No description provided for @pickupCollector.
  ///
  /// In en, this message translates to:
  /// **'Your collector'**
  String get pickupCollector;

  /// No description provided for @pickupCollectorPending.
  ///
  /// In en, this message translates to:
  /// **'Your collector\'s details appear here once someone accepts.'**
  String get pickupCollectorPending;

  /// No description provided for @pickupTimeline.
  ///
  /// In en, this message translates to:
  /// **'Timeline'**
  String get pickupTimeline;

  /// No description provided for @pickupSlot.
  ///
  /// In en, this message translates to:
  /// **'Time slot'**
  String get pickupSlot;

  /// No description provided for @pickupAddress.
  ///
  /// In en, this message translates to:
  /// **'Address'**
  String get pickupAddress;

  /// No description provided for @pickupNotes.
  ///
  /// In en, this message translates to:
  /// **'Notes'**
  String get pickupNotes;

  /// No description provided for @pickupPhoto.
  ///
  /// In en, this message translates to:
  /// **'Photo'**
  String get pickupPhoto;

  /// No description provided for @pickupCancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel pickup'**
  String get pickupCancel;

  /// No description provided for @pickupCancelTitle.
  ///
  /// In en, this message translates to:
  /// **'Cancel this pickup?'**
  String get pickupCancelTitle;

  /// No description provided for @pickupCancelBody.
  ///
  /// In en, this message translates to:
  /// **'Your collector will be told. You can book again any time.'**
  String get pickupCancelBody;

  /// No description provided for @pickupCancelKeep.
  ///
  /// In en, this message translates to:
  /// **'Keep pickup'**
  String get pickupCancelKeep;

  /// No description provided for @pickupCancelled.
  ///
  /// In en, this message translates to:
  /// **'Pickup cancelled'**
  String get pickupCancelled;

  /// No description provided for @pickupConfirmCta.
  ///
  /// In en, this message translates to:
  /// **'Check and confirm weight'**
  String get pickupConfirmCta;

  /// No description provided for @pickupPointsEarned.
  ///
  /// In en, this message translates to:
  /// **'+{points} pts'**
  String pickupPointsEarned(String points);

  /// No description provided for @pickupPaidCash.
  ///
  /// In en, this message translates to:
  /// **'Paid in cash'**
  String get pickupPaidCash;

  /// No description provided for @collectorVerified.
  ///
  /// In en, this message translates to:
  /// **'Verified collector'**
  String get collectorVerified;

  /// No description provided for @collectorStats.
  ///
  /// In en, this message translates to:
  /// **'{rating} rating · {count} pickups'**
  String collectorStats(String rating, String count);

  /// No description provided for @weighTitle.
  ///
  /// In en, this message translates to:
  /// **'Confirm the weight'**
  String get weighTitle;

  /// No description provided for @weighSubtitle.
  ///
  /// In en, this message translates to:
  /// **'{name} weighed your materials. Check the scale before you accept the cash.'**
  String weighSubtitle(String name);

  /// No description provided for @weighEstimate.
  ///
  /// In en, this message translates to:
  /// **'You estimated {kg}'**
  String weighEstimate(String kg);

  /// No description provided for @weighTotalWeight.
  ///
  /// In en, this message translates to:
  /// **'Total weight'**
  String get weighTotalWeight;

  /// No description provided for @weighCashToReceive.
  ///
  /// In en, this message translates to:
  /// **'Cash to receive'**
  String get weighCashToReceive;

  /// No description provided for @weighFormula.
  ///
  /// In en, this message translates to:
  /// **'{kg} × {rate}'**
  String weighFormula(String kg, String rate);

  /// No description provided for @weighConfirm.
  ///
  /// In en, this message translates to:
  /// **'Weight is correct'**
  String get weighConfirm;

  /// No description provided for @weighDispute.
  ///
  /// In en, this message translates to:
  /// **'Something\'s wrong'**
  String get weighDispute;

  /// No description provided for @weighConfirmedTitle.
  ///
  /// In en, this message translates to:
  /// **'Confirmed'**
  String get weighConfirmedTitle;

  /// No description provided for @weighConfirmedBody.
  ///
  /// In en, this message translates to:
  /// **'Collect {amount} in cash from {name}. We\'ll tell you when your waste reaches the recycler.'**
  String weighConfirmedBody(String amount, String name);

  /// No description provided for @weighReceipt.
  ///
  /// In en, this message translates to:
  /// **'Weighing receipt'**
  String get weighReceipt;

  /// No description provided for @weighDisputedBanner.
  ///
  /// In en, this message translates to:
  /// **'You disputed this weight: {reason}'**
  String weighDisputedBanner(String reason);

  /// No description provided for @disputeTitle.
  ///
  /// In en, this message translates to:
  /// **'What\'s wrong?'**
  String get disputeTitle;

  /// No description provided for @disputeBody.
  ///
  /// In en, this message translates to:
  /// **'The collector will re-weigh in front of you. Nothing is final until you agree.'**
  String get disputeBody;

  /// No description provided for @disputeReasonLower.
  ///
  /// In en, this message translates to:
  /// **'The scale showed more'**
  String get disputeReasonLower;

  /// No description provided for @disputeReasonRate.
  ///
  /// In en, this message translates to:
  /// **'The rate isn\'t what we agreed'**
  String get disputeReasonRate;

  /// No description provided for @disputeReasonItems.
  ///
  /// In en, this message translates to:
  /// **'Some items are missing'**
  String get disputeReasonItems;

  /// No description provided for @disputeReasonOther.
  ///
  /// In en, this message translates to:
  /// **'Something else'**
  String get disputeReasonOther;

  /// No description provided for @disputeOtherHint.
  ///
  /// In en, this message translates to:
  /// **'Tell us what happened'**
  String get disputeOtherHint;

  /// No description provided for @disputeSubmit.
  ///
  /// In en, this message translates to:
  /// **'Send'**
  String get disputeSubmit;

  /// No description provided for @disputeSent.
  ///
  /// In en, this message translates to:
  /// **'Sent. Your collector will re-weigh.'**
  String get disputeSent;

  /// No description provided for @historyTitle.
  ///
  /// In en, this message translates to:
  /// **'Your pickups'**
  String get historyTitle;

  /// No description provided for @filterAll.
  ///
  /// In en, this message translates to:
  /// **'All'**
  String get filterAll;

  /// No description provided for @filterActive.
  ///
  /// In en, this message translates to:
  /// **'Active'**
  String get filterActive;

  /// No description provided for @filterCompleted.
  ///
  /// In en, this message translates to:
  /// **'Completed'**
  String get filterCompleted;

  /// No description provided for @filterCancelled.
  ///
  /// In en, this message translates to:
  /// **'Cancelled'**
  String get filterCancelled;

  /// No description provided for @historyEmpty.
  ///
  /// In en, this message translates to:
  /// **'No pickups yet'**
  String get historyEmpty;

  /// No description provided for @historyEmptyBody.
  ///
  /// In en, this message translates to:
  /// **'Your first pickup takes under a minute to book.'**
  String get historyEmptyBody;

  /// No description provided for @historyEmptyFiltered.
  ///
  /// In en, this message translates to:
  /// **'Nothing here'**
  String get historyEmptyFiltered;

  /// No description provided for @historyEmptyFilteredBody.
  ///
  /// In en, this message translates to:
  /// **'No pickups match this filter.'**
  String get historyEmptyFilteredBody;

  /// No description provided for @rewardsTitle.
  ///
  /// In en, this message translates to:
  /// **'Rewards'**
  String get rewardsTitle;

  /// No description provided for @rewardsBalance.
  ///
  /// In en, this message translates to:
  /// **'Points balance'**
  String get rewardsBalance;

  /// No description provided for @rewardsHowTitle.
  ///
  /// In en, this message translates to:
  /// **'How you earn'**
  String get rewardsHowTitle;

  /// No description provided for @rewardsHowBody.
  ///
  /// In en, this message translates to:
  /// **'Points are added when your waste reaches a recycler, so every point is a closed loop.'**
  String get rewardsHowBody;

  /// No description provided for @rewardsPerKg.
  ///
  /// In en, this message translates to:
  /// **'{points} pts per kg'**
  String rewardsPerKg(String points);

  /// No description provided for @rewardsLoopBonus.
  ///
  /// In en, this message translates to:
  /// **'+{points} for every closed loop'**
  String rewardsLoopBonus(String points);

  /// No description provided for @rewardsWelcome.
  ///
  /// In en, this message translates to:
  /// **'+{points} welcome bonus'**
  String rewardsWelcome(String points);

  /// No description provided for @rewardsCatalogue.
  ///
  /// In en, this message translates to:
  /// **'Coupons near you'**
  String get rewardsCatalogue;

  /// No description provided for @rewardsMyCoupons.
  ///
  /// In en, this message translates to:
  /// **'My coupons'**
  String get rewardsMyCoupons;

  /// No description provided for @rewardsHistory.
  ///
  /// In en, this message translates to:
  /// **'Points history'**
  String get rewardsHistory;

  /// No description provided for @rewardsRedeem.
  ///
  /// In en, this message translates to:
  /// **'Redeem for {points} pts'**
  String rewardsRedeem(String points);

  /// No description provided for @rewardsNeedMore.
  ///
  /// In en, this message translates to:
  /// **'{points} more pts needed'**
  String rewardsNeedMore(String points);

  /// No description provided for @rewardsRedeemTitle.
  ///
  /// In en, this message translates to:
  /// **'Redeem this coupon?'**
  String get rewardsRedeemTitle;

  /// No description provided for @rewardsRedeemBody.
  ///
  /// In en, this message translates to:
  /// **'{points} points will be deducted. The coupon is valid for {days} days.'**
  String rewardsRedeemBody(String points, String days);

  /// No description provided for @rewardsRedeemed.
  ///
  /// In en, this message translates to:
  /// **'Coupon ready'**
  String get rewardsRedeemed;

  /// No description provided for @rewardsShowCode.
  ///
  /// In en, this message translates to:
  /// **'Show this code at {business}.'**
  String rewardsShowCode(String business);

  /// No description provided for @rewardsValidUntil.
  ///
  /// In en, this message translates to:
  /// **'Valid until {date}'**
  String rewardsValidUntil(String date);

  /// No description provided for @rewardsExpired.
  ///
  /// In en, this message translates to:
  /// **'Expired'**
  String get rewardsExpired;

  /// No description provided for @rewardsActive.
  ///
  /// In en, this message translates to:
  /// **'Active'**
  String get rewardsActive;

  /// No description provided for @rewardsLeft.
  ///
  /// In en, this message translates to:
  /// **'{n, plural, =1{Only 1 left} other{{n} left}}'**
  String rewardsLeft(int n);

  /// No description provided for @rewardsNoCoupons.
  ///
  /// In en, this message translates to:
  /// **'No coupons yet'**
  String get rewardsNoCoupons;

  /// No description provided for @rewardsNoCouponsBody.
  ///
  /// In en, this message translates to:
  /// **'Redeem points for discounts at shops in {city}.'**
  String rewardsNoCouponsBody(String city);

  /// No description provided for @rewardsNoHistory.
  ///
  /// In en, this message translates to:
  /// **'No points yet'**
  String get rewardsNoHistory;

  /// No description provided for @rewardsNoHistoryBody.
  ///
  /// In en, this message translates to:
  /// **'Your first closed loop adds points here.'**
  String get rewardsNoHistoryBody;

  /// No description provided for @rewardsTerms.
  ///
  /// In en, this message translates to:
  /// **'Terms'**
  String get rewardsTerms;

  /// No description provided for @ledgerEarned.
  ///
  /// In en, this message translates to:
  /// **'Pickup {code}'**
  String ledgerEarned(String code);

  /// No description provided for @ledgerBonus.
  ///
  /// In en, this message translates to:
  /// **'Welcome bonus'**
  String get ledgerBonus;

  /// No description provided for @couponFood.
  ///
  /// In en, this message translates to:
  /// **'Food'**
  String get couponFood;

  /// No description provided for @couponGrocery.
  ///
  /// In en, this message translates to:
  /// **'Grocery'**
  String get couponGrocery;

  /// No description provided for @couponPharmacy.
  ///
  /// In en, this message translates to:
  /// **'Pharmacy'**
  String get couponPharmacy;

  /// No description provided for @couponEducation.
  ///
  /// In en, this message translates to:
  /// **'Books & school'**
  String get couponEducation;

  /// No description provided for @couponServices.
  ///
  /// In en, this message translates to:
  /// **'Services'**
  String get couponServices;

  /// No description provided for @notificationsTitle.
  ///
  /// In en, this message translates to:
  /// **'Notifications'**
  String get notificationsTitle;

  /// No description provided for @notificationsMarkAll.
  ///
  /// In en, this message translates to:
  /// **'Mark all read'**
  String get notificationsMarkAll;

  /// No description provided for @notificationsEmpty.
  ///
  /// In en, this message translates to:
  /// **'You\'re all caught up'**
  String get notificationsEmpty;

  /// No description provided for @notificationsEmptyBody.
  ///
  /// In en, this message translates to:
  /// **'We\'ll let you know when something moves.'**
  String get notificationsEmptyBody;

  /// No description provided for @notifAccepted.
  ///
  /// In en, this message translates to:
  /// **'{code} accepted'**
  String notifAccepted(String code);

  /// No description provided for @notifAcceptedBody.
  ///
  /// In en, this message translates to:
  /// **'A collector will come in your time slot.'**
  String get notifAcceptedBody;

  /// No description provided for @notifWeight.
  ///
  /// In en, this message translates to:
  /// **'Weight recorded for {code}'**
  String notifWeight(String code);

  /// No description provided for @notifWeightBody.
  ///
  /// In en, this message translates to:
  /// **'Check and confirm {amount}.'**
  String notifWeightBody(String amount);

  /// No description provided for @notifConfirmed.
  ///
  /// In en, this message translates to:
  /// **'{code} confirmed'**
  String notifConfirmed(String code);

  /// No description provided for @notifConfirmedBody.
  ///
  /// In en, this message translates to:
  /// **'The household confirmed {amount}.'**
  String notifConfirmedBody(String amount);

  /// No description provided for @notifDisputed.
  ///
  /// In en, this message translates to:
  /// **'{code} disputed'**
  String notifDisputed(String code);

  /// No description provided for @notifDisputedBody.
  ///
  /// In en, this message translates to:
  /// **'The household asked for a re-weigh.'**
  String get notifDisputedBody;

  /// No description provided for @notifDelivered.
  ///
  /// In en, this message translates to:
  /// **'{code} delivered'**
  String notifDelivered(String code);

  /// No description provided for @notifDeliveredBody.
  ///
  /// In en, this message translates to:
  /// **'Your waste reached the recycler.'**
  String get notifDeliveredBody;

  /// No description provided for @notifPoints.
  ///
  /// In en, this message translates to:
  /// **'+{points} points'**
  String notifPoints(String points);

  /// No description provided for @notifPointsBody.
  ///
  /// In en, this message translates to:
  /// **'The loop closed on {code}.'**
  String notifPointsBody(String code);

  /// No description provided for @notifCoupon.
  ///
  /// In en, this message translates to:
  /// **'Coupon redeemed'**
  String get notifCoupon;

  /// No description provided for @notifCouponBody.
  ///
  /// In en, this message translates to:
  /// **'Find it in My coupons.'**
  String get notifCouponBody;

  /// No description provided for @notifNewRequest.
  ///
  /// In en, this message translates to:
  /// **'New request nearby'**
  String get notifNewRequest;

  /// No description provided for @notifNewRequestBody.
  ///
  /// In en, this message translates to:
  /// **'{code} is waiting for a collector.'**
  String notifNewRequestBody(String code);

  /// No description provided for @notifBatch.
  ///
  /// In en, this message translates to:
  /// **'Batch received'**
  String get notifBatch;

  /// No description provided for @notifBatchBody.
  ///
  /// In en, this message translates to:
  /// **'The recycler confirmed your batch.'**
  String get notifBatchBody;

  /// No description provided for @notifVerification.
  ///
  /// In en, this message translates to:
  /// **'Application received'**
  String get notifVerification;

  /// No description provided for @notifVerificationBody.
  ///
  /// In en, this message translates to:
  /// **'We\'ll verify your details within one working day.'**
  String get notifVerificationBody;

  /// No description provided for @profileTitle.
  ///
  /// In en, this message translates to:
  /// **'Profile'**
  String get profileTitle;

  /// No description provided for @profileLanguage.
  ///
  /// In en, this message translates to:
  /// **'Language'**
  String get profileLanguage;

  /// No description provided for @profileTheme.
  ///
  /// In en, this message translates to:
  /// **'Appearance'**
  String get profileTheme;

  /// No description provided for @themeSystem.
  ///
  /// In en, this message translates to:
  /// **'Match phone'**
  String get themeSystem;

  /// No description provided for @themeLight.
  ///
  /// In en, this message translates to:
  /// **'Light'**
  String get themeLight;

  /// No description provided for @themeDark.
  ///
  /// In en, this message translates to:
  /// **'Dark'**
  String get themeDark;

  /// No description provided for @profileAddresses.
  ///
  /// In en, this message translates to:
  /// **'Saved addresses'**
  String get profileAddresses;

  /// No description provided for @profileHelp.
  ///
  /// In en, this message translates to:
  /// **'Help & support'**
  String get profileHelp;

  /// No description provided for @profileSignOut.
  ///
  /// In en, this message translates to:
  /// **'Sign out'**
  String get profileSignOut;

  /// No description provided for @profileSignOutTitle.
  ///
  /// In en, this message translates to:
  /// **'Sign out of {appName}?'**
  String profileSignOutTitle(String appName);

  /// No description provided for @profileMemberSince.
  ///
  /// In en, this message translates to:
  /// **'Member since {date}'**
  String profileMemberSince(String date);

  /// No description provided for @profileEditName.
  ///
  /// In en, this message translates to:
  /// **'Edit name'**
  String get profileEditName;

  /// No description provided for @profileNameSaved.
  ///
  /// In en, this message translates to:
  /// **'Name updated'**
  String get profileNameSaved;

  /// No description provided for @profileVersion.
  ///
  /// In en, this message translates to:
  /// **'Version {version}'**
  String profileVersion(String version);

  /// No description provided for @profileSettings.
  ///
  /// In en, this message translates to:
  /// **'Settings'**
  String get profileSettings;

  /// No description provided for @profileAccount.
  ///
  /// In en, this message translates to:
  /// **'Account'**
  String get profileAccount;

  /// No description provided for @helpTitle.
  ///
  /// In en, this message translates to:
  /// **'Help & support'**
  String get helpTitle;

  /// No description provided for @helpBody.
  ///
  /// In en, this message translates to:
  /// **'Our team in {city} answers 9 am to 7 pm, Monday to Saturday.'**
  String helpBody(String city);

  /// No description provided for @helpCall.
  ///
  /// In en, this message translates to:
  /// **'Call support'**
  String get helpCall;

  /// No description provided for @helpWhatsApp.
  ///
  /// In en, this message translates to:
  /// **'WhatsApp'**
  String get helpWhatsApp;

  /// No description provided for @helpFaq.
  ///
  /// In en, this message translates to:
  /// **'Common questions'**
  String get helpFaq;

  /// No description provided for @faq1q.
  ///
  /// In en, this message translates to:
  /// **'How is the rate decided?'**
  String get faq1q;

  /// No description provided for @faq1a.
  ///
  /// In en, this message translates to:
  /// **'Rates follow the {city} scrap market and are shown before you book. The collector records the rate with the weight, so you see the exact amount before accepting cash.'**
  String faq1a(String city);

  /// No description provided for @faq2q.
  ///
  /// In en, this message translates to:
  /// **'What if the weight looks wrong?'**
  String get faq2q;

  /// No description provided for @faq2a.
  ///
  /// In en, this message translates to:
  /// **'Tap “Something\'s wrong” on the confirmation screen. The collector re-weighs in front of you, and nothing is final until you agree.'**
  String get faq2a;

  /// No description provided for @faq3q.
  ///
  /// In en, this message translates to:
  /// **'When do I get points?'**
  String get faq3q;

  /// No description provided for @faq3a.
  ///
  /// In en, this message translates to:
  /// **'When the recycler confirms they received the batch your waste travelled in. You\'ll get a notification.'**
  String get faq3a;

  /// No description provided for @faq4q.
  ///
  /// In en, this message translates to:
  /// **'Do you take wet or mixed waste?'**
  String get faq4q;

  /// No description provided for @faq4a.
  ///
  /// In en, this message translates to:
  /// **'No. Keep materials dry and separated. Food and medical waste are not collected.'**
  String get faq4a;

  /// No description provided for @faq5q.
  ///
  /// In en, this message translates to:
  /// **'Is payment made in the app?'**
  String get faq5q;

  /// No description provided for @faq5a.
  ///
  /// In en, this message translates to:
  /// **'No. You\'re always paid in cash at your door. The app keeps a record of the weight, rate and amount.'**
  String get faq5a;

  /// No description provided for @demoTitle.
  ///
  /// In en, this message translates to:
  /// **'Demo tools'**
  String get demoTitle;

  /// No description provided for @demoBody.
  ///
  /// In en, this message translates to:
  /// **'These controls only exist while the app runs on sample data.'**
  String get demoBody;

  /// No description provided for @demoSwitchAccount.
  ///
  /// In en, this message translates to:
  /// **'Switch account'**
  String get demoSwitchAccount;

  /// No description provided for @demoHousehold.
  ///
  /// In en, this message translates to:
  /// **'Household'**
  String get demoHousehold;

  /// No description provided for @demoCollector.
  ///
  /// In en, this message translates to:
  /// **'Verified collector'**
  String get demoCollector;

  /// No description provided for @demoPendingCollector.
  ///
  /// In en, this message translates to:
  /// **'Collector awaiting verification'**
  String get demoPendingCollector;

  /// No description provided for @demoFailure.
  ///
  /// In en, this message translates to:
  /// **'Simulated network failures'**
  String get demoFailure;

  /// No description provided for @demoFailureOff.
  ///
  /// In en, this message translates to:
  /// **'Off'**
  String get demoFailureOff;

  /// No description provided for @demoPartnerTitle.
  ///
  /// In en, this message translates to:
  /// **'Recycling partner'**
  String get demoPartnerTitle;

  /// No description provided for @demoPartnerBody.
  ///
  /// In en, this message translates to:
  /// **'Partners confirm batches from the web portal. Use this to simulate it.'**
  String get demoPartnerBody;

  /// No description provided for @demoConfirmBatch.
  ///
  /// In en, this message translates to:
  /// **'Simulate partner receipt'**
  String get demoConfirmBatch;

  /// No description provided for @demoBatchConfirmed.
  ///
  /// In en, this message translates to:
  /// **'Partner confirmed {code}'**
  String demoBatchConfirmed(String code);

  /// No description provided for @demoApprove.
  ///
  /// In en, this message translates to:
  /// **'Approve this collector'**
  String get demoApprove;

  /// No description provided for @cVerifyTitle.
  ///
  /// In en, this message translates to:
  /// **'We\'re checking your details'**
  String get cVerifyTitle;

  /// No description provided for @cVerifyBody.
  ///
  /// In en, this message translates to:
  /// **'Our field team checks your CNIC and visits your area. You can accept pickups once you\'re approved, usually within one working day.'**
  String get cVerifyBody;

  /// No description provided for @cVerifyStep1.
  ///
  /// In en, this message translates to:
  /// **'Application received'**
  String get cVerifyStep1;

  /// No description provided for @cVerifyStep2.
  ///
  /// In en, this message translates to:
  /// **'CNIC check'**
  String get cVerifyStep2;

  /// No description provided for @cVerifyStep3.
  ///
  /// In en, this message translates to:
  /// **'Field visit'**
  String get cVerifyStep3;

  /// No description provided for @cVerifyStep4.
  ///
  /// In en, this message translates to:
  /// **'Ready to collect'**
  String get cVerifyStep4;

  /// No description provided for @cVerifyCall.
  ///
  /// In en, this message translates to:
  /// **'Call us'**
  String get cVerifyCall;

  /// No description provided for @cVerifyRefresh.
  ///
  /// In en, this message translates to:
  /// **'Check status'**
  String get cVerifyRefresh;

  /// No description provided for @cVerifyStillPending.
  ///
  /// In en, this message translates to:
  /// **'Still being checked. We will call you.'**
  String get cVerifyStillPending;

  /// No description provided for @cOnline.
  ///
  /// In en, this message translates to:
  /// **'Online'**
  String get cOnline;

  /// No description provided for @cOffline.
  ///
  /// In en, this message translates to:
  /// **'Offline'**
  String get cOffline;

  /// No description provided for @cOnlineBody.
  ///
  /// In en, this message translates to:
  /// **'You\'re receiving requests'**
  String get cOnlineBody;

  /// No description provided for @cOfflineBody.
  ///
  /// In en, this message translates to:
  /// **'Go online to see requests near you'**
  String get cOfflineBody;

  /// No description provided for @cGoOnline.
  ///
  /// In en, this message translates to:
  /// **'Go online'**
  String get cGoOnline;

  /// No description provided for @cNearby.
  ///
  /// In en, this message translates to:
  /// **'Requests near you'**
  String get cNearby;

  /// No description provided for @cNearbyEmpty.
  ///
  /// In en, this message translates to:
  /// **'No requests right now'**
  String get cNearbyEmpty;

  /// No description provided for @cNearbyEmptyBody.
  ///
  /// In en, this message translates to:
  /// **'New requests appear here. Stay online.'**
  String get cNearbyEmptyBody;

  /// No description provided for @cKmAway.
  ///
  /// In en, this message translates to:
  /// **'{km} km away'**
  String cKmAway(String km);

  /// No description provided for @cMyPickups.
  ///
  /// In en, this message translates to:
  /// **'My pickups'**
  String get cMyPickups;

  /// No description provided for @cToday.
  ///
  /// In en, this message translates to:
  /// **'Collected today'**
  String get cToday;

  /// No description provided for @cTodayEmpty.
  ///
  /// In en, this message translates to:
  /// **'Nothing collected yet today'**
  String get cTodayEmpty;

  /// No description provided for @cAccept.
  ///
  /// In en, this message translates to:
  /// **'Accept'**
  String get cAccept;

  /// No description provided for @cDecline.
  ///
  /// In en, this message translates to:
  /// **'Not now'**
  String get cDecline;

  /// No description provided for @cAccepted.
  ///
  /// In en, this message translates to:
  /// **'Accepted. Go to {area}.'**
  String cAccepted(String area);

  /// No description provided for @cRequestTitle.
  ///
  /// In en, this message translates to:
  /// **'Request {code}'**
  String cRequestTitle(String code);

  /// No description provided for @cSlot.
  ///
  /// In en, this message translates to:
  /// **'Come between'**
  String get cSlot;

  /// No description provided for @cEstimated.
  ///
  /// In en, this message translates to:
  /// **'Estimated'**
  String get cEstimated;

  /// No description provided for @cEstimatedValue.
  ///
  /// In en, this message translates to:
  /// **'You\'ll pay about'**
  String get cEstimatedValue;

  /// No description provided for @cHousehold.
  ///
  /// In en, this message translates to:
  /// **'Household'**
  String get cHousehold;

  /// No description provided for @cBusiness.
  ///
  /// In en, this message translates to:
  /// **'Shop'**
  String get cBusiness;

  /// No description provided for @cDirections.
  ///
  /// In en, this message translates to:
  /// **'Directions'**
  String get cDirections;

  /// No description provided for @cCallUser.
  ///
  /// In en, this message translates to:
  /// **'Call'**
  String get cCallUser;

  /// No description provided for @cStartWeighing.
  ///
  /// In en, this message translates to:
  /// **'Weigh materials'**
  String get cStartWeighing;

  /// No description provided for @cWeighTitle.
  ///
  /// In en, this message translates to:
  /// **'Weigh materials'**
  String get cWeighTitle;

  /// No description provided for @cWeighBody.
  ///
  /// In en, this message translates to:
  /// **'Put each material on the scale and enter the reading.'**
  String get cWeighBody;

  /// No description provided for @cWeightKg.
  ///
  /// In en, this message translates to:
  /// **'Weight (kg)'**
  String get cWeightKg;

  /// No description provided for @cRate.
  ///
  /// In en, this message translates to:
  /// **'Rate per kg'**
  String get cRate;

  /// No description provided for @cTotalToPay.
  ///
  /// In en, this message translates to:
  /// **'Pay in cash'**
  String get cTotalToPay;

  /// No description provided for @cSubmitWeights.
  ///
  /// In en, this message translates to:
  /// **'Send to household'**
  String get cSubmitWeights;

  /// No description provided for @cWeightMissing.
  ///
  /// In en, this message translates to:
  /// **'Enter a weight for every material.'**
  String get cWeightMissing;

  /// No description provided for @cWaitingTitle.
  ///
  /// In en, this message translates to:
  /// **'Waiting for {name}'**
  String cWaitingTitle(String name);

  /// No description provided for @cWaitingBody.
  ///
  /// In en, this message translates to:
  /// **'Show the reading to the household. They confirm on their phone, then you pay {amount} in cash.'**
  String cWaitingBody(String amount);

  /// No description provided for @cConfirmedTitle.
  ///
  /// In en, this message translates to:
  /// **'Confirmed by household'**
  String get cConfirmedTitle;

  /// No description provided for @cConfirmedBody.
  ///
  /// In en, this message translates to:
  /// **'Pay {amount} in cash. This pickup is ready to batch.'**
  String cConfirmedBody(String amount);

  /// No description provided for @cDisputedTitle.
  ///
  /// In en, this message translates to:
  /// **'Household wants a re-weigh'**
  String get cDisputedTitle;

  /// No description provided for @cDisputedBody.
  ///
  /// In en, this message translates to:
  /// **'Reason: {reason}. Weigh again together and send.'**
  String cDisputedBody(String reason);

  /// No description provided for @cReweigh.
  ///
  /// In en, this message translates to:
  /// **'Weigh again'**
  String get cReweigh;

  /// No description provided for @cBatchesTitle.
  ///
  /// In en, this message translates to:
  /// **'Batches'**
  String get cBatchesTitle;

  /// No description provided for @cCreateBatch.
  ///
  /// In en, this message translates to:
  /// **'Create batch'**
  String get cCreateBatch;

  /// No description provided for @cBatchableTitle.
  ///
  /// In en, this message translates to:
  /// **'Ready to batch'**
  String get cBatchableTitle;

  /// No description provided for @cBatchableBody.
  ///
  /// In en, this message translates to:
  /// **'Confirmed pickups grouped by material.'**
  String get cBatchableBody;

  /// No description provided for @cBatchableEmpty.
  ///
  /// In en, this message translates to:
  /// **'Nothing to batch'**
  String get cBatchableEmpty;

  /// No description provided for @cBatchableEmptyBody.
  ///
  /// In en, this message translates to:
  /// **'Confirmed pickups appear here, grouped by material.'**
  String get cBatchableEmptyBody;

  /// No description provided for @cChooseMaterial.
  ///
  /// In en, this message translates to:
  /// **'Material'**
  String get cChooseMaterial;

  /// No description provided for @cChoosePartner.
  ///
  /// In en, this message translates to:
  /// **'Deliver to'**
  String get cChoosePartner;

  /// No description provided for @cPartnerPays.
  ///
  /// In en, this message translates to:
  /// **'Pays {rate}'**
  String cPartnerPays(String rate);

  /// No description provided for @cBatchCreate.
  ///
  /// In en, this message translates to:
  /// **'Create batch'**
  String get cBatchCreate;

  /// No description provided for @cBatchCreated.
  ///
  /// In en, this message translates to:
  /// **'Batch {code} created'**
  String cBatchCreated(String code);

  /// No description provided for @cBatchTitle.
  ///
  /// In en, this message translates to:
  /// **'Batch {code}'**
  String cBatchTitle(String code);

  /// No description provided for @cBatchShowCode.
  ///
  /// In en, this message translates to:
  /// **'Show this at the recycler'**
  String get cBatchShowCode;

  /// No description provided for @cBatchShortCode.
  ///
  /// In en, this message translates to:
  /// **'Or read out this code'**
  String get cBatchShortCode;

  /// No description provided for @cBatchReady.
  ///
  /// In en, this message translates to:
  /// **'Ready'**
  String get cBatchReady;

  /// No description provided for @cBatchTransit.
  ///
  /// In en, this message translates to:
  /// **'On the way'**
  String get cBatchTransit;

  /// No description provided for @cBatchReceived.
  ///
  /// In en, this message translates to:
  /// **'Received'**
  String get cBatchReceived;

  /// No description provided for @cBatchMarkTransit.
  ///
  /// In en, this message translates to:
  /// **'I\'m leaving for the recycler'**
  String get cBatchMarkTransit;

  /// No description provided for @cBatchReceivedOn.
  ///
  /// In en, this message translates to:
  /// **'Received {date} · {kg} at the gate'**
  String cBatchReceivedOn(String date, String kg);

  /// No description provided for @cBatchLines.
  ///
  /// In en, this message translates to:
  /// **'Pickups in this batch'**
  String get cBatchLines;

  /// No description provided for @cBatchValue.
  ///
  /// In en, this message translates to:
  /// **'Partner pays'**
  String get cBatchValue;

  /// No description provided for @cBatchesEmpty.
  ///
  /// In en, this message translates to:
  /// **'No batches yet'**
  String get cBatchesEmpty;

  /// No description provided for @cBatchesEmptyBody.
  ///
  /// In en, this message translates to:
  /// **'Create one when you have confirmed pickups.'**
  String get cBatchesEmptyBody;

  /// No description provided for @cEarningsTitle.
  ///
  /// In en, this message translates to:
  /// **'Earnings'**
  String get cEarningsTitle;

  /// No description provided for @cEarningsWeek.
  ///
  /// In en, this message translates to:
  /// **'Last 7 days'**
  String get cEarningsWeek;

  /// No description provided for @cEarningsMargin.
  ///
  /// In en, this message translates to:
  /// **'Your earnings'**
  String get cEarningsMargin;

  /// No description provided for @cEarningsReceived.
  ///
  /// In en, this message translates to:
  /// **'From recyclers'**
  String get cEarningsReceived;

  /// No description provided for @cEarningsPaid.
  ///
  /// In en, this message translates to:
  /// **'Paid to households'**
  String get cEarningsPaid;

  /// No description provided for @cEarningsPending.
  ///
  /// In en, this message translates to:
  /// **'Not sold yet (est.)'**
  String get cEarningsPending;

  /// No description provided for @cEarningsKg.
  ///
  /// In en, this message translates to:
  /// **'Collected'**
  String get cEarningsKg;

  /// No description provided for @cEarningsDaily.
  ///
  /// In en, this message translates to:
  /// **'Day by day'**
  String get cEarningsDaily;

  /// No description provided for @cEarningsDayEmpty.
  ///
  /// In en, this message translates to:
  /// **'No pickups'**
  String get cEarningsDayEmpty;

  /// No description provided for @cProfileVehicle.
  ///
  /// In en, this message translates to:
  /// **'Vehicle'**
  String get cProfileVehicle;

  /// No description provided for @cProfileArea.
  ///
  /// In en, this message translates to:
  /// **'Area'**
  String get cProfileArea;

  /// No description provided for @cProfileRating.
  ///
  /// In en, this message translates to:
  /// **'Rating'**
  String get cProfileRating;

  /// No description provided for @cProfilePickups.
  ///
  /// In en, this message translates to:
  /// **'Pickups done'**
  String get cProfilePickups;

  /// No description provided for @cProfileCnic.
  ///
  /// In en, this message translates to:
  /// **'CNIC ending {digits}'**
  String cProfileCnic(String digits);

  /// No description provided for @cEarningsSales.
  ///
  /// In en, this message translates to:
  /// **'Batches sold'**
  String get cEarningsSales;

  /// No description provided for @cDirectionsFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t open maps on this phone.'**
  String get cDirectionsFailed;

  /// No description provided for @cWeighProgress.
  ///
  /// In en, this message translates to:
  /// **'{done} of {total} weighed'**
  String cWeighProgress(String done, String total);

  /// No description provided for @cNoPartner.
  ///
  /// In en, this message translates to:
  /// **'No recycling partner takes this material yet.'**
  String get cNoPartner;

  /// No description provided for @cGoToBatches.
  ///
  /// In en, this message translates to:
  /// **'Go to batches'**
  String get cGoToBatches;

  /// No description provided for @cOnlineToggle.
  ///
  /// In en, this message translates to:
  /// **'Receive new requests'**
  String get cOnlineToggle;

  /// No description provided for @cBatchSteps.
  ///
  /// In en, this message translates to:
  /// **'Handover'**
  String get cBatchSteps;

  /// No description provided for @cPartnerHours.
  ///
  /// In en, this message translates to:
  /// **'Open {hours}'**
  String cPartnerHours(String hours);

  /// No description provided for @cTotalKg.
  ///
  /// In en, this message translates to:
  /// **'Total weight'**
  String get cTotalKg;

  /// No description provided for @cEarningsEmpty.
  ///
  /// In en, this message translates to:
  /// **'No earnings yet this week'**
  String get cEarningsEmpty;

  /// No description provided for @cEarningsEmptyBody.
  ///
  /// In en, this message translates to:
  /// **'Complete pickups and deliver batches to see earnings here.'**
  String get cEarningsEmptyBody;

  /// No description provided for @cRateChange.
  ///
  /// In en, this message translates to:
  /// **'Change rate'**
  String get cRateChange;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['en', 'ur'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'en':
      return AppLocalizationsEn();
    case 'ur':
      return AppLocalizationsUr();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
