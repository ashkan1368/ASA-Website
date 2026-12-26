/**
 * ASA — Fix Package Phase 4: the consultation request form copy.
 *
 * Title, subtitle, group labels and field labels are the colleague's
 * texts verbatim in Persian (ASA Fix Package plan §6), with faithful
 * English translations. Plain literals on purpose:
 * scripts/generate-content-seed.mjs parses this object to build the
 * CMS step-5 seed, so keep it free of TS-only syntax inside the
 * literal. The public form reads the live CMS value first and falls
 * back to the text here, so an admin edits the form copy in
 * Admin → Content → «فرم درخواست» — exactly like the rest of the
 * site's copy. Clearing a CMS value restores the built-in text below.
 */

export const REQUEST_FORM_CONTENT = {
  titleFa: 'عزیزانتان را به آسا بسپارید؛ ما از اینجا شروع می‌کنیم.',
  titleEn: 'Entrust your loved ones to ASA — let’s start here.',
  subtitleFa:
    'با اینکه دور هستید، اما کنارشان هستید. برای دریافت خدمات آسا، کافی است اطلاعات اولیه خود و عزیزانتان را ثبت کنید. کارشناسان ما در اولین فرصت با شما تماس می‌گیرند تا درباره نیازها، نوع خدمات و نحوه ارائه آن هماهنگ شوید.',
  subtitleEn:
    'Even though you are far away, you are right there with them. To receive ASA services, simply share a few basic details about yourself and your loved ones. Our coordinators will contact you at the earliest opportunity to align on your needs, the services, and how they will be provided.',
  groupRequesterFa: '۱. اطلاعات درخواست‌دهنده',
  groupRequesterEn: '1. Your details (the requester)',
  groupLovedOneFa: '۲. اطلاعات عزیز شما',
  groupLovedOneEn: '2. Your loved one’s details',
  groupServicesFa: '۳. انتخاب خدمات موردنیاز',
  groupServicesEn: '3. Services you need',
  groupNotesFa: '۴. توضیحات تکمیلی',
  groupNotesEn: '4. Additional details',
  fieldRequesterNameFa: 'نام و نام خانوادگی',
  fieldRequesterNameEn: 'Full name',
  fieldRequesterPhoneFa: 'شماره تماس و واتساپ',
  fieldRequesterPhoneEn: 'Phone / WhatsApp number',
  fieldRequesterCountryFa: 'کشور محل سکونت',
  fieldRequesterCountryEn: 'Country of residence',
  fieldRequesterRelationFa: 'نسبت شما با فرد دریافت‌کننده خدمات',
  fieldRequesterRelationEn: 'Your relationship to the person receiving care',
  fieldLovedOneNameFa: 'نام و نام خانوادگی',
  fieldLovedOneNameEn: 'Full name',
  fieldLovedOneAgeFa: 'سن',
  fieldLovedOneAgeEn: 'Age',
  fieldLovedOneCityFa: 'شهر محل سکونت',
  fieldLovedOneCityEn: 'City of residence',
  fieldLovedOneDistrictFa: 'منطقه تهران (در صورت سکونت در تهران)',
  fieldLovedOneDistrictEn: 'Tehran district (if living in Tehran)',
  fieldLovedOnePhoneFa: 'شماره تماس (در صورت تمایل)',
  fieldLovedOnePhoneEn: 'Phone number (optional)',
  fieldNotesHelpFa: 'چه کمکی موردنیاز عزیز شماست؟',
  fieldNotesHelpEn: 'What kind of help does your loved one need?',
  fieldNotesTimeFa: 'آیا زمان یا روز خاصی برای دریافت خدمات مدنظرتونه؟',
  fieldNotesTimeEn: 'Is there a particular day or time you have in mind?',
  fieldNotesSpecialFa: 'توضیحات یا درخواست‌های خاص خانواده',
  fieldNotesSpecialEn: 'Any special notes or requests from the family',
  relationOptionsFa: [
    'دختر',
    'پسر',
    'همسر',
    'خواهر',
    'برادر',
    'نوه',
    'سایر',
  ],
  relationOptionsEn: [
    'Daughter',
    'Son',
    'Spouse',
    'Sister',
    'Brother',
    'Grandchild',
    'Other',
  ],
  submitFa: 'ارسال درخواست به آسا',
  submitEn: 'Send Request to ASA',
  successTitleFa: 'درخواست شما ثبت شد',
  successTitleEn: 'Your request has been submitted',
  successTextFa:
    'درخواست شما با موفقیت ثبت می‌شود. کارشناسان آسا درخواست شما را بررسی می‌کنند و برای مشاوره، هماهنگی خدمات و اعلام هزینه با شما تماس می‌گیرند.',
  successTextEn:
    'Your request has been submitted successfully. ASA coordinators will review your request and contact you for a consultation, to coordinate the services and confirm the cost.',
  referenceLabelFa: 'کد پیگیری درخواست',
  referenceLabelEn: 'Request reference code',
  backHomeFa: 'بازگشت به صفحه اصلی',
  backHomeEn: 'Back to homepage',
  signInNoticeFa:
    'برای ارسال درخواست، ابتدا وارد شوید یا ثبت‌نام کنید؛ اطلاعات واردشده حفظ می‌شود.',
  signInNoticeEn:
    'To send your request, please sign in or create an account first — what you have entered will be kept.',
};
