// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Urdu (`ur`).
class AppLocalizationsUr extends AppLocalizations {
  AppLocalizationsUr([String locale = 'ur']) : super(locale);

  @override
  String get actionContinue => 'آگے بڑھیں';

  @override
  String get actionBack => 'واپس';

  @override
  String get actionCancel => 'منسوخ';

  @override
  String get actionRetry => 'دوبارہ کوشش کریں';

  @override
  String get actionDone => 'ہو گیا';

  @override
  String get actionSave => 'محفوظ کریں';

  @override
  String get actionClose => 'بند کریں';

  @override
  String get actionSkip => 'چھوڑیں';

  @override
  String get actionEdit => 'تبدیل کریں';

  @override
  String get actionRemove => 'ہٹائیں';

  @override
  String get actionCall => 'کال';

  @override
  String get actionSeeAll => 'سب دیکھیں';

  @override
  String unitKg(String value) {
    return '$value کلو';
  }

  @override
  String unitPkr(String value) {
    return '$value روپے';
  }

  @override
  String unitPoints(String value) {
    return '$value پوائنٹس';
  }

  @override
  String unitRate(String rate) {
    return '$rate روپے فی کلو';
  }

  @override
  String get today => 'آج';

  @override
  String get tomorrow => 'کل';

  @override
  String get yesterday => 'گزشتہ کل';

  @override
  String get earlier => 'پہلے';

  @override
  String get justNow => 'ابھی ابھی';

  @override
  String minutesAgo(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n منٹ پہلے',
      one: '1 منٹ پہلے',
    );
    return '$_temp0';
  }

  @override
  String hoursAgo(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n گھنٹے پہلے',
      one: '1 گھنٹہ پہلے',
    );
    return '$_temp0';
  }

  @override
  String daysAgo(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n دن پہلے',
      one: '1 دن پہلے',
    );
    return '$_temp0';
  }

  @override
  String nPickups(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n پک اپس',
      one: '1 پک اپ',
      zero: 'کوئی پک اپ نہیں',
    );
    return '$_temp0';
  }

  @override
  String get errorTitle => 'یہ لوڈ نہیں ہو سکا';

  @override
  String errorNetwork(String appName) {
    return '$appName سے رابطہ نہیں ہو سکا۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔';
  }

  @override
  String get errorGeneric => 'کچھ غلط ہو گیا۔ براہ کرم دوبارہ کوشش کریں۔';

  @override
  String get errorInvalidOtp =>
      'یہ کوڈ درست نہیں۔ SMS دیکھ کر دوبارہ درج کریں۔';

  @override
  String get errorInvalidPhone =>
      'درست موبائل نمبر درج کریں، جیسے 0300 1234567۔';

  @override
  String get errorInsufficientPoints =>
      'اس کوپن کے لیے ابھی آپ کے پوائنٹس کم ہیں۔';

  @override
  String get errorOutOfStock => 'یہ کوپن ختم ہو چکا ہے۔';

  @override
  String get errorAlreadyTaken =>
      'یہ پک اپ کسی اور کلیکٹر نے پہلے قبول کر لیا۔';

  @override
  String get errorCannotCancel => 'یہ پک اپ اب منسوخ نہیں ہو سکتا۔';

  @override
  String get languageTitle => 'اپنی زبان منتخب کریں';

  @override
  String get languageSubtitle => 'آپ اسے کسی بھی وقت پروفائل میں بدل سکتے ہیں۔';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageUrdu => 'اردو';

  @override
  String get onboard1Title => 'آپ کے کباڑ کی قیمت ہے';

  @override
  String get onboard1Body =>
      'پلاسٹک، کاغذ، دھات، شیشہ یا ای ویسٹ کے لیے پک اپ بک کریں۔ تصدیق شدہ کباڑی آپ کے دروازے پر آئے گا۔';

  @override
  String get onboard2Title => 'آپ کے سامنے تول';

  @override
  String get onboard2Body =>
      'کلیکٹر موقع پر ہی سب کچھ تولتا ہے۔ نقد ادائیگی سے پہلے آپ ایپ میں وزن کی تصدیق کرتے ہیں۔';

  @override
  String get onboard3Title => 'لوپ مکمل کریں، انعام پائیں';

  @override
  String onboard3Body(String city) {
    return 'اپنے کباڑ کو ری سائیکلر تک پہنچتے دیکھیں۔ لوپ مکمل ہونے پر آپ کو $city کی دکانوں کے کوپنز کے لیے پوائنٹس ملتے ہیں۔';
  }

  @override
  String get onboardNext => 'اگلا';

  @override
  String get onboardStart => 'شروع کریں';

  @override
  String get phoneTitle => 'آپ کا موبائل نمبر';

  @override
  String get phoneSubtitle => 'ہم SMS کے ذریعے 6 ہندسوں کا کوڈ بھیجیں گے۔';

  @override
  String get phoneLabel => 'موبائل نمبر';

  @override
  String get sendCode => 'کوڈ بھیجیں';

  @override
  String get demoAccountsTitle => 'نمونہ اکاؤنٹس';

  @override
  String get demoAccountsBody =>
      'گھریلو صارف 0300 1234567 · کلیکٹر 0301 7654321 · زیرِ تصدیق کلیکٹر 0303 5551234۔ کوئی اور نمبر نیا اکاؤنٹ بنائے گا۔';

  @override
  String get otpTitle => 'کوڈ درج کریں';

  @override
  String otpSubtitle(String phone) {
    return '$phone پر بھیجا گیا۔';
  }

  @override
  String otpDemoHint(String code) {
    return 'نمونہ کوڈ: $code';
  }

  @override
  String get otpResend => 'کوڈ دوبارہ بھیجیں';

  @override
  String otpResendIn(String seconds) {
    return '$seconds سیکنڈ میں دوبارہ بھیجیں';
  }

  @override
  String get otpResent => 'نیا کوڈ بھیج دیا گیا ہے۔';

  @override
  String get otpVerify => 'تصدیق کریں';

  @override
  String get otpChangeNumber => 'نمبر تبدیل کریں';

  @override
  String roleTitle(String appName) {
    return 'آپ $appName کیسے استعمال کریں گے؟';
  }

  @override
  String get roleHousehold => 'میرے پاس کباڑ ہے';

  @override
  String get roleHouseholdBody =>
      'اپنے گھر یا دکان کے لیے پک اپ بک کریں اور انعام پائیں۔';

  @override
  String get roleCollector => 'میں کلیکٹر ہوں';

  @override
  String get roleCollectorBody =>
      'قریبی گھروں سے کباڑ جمع کریں اور ری سائیکلرز تک پہنچائیں۔';

  @override
  String get detailsTitle => 'آپ کے بارے میں';

  @override
  String get nameLabel => 'پورا نام';

  @override
  String get nameHint => 'مثلاً ثناء میمن';

  @override
  String get nameError => 'براہ کرم اپنا نام درج کریں۔';

  @override
  String get businessToggle => 'یہ دکان یا کاروبار ہے';

  @override
  String get businessNameLabel => 'کاروبار کا نام';

  @override
  String get businessNameHint => 'مثلاً شیخ جنرل اسٹور';

  @override
  String get createAccount => 'اکاؤنٹ بنائیں';

  @override
  String get collectorDetailsTitle => 'کلیکٹر کی تفصیلات';

  @override
  String get collectorDetailsBody =>
      'پک اپ قبول کرنے سے پہلے ہم ہر کلیکٹر کی تصدیق کرتے ہیں۔ اس میں عموماً ایک کاروباری دن لگتا ہے۔';

  @override
  String get vehicleLabel => 'آپ کباڑ کس پر لے جاتے ہیں؟';

  @override
  String get vehicleRickshaw => 'لوڈر رکشہ';

  @override
  String get vehicleCart => 'گدھا گاڑی';

  @override
  String get vehicleBike => 'موٹر سائیکل اور ٹرالی';

  @override
  String get vehicleHandcart => 'ہتھ ریڑھی';

  @override
  String get areaLabel => 'بنیادی علاقہ';

  @override
  String get cnicLabel => 'شناختی کارڈ کے آخری 4 ہندسے';

  @override
  String get cnicError => '4 ہندسے درج کریں۔';

  @override
  String get submitApplication => 'تصدیق کے لیے جمع کرائیں';

  @override
  String get navHome => 'ہوم';

  @override
  String get navPickups => 'پک اپس';

  @override
  String get navRewards => 'انعامات';

  @override
  String get navProfile => 'پروفائل';

  @override
  String get navToday => 'آج';

  @override
  String get navBatches => 'بیچ';

  @override
  String get navEarnings => 'کمائی';

  @override
  String get catPlastic => 'پلاسٹک';

  @override
  String get catPaper => 'کاغذ اور گتہ';

  @override
  String get catMetal => 'دھات';

  @override
  String get catGlass => 'شیشہ';

  @override
  String get catEwaste => 'ای ویسٹ';

  @override
  String get catPlasticHint => 'بوتلیں، ڈبے، شاپر';

  @override
  String get catPaperHint => 'اخبار، کتابیں، کارٹن';

  @override
  String get catMetalHint => 'لوہا، اسٹیل، ایلومینیم، برتن';

  @override
  String get catGlassHint => 'بوتلیں اور مرتبان';

  @override
  String get catEwasteHint => 'موبائل، چارجر، تاریں، چھوٹے آلات';

  @override
  String get statusRequested => 'درخواست دی گئی';

  @override
  String get statusAccepted => 'قبول';

  @override
  String get statusCollected => 'تولا گیا';

  @override
  String get statusConfirmed => 'تصدیق شدہ';

  @override
  String get statusInBatch => 'بیچ میں';

  @override
  String get statusDelivered => 'پہنچ گیا';

  @override
  String get statusRewarded => 'انعام ملا';

  @override
  String get statusCancelled => 'منسوخ';

  @override
  String get statusDisputed => 'اعتراض';

  @override
  String get statusRequestedBody => 'آپ کے قریب کلیکٹر تلاش کیا جا رہا ہے';

  @override
  String statusAcceptedBody(String name) {
    return '$name آپ کے وقت پر آئیں گے';
  }

  @override
  String get statusCollectedBody => 'وزن چیک کر کے تصدیق کریں';

  @override
  String get statusConfirmedBody => 'نقد ادائیگی ہو گئی۔ بیچ کا انتظار';

  @override
  String get statusInBatchBody => 'دوسرے پک اپس کے ساتھ ری سائیکلر کی طرف';

  @override
  String get statusDeliveredBody => 'ری سائیکلر نے وصول کر لیا';

  @override
  String get statusRewardedBody => 'لوپ مکمل۔ پوائنٹس شامل';

  @override
  String get statusCancelledBody => 'یہ پک اپ منسوخ ہو گیا';

  @override
  String get statusDisputedBody => 'آپ نے دوبارہ تول کا کہا ہے';

  @override
  String loopStep(String step) {
    return 'مرحلہ $step از 7';
  }

  @override
  String get loopClosed => 'لوپ مکمل';

  @override
  String loopA11y(String status, String step) {
    return 'پک اپ کی پیش رفت: $status، مرحلہ $step از 7';
  }

  @override
  String homeGreetingMorning(String name) {
    return 'صبح بخیر، $name';
  }

  @override
  String homeGreetingAfternoon(String name) {
    return 'سلام، $name';
  }

  @override
  String homeGreetingEvening(String name) {
    return 'شام بخیر، $name';
  }

  @override
  String get homeBookTitle => 'پک اپ بک کریں';

  @override
  String get homeBookBody => 'ہم قریب ترین تصدیق شدہ کلیکٹر تلاش کریں گے۔';

  @override
  String get homeActiveTitle => 'جاری';

  @override
  String get homeNeedsYou => 'آپ کی تصدیق درکار ہے';

  @override
  String get homeConfirmCta => 'وزن چیک کریں';

  @override
  String get homeTrackCta => 'دیکھیں';

  @override
  String get homePoints => 'آپ کے پوائنٹس';

  @override
  String get homeRedeem => 'استعمال کریں';

  @override
  String get homeImpactTitle => 'آپ کا اثر';

  @override
  String homeImpactKg(String appName) {
    return '$appName کے ذریعے ری سائیکل';
  }

  @override
  String homeImpactCo2(String value) {
    return 'تقریباً $value کلو CO₂ کی بچت';
  }

  @override
  String homeImpactCash(String value) {
    return '$value نقد کمائے';
  }

  @override
  String get homeNoActive => 'کوئی پک اپ جاری نہیں';

  @override
  String get homeNoActiveBody =>
      'کباڑ تیار ہو تو پک اپ بک کریں۔ زیادہ تر اسی دن اٹھا لیا جاتا ہے۔';

  @override
  String get homeRates => 'آج کے ریٹ';

  @override
  String homeRatesBody(String city) {
    return '$city میں کلیکٹر فی کلو کتنا دیتے ہیں';
  }

  @override
  String get homeNotifications => 'اطلاعات';

  @override
  String get bookTitle => 'پک اپ بک کریں';

  @override
  String get bookStepWhat => 'آپ کے پاس کیا ہے؟';

  @override
  String get bookStepWhatBody =>
      'ایک یا زیادہ چنیں اور اندازاً وزن بتائیں۔ کلیکٹر درست تول کرے گا۔';

  @override
  String get bookStepWhere => 'ہم کہاں آئیں؟';

  @override
  String get bookStepWhen => 'کون سا وقت مناسب ہے؟';

  @override
  String get bookStepExtras => 'کچھ اور؟';

  @override
  String get bookStepReview => 'اپنا پک اپ دیکھ لیں';

  @override
  String bookStepOf(String step, String total) {
    return 'مرحلہ $step از $total';
  }

  @override
  String get bookEstimate => 'اندازاً وزن';

  @override
  String get bookEstimatedValue => 'اندازاً رقم';

  @override
  String get bookEstimatedValueHint =>
      'حتمی رقم آپ کے دروازے پر ہونے والے تول پر منحصر ہے۔';

  @override
  String get bookSelectAtLeastOne => 'کم از کم ایک چیز منتخب کریں۔';

  @override
  String get bookAddAddress => 'نیا پتہ شامل کریں';

  @override
  String get bookMapHint => 'کلیکٹر کو اسی نشان تک راستہ ملے گا۔';

  @override
  String get bookNoSlots =>
      'اگلے چند دنوں میں کوئی وقت خالی نہیں۔ کل دوبارہ کوشش کریں۔';

  @override
  String get bookPhoto => 'تصویر شامل کریں';

  @override
  String get bookPhotoBody => 'کلیکٹر صحیح گاڑی لا سکے گا۔';

  @override
  String get bookPhotoCamera => 'تصویر کھینچیں';

  @override
  String get bookPhotoGallery => 'گیلری سے چنیں';

  @override
  String get bookPhotoRemove => 'تصویر ہٹائیں';

  @override
  String get bookPhotoFailed => 'کیمرا یا گیلری نہیں کھل سکی۔';

  @override
  String get bookNotes => 'کلیکٹر کے لیے ہدایات';

  @override
  String get bookNotesHint => 'مثلاً کارٹن چھت پر ہیں۔ دو بار گھنٹی بجائیں۔';

  @override
  String get bookConfirm => 'پک اپ کی درخواست دیں';

  @override
  String get bookSuccessTitle => 'پک اپ کی درخواست ہو گئی';

  @override
  String bookSuccessBody(String area) {
    return 'ہم $area کے قریب کلیکٹر تلاش کر رہے ہیں۔ قبول ہوتے ہی آپ کو اطلاع ملے گی۔';
  }

  @override
  String get bookTrack => 'پک اپ دیکھیں';

  @override
  String get bookBackHome => 'ہوم پر واپس';

  @override
  String get bookDiscardTitle => 'بک کیے بغیر واپس جائیں؟';

  @override
  String get bookDiscardBody => 'درج کی گئی معلومات ضائع ہو جائیں گی۔';

  @override
  String get bookDiscardLeave => 'واپس جائیں';

  @override
  String get bookDiscardStay => 'بکنگ جاری رکھیں';

  @override
  String get addressTitle => 'نیا پتہ';

  @override
  String get addressLabelField => 'محفوظ کریں بطور';

  @override
  String get addressLabelHome => 'گھر';

  @override
  String get addressLabelShop => 'دکان';

  @override
  String get addressLabelOther => 'دیگر';

  @override
  String get addressLine => 'مکان / دکان اور گلی';

  @override
  String get addressLineHint => 'مثلاً مکان 14، گلی 3';

  @override
  String get addressLineError => 'مکان یا دکان اور گلی درج کریں۔';

  @override
  String get addressArea => 'علاقہ';

  @override
  String get addressLandmark => 'قریبی نشانی (اختیاری)';

  @override
  String get addressLandmarkHint => 'مثلاً جامع مسجد بلال کے قریب';

  @override
  String get addressSave => 'پتہ محفوظ کریں';

  @override
  String get addressesTitle => 'محفوظ پتے';

  @override
  String get addressesEmpty => 'کوئی پتہ محفوظ نہیں';

  @override
  String get addressesEmptyBody =>
      'اپنا گھر یا دکان شامل کریں تاکہ بکنگ سیکنڈوں میں ہو۔';

  @override
  String get addressRemoveTitle => 'یہ پتہ ہٹا دیں؟';

  @override
  String get addressSaved => 'پتہ محفوظ ہو گیا';

  @override
  String pickupTitle(String code) {
    return 'پک اپ $code';
  }

  @override
  String get pickupItems => 'اشیاء';

  @override
  String pickupEstimated(String kg) {
    return 'اندازاً $kg';
  }

  @override
  String get pickupCollector => 'آپ کا کلیکٹر';

  @override
  String get pickupCollectorPending =>
      'قبول ہوتے ہی کلیکٹر کی تفصیل یہاں نظر آئے گی۔';

  @override
  String get pickupTimeline => 'تفصیلِ وقت';

  @override
  String get pickupSlot => 'وقت';

  @override
  String get pickupAddress => 'پتہ';

  @override
  String get pickupNotes => 'ہدایات';

  @override
  String get pickupPhoto => 'تصویر';

  @override
  String get pickupCancel => 'پک اپ منسوخ کریں';

  @override
  String get pickupCancelTitle => 'یہ پک اپ منسوخ کریں؟';

  @override
  String get pickupCancelBody =>
      'آپ کے کلیکٹر کو بتا دیا جائے گا۔ آپ کسی بھی وقت دوبارہ بک کر سکتے ہیں۔';

  @override
  String get pickupCancelKeep => 'پک اپ رکھیں';

  @override
  String get pickupCancelled => 'پک اپ منسوخ ہو گیا';

  @override
  String get pickupConfirmCta => 'وزن چیک کر کے تصدیق کریں';

  @override
  String pickupPointsEarned(String points) {
    return '+$points پوائنٹس';
  }

  @override
  String get pickupPaidCash => 'نقد ادا شدہ';

  @override
  String get collectorVerified => 'تصدیق شدہ کلیکٹر';

  @override
  String collectorStats(String rating, String count) {
    return 'ریٹنگ $rating · $count پک اپس';
  }

  @override
  String get weighTitle => 'وزن کی تصدیق کریں';

  @override
  String weighSubtitle(String name) {
    return '$name نے آپ کا سامان تولا ہے۔ نقد لینے سے پہلے ترازو دیکھ لیں۔';
  }

  @override
  String weighEstimate(String kg) {
    return 'آپ کا اندازہ $kg';
  }

  @override
  String get weighTotalWeight => 'کل وزن';

  @override
  String get weighCashToReceive => 'وصول ہونے والی رقم';

  @override
  String weighFormula(String kg, String rate) {
    return '$kg × $rate';
  }

  @override
  String get weighConfirm => 'وزن درست ہے';

  @override
  String get weighDispute => 'کچھ غلط ہے';

  @override
  String get weighConfirmedTitle => 'تصدیق ہو گئی';

  @override
  String weighConfirmedBody(String amount, String name) {
    return '$name سے $amount نقد وصول کریں۔ ری سائیکلر تک پہنچنے پر ہم آپ کو بتائیں گے۔';
  }

  @override
  String get weighReceipt => 'تول کی رسید';

  @override
  String weighDisputedBanner(String reason) {
    return 'آپ نے اس وزن پر اعتراض کیا: $reason';
  }

  @override
  String get disputeTitle => 'کیا مسئلہ ہے؟';

  @override
  String get disputeBody =>
      'کلیکٹر آپ کے سامنے دوبارہ تولے گا۔ آپ کی رضامندی کے بغیر کچھ حتمی نہیں۔';

  @override
  String get disputeReasonLower => 'ترازو پر زیادہ وزن تھا';

  @override
  String get disputeReasonRate => 'ریٹ طے شدہ نہیں ہے';

  @override
  String get disputeReasonItems => 'کچھ اشیاء شامل نہیں';

  @override
  String get disputeReasonOther => 'کچھ اور';

  @override
  String get disputeOtherHint => 'بتائیں کیا ہوا';

  @override
  String get disputeSubmit => 'بھیجیں';

  @override
  String get disputeSent => 'بھیج دیا گیا۔ کلیکٹر دوبارہ تولے گا۔';

  @override
  String get historyTitle => 'آپ کے پک اپس';

  @override
  String get filterAll => 'سب';

  @override
  String get filterActive => 'جاری';

  @override
  String get filterCompleted => 'مکمل';

  @override
  String get filterCancelled => 'منسوخ';

  @override
  String get historyEmpty => 'ابھی کوئی پک اپ نہیں';

  @override
  String get historyEmptyBody =>
      'پہلا پک اپ بک کرنے میں ایک منٹ سے کم لگتا ہے۔';

  @override
  String get historyEmptyFiltered => 'یہاں کچھ نہیں';

  @override
  String get historyEmptyFilteredBody => 'اس فلٹر کے مطابق کوئی پک اپ نہیں۔';

  @override
  String get rewardsTitle => 'انعامات';

  @override
  String get rewardsBalance => 'پوائنٹس';

  @override
  String get rewardsHowTitle => 'پوائنٹس کیسے ملتے ہیں';

  @override
  String get rewardsHowBody =>
      'پوائنٹس تب ملتے ہیں جب آپ کا کباڑ ری سائیکلر تک پہنچ جائے، یعنی ہر پوائنٹ ایک مکمل لوپ ہے۔';

  @override
  String rewardsPerKg(String points) {
    return '$points پوائنٹس فی کلو';
  }

  @override
  String rewardsLoopBonus(String points) {
    return 'ہر مکمل لوپ پر +$points';
  }

  @override
  String rewardsWelcome(String points) {
    return '+$points خوش آمدید بونس';
  }

  @override
  String get rewardsCatalogue => 'آپ کے قریب کوپنز';

  @override
  String get rewardsMyCoupons => 'میرے کوپنز';

  @override
  String get rewardsHistory => 'پوائنٹس کی تاریخ';

  @override
  String rewardsRedeem(String points) {
    return '$points پوائنٹس میں حاصل کریں';
  }

  @override
  String rewardsNeedMore(String points) {
    return 'مزید $points پوائنٹس درکار';
  }

  @override
  String get rewardsRedeemTitle => 'یہ کوپن حاصل کریں؟';

  @override
  String rewardsRedeemBody(String points, String days) {
    return '$points پوائنٹس کٹ جائیں گے۔ کوپن $days دن کے لیے کارآمد ہے۔';
  }

  @override
  String get rewardsRedeemed => 'کوپن تیار ہے';

  @override
  String rewardsShowCode(String business) {
    return 'یہ کوڈ $business پر دکھائیں۔';
  }

  @override
  String rewardsValidUntil(String date) {
    return '$date تک کارآمد';
  }

  @override
  String get rewardsExpired => 'میعاد ختم';

  @override
  String get rewardsActive => 'کارآمد';

  @override
  String rewardsLeft(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n باقی',
      one: 'صرف 1 باقی',
    );
    return '$_temp0';
  }

  @override
  String get rewardsNoCoupons => 'ابھی کوئی کوپن نہیں';

  @override
  String rewardsNoCouponsBody(String city) {
    return '$city کی دکانوں پر رعایت کے لیے پوائنٹس استعمال کریں۔';
  }

  @override
  String get rewardsNoHistory => 'ابھی کوئی پوائنٹ نہیں';

  @override
  String get rewardsNoHistoryBody => 'پہلا مکمل لوپ یہاں پوائنٹس شامل کرے گا۔';

  @override
  String get rewardsTerms => 'شرائط';

  @override
  String ledgerEarned(String code) {
    return 'پک اپ $code';
  }

  @override
  String get ledgerBonus => 'خوش آمدید بونس';

  @override
  String get couponFood => 'کھانا';

  @override
  String get couponGrocery => 'راشن';

  @override
  String get couponPharmacy => 'فارمیسی';

  @override
  String get couponEducation => 'کتابیں اور اسکول';

  @override
  String get couponServices => 'خدمات';

  @override
  String get notificationsTitle => 'اطلاعات';

  @override
  String get notificationsMarkAll => 'سب پڑھ لیے';

  @override
  String get notificationsEmpty => 'کوئی نئی اطلاع نہیں';

  @override
  String get notificationsEmptyBody => 'کچھ بھی ہوا تو ہم آپ کو بتائیں گے۔';

  @override
  String notifAccepted(String code) {
    return '$code قبول ہو گیا';
  }

  @override
  String get notifAcceptedBody => 'کلیکٹر آپ کے وقت پر آئے گا۔';

  @override
  String notifWeight(String code) {
    return '$code کا وزن درج ہو گیا';
  }

  @override
  String notifWeightBody(String amount) {
    return '$amount چیک کر کے تصدیق کریں۔';
  }

  @override
  String notifConfirmed(String code) {
    return '$code کی تصدیق ہو گئی';
  }

  @override
  String notifConfirmedBody(String amount) {
    return 'صارف نے $amount کی تصدیق کر دی۔';
  }

  @override
  String notifDisputed(String code) {
    return '$code پر اعتراض';
  }

  @override
  String get notifDisputedBody => 'صارف نے دوبارہ تول کا کہا ہے۔';

  @override
  String notifDelivered(String code) {
    return '$code پہنچ گیا';
  }

  @override
  String get notifDeliveredBody => 'آپ کا کباڑ ری سائیکلر تک پہنچ گیا۔';

  @override
  String notifPoints(String points) {
    return '+$points پوائنٹس';
  }

  @override
  String notifPointsBody(String code) {
    return '$code کا لوپ مکمل ہو گیا۔';
  }

  @override
  String get notifCoupon => 'کوپن حاصل کر لیا';

  @override
  String get notifCouponBody => 'یہ میرے کوپنز میں موجود ہے۔';

  @override
  String get notifNewRequest => 'قریب نئی درخواست';

  @override
  String notifNewRequestBody(String code) {
    return '$code کلیکٹر کا منتظر ہے۔';
  }

  @override
  String get notifBatch => 'بیچ وصول ہو گیا';

  @override
  String get notifBatchBody => 'ری سائیکلر نے آپ کا بیچ وصول کر لیا۔';

  @override
  String get notifVerification => 'درخواست موصول ہو گئی';

  @override
  String get notifVerificationBody =>
      'ہم ایک کاروباری دن میں آپ کی تصدیق کریں گے۔';

  @override
  String get profileTitle => 'پروفائل';

  @override
  String get profileLanguage => 'زبان';

  @override
  String get profileTheme => 'ظاہری انداز';

  @override
  String get themeSystem => 'فون کے مطابق';

  @override
  String get themeLight => 'روشن';

  @override
  String get themeDark => 'گہرا';

  @override
  String get profileAddresses => 'محفوظ پتے';

  @override
  String get profileHelp => 'مدد';

  @override
  String get profileSignOut => 'سائن آؤٹ';

  @override
  String profileSignOutTitle(String appName) {
    return '$appName سے سائن آؤٹ کریں؟';
  }

  @override
  String profileMemberSince(String date) {
    return '$date سے ممبر';
  }

  @override
  String get profileEditName => 'نام تبدیل کریں';

  @override
  String get profileNameSaved => 'نام تبدیل ہو گیا';

  @override
  String profileVersion(String version) {
    return 'ورژن $version';
  }

  @override
  String get profileSettings => 'ترتیبات';

  @override
  String get profileAccount => 'اکاؤنٹ';

  @override
  String get helpTitle => 'مدد';

  @override
  String helpBody(String city) {
    return '$city میں ہماری ٹیم پیر تا ہفتہ صبح 9 سے شام 7 بجے تک دستیاب ہے۔';
  }

  @override
  String get helpCall => 'سپورٹ کو کال کریں';

  @override
  String get helpWhatsApp => 'واٹس ایپ';

  @override
  String get helpFaq => 'عام سوالات';

  @override
  String get faq1q => 'ریٹ کیسے طے ہوتا ہے؟';

  @override
  String faq1a(String city) {
    return 'ریٹ $city کی کباڑ مارکیٹ کے مطابق ہوتے ہیں اور بکنگ سے پہلے دکھائے جاتے ہیں۔ کلیکٹر وزن کے ساتھ ریٹ درج کرتا ہے، اس لیے نقد لینے سے پہلے آپ کو درست رقم معلوم ہوتی ہے۔';
  }

  @override
  String get faq2q => 'اگر وزن غلط لگے تو؟';

  @override
  String get faq2a =>
      'تصدیق والی اسکرین پر “کچھ غلط ہے” دبائیں۔ کلیکٹر آپ کے سامنے دوبارہ تولے گا، اور آپ کی رضامندی کے بغیر کچھ حتمی نہیں۔';

  @override
  String get faq3q => 'پوائنٹس کب ملتے ہیں؟';

  @override
  String get faq3a =>
      'جب ری سائیکلر اس بیچ کی وصولی کی تصدیق کرے جس میں آپ کا کباڑ تھا۔ آپ کو اطلاع ملے گی۔';

  @override
  String get faq4q => 'کیا گیلا یا ملا جلا کچرا لیا جاتا ہے؟';

  @override
  String get faq4a =>
      'نہیں۔ سامان خشک اور الگ الگ رکھیں۔ کھانے اور طبی کچرا نہیں لیا جاتا۔';

  @override
  String get faq5q => 'کیا ادائیگی ایپ میں ہوتی ہے؟';

  @override
  String get faq5a =>
      'نہیں۔ ادائیگی ہمیشہ آپ کے دروازے پر نقد ہوتی ہے۔ ایپ وزن، ریٹ اور رقم کا ریکارڈ رکھتی ہے۔';

  @override
  String get demoTitle => 'ڈیمو ٹولز';

  @override
  String get demoBody => 'یہ کنٹرول صرف نمونہ ڈیٹا کے ساتھ دستیاب ہیں۔';

  @override
  String get demoSwitchAccount => 'اکاؤنٹ تبدیل کریں';

  @override
  String get demoHousehold => 'گھریلو صارف';

  @override
  String get demoCollector => 'تصدیق شدہ کلیکٹر';

  @override
  String get demoPendingCollector => 'زیرِ تصدیق کلیکٹر';

  @override
  String get demoFailure => 'فرضی نیٹ ورک ناکامی';

  @override
  String get demoFailureOff => 'بند';

  @override
  String get demoPartnerTitle => 'ری سائیکلنگ پارٹنر';

  @override
  String get demoPartnerBody =>
      'پارٹنر ویب پورٹل سے بیچ کی تصدیق کرتے ہیں۔ یہاں اس کی نقل کریں۔';

  @override
  String get demoConfirmBatch => 'پارٹنر کی وصولی کی نقل';

  @override
  String demoBatchConfirmed(String code) {
    return 'پارٹنر نے $code کی تصدیق کر دی';
  }

  @override
  String get demoApprove => 'اس کلیکٹر کو منظور کریں';

  @override
  String get cVerifyTitle => 'ہم آپ کی تفصیلات چیک کر رہے ہیں';

  @override
  String get cVerifyBody =>
      'ہماری ٹیم آپ کا شناختی کارڈ چیک کرتی ہے اور آپ کے علاقے کا دورہ کرتی ہے۔ منظوری کے بعد آپ پک اپ قبول کر سکیں گے، عموماً ایک کاروباری دن میں۔';

  @override
  String get cVerifyStep1 => 'درخواست موصول';

  @override
  String get cVerifyStep2 => 'شناختی کارڈ کی جانچ';

  @override
  String get cVerifyStep3 => 'علاقے کا دورہ';

  @override
  String get cVerifyStep4 => 'کام کے لیے تیار';

  @override
  String get cVerifyCall => 'ہمیں کال کریں';

  @override
  String get cVerifyRefresh => 'صورتحال دیکھیں';

  @override
  String get cVerifyStillPending => 'ابھی جانچ جاری ہے۔ ہم آپ کو کال کریں گے۔';

  @override
  String get cOnline => 'آن لائن';

  @override
  String get cOffline => 'آف لائن';

  @override
  String get cOnlineBody => 'آپ کو درخواستیں مل رہی ہیں';

  @override
  String get cOfflineBody => 'قریبی درخواستیں دیکھنے کے لیے آن لائن ہوں';

  @override
  String get cGoOnline => 'آن لائن ہوں';

  @override
  String get cNearby => 'قریبی درخواستیں';

  @override
  String get cNearbyEmpty => 'ابھی کوئی درخواست نہیں';

  @override
  String get cNearbyEmptyBody => 'نئی درخواستیں یہاں آئیں گی۔ آن لائن رہیں۔';

  @override
  String cKmAway(String km) {
    return '$km کلومیٹر دور';
  }

  @override
  String get cMyPickups => 'میرے پک اپس';

  @override
  String get cToday => 'آج جمع کیا';

  @override
  String get cTodayEmpty => 'آج ابھی کچھ جمع نہیں ہوا';

  @override
  String get cAccept => 'قبول کریں';

  @override
  String get cDecline => 'ابھی نہیں';

  @override
  String cAccepted(String area) {
    return 'قبول ہو گیا۔ $area جائیں۔';
  }

  @override
  String cRequestTitle(String code) {
    return 'درخواست $code';
  }

  @override
  String get cSlot => 'آنے کا وقت';

  @override
  String get cEstimated => 'اندازاً';

  @override
  String get cEstimatedValue => 'آپ تقریباً ادا کریں گے';

  @override
  String get cHousehold => 'گھر';

  @override
  String get cBusiness => 'دکان';

  @override
  String get cDirections => 'راستہ';

  @override
  String get cCallUser => 'کال کریں';

  @override
  String get cStartWeighing => 'سامان تولیں';

  @override
  String get cWeighTitle => 'سامان تولیں';

  @override
  String get cWeighBody => 'ہر چیز ترازو پر رکھیں اور وزن درج کریں۔';

  @override
  String get cWeightKg => 'وزن (کلو)';

  @override
  String get cRate => 'فی کلو ریٹ';

  @override
  String get cTotalToPay => 'نقد ادا کریں';

  @override
  String get cSubmitWeights => 'صارف کو بھیجیں';

  @override
  String get cWeightMissing => 'ہر چیز کا وزن درج کریں۔';

  @override
  String cWaitingTitle(String name) {
    return '$name کا انتظار';
  }

  @override
  String cWaitingBody(String amount) {
    return 'صارف کو وزن دکھائیں۔ وہ اپنے فون پر تصدیق کریں گے، پھر آپ $amount نقد ادا کریں۔';
  }

  @override
  String get cConfirmedTitle => 'صارف نے تصدیق کر دی';

  @override
  String cConfirmedBody(String amount) {
    return '$amount نقد ادا کریں۔ یہ پک اپ بیچ کے لیے تیار ہے۔';
  }

  @override
  String get cDisputedTitle => 'صارف دوبارہ تول چاہتا ہے';

  @override
  String cDisputedBody(String reason) {
    return 'وجہ: $reason۔ ساتھ مل کر دوبارہ تولیں اور بھیجیں۔';
  }

  @override
  String get cReweigh => 'دوبارہ تولیں';

  @override
  String get cBatchesTitle => 'بیچ';

  @override
  String get cCreateBatch => 'بیچ بنائیں';

  @override
  String get cBatchableTitle => 'بیچ کے لیے تیار';

  @override
  String get cBatchableBody => 'تصدیق شدہ پک اپس، چیز کے لحاظ سے۔';

  @override
  String get cBatchableEmpty => 'بیچ کے لیے کچھ نہیں';

  @override
  String get cBatchableEmptyBody =>
      'تصدیق شدہ پک اپس یہاں چیز کے لحاظ سے نظر آئیں گے۔';

  @override
  String get cChooseMaterial => 'چیز';

  @override
  String get cChoosePartner => 'کہاں پہنچانا ہے';

  @override
  String cPartnerPays(String rate) {
    return '$rate دیتا ہے';
  }

  @override
  String get cBatchCreate => 'بیچ بنائیں';

  @override
  String cBatchCreated(String code) {
    return 'بیچ $code بن گیا';
  }

  @override
  String cBatchTitle(String code) {
    return 'بیچ $code';
  }

  @override
  String get cBatchShowCode => 'یہ ری سائیکلر کو دکھائیں';

  @override
  String get cBatchShortCode => 'یا یہ کوڈ بتائیں';

  @override
  String get cBatchReady => 'تیار';

  @override
  String get cBatchTransit => 'راستے میں';

  @override
  String get cBatchReceived => 'وصول';

  @override
  String get cBatchMarkTransit => 'میں ری سائیکلر کی طرف جا رہا ہوں';

  @override
  String cBatchReceivedOn(String date, String kg) {
    return '$date کو وصول · گیٹ پر $kg';
  }

  @override
  String get cBatchLines => 'اس بیچ کے پک اپس';

  @override
  String get cBatchValue => 'پارٹنر کی ادائیگی';

  @override
  String get cBatchesEmpty => 'ابھی کوئی بیچ نہیں';

  @override
  String get cBatchesEmptyBody => 'تصدیق شدہ پک اپس ہوں تو بیچ بنائیں۔';

  @override
  String get cEarningsTitle => 'کمائی';

  @override
  String get cEarningsWeek => 'پچھلے 7 دن';

  @override
  String get cEarningsMargin => 'آپ کی کمائی';

  @override
  String get cEarningsReceived => 'ری سائیکلرز سے';

  @override
  String get cEarningsPaid => 'صارفین کو ادا';

  @override
  String get cEarningsPending => 'ابھی فروخت نہیں (اندازاً)';

  @override
  String get cEarningsKg => 'جمع کیا';

  @override
  String get cEarningsDaily => 'روزانہ';

  @override
  String get cEarningsDayEmpty => 'کوئی پک اپ نہیں';

  @override
  String get cProfileVehicle => 'سواری';

  @override
  String get cProfileArea => 'علاقہ';

  @override
  String get cProfileRating => 'ریٹنگ';

  @override
  String get cProfilePickups => 'مکمل پک اپس';

  @override
  String cProfileCnic(String digits) {
    return 'شناختی کارڈ آخری ہندسے $digits';
  }

  @override
  String get cEarningsSales => 'فروخت شدہ بیچ';

  @override
  String get cDirectionsFailed => 'اس فون پر نقشہ نہیں کھل سکا۔';

  @override
  String cWeighProgress(String done, String total) {
    return '$total میں سے $done تولے گئے';
  }

  @override
  String get cNoPartner => 'ابھی کوئی پارٹنر یہ چیز نہیں لیتا۔';

  @override
  String get cGoToBatches => 'بیچ دیکھیں';

  @override
  String get cOnlineToggle => 'نئی درخواستیں وصول کریں';

  @override
  String get cBatchSteps => 'حوالگی';

  @override
  String cPartnerHours(String hours) {
    return 'اوقات $hours';
  }

  @override
  String get cTotalKg => 'کل وزن';

  @override
  String get cEarningsEmpty => 'اس ہفتے ابھی کوئی کمائی نہیں';

  @override
  String get cEarningsEmptyBody =>
      'پک اپ مکمل کریں اور بیچ پہنچائیں، کمائی یہاں نظر آئے گی۔';

  @override
  String get cRateChange => 'ریٹ تبدیل کریں';
}
