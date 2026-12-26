-- =====================================================================
-- ASA — Ashk's decisions of 2026-12-26 (website)
-- Service priority: آسا همراه، آسا سلامت، آسا نشاط، آسا خانه، آسا غذا، آسا گزارش
-- Packages: دیدار آزمایشی 4,400,000 · آسا همراه 17,000,000 ·
--           آسا اطمینان 32,000,000 · آسا آرامش 45,000,000 Toman
-- Base rate 2,200,000 Toman/hour; visit = 2h + same-day report;
-- transport free in Tehran districts 1–6, otherwise +1%/hour
-- (22,000 Toman/hour) outside districts 1–6 / over 20 km / peak traffic.
--
-- The main CMS/package updates were applied to ASA-Website-EU on
-- 2026-12-26; this file records the canonical package/sort values
-- (idempotent) and fills the remaining CMS gaps (for-whom card order,
-- contact/request mission lines). Safe to re-run.
-- =====================================================================

-- Packages (canonical names + prices, by visits_included)
update public.packages set name_fa = 'دیدار آزمایشی', name_en = 'Trial Visit', price_toman = 4400000, active = true where service_id = 'hamrah' and visits_included = 1;
update public.packages set name_fa = 'آسا همراه', name_en = 'Asa Hamrah', price_toman = 17000000, active = true where service_id = 'hamrah' and visits_included = 4;
update public.packages set name_fa = 'آسا اطمینان', name_en = 'Asa Etminan', price_toman = 32000000, active = true where service_id = 'hamrah' and visits_included = 8;
update public.packages set name_fa = 'آسا آرامش', name_en = 'Asa Aramesh', price_toman = 45000000, active = true where service_id = 'hamrah' and visits_included = 12;

-- Six-service display order (priority order)
update public.site_content set value_fa = '1', value_en = '1', updated_at = now() where key = 'six.hamrah.sort';
update public.site_content set value_fa = '2', value_en = '2', updated_at = now() where key = 'six.salamat.sort';
update public.site_content set value_fa = '3', value_en = '3', updated_at = now() where key = 'six.neshat.sort';
update public.site_content set value_fa = '4', value_en = '4', updated_at = now() where key = 'six.khaneh.sort';
update public.site_content set value_fa = '5', value_en = '5', updated_at = now() where key = 'six.ghaza.sort';
update public.site_content set value_fa = '6', value_en = '6', updated_at = now() where key = 'six.gozaresh.sort';

-- Hero service names in priority order
update public.site_content set value_fa = 'آسا همراه · آسا سلامت · آسا نشاط · آسا خانه · آسا غذا · آسا گزارش', value_en = 'Asa Hamrah · Asa Salamat · Asa Neshat · Asa Khaneh · Asa Ghaza · Asa Gozaresh', updated_at = now() where key = 'hero.serviceNames';

-- For-whom cards in priority order (سلامت، غذا، گزارش)
update public.site_content set value_fa = 'مراجعهٔ درمانی‌اش را کسی همراهی نمی‌کند؟
از راه دور نگران خرید و وعده‌های غذایی‌اش هستید؟
هفته‌هاست از حالش خبر دقیقی ندارید؟', value_en = 'No one to accompany them on medical visits?
Worried from afar about their shopping and meals?
Haven’t had clear news of them for weeks?', updated_at = now() where key = 'forwhom.cardTitles';
update public.site_content set value_fa = 'آسا سلامت ویزیت را رزرو می‌کند، آزمایشگاه و تصویربرداری را هماهنگ می‌کند، نوبت‌ها را یادآوری می‌کند و در مراجعهٔ درمانی همراهشان است.
آسا غذا مستقیم از بازار توسط تیم آسا خرید می‌کند؛ بدون درصد اضافه، با فاکتور رسمی، و اقلام را مرتب در یخچال و خانه می‌چیند.
آسا گزارش همان روز هر ملاقات، گزارش متنی و تصویری برایتان می‌فرستد.', value_en = 'Asa Salamat books the appointment, coordinates laboratory tests and imaging, reminds them of appointments, and accompanies them on medical visits.
Asa Ghaza is bought directly from the market by the ASA team — no added percentage, with an official receipt — and put away neatly in the fridge and home.
Asa Gozaresh sends you a written and photo report the same day as every visit.', updated_at = now() where key = 'forwhom.cardDescs';

-- Mission lines on contact + request subtitles
update public.site_content set value_fa = 'خیال شما راحت باشد، عزیزانتان دست تنها نیستند. برای دریافت خدمات آسا، کافی است اطلاعات اولیه خود و عزیزانتان را ثبت کنید. کارشناسان ما در اولین فرصت با شما تماس می‌گیرند تا درباره نیازها، نوع خدمات و نحوه ارائه آن هماهنگ شوید.', value_en = 'Rest assured — your loved ones are not left on their own. To receive ASA services, simply register your and your loved one’s basic information. Our specialists will call you at the earliest opportunity to coordinate needs, service types and how they are delivered.', updated_at = now() where key = 'contact.subtitle';
update public.site_content set value_fa = 'با اینکه دور هستید، اما کنارشان هستید. برای دریافت خدمات آسا، کافی است اطلاعات اولیه خود و عزیزانتان را ثبت کنید. کارشناسان ما در اولین فرصت با شما تماس می‌گیرند تا درباره نیازها، نوع خدمات و نحوه ارائه آن هماهنگ شوید.', value_en = 'Even though you are far away, you are right there with them. To receive ASA services, simply share a few basic details about yourself and your loved ones. Our coordinators will contact you at the earliest opportunity to align on your needs, the services, and how they will be provided.', updated_at = now() where key = 'request.subtitle';
