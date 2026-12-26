/**
 * ASA — Fix Package Phase 3: the persuasion staircase content.
 *
 * Built-in FA/EN copy for the homepage sections added in Phase 3
 * (why ASA, the four steps, for-whom, the proof sample header and the
 * closing contact section). The colleague's texts are verbatim in FA
 * (plan §5.4–5.6, §5.10, §6); the EN versions are faithful
 * translations. Like src/data/sixServices.ts, these literals are the
 * fallback: the live CMS rows (public.site_content, step-4 seed —
 * sections whyAsa / howItWorks / forWhom / proof / contact) win when
 * an admin saves a value, and clearing a value restores this text.
 * List fields are stored newline-joined in the CMS and split on '\n'
 * by the components, same as the six-services pattern.
 */

export const WHY_SECTION_CONTENT = {
  eyebrowFa: 'چرا آسا؟',
  eyebrowEn: 'Why ASA?',
  titleFa: 'چرا خانواده‌ها به آسا اعتماد می‌کنند',
  titleEn: 'Why families trust ASA',
  beliefFa:
    'ما در آسا باور داریم مراقبت از عزیزان فقط به معنای انجام چند کار روزمره نیست؛ بلکه یعنی توجه، احترام، همدلی و حضور در لحظاتی که بودن یک همراه اهمیت دارد. در کارهای اداری، مراجعات درمانی و خرید خانه همراهشان هستیم؛ خیال شما راحت باشد، عزیزانتان دست تنها نیستند.',
  beliefEn:
    'At ASA we believe caring for your loved ones is not just doing a few daily tasks; it means attention, respect, empathy, and being present in the moments when a companion matters most. We are beside them for administrative errands, medical visits and home shopping — rest assured, your loved ones are not left on their own.',
  advantagesTitleFa: 'مزیت‌های آسا',
  advantagesTitleEn: 'The ASA advantages',
  advantagesFa: [
    'همراهی انسانی و صمیمانه',
    'اعتماد و اطمینان',
    'ارتباط مستمر با خانواده',
    'خدمات متناسب با نیاز شما',
  ],
  advantagesEn: [
    'Warm, human companionship',
    'Trust and confidence',
    'Continuous contact with the family',
    'Services tailored to your needs',
  ],
  advantageDescsFa: [
    'توجه به شخصیت، علایق و نیازهای هر فرد.',
    'انتخاب و نظارت بر همراهان و کیفیت خدمات.',
    'اطلاع‌رسانی و گزارش از خدمات ارائه‌شده.',
    'امکان انتخاب خدمات و برنامه همراهی متناسب با شرایط خانواده.',
  ],
  advantageDescsEn: [
    'Attention to each person’s character, interests and needs.',
    'Careful selection and supervision of companions and service quality.',
    'Regular updates and reports on the services provided.',
    'Choose the services and companionship plan that fits your family’s circumstances.',
  ],
};

export const STEPS_SECTION_CONTENT = {
  eyebrowFa: 'نحوهٔ دریافت خدمات',
  eyebrowEn: 'How to receive ASA services',
  titleFa: 'دریافت خدمات از آسا، در ۴ قدم ساده',
  titleEn: 'Getting ASA services, in 4 simple steps',
  subtitleFa:
    'فقط کافیه به فکر عزیزانتون باشید؛ هماهنگی و همراهی رو به آسا بسپارید.',
  subtitleEn:
    'All you need to do is think of your loved ones; leave the coordination and companionship to ASA.',
  stepTitlesFa: [
    'ثبت درخواست',
    'مشاوره و هماهنگی',
    'ارائه خدمات',
    'دریافت گزارش',
  ],
  stepTitlesEn: [
    'Submit your request',
    'Consultation and coordination',
    'Service delivery',
    'Receive your report',
  ],
  stepDescsFa: [
    'خدمت موردنظرتون رو انتخاب کنید و اطلاعات اولیه و نیازهای عزیزتون رو با ما در میان بگذارید.',
    'کارشناسان آسا با شما تماس می‌گیرن تا جزئیات، شرایط و زمان مناسب دریافت خدمات رو هماهنگ کنن.',
    'همراه متناسب با نیاز عزیزتون انتخاب می‌شه و خدمات طبق برنامه و هماهنگی انجام می‌گیره.',
    'بعد از ارائه خدمات، گزارش ملاقات و فعالیت‌های انجام‌شده رو دریافت می‌کنید تا از حال و احوال عزیزانتون باخبر باشید.',
  ],
  stepDescsEn: [
    'Choose the service you need and share the basics and your loved one’s needs with us.',
    'ASA specialists call you to arrange the details, conditions and the right time for the service.',
    'A companion matched to your loved one’s needs is chosen, and the service is delivered as planned and agreed.',
    'After the service, you receive a report of the visit and the activities carried out, so you always know how your loved one is doing.',
  ],
  ctaFa: 'ثبت درخواست',
  ctaEn: 'Submit a request',
};

export const FORWHOM_SECTION_CONTENT = {
  eyebrowFa: 'آسا برای چه کسانی است؟',
  eyebrowEn: 'Who is ASA for?',
  titleFa:
    'برای فرزندانی که دورند — و خانواده‌هایی که دور از عزیزانشان زندگی می‌کنند',
  titleEn:
    'For children living far away — and families living far from their loved ones',
  introFa:
    'اگر از خارج از کشور نگران عزیزتان در تهران هستید — مراجعهٔ درمانی‌اش، خرید خانه‌اش، تنهایی‌اش — آسا دقیقاً برای همین ساخته شده است؛ تا وقتی وارد سایت می‌شوید، فوراً حس کنید مسئلهٔ شما را می‌فهمیم.',
  introEn:
    'If you live abroad and worry about your loved one in Tehran — their medical visits, their home shopping, their loneliness — ASA was built exactly for this: so that the moment you arrive here, you feel we understand your problem.',
  cardTitlesFa: [
    'مراجعهٔ درمانی‌اش را کسی همراهی نمی‌کند؟',
    'از راه دور نگران خرید و وعده‌های غذایی‌اش هستید؟',
    'هفته‌هاست از حالش خبر دقیقی ندارید؟',
  ],
  cardTitlesEn: [
    'No one to accompany them on medical visits?',
    'Worried from afar about their shopping and meals?',
    'Haven’t had clear news of them for weeks?',
  ],
  cardDescsFa: [
    'آسا سلامت ویزیت را رزرو می‌کند، آزمایشگاه و تصویربرداری را هماهنگ می‌کند، نوبت‌ها را یادآوری می‌کند و در مراجعهٔ درمانی همراهشان است.',
    'آسا غذا مستقیم از بازار توسط تیم آسا خرید می‌کند؛ بدون درصد اضافه، با فاکتور رسمی، و اقلام را مرتب در یخچال و خانه می‌چیند.',
    'آسا گزارش همان روز هر ملاقات، گزارش متنی و تصویری برایتان می‌فرستد.',
  ],
  cardDescsEn: [
    'Asa Salamat books the appointment, coordinates laboratory tests and imaging, reminds them of appointments, and accompanies them on medical visits.',
    'Asa Ghaza is bought directly from the market by the ASA team — no added percentage, with an official receipt — and put away neatly in the fridge and home.',
    'Asa Gozaresh sends you a written and photo report the same day as every visit.',
  ],
};

export const PROOF_SECTION_CONTENT = {
  eyebrowFa: 'نمونهٔ گزارش ملاقات',
  eyebrowEn: 'A sample visit report',
  titleFa: 'این همان گزارشی است که خانواده دریافت می‌کند',
  titleEn: 'This is the report the family receives',
  introFa:
    'پس از هر خدمت، همراه آسا گزارشی ساخت‌یافته — با ساعت حضور، کارهای انجام‌شده و تصویر فاکتور رسمی — برای خانواده می‌فرستد. نمونه‌اش را ببینید؛ این یک نمونه است، نه گزارش یک مشتری واقعی.',
  introEn:
    'After every service, the ASA companion sends the family a structured report — with visit times, tasks completed and a photo of the official receipt. See a sample; this is a sample, not a real customer’s report.',
};

export const CONTACT_SECTION_CONTENT = {
  titleFa: 'عزیزانتان را به آسا بسپارید؛ ما از اینجا شروع می‌کنیم.',
  titleEn: 'Entrust your loved ones to ASA; we start from here.',
  subtitleFa:
    'خیال شما راحت باشد، عزیزانتان دست تنها نیستند. برای دریافت خدمات آسا، کافی است اطلاعات اولیه خود و عزیزانتان را ثبت کنید. کارشناسان ما در اولین فرصت با شما تماس می‌گیرند تا درباره نیازها، نوع خدمات و نحوه ارائه آن هماهنگ شوید.',
  subtitleEn:
    'Rest assured — your loved ones are not left on their own. To receive ASA services, simply register your and your loved one’s basic information. Our specialists will call you at the earliest opportunity to coordinate needs, service types and how they are delivered.',
  ctaFa: 'درخواست مشاوره',
  ctaEn: 'Request Consultation',
};
