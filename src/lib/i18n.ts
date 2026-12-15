import type { Lang } from "./domain";

const dict = {
  nav_submit: { uz: "Murojaat yuborish", ru: "Подать обращение" },
  nav_track: { uz: "Holatini bilish", ru: "Узнать статус" },
  nav_map: { uz: "Shahar xaritasi", ru: "Карта города" },
  nav_admin: { uz: "Idoralar uchun", ru: "Для госорганов" },
  demo_note: {
    uz: "Bu MVP. Xarita va statistikadagi maʼlumotlar namoyish uchun yaratilgan demo-maʼlumotlar, haqiqiy statistika emas.",
    ru: "Это MVP. Данные на карте и в статистике — демонстрационные, созданы для показа и не являются реальной статистикой.",
  },

  hero_title: {
    uz: "Muammo haqida yozing. Kim hal qilayotganini va qachon hal boʻlganini koʻrasiz.",
    ru: "Напишите о проблеме. Вы увидите, кто её решает и когда решил.",
  },
  hero_lead: {
    uz: "Svet, suv, chiqindi, chuqur yoʻl yoki ishlamayotgan lift. Oʻz soʻzlaringiz bilan yozing — sunʼiy intellekt murojaatni kerakli idoraga yuboradi, bir xil shikoyatlarni birlashtiradi va muddatni nazorat qiladi.",
    ru: "Свет, вода, мусор, яма на дороге или сломанный лифт. Напишите своими словами — ИИ передаст обращение нужной службе, объединит одинаковые жалобы и проследит за сроком.",
  },
  hero_cta: { uz: "Murojaat yuborish", ru: "Подать обращение" },
  hero_cta2: { uz: "Shahar xaritasini ochish", ru: "Открыть карту города" },
  hero_map_caption: { uz: "Fargʻona viloyati: ochiq va hal qilingan muammolar", ru: "Ферганская область: открытые и решённые проблемы" },

  stat_reports: { uz: "murojaat", ru: "обращений" },
  stat_issues: { uz: "alohida muammo", ru: "отдельных проблем" },
  stat_resolved: { uz: "hal qilingan", ru: "решено" },
  stat_overdue: { uz: "muddati oʻtgan", ru: "просрочено" },

  how_title: { uz: "Murojaat qanday yoʻl bosadi", ru: "Путь обращения" },
  how_1_t: { uz: "Oʻz soʻzlaringiz bilan yozasiz", ru: "Вы пишете своими словами" },
  how_1_d: {
    uz: "Oʻzbekcha yoki ruscha, xatolar bilan ham boʻladi. Xaritada joyni belgilaysiz, xohlasangiz rasm qoʻshasiz.",
    ru: "По-узбекски или по-русски, можно с ошибками. Отмечаете место на карте, при желании добавляете фото.",
  },
  how_2_t: { uz: "SI masʼulni aniqlaydi", ru: "ИИ находит ответственного" },
  how_2_d: {
    uz: "Toifa, masʼul idora va shoshilinchlik avtomatik aniqlanadi. Shu joydagi bir xil shikoyatlar bitta muammoga birlashadi.",
    ru: "Категория, ответственная служба и срочность определяются автоматически. Одинаковые жалобы с одного места сливаются в одну проблему.",
  },
  how_3_t: { uz: "Idora muddat ichida ishlaydi", ru: "Служба работает в срок" },
  how_3_d: {
    uz: "Har bir muammoning muddati bor. Muddat oʻtsa, rahbariyat buni darhol koʻradi.",
    ru: "У каждой проблемы есть срок. Если он сорван, руководство видит это сразу.",
  },
  how_4_t: { uz: "Siz natijani tasdiqlaysiz", ru: "Вы подтверждаете результат" },
  how_4_d: {
    uz: "Muammo yopilganda siz baho berasiz. Agar hal qilinmagan boʻlsa, u qayta ochiladi.",
    ru: "Когда проблему закрывают, вы ставите оценку. Если не решено — она открывается снова.",
  },

  why_title: { uz: "Nega bitta muammo — bitta topshiriq", ru: "Почему одна проблема — одна задача" },
  why_text: {
    uz: "Bir chuqur haqida 40 kishi yozsa, idoraga 40 ta alohida xat emas, 40 kishi tasdiqlagan bitta topshiriq keladi. Shikoyat qancha koʻp boʻlsa, ustuvorlik shuncha yuqori.",
    ru: "Если о яме написали 40 человек, служба получает не 40 отдельных писем, а одну задачу с весом 40. Чем больше людей, тем выше приоритет.",
  },
  why_merged: { uz: "takroriy shikoyat birlashtirildi", ru: "повторных жалоб объединено" },

  districts_title: { uz: "Shahar va tumanlar reytingi", ru: "Рейтинг городов и районов" },
  districts_lead: {
    uz: "Muammolarning qancha qismi hal qilingani va muddati oʻtganlar soni boʻyicha.",
    ru: "По доле решённых проблем и числу просроченных.",
  },

  agency_title: { uz: "Idoralar uchun boshqaruv paneli", ru: "Панель управления для госорганов" },
  agency_text: {
    uz: "Navbat ustuvorlik va muddat boʻyicha saralangan, tumanlar va idoralar boʻyicha tahlil, SI kunlik xulosasi.",
    ru: "Очередь, отсортированная по срочности и сроку, аналитика по районам и службам, ежедневная сводка от ИИ.",
  },
  agency_cta: { uz: "Demo panelni ochish", ru: "Открыть демо-панель" },

  // submit
  submit_title: { uz: "Yangi murojaat", ru: "Новое обращение" },
  submit_lead: {
    uz: "Nima boʻlganini yozing va joyni xaritada belgilang. Qaysi idoraga yuborishni oʻzimiz aniqlaymiz.",
    ru: "Опишите, что случилось, и отметьте место на карте. Куда отправить — определим сами.",
  },
  f_text: { uz: "Nima boʻldi?", ru: "Что случилось?" },
  f_text_ph: {
    uz: "Masalan: uyimiz oldidagi chiqindi konteynerlari bir haftadan beri olib ketilmagan, hid butun hovliga tarqalgan",
    ru: "Например: у нашего дома уже неделю не вывозят мусор, запах на весь двор",
  },
  f_text_hint: { uz: "Qachondan beri, kimga taʼsir qilyapti — shuni yozsangiz, tezroq ishlanadi.", ru: "Укажите, с какого времени и кого это затрагивает — так решат быстрее." },
  f_place: { uz: "Qayerda?", ru: "Где?" },
  f_region: { uz: "Hudud", ru: "Регион" },
  f_region_fergana: { uz: "Fargʻona viloyati", ru: "Ферганская обл." },
  f_place_hint: { uz: "Xaritani bosing yoki joylashuvimni aniqlang.", ru: "Нажмите на карту или определите моё местоположение." },
  f_locate: { uz: "Joylashuvimni aniqlash", ru: "Определить местоположение" },
  f_address: { uz: "Manzil yoki moʻljal", ru: "Адрес или ориентир" },
  f_address_ph: { uz: "Masalan: Fargʻona, Al-Fargʻoniy koʻchasi, 14-uy", ru: "Например: Фергана, ул. Аль-Фергани, дом 14" },
  f_photo: { uz: "Rasm", ru: "Фото" },
  f_photo_add: { uz: "Rasm qoʻshish", ru: "Добавить фото" },
  f_photo_remove: { uz: "Olib tashlash", ru: "Убрать" },
  f_contact: { uz: "Telefon yoki Telegram", ru: "Телефон или Telegram" },
  f_contact_hint: { uz: "Ixtiyoriy. Faqat idora aniqlik kiritishi uchun koʻrinadi.", ru: "Необязательно. Видно только службе, если нужно уточнить." },
  f_optional: { uz: "ixtiyoriy", ru: "необязательно" },
  f_send: { uz: "Murojaatni yuborish", ru: "Отправить обращение" },
  f_sending: { uz: "SI murojaatni tahlil qilmoqda…", ru: "ИИ разбирает обращение…" },
  ai_title: { uz: "SI murojaatni tahlil qilmoqda", ru: "ИИ разбирает обращение" },
  ai_s1: { uz: "Matn oʻqilmoqda", ru: "Читаю текст" },
  ai_s2: { uz: "Toifa va masʼul idora aniqlanmoqda", ru: "Определяю категорию и службу" },
  ai_s3: { uz: "Yaqin atrofdagi oʻxshash shikoyatlar tekshirilmoqda", ru: "Ищу похожие жалобы рядом" },
  ai_s4: { uz: "Ustuvorlik va muddat belgilanmoqda", ru: "Ставлю приоритет и срок" },
  f_err_text: { uz: "Muammoni kamida 15 ta belgida tasvirlab bering.", ru: "Опишите проблему хотя бы в 15 символах." },
  f_err_place: { uz: "Joyni xaritada belgilang (Oʻzbekiston hududida).", ru: "Отметьте место на карте (в пределах Узбекистана)." },
  f_err_server: { uz: "Murojaat yuborilmadi. Internetni tekshiring, sahifani yangilang va qayta yuboring — yozganlaringiz saqlanib qoladi.", ru: "Обращение не отправлено. Проверьте интернет, обновите страницу и отправьте снова — текст сохранится." },
  f_err_geo: { uz: "Joylashuvni aniqlab boʻlmadi. Xaritada qoʻlda belgilang.", ru: "Не удалось определить местоположение. Отметьте место на карте вручную." },

  // track
  track_title: { uz: "Murojaat holati", ru: "Статус обращения" },
  track_lead: { uz: "Murojaat yuborilganda berilgan kodni kiriting.", ru: "Введите код, который вы получили при отправке." },
  track_code: { uz: "Murojaat kodi", ru: "Код обращения" },
  track_find: { uz: "Holatini koʻrish", ru: "Показать статус" },
  track_notfound: { uz: "Bunday kod topilmadi. Kodni tekshiring: u MJ- bilan boshlanadi.", ru: "Такой код не найден. Проверьте код: он начинается с MJ-." },
  track_try: { uz: "Demo uchun sinab koʻring:", ru: "Для демо попробуйте:" },
  sent_title: { uz: "Murojaat qabul qilindi", ru: "Обращение принято" },
  sent_code: { uz: "Kodni saqlab qoʻying, u orqali holatni kuzatasiz", ru: "Сохраните код, по нему вы будете следить за статусом" },
  copy_code: { uz: "Kodni nusxalash", ru: "Скопировать код" },
  copy_link: { uz: "Havolani nusxalash", ru: "Скопировать ссылку" },
  copied: { uz: "Nusxalandi", ru: "Скопировано" },
  sent_where: {
    uz: "Holatni bilish uchun saytning «Holatini bilish» boʻlimiga shu kodni kiriting. Yoki havolani saqlab qoʻying — u holat sahifasini darhol ochadi.",
    ru: "Чтобы узнать статус, введите этот код в разделе «Узнать статус» на сайте. Или сохраните ссылку — она сразу открывает страницу статуса.",
  },
  sent_merged: {
    uz: "Bu joyda xuddi shu muammo haqida avval ham yozishgan. Murojaatingiz unga qoʻshildi — endi uni {n} kishi tasdiqlaydi.",
    ru: "Об этой же проблеме здесь уже писали. Ваше обращение присоединено к ней — теперь её подтверждают {n} человек.",
  },
  sent_new: { uz: "Bu yangi muammo. U masʼul idoraga yuborildi.", ru: "Это новая проблема. Она передана ответственной службе." },
  ai_read: { uz: "SI qanday tushundi", ru: "Как это понял ИИ" },
  ai_category: { uz: "Toifa", ru: "Категория" },
  ai_agency: { uz: "Masʼul idora", ru: "Ответственная служба" },
  ai_priority: { uz: "Ustuvorlik", ru: "Приоритет" },
  ai_deadline: { uz: "Hal qilish muddati", ru: "Срок решения" },
  ai_rules: { uz: "Kalit soʻzlar boʻyicha aniqlandi", ru: "Определено по ключевым словам" },
  ai_claude: { uz: "Claude tomonidan tahlil qilindi", ru: "Разобрано Claude" },
  people_confirm: { uz: "kishi tasdiqlagan", ru: "чел. подтвердили" },
  history: { uz: "Tarix", ru: "История" },
  your_report: { uz: "Sizning murojaatingiz", ru: "Ваше обращение" },
  overdue_by: { uz: "Muddat oʻtib ketdi", ru: "Срок сорван" },
  due_in: { uz: "Muddatgacha", ru: "До срока" },
  escalated_note: {
    uz: "Idora muddatni buzdi, shuning uchun muammo avtomatik ravishda viloyat hokimligi nazoratiga oʻtkazildi.",
    ru: "Служба сорвала срок, поэтому проблема автоматически передана на контроль хокимията области.",
  },
  result_title: { uz: "Natija: oldin va keyin", ru: "Результат: до и после" },
  before: { uz: "Oldin", ru: "До" },
  after: { uz: "Keyin", ru: "После" },
  me_too: { uz: "Menda ham shu muammo", ru: "У меня тоже" },
  me_too_done: { uz: "Qoʻllab-quvvatladingiz", ru: "Вы поддержали" },
  feed_title: { uz: "Hozir viloyatda", ru: "Сейчас в области" },
  feed_new: { uz: "Yangi murojaat", ru: "Новое обращение" },
  feed_resolved: { uz: "Hal qilindi", ru: "Решено" },
  feed_escalated: { uz: "Hokimlikka yuborildi", ru: "Передано в хокимият" },
  feed_support: { uz: "Fuqaro qoʻllab-quvvatladi", ru: "Житель поддержал" },
  ago_min: { uz: "daqiqa oldin", ru: "мин назад" },
  ago_h: { uz: "soat oldin", ru: "ч назад" },
  ago_d: { uz: "kun oldin", ru: "дн назад" },
  just_now: { uz: "hozirgina", ru: "только что" },
  rate_title: { uz: "Muammo haqiqatan hal qilindimi?", ru: "Проблема действительно решена?" },
  rate_lead: { uz: "Bahoingiz idora reytingiga taʼsir qiladi. 1–2 baho muammoni qayta ochadi.", ru: "Ваша оценка влияет на рейтинг службы. Оценка 1–2 откроет проблему заново." },
  rate_comment: { uz: "Izoh", ru: "Комментарий" },
  rate_send: { uz: "Bahoni yuborish", ru: "Отправить оценку" },
  rate_done: { uz: "Baho yuborildi. Rahmat!", ru: "Оценка отправлена. Спасибо!" },
  rated: { uz: "Sizning bahoingiz", ru: "Ваша оценка" },
  new_report: { uz: "Yana murojaat yuborish", ru: "Подать ещё одно обращение" },

  // map
  map_title: { uz: "Shahar xaritasi", ru: "Карта города" },
  map_lead: {
    uz: "Har bir nuqta — bitta muammo. Kimga qancha shikoyat kelgani va qanchasi hal qilingani hammaga ochiq.",
    ru: "Каждая точка — одна проблема. Сколько жалоб и сколько из них решено — видно всем.",
  },
  legend_open: { uz: "Ochiq", ru: "Открыта" },
  legend_overdue: { uz: "Muddati oʻtgan", ru: "Просрочена" },
  legend_resolved: { uz: "Hal qilingan", ru: "Решена" },
  filter_all: { uz: "Hammasi", ru: "Все" },
  col_district: { uz: "Shahar / tuman", ru: "Город / район" },
  col_resolved: { uz: "Hal qilingan", ru: "Решено" },
  col_open: { uz: "Ochiq", ru: "Открыто" },
  col_overdue: { uz: "Muddati oʻtgan", ru: "Просрочено" },
  col_time: { uz: "Oʻrtacha muddat", ru: "Среднее время" },
  col_rating: { uz: "Aholi bahosi", ru: "Оценка жителей" },
  hours: { uz: "soat", ru: "ч" },
  days: { uz: "kun", ru: "дн" },
  reports_n: { uz: "kishi", ru: "чел." },
} as const;

export type Key = keyof typeof dict;

export function t(lang: Lang) {
  return (k: Key, vars?: Record<string, string | number>) => {
    let s: string = dict[k][lang];
    if (vars) for (const [a, b] of Object.entries(vars)) s = s.replace(`{${a}}`, String(b));
    return s;
  };
}

export function fmtDate(d: Date | string, lang: Lang, withTime = true) {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn-UZ" : "ru-RU", {
    day: "numeric",
    month: "short",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Asia/Tashkent",
  }).format(date);
}

export function fmtAgo(d: Date, lang: Lang) {
  const tt = t(lang);
  const m = Math.max(0, (Date.now() - new Date(d).getTime()) / 60_000);
  if (m < 1) return tt("just_now");
  if (m < 60) return `${Math.round(m)} ${tt("ago_min")}`;
  if (m < 48 * 60) return `${Math.round(m / 60)} ${tt("ago_h")}`;
  return `${Math.round(m / 1440)} ${tt("ago_d")}`;
}

export function fmtDuration(hours: number, lang: Lang) {
  const tt = t(lang);
  const h = Math.abs(hours);
  if (h < 48) return `${Math.max(1, Math.round(h))} ${tt("hours")}`;
  return `${Math.round(h / 24)} ${tt("days")}`;
}
