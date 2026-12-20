// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get actionContinue => 'Continue';

  @override
  String get actionBack => 'Back';

  @override
  String get actionCancel => 'Cancel';

  @override
  String get actionRetry => 'Try again';

  @override
  String get actionDone => 'Done';

  @override
  String get actionSave => 'Save';

  @override
  String get actionClose => 'Close';

  @override
  String get actionSkip => 'Skip';

  @override
  String get actionEdit => 'Edit';

  @override
  String get actionRemove => 'Remove';

  @override
  String get actionCall => 'Call';

  @override
  String get actionSeeAll => 'See all';

  @override
  String unitKg(String value) {
    return '$value kg';
  }

  @override
  String unitPkr(String value) {
    return 'Rs $value';
  }

  @override
  String unitPoints(String value) {
    return '$value pts';
  }

  @override
  String unitRate(String rate) {
    return 'Rs $rate/kg';
  }

  @override
  String get today => 'Today';

  @override
  String get tomorrow => 'Tomorrow';

  @override
  String get yesterday => 'Yesterday';

  @override
  String get earlier => 'Earlier';

  @override
  String get justNow => 'Just now';

  @override
  String minutesAgo(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n min ago',
      one: '1 min ago',
    );
    return '$_temp0';
  }

  @override
  String hoursAgo(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n hours ago',
      one: '1 hour ago',
    );
    return '$_temp0';
  }

  @override
  String daysAgo(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n days ago',
      one: '1 day ago',
    );
    return '$_temp0';
  }

  @override
  String nPickups(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n pickups',
      one: '1 pickup',
      zero: 'No pickups',
    );
    return '$_temp0';
  }

  @override
  String get errorTitle => 'Couldn\'t load this';

  @override
  String errorNetwork(String appName) {
    return 'We couldn\'t reach $appName. Check your connection and try again.';
  }

  @override
  String get errorGeneric => 'Something went wrong. Please try again.';

  @override
  String get errorInvalidOtp =>
      'That code doesn\'t match. Check the SMS and try again.';

  @override
  String get errorInvalidPhone =>
      'Enter a valid mobile number, like 0300 1234567.';

  @override
  String get errorInsufficientPoints =>
      'You don\'t have enough points for this coupon yet.';

  @override
  String get errorOutOfStock => 'This coupon has run out.';

  @override
  String get errorAlreadyTaken =>
      'Another collector accepted this pickup first.';

  @override
  String get errorCannotCancel => 'This pickup can no longer be cancelled.';

  @override
  String get languageTitle => 'Choose your language';

  @override
  String get languageSubtitle => 'You can change this any time in Profile.';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageUrdu => 'اردو';

  @override
  String get onboard1Title => 'Your scrap has value';

  @override
  String get onboard1Body =>
      'Book a pickup for plastic, paper, metal, glass or e-waste. A verified kabari comes to your door.';

  @override
  String get onboard2Title => 'Weighed in front of you';

  @override
  String get onboard2Body =>
      'Your collector weighs everything on the spot. You check the weight in the app before you\'re paid in cash.';

  @override
  String get onboard3Title => 'Close the loop, earn rewards';

  @override
  String onboard3Body(String city) {
    return 'Follow your waste until it reaches a recycler. When the loop closes, you earn points for coupons from shops in $city.';
  }

  @override
  String get onboardNext => 'Next';

  @override
  String get onboardStart => 'Get started';

  @override
  String get phoneTitle => 'Your mobile number';

  @override
  String get phoneSubtitle => 'We\'ll send a 6-digit code by SMS.';

  @override
  String get phoneLabel => 'Mobile number';

  @override
  String get sendCode => 'Send code';

  @override
  String get demoAccountsTitle => 'Sample accounts';

  @override
  String get demoAccountsBody =>
      'Household 0300 1234567 · Collector 0301 7654321 · Pending collector 0303 5551234. Any other number creates a new account.';

  @override
  String get otpTitle => 'Enter the code';

  @override
  String otpSubtitle(String phone) {
    return 'Sent to $phone.';
  }

  @override
  String otpDemoHint(String code) {
    return 'Sample code: $code';
  }

  @override
  String get otpResend => 'Resend code';

  @override
  String otpResendIn(String seconds) {
    return 'Resend in ${seconds}s';
  }

  @override
  String get otpResent => 'A new code is on its way.';

  @override
  String get otpVerify => 'Verify';

  @override
  String get otpChangeNumber => 'Change number';

  @override
  String roleTitle(String appName) {
    return 'How will you use $appName?';
  }

  @override
  String get roleHousehold => 'I have waste';

  @override
  String get roleHouseholdBody =>
      'Book pickups for my home or shop and earn rewards.';

  @override
  String get roleCollector => 'I am a collector';

  @override
  String get roleCollectorBody =>
      'Collect from households near me and deliver batches to recyclers.';

  @override
  String get detailsTitle => 'About you';

  @override
  String get nameLabel => 'Full name';

  @override
  String get nameHint => 'e.g. Sana Memon';

  @override
  String get nameError => 'Please enter your name.';

  @override
  String get businessToggle => 'This is a shop or business';

  @override
  String get businessNameLabel => 'Business name';

  @override
  String get businessNameHint => 'e.g. Shaikh General Store';

  @override
  String get createAccount => 'Create account';

  @override
  String get collectorDetailsTitle => 'Collector details';

  @override
  String get collectorDetailsBody =>
      'We verify every collector before they can accept pickups. This usually takes one working day.';

  @override
  String get vehicleLabel => 'How do you carry waste?';

  @override
  String get vehicleRickshaw => 'Loader rickshaw';

  @override
  String get vehicleCart => 'Donkey cart';

  @override
  String get vehicleBike => 'Motorcycle with cart';

  @override
  String get vehicleHandcart => 'Handcart';

  @override
  String get areaLabel => 'Main area';

  @override
  String get cnicLabel => 'Last 4 digits of your CNIC';

  @override
  String get cnicError => 'Enter 4 digits.';

  @override
  String get submitApplication => 'Submit for verification';

  @override
  String get navHome => 'Home';

  @override
  String get navPickups => 'Pickups';

  @override
  String get navRewards => 'Rewards';

  @override
  String get navProfile => 'Profile';

  @override
  String get navToday => 'Today';

  @override
  String get navBatches => 'Batches';

  @override
  String get navEarnings => 'Earnings';

  @override
  String get catPlastic => 'Plastic';

  @override
  String get catPaper => 'Paper & cardboard';

  @override
  String get catMetal => 'Metal';

  @override
  String get catGlass => 'Glass';

  @override
  String get catEwaste => 'E-waste';

  @override
  String get catPlasticHint => 'Bottles, containers, shoppers';

  @override
  String get catPaperHint => 'Newspaper, books, cartons';

  @override
  String get catMetalHint => 'Iron, steel, aluminium, utensils';

  @override
  String get catGlassHint => 'Bottles and jars';

  @override
  String get catEwasteHint => 'Phones, chargers, cables, small appliances';

  @override
  String get statusRequested => 'Requested';

  @override
  String get statusAccepted => 'Accepted';

  @override
  String get statusCollected => 'Weighed';

  @override
  String get statusConfirmed => 'Confirmed';

  @override
  String get statusInBatch => 'In batch';

  @override
  String get statusDelivered => 'Delivered';

  @override
  String get statusRewarded => 'Rewarded';

  @override
  String get statusCancelled => 'Cancelled';

  @override
  String get statusDisputed => 'Disputed';

  @override
  String get statusRequestedBody => 'Finding a collector near you';

  @override
  String statusAcceptedBody(String name) {
    return '$name will come in your time slot';
  }

  @override
  String get statusCollectedBody => 'Check the weight and confirm';

  @override
  String get statusConfirmedBody => 'Paid in cash. Waiting to be batched';

  @override
  String get statusInBatchBody => 'On its way to a recycler with other pickups';

  @override
  String get statusDeliveredBody => 'Received by the recycler';

  @override
  String get statusRewardedBody => 'Loop closed. Points added';

  @override
  String get statusCancelledBody => 'This pickup was cancelled';

  @override
  String get statusDisputedBody => 'You asked for a re-weigh';

  @override
  String loopStep(String step) {
    return 'Step $step of 7';
  }

  @override
  String get loopClosed => 'Loop closed';

  @override
  String loopA11y(String status, String step) {
    return 'Pickup progress: $status, step $step of 7';
  }

  @override
  String homeGreetingMorning(String name) {
    return 'Good morning, $name';
  }

  @override
  String homeGreetingAfternoon(String name) {
    return 'Good afternoon, $name';
  }

  @override
  String homeGreetingEvening(String name) {
    return 'Good evening, $name';
  }

  @override
  String get homeBookTitle => 'Book a pickup';

  @override
  String get homeBookBody => 'We\'ll find a verified collector nearby.';

  @override
  String get homeActiveTitle => 'In progress';

  @override
  String get homeNeedsYou => 'Needs your confirmation';

  @override
  String get homeConfirmCta => 'Check weight';

  @override
  String get homeTrackCta => 'Track';

  @override
  String get homePoints => 'Your points';

  @override
  String get homeRedeem => 'Redeem';

  @override
  String get homeImpactTitle => 'Your impact';

  @override
  String homeImpactKg(String appName) {
    return 'recycled with $appName';
  }

  @override
  String homeImpactCo2(String value) {
    return '≈ $value kg CO₂ avoided';
  }

  @override
  String homeImpactCash(String value) {
    return '$value earned in cash';
  }

  @override
  String get homeNoActive => 'Nothing in progress';

  @override
  String get homeNoActiveBody =>
      'Book a pickup when your scrap is ready. Most are collected the same day.';

  @override
  String get homeRates => 'Today\'s rates';

  @override
  String homeRatesBody(String city) {
    return 'What collectors pay in $city, per kg';
  }

  @override
  String get homeNotifications => 'Notifications';

  @override
  String get bookTitle => 'Book a pickup';

  @override
  String get bookStepWhat => 'What do you have?';

  @override
  String get bookStepWhatBody =>
      'Pick one or more and estimate the weight. The collector weighs it exactly.';

  @override
  String get bookStepWhere => 'Where should we come?';

  @override
  String get bookStepWhen => 'When suits you?';

  @override
  String get bookStepExtras => 'Anything else?';

  @override
  String get bookStepReview => 'Review your pickup';

  @override
  String bookStepOf(String step, String total) {
    return 'Step $step of $total';
  }

  @override
  String get bookEstimate => 'Estimated weight';

  @override
  String get bookEstimatedValue => 'Estimated value';

  @override
  String get bookEstimatedValueHint =>
      'The final amount depends on the weight measured at your door.';

  @override
  String get bookSelectAtLeastOne => 'Choose at least one material.';

  @override
  String get bookAddAddress => 'Add a new address';

  @override
  String get bookMapHint => 'The collector gets directions to this pin.';

  @override
  String get bookNoSlots =>
      'No time slots left in the next few days. Please try again tomorrow.';

  @override
  String get bookPhoto => 'Add a photo';

  @override
  String get bookPhotoBody => 'Helps the collector bring the right vehicle.';

  @override
  String get bookPhotoCamera => 'Take a photo';

  @override
  String get bookPhotoGallery => 'Choose from gallery';

  @override
  String get bookPhotoRemove => 'Remove photo';

  @override
  String get bookPhotoFailed => 'Couldn\'t open the camera or gallery.';

  @override
  String get bookNotes => 'Notes for the collector';

  @override
  String get bookNotesHint => 'e.g. Cartons are on the roof. Ring twice.';

  @override
  String get bookConfirm => 'Request pickup';

  @override
  String get bookSuccessTitle => 'Pickup requested';

  @override
  String bookSuccessBody(String area) {
    return 'We\'re finding a collector near $area. You\'ll get a notification when someone accepts.';
  }

  @override
  String get bookTrack => 'Track pickup';

  @override
  String get bookBackHome => 'Back to home';

  @override
  String get bookDiscardTitle => 'Leave without booking?';

  @override
  String get bookDiscardBody => 'What you\'ve entered will be lost.';

  @override
  String get bookDiscardLeave => 'Leave';

  @override
  String get bookDiscardStay => 'Keep booking';

  @override
  String get addressTitle => 'New address';

  @override
  String get addressLabelField => 'Save as';

  @override
  String get addressLabelHome => 'Home';

  @override
  String get addressLabelShop => 'Shop';

  @override
  String get addressLabelOther => 'Other';

  @override
  String get addressLine => 'House / shop and street';

  @override
  String get addressLineHint => 'e.g. House 14, Street 3';

  @override
  String get addressLineError => 'Enter your house or shop and street.';

  @override
  String get addressArea => 'Area';

  @override
  String get addressLandmark => 'Nearby landmark (optional)';

  @override
  String get addressLandmarkHint => 'e.g. Near Jamia Masjid Bilal';

  @override
  String get addressSave => 'Save address';

  @override
  String get addressesTitle => 'Saved addresses';

  @override
  String get addressesEmpty => 'No saved addresses';

  @override
  String get addressesEmptyBody =>
      'Add your home or shop so booking takes seconds.';

  @override
  String get addressRemoveTitle => 'Remove this address?';

  @override
  String get addressSaved => 'Address saved';

  @override
  String pickupTitle(String code) {
    return 'Pickup $code';
  }

  @override
  String get pickupItems => 'Materials';

  @override
  String pickupEstimated(String kg) {
    return 'Estimated $kg';
  }

  @override
  String get pickupCollector => 'Your collector';

  @override
  String get pickupCollectorPending =>
      'Your collector\'s details appear here once someone accepts.';

  @override
  String get pickupTimeline => 'Timeline';

  @override
  String get pickupSlot => 'Time slot';

  @override
  String get pickupAddress => 'Address';

  @override
  String get pickupNotes => 'Notes';

  @override
  String get pickupPhoto => 'Photo';

  @override
  String get pickupCancel => 'Cancel pickup';

  @override
  String get pickupCancelTitle => 'Cancel this pickup?';

  @override
  String get pickupCancelBody =>
      'Your collector will be told. You can book again any time.';

  @override
  String get pickupCancelKeep => 'Keep pickup';

  @override
  String get pickupCancelled => 'Pickup cancelled';

  @override
  String get pickupConfirmCta => 'Check and confirm weight';

  @override
  String pickupPointsEarned(String points) {
    return '+$points pts';
  }

  @override
  String get pickupPaidCash => 'Paid in cash';

  @override
  String get collectorVerified => 'Verified collector';

  @override
  String collectorStats(String rating, String count) {
    return '$rating rating · $count pickups';
  }

  @override
  String get weighTitle => 'Confirm the weight';

  @override
  String weighSubtitle(String name) {
    return '$name weighed your materials. Check the scale before you accept the cash.';
  }

  @override
  String weighEstimate(String kg) {
    return 'You estimated $kg';
  }

  @override
  String get weighTotalWeight => 'Total weight';

  @override
  String get weighCashToReceive => 'Cash to receive';

  @override
  String weighFormula(String kg, String rate) {
    return '$kg × $rate';
  }

  @override
  String get weighConfirm => 'Weight is correct';

  @override
  String get weighDispute => 'Something\'s wrong';

  @override
  String get weighConfirmedTitle => 'Confirmed';

  @override
  String weighConfirmedBody(String amount, String name) {
    return 'Collect $amount in cash from $name. We\'ll tell you when your waste reaches the recycler.';
  }

  @override
  String get weighReceipt => 'Weighing receipt';

  @override
  String weighDisputedBanner(String reason) {
    return 'You disputed this weight: $reason';
  }

  @override
  String get disputeTitle => 'What\'s wrong?';

  @override
  String get disputeBody =>
      'The collector will re-weigh in front of you. Nothing is final until you agree.';

  @override
  String get disputeReasonLower => 'The scale showed more';

  @override
  String get disputeReasonRate => 'The rate isn\'t what we agreed';

  @override
  String get disputeReasonItems => 'Some items are missing';

  @override
  String get disputeReasonOther => 'Something else';

  @override
  String get disputeOtherHint => 'Tell us what happened';

  @override
  String get disputeSubmit => 'Send';

  @override
  String get disputeSent => 'Sent. Your collector will re-weigh.';

  @override
  String get historyTitle => 'Your pickups';

  @override
  String get filterAll => 'All';

  @override
  String get filterActive => 'Active';

  @override
  String get filterCompleted => 'Completed';

  @override
  String get filterCancelled => 'Cancelled';

  @override
  String get historyEmpty => 'No pickups yet';

  @override
  String get historyEmptyBody =>
      'Your first pickup takes under a minute to book.';

  @override
  String get historyEmptyFiltered => 'Nothing here';

  @override
  String get historyEmptyFilteredBody => 'No pickups match this filter.';

  @override
  String get rewardsTitle => 'Rewards';

  @override
  String get rewardsBalance => 'Points balance';

  @override
  String get rewardsHowTitle => 'How you earn';

  @override
  String get rewardsHowBody =>
      'Points are added when your waste reaches a recycler, so every point is a closed loop.';

  @override
  String rewardsPerKg(String points) {
    return '$points pts per kg';
  }

  @override
  String rewardsLoopBonus(String points) {
    return '+$points for every closed loop';
  }

  @override
  String rewardsWelcome(String points) {
    return '+$points welcome bonus';
  }

  @override
  String get rewardsCatalogue => 'Coupons near you';

  @override
  String get rewardsMyCoupons => 'My coupons';

  @override
  String get rewardsHistory => 'Points history';

  @override
  String rewardsRedeem(String points) {
    return 'Redeem for $points pts';
  }

  @override
  String rewardsNeedMore(String points) {
    return '$points more pts needed';
  }

  @override
  String get rewardsRedeemTitle => 'Redeem this coupon?';

  @override
  String rewardsRedeemBody(String points, String days) {
    return '$points points will be deducted. The coupon is valid for $days days.';
  }

  @override
  String get rewardsRedeemed => 'Coupon ready';

  @override
  String rewardsShowCode(String business) {
    return 'Show this code at $business.';
  }

  @override
  String rewardsValidUntil(String date) {
    return 'Valid until $date';
  }

  @override
  String get rewardsExpired => 'Expired';

  @override
  String get rewardsActive => 'Active';

  @override
  String rewardsLeft(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n left',
      one: 'Only 1 left',
    );
    return '$_temp0';
  }

  @override
  String get rewardsNoCoupons => 'No coupons yet';

  @override
  String rewardsNoCouponsBody(String city) {
    return 'Redeem points for discounts at shops in $city.';
  }

  @override
  String get rewardsNoHistory => 'No points yet';

  @override
  String get rewardsNoHistoryBody => 'Your first closed loop adds points here.';

  @override
  String get rewardsTerms => 'Terms';

  @override
  String ledgerEarned(String code) {
    return 'Pickup $code';
  }

  @override
  String get ledgerBonus => 'Welcome bonus';

  @override
  String get couponFood => 'Food';

  @override
  String get couponGrocery => 'Grocery';

  @override
  String get couponPharmacy => 'Pharmacy';

  @override
  String get couponEducation => 'Books & school';

  @override
  String get couponServices => 'Services';

  @override
  String get notificationsTitle => 'Notifications';

  @override
  String get notificationsMarkAll => 'Mark all read';

  @override
  String get notificationsEmpty => 'You\'re all caught up';

  @override
  String get notificationsEmptyBody =>
      'We\'ll let you know when something moves.';

  @override
  String notifAccepted(String code) {
    return '$code accepted';
  }

  @override
  String get notifAcceptedBody => 'A collector will come in your time slot.';

  @override
  String notifWeight(String code) {
    return 'Weight recorded for $code';
  }

  @override
  String notifWeightBody(String amount) {
    return 'Check and confirm $amount.';
  }

  @override
  String notifConfirmed(String code) {
    return '$code confirmed';
  }

  @override
  String notifConfirmedBody(String amount) {
    return 'The household confirmed $amount.';
  }

  @override
  String notifDisputed(String code) {
    return '$code disputed';
  }

  @override
  String get notifDisputedBody => 'The household asked for a re-weigh.';

  @override
  String notifDelivered(String code) {
    return '$code delivered';
  }

  @override
  String get notifDeliveredBody => 'Your waste reached the recycler.';

  @override
  String notifPoints(String points) {
    return '+$points points';
  }

  @override
  String notifPointsBody(String code) {
    return 'The loop closed on $code.';
  }

  @override
  String get notifCoupon => 'Coupon redeemed';

  @override
  String get notifCouponBody => 'Find it in My coupons.';

  @override
  String get notifNewRequest => 'New request nearby';

  @override
  String notifNewRequestBody(String code) {
    return '$code is waiting for a collector.';
  }

  @override
  String get notifBatch => 'Batch received';

  @override
  String get notifBatchBody => 'The recycler confirmed your batch.';

  @override
  String get notifVerification => 'Application received';

  @override
  String get notifVerificationBody =>
      'We\'ll verify your details within one working day.';

  @override
  String get profileTitle => 'Profile';

  @override
  String get profileLanguage => 'Language';

  @override
  String get profileTheme => 'Appearance';

  @override
  String get themeSystem => 'Match phone';

  @override
  String get themeLight => 'Light';

  @override
  String get themeDark => 'Dark';

  @override
  String get profileAddresses => 'Saved addresses';

  @override
  String get profileHelp => 'Help & support';

  @override
  String get profileSignOut => 'Sign out';

  @override
  String profileSignOutTitle(String appName) {
    return 'Sign out of $appName?';
  }

  @override
  String profileMemberSince(String date) {
    return 'Member since $date';
  }

  @override
  String get profileEditName => 'Edit name';

  @override
  String get profileNameSaved => 'Name updated';

  @override
  String profileVersion(String version) {
    return 'Version $version';
  }

  @override
  String get profileSettings => 'Settings';

  @override
  String get profileAccount => 'Account';

  @override
  String get helpTitle => 'Help & support';

  @override
  String helpBody(String city) {
    return 'Our team in $city answers 9 am to 7 pm, Monday to Saturday.';
  }

  @override
  String get helpCall => 'Call support';

  @override
  String get helpWhatsApp => 'WhatsApp';

  @override
  String get helpFaq => 'Common questions';

  @override
  String get faq1q => 'How is the rate decided?';

  @override
  String faq1a(String city) {
    return 'Rates follow the $city scrap market and are shown before you book. The collector records the rate with the weight, so you see the exact amount before accepting cash.';
  }

  @override
  String get faq2q => 'What if the weight looks wrong?';

  @override
  String get faq2a =>
      'Tap “Something\'s wrong” on the confirmation screen. The collector re-weighs in front of you, and nothing is final until you agree.';

  @override
  String get faq3q => 'When do I get points?';

  @override
  String get faq3a =>
      'When the recycler confirms they received the batch your waste travelled in. You\'ll get a notification.';

  @override
  String get faq4q => 'Do you take wet or mixed waste?';

  @override
  String get faq4a =>
      'No. Keep materials dry and separated. Food and medical waste are not collected.';

  @override
  String get faq5q => 'Is payment made in the app?';

  @override
  String get faq5a =>
      'No. You\'re always paid in cash at your door. The app keeps a record of the weight, rate and amount.';

  @override
  String get demoTitle => 'Demo tools';

  @override
  String get demoBody =>
      'These controls only exist while the app runs on sample data.';

  @override
  String get demoSwitchAccount => 'Switch account';

  @override
  String get demoHousehold => 'Household';

  @override
  String get demoCollector => 'Verified collector';

  @override
  String get demoPendingCollector => 'Collector awaiting verification';

  @override
  String get demoFailure => 'Simulated network failures';

  @override
  String get demoFailureOff => 'Off';

  @override
  String get demoPartnerTitle => 'Recycling partner';

  @override
  String get demoPartnerBody =>
      'Partners confirm batches from the web portal. Use this to simulate it.';

  @override
  String get demoConfirmBatch => 'Simulate partner receipt';

  @override
  String demoBatchConfirmed(String code) {
    return 'Partner confirmed $code';
  }

  @override
  String get demoApprove => 'Approve this collector';

  @override
  String get cVerifyTitle => 'We\'re checking your details';

  @override
  String get cVerifyBody =>
      'Our field team checks your CNIC and visits your area. You can accept pickups once you\'re approved, usually within one working day.';

  @override
  String get cVerifyStep1 => 'Application received';

  @override
  String get cVerifyStep2 => 'CNIC check';

  @override
  String get cVerifyStep3 => 'Field visit';

  @override
  String get cVerifyStep4 => 'Ready to collect';

  @override
  String get cVerifyCall => 'Call us';

  @override
  String get cVerifyRefresh => 'Check status';

  @override
  String get cVerifyStillPending => 'Still being checked. We will call you.';

  @override
  String get cOnline => 'Online';

  @override
  String get cOffline => 'Offline';

  @override
  String get cOnlineBody => 'You\'re receiving requests';

  @override
  String get cOfflineBody => 'Go online to see requests near you';

  @override
  String get cGoOnline => 'Go online';

  @override
  String get cNearby => 'Requests near you';

  @override
  String get cNearbyEmpty => 'No requests right now';

  @override
  String get cNearbyEmptyBody => 'New requests appear here. Stay online.';

  @override
  String cKmAway(String km) {
    return '$km km away';
  }

  @override
  String get cMyPickups => 'My pickups';

  @override
  String get cToday => 'Collected today';

  @override
  String get cTodayEmpty => 'Nothing collected yet today';

  @override
  String get cAccept => 'Accept';

  @override
  String get cDecline => 'Not now';

  @override
  String cAccepted(String area) {
    return 'Accepted. Go to $area.';
  }

  @override
  String cRequestTitle(String code) {
    return 'Request $code';
  }

  @override
  String get cSlot => 'Come between';

  @override
  String get cEstimated => 'Estimated';

  @override
  String get cEstimatedValue => 'You\'ll pay about';

  @override
  String get cHousehold => 'Household';

  @override
  String get cBusiness => 'Shop';

  @override
  String get cDirections => 'Directions';

  @override
  String get cCallUser => 'Call';

  @override
  String get cStartWeighing => 'Weigh materials';

  @override
  String get cWeighTitle => 'Weigh materials';

  @override
  String get cWeighBody =>
      'Put each material on the scale and enter the reading.';

  @override
  String get cWeightKg => 'Weight (kg)';

  @override
  String get cRate => 'Rate per kg';

  @override
  String get cTotalToPay => 'Pay in cash';

  @override
  String get cSubmitWeights => 'Send to household';

  @override
  String get cWeightMissing => 'Enter a weight for every material.';

  @override
  String cWaitingTitle(String name) {
    return 'Waiting for $name';
  }

  @override
  String cWaitingBody(String amount) {
    return 'Show the reading to the household. They confirm on their phone, then you pay $amount in cash.';
  }

  @override
  String get cConfirmedTitle => 'Confirmed by household';

  @override
  String cConfirmedBody(String amount) {
    return 'Pay $amount in cash. This pickup is ready to batch.';
  }

  @override
  String get cDisputedTitle => 'Household wants a re-weigh';

  @override
  String cDisputedBody(String reason) {
    return 'Reason: $reason. Weigh again together and send.';
  }

  @override
  String get cReweigh => 'Weigh again';

  @override
  String get cBatchesTitle => 'Batches';

  @override
  String get cCreateBatch => 'Create batch';

  @override
  String get cBatchableTitle => 'Ready to batch';

  @override
  String get cBatchableBody => 'Confirmed pickups grouped by material.';

  @override
  String get cBatchableEmpty => 'Nothing to batch';

  @override
  String get cBatchableEmptyBody =>
      'Confirmed pickups appear here, grouped by material.';

  @override
  String get cChooseMaterial => 'Material';

  @override
  String get cChoosePartner => 'Deliver to';

  @override
  String cPartnerPays(String rate) {
    return 'Pays $rate';
  }

  @override
  String get cBatchCreate => 'Create batch';

  @override
  String cBatchCreated(String code) {
    return 'Batch $code created';
  }

  @override
  String cBatchTitle(String code) {
    return 'Batch $code';
  }

  @override
  String get cBatchShowCode => 'Show this at the recycler';

  @override
  String get cBatchShortCode => 'Or read out this code';

  @override
  String get cBatchReady => 'Ready';

  @override
  String get cBatchTransit => 'On the way';

  @override
  String get cBatchReceived => 'Received';

  @override
  String get cBatchMarkTransit => 'I\'m leaving for the recycler';

  @override
  String cBatchReceivedOn(String date, String kg) {
    return 'Received $date · $kg at the gate';
  }

  @override
  String get cBatchLines => 'Pickups in this batch';

  @override
  String get cBatchValue => 'Partner pays';

  @override
  String get cBatchesEmpty => 'No batches yet';

  @override
  String get cBatchesEmptyBody => 'Create one when you have confirmed pickups.';

  @override
  String get cEarningsTitle => 'Earnings';

  @override
  String get cEarningsWeek => 'Last 7 days';

  @override
  String get cEarningsMargin => 'Your earnings';

  @override
  String get cEarningsReceived => 'From recyclers';

  @override
  String get cEarningsPaid => 'Paid to households';

  @override
  String get cEarningsPending => 'Not sold yet (est.)';

  @override
  String get cEarningsKg => 'Collected';

  @override
  String get cEarningsDaily => 'Day by day';

  @override
  String get cEarningsDayEmpty => 'No pickups';

  @override
  String get cProfileVehicle => 'Vehicle';

  @override
  String get cProfileArea => 'Area';

  @override
  String get cProfileRating => 'Rating';

  @override
  String get cProfilePickups => 'Pickups done';

  @override
  String cProfileCnic(String digits) {
    return 'CNIC ending $digits';
  }

  @override
  String get cEarningsSales => 'Batches sold';

  @override
  String get cDirectionsFailed => 'Couldn\'t open maps on this phone.';

  @override
  String cWeighProgress(String done, String total) {
    return '$done of $total weighed';
  }

  @override
  String get cNoPartner => 'No recycling partner takes this material yet.';

  @override
  String get cGoToBatches => 'Go to batches';

  @override
  String get cOnlineToggle => 'Receive new requests';

  @override
  String get cBatchSteps => 'Handover';

  @override
  String cPartnerHours(String hours) {
    return 'Open $hours';
  }

  @override
  String get cTotalKg => 'Total weight';

  @override
  String get cEarningsEmpty => 'No earnings yet this week';

  @override
  String get cEarningsEmptyBody =>
      'Complete pickups and deliver batches to see earnings here.';

  @override
  String get cRateChange => 'Change rate';
}
