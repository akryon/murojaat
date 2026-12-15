import { pickLang, type Lang } from "./domain";
import { toNewUzbekLatin } from "./uz-script";

const dict = {
  nav_submit: { uz: "Murojaat yuborish", ru: "Подать обращение" },
  nav_track: { uz: "Holatini bilish", ru: "Узнать статус" },
  nav_map: { uz: "Xarita", ru: "Карта" },
  nav_admin: { uz: "Idoralar uchun", ru: "Для служб" },
  region_badge: { uz: "Oʻzbekiston", ru: "Узбекистан" },
  demo_note: {
    uz: "Bu MVP. Xarita va statistikada faqat aholining haqiqiy murojaatlari koʻrsatiladi.",
    ru: "Это MVP. На карте и в статистике показаны только реальные обращения жителей.",
  },

  theme_dark: { uz: "Tungi rejim", ru: "Тёмная тема" },
  theme_light: { uz: "Kunduzgi rejim", ru: "Светлая тема" },

  hero_title: {
    uz: "Muammo haqida yozing — kim hal qilayotgani va muddati ochiq koʻrinadi.",
    ru: "Напишите о проблеме — видно, кто её решает и в какой срок.",
  },
  hero_lead: {
    uz: "Elektr, suv, gaz, chiqindi yoki yoʻl. Oʻz soʻzlaringiz bilan yozing — tizim masʼul idorani aniqlaydi, bir xil shikoyatlarni birlashtiradi va muddatni nazorat qiladi.",
    ru: "Свет, вода, газ, мусор или дорога. Опишите своими словами — система определит ответственную службу, объединит повторные жалобы и проконтролирует срок.",
  },
  hero_cta: { uz: "1 daqiqada yuborish", ru: "Подать за 1 минуту" },
  hero_cta2: { uz: "Toʻliq xarita", ru: "Открыть карту" },
  hero_track_label: { uz: "Kodingiz bormi? Holatini tekshiring", ru: "Есть код? Проверьте статус" },
  hero_track_ph: { uz: "MJ-XXXXXX", ru: "MJ-XXXXXX" },
  hero_track_btn: { uz: "Topish", ru: "Найти" },
  hero_map_caption: { uz: "Oʻzbekiston: jonli muammolar xaritasi", ru: "Узбекистан: карта обращений" },

  stat_reports: { uz: "Jami murojaatlar", ru: "Всего обращений" },
  stat_in_work: { uz: "Ishlanmoqda", ru: "В работе" },
  stat_issues: { uz: "Alohida muammo", ru: "Отдельных проблем" },
  stat_resolved: { uz: "Hal qilingan", ru: "Решено" },
  stat_overdue: { uz: "Muddati oʻtgan", ru: "Просрочено" },

  how_title: { uz: "Murojaat qanday yoʻl bosadi", ru: "Путь обращения" },
  how_1_t: { uz: "Oʻz soʻzlaringiz bilan yozasiz", ru: "Вы пишете своими словами" },
  how_1_d: {
    uz: "Oʻzbekcha yoki ruscha, erkin matnda. Xaritada joyni belgilaysiz, xohlasangiz rasm qoʻshasiz.",
    ru: "По-узбекски или по-русски, в свободной форме. Отмечаете место на карте и при желании добавляете фото.",
  },
  how_2_t: { uz: "SI masʼul idorani aniqlaydi", ru: "ИИ определяет службу" },
  how_2_d: {
    uz: "Toifa, masʼul idora va ustuvorlik avtomatik aniqlanadi. Shu joydagi bir xil shikoyatlar bitta muammoga birlashadi.",
    ru: "Категория, служба и срочность определяются автоматически. Повторные жалобы с одного места сливаются в одну задачу.",
  },
  how_3_t: { uz: "Idora muddat ichida ishlaydi", ru: "Служба работает в срок" },
  how_3_d: {
    uz: "Har bir muammoning aniq muddati bor. Muddat oʻtsa, hokimlik nazoratiga oʻtadi.",
    ru: "У каждой задачи есть строгий SLA-срок. При просрочке сигнал уходит на контроль хокимията.",
  },
  how_4_t: { uz: "Siz natijani tasdiqlaysiz", ru: "Вы подтверждаете результат" },
  how_4_d: {
    uz: "Idora «keyin» rasmini yuklaydi, siz esa baho berasiz. 1–2 baho muammoni qayta ochadi.",
    ru: "Служба прикладывает фото «после», а вы ставите оценку. Оценка 1–2 открывает задачу повторно.",
  },

  why_title: { uz: "Nega bitta muammo — bitta topshiriq", ru: "Почему одна проблема — одна задача" },
  why_text: {
    uz: "Bir chuqur haqida 40 kishi yozsa, idoraga 40 ta alohida xat emas, 40 kishi tasdiqlagan bitta topshiriq keladi. Tasdiqlar qancha koʻp boʻlsa, ustuvorlik shuncha yuqori.",
    ru: "Если о яме написали 40 человек, служба получает не 40 разрозненных писем, а одну задачу с весом 40. Чем больше подтверждений, тем выше приоритет.",
  },
  why_merged: { uz: "takroriy shikoyat birlashtirildi", ru: "повторных жалоб объединено" },

  districts_title: { uz: "Shahar va tumanlar reytingi", ru: "Рейтинг городов и районов" },
  districts_lead: {
    uz: "Hal qilingan muammolar ulushi va muddati oʻtganlar soni boʻyicha.",
    ru: "По доле решённых проблем и числу просроченных.",
  },
  districts_more: { uz: "yana {n} ta tuman", ru: "ещё {n} районов" },

  agency_title: { uz: "Idoralar uchun boshqaruv paneli", ru: "Панель управления для служб" },
  agency_text: {
    uz: "Navbat ustuvorlik va muddat boʻyicha saralangan, tumanlar va idoralar tahlili, kunlik SI xulosasi.",
    ru: "Очередь по приоритету и срокам SLA, аналитика по районам и службам, ежедневная сводка ИИ.",
  },
  agency_cta: { uz: "Boshqaruv panelini ochish", ru: "Открыть панель служб" },

  // submit
  submit_title: { uz: "Yangi murojaat", ru: "Новое обращение" },
  submit_lead: {
    uz: "Nima boʻlganini yozing va joyni xaritada belgilang. Qaysi idoraga yuborishni tizim oʻzi aniqlaydi.",
    ru: "Опишите, что случилось, и отметьте точку на карте. Ответственную службу определим автоматически.",
  },
  f_text: { uz: "Nima boʻldi?", ru: "Что случилось?" },
  f_text_ph: {
    uz: "Masalan: uyimiz oldidagi chiqindi konteynerlari bir haftadan beri olib ketilmagan, hid butun hovliga tarqalgan",
    ru: "Например: у нашего дома уже неделю не вывозят мусор, запах на весь двор",
  },
  f_text_hint: {
    uz: "Qachondan beri va kimga taʼsir qilyapti — shuni yozsangiz, tezroq ishlanadi.",
    ru: "Укажите, как давно и кого затрагивает — так задачу обработают быстрее.",
  },
  f_place: { uz: "Qayerda?", ru: "Где?" },
  f_place_hint: { uz: "Xaritani bosing yoki joylashuvimni aniqlang.", ru: "Нажмите на карту или определите местоположение." },
  f_region: { uz: "Hudud:", ru: "Регион:" },
  f_detected_place: { uz: "Aniqlangan joy", ru: "Место" },
  f_locate: { uz: "Joylashuvim", ru: "Моё местоположение" },
  f_address: { uz: "Manzil yoki moʻljal", ru: "Адрес или ориентир" },
  f_address_ph: { uz: "Masalan: koʻcha nomi, uy raqami yoki moʻljal", ru: "Например: улица, номер дома или ориентир" },
  f_photo: { uz: "Rasm", ru: "Фото" },
  f_photo_add: { uz: "Rasm qoʻshish", ru: "Добавить фото" },
  f_photo_remove: { uz: "Olib tashlash", ru: "Убрать" },
  f_contact: { uz: "Telefon raqami", ru: "Номер телефона" },
  f_contact_hint: {
    uz: "Majburiy. Raqamni faqat idora koʻradi — aniqlik kiritish uchun qoʻngʻiroq qiladi.",
    ru: "Обязательно. Номер видит только служба, чтобы перезвонить и уточнить детали.",
  },
  f_err_contact: {
    uz: "Telefon raqamini toʻliq kiriting, masalan: +998 90 123 45 67.",
    ru: "Укажите номер телефона полностью, например: +998 90 123 45 67.",
  },
  f_optional: { uz: "ixtiyoriy", ru: "необязательно" },
  f_send: { uz: "Murojaatni yuborish", ru: "Отправить обращение" },
  f_sending: { uz: "Yuborilmoqda va tahlil qilinmoqda…", ru: "Отправляем и определяем службу…" },
  f_err_text: { uz: "Muammoni kamida 15 ta belgida tasvirlab bering.", ru: "Опишите проблему хотя бы в 15 символах." },
  f_err_place: {
    uz: "Joyni xaritada belgilang (Oʻzbekiston hududida).",
    ru: "Отметьте место на карте (в пределах Узбекистана).",
  },
  f_err_rate: {
    uz: "Juda koʻp soʻrov yuborildi. Bir daqiqadan soʻng qayta urinib koʻring.",
    ru: "Слишком много запросов. Повторите попытку через минуту.",
  },
  f_err_server: {
    uz: "Murojaat yuborilmadi. Internetni tekshiring va qayta yuboring — yozganlaringiz saqlanib qoladi.",
    ru: "Обращение не отправлено. Проверьте соединение и попробуйте снова — текст сохранён.",
  },
  f_err_geo: {
    uz: "Joylashuvni aniqlab boʻlmadi. Xaritada qoʻlda belgilang.",
    ru: "Не удалось определить местоположение. Отметьте точку на карте вручную.",
  },

  // track
  track_title: { uz: "Murojaat holati", ru: "Статус обращения" },
  track_lead: { uz: "Murojaat yuborilganda berilgan kodni kiriting.", ru: "Введите код, который вы получили при отправке." },
  track_code: { uz: "Murojaat kodi", ru: "Код обращения" },
  track_find: { uz: "Holatini koʻrish", ru: "Показать статус" },
  track_notfound: {
    uz: "Bunday kod topilmadi. Kodni tekshiring: u MJ- bilan boshlanadi.",
    ru: "Такой код не найден. Проверьте код: он начинается с MJ-.",
  },
  track_try: { uz: "Namuna uchun kodlar:", ru: "Примеры для проверки:" },
  sent_title: { uz: "Murojaat qabul qilindi", ru: "Обращение принято" },
  sent_code: { uz: "Kodni saqlab qoʻying — u orqali holatni istalgan vaqtda kuzatasiz", ru: "Сохраните код — по нему вы сможете следить за статусом" },
  qr_label: { uz: "Tezkor kirish uchun QR-kod", ru: "QR-код страницы статуса" },
  copy_code: { uz: "Kodni nusxalash", ru: "Скопировать код" },
  copy_link: { uz: "Havolani nusxalash", ru: "Скопировать ссылку" },
  copied: { uz: "Nusxalandi", ru: "Скопировано" },
  sent_where: {
    uz: "Holatni bilish uchun «Holatini bilish» boʻlimiga shu kodni kiriting yoki QR-kodni skanerlang.",
    ru: "Чтобы узнать статус, введите код в разделе «Узнать статус» или отсканируйте QR-код.",
  },
  sent_merged: {
    uz: "Bu joyda xuddi shu muammo haqida avval ham yozishgan. Murojaatingiz unga qoʻshildi — endi uni {n} kishi tasdiqlaydi.",
    ru: "Об этой же проблеме здесь уже писали. Ваше обращение присоединено к ней — теперь её подтверждают {n} человек.",
  },
  sent_new: { uz: "Bu yangi muammo. U masʼul idoraga yuborildi.", ru: "Это новая проблема. Она передана ответственной службе." },
  ai_read: { uz: "Avtomatik tasnif natijasi", ru: "Результат разбора" },
  ai_category: { uz: "Toifa", ru: "Категория" },
  ai_agency: { uz: "Masʼul idora", ru: "Ответственная служба" },
  ai_priority: { uz: "Ustuvorlik", ru: "Приоритет" },
  ai_deadline: { uz: "Hal qilish muddati", ru: "Срок решения" },
  ai_source_label: { uz: "Model", ru: "Модель" },
  ai_rules: { uz: "rules/local", ru: "rules/local" },
  ai_claude: { uz: "anthropic/claude", ru: "anthropic/claude" },
  needs_review_note: {
    uz: "Murojaat dispetcher tekshiruviga belgilandi — toifa va ustuvorlik qoʻshimcha tasdiqlanadi.",
    ru: "Обращение отмечено для проверки диспетчером — категория и приоритет будут дополнительно подтверждены.",
  },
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
  feed_title: { uz: "Hozir mamlakatda", ru: "Сейчас по стране" },
  feed_new: { uz: "Yangi murojaat", ru: "Новое обращение" },
  feed_resolved: { uz: "Hal qilindi", ru: "Решено" },
  feed_escalated: { uz: "Hokimlikka yuborildi", ru: "Передано в хокимият" },
  feed_support: { uz: "Fuqaro qoʻllab-quvvatladi", ru: "Житель поддержал" },
  ago_min: { uz: "daq oldin", ru: "мин назад" },
  ago_h: { uz: "soat oldin", ru: "ч назад" },
  ago_d: { uz: "kun oldin", ru: "дн назад" },
  just_now: { uz: "hozirgina", ru: "только что" },
  rate_title: { uz: "Muammo haqiqatan hal qilindimi?", ru: "Проблема действительно решена?" },
  rate_lead: {
    uz: "Bahoingiz idora reytingiga taʼsir qiladi. 1–2 baho muammoni qayta ochadi.",
    ru: "Ваша оценка влияет на рейтинг службы. Оценка 1–2 откроет проблему заново.",
  },
  rate_comment: { uz: "Izoh (ixtiyoriy)", ru: "Комментарий (необязательно)" },
  rate_send: { uz: "Bahoni yuborish", ru: "Отправить оценку" },
  rate_done: { uz: "Baho yuborildi. Rahmat!", ru: "Оценка отправлена. Спасибо!" },
  rate_err_already: { uz: "Siz bu murojaatni allaqachon baholagansiz.", ru: "Вы уже оценили это обращение." },
  rate_err_open: {
    uz: "Muammo hali hal qilinmagan — bahoni faqat yopilgandan soʻng berish mumkin.",
    ru: "Проблема ещё не решена — оценку можно поставить только после закрытия.",
  },
  rated: { uz: "Sizning bahoingiz", ru: "Ваша оценка" },
  new_report: { uz: "Yana murojaat yuborish", ru: "Подать ещё одно обращение" },

  // map
  map_title: { uz: "Muammolar xaritasi", ru: "Карта проблем" },
  map_lead: {
    uz: "Har bir nuqta — bitta muammo. Qancha shikoyat kelgani va qanchasi hal qilingani hammaga ochiq.",
    ru: "Каждая точка — одна проблема. Сколько жалоб и сколько из них решено — открыто для всех.",
  },
  legend_open: { uz: "Ochiq", ru: "Открытые" },
  legend_overdue: { uz: "Muddati oʻtgan", ru: "Просрочено" },
  legend_resolved: { uz: "Hal qilingan", ru: "Решено" },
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
  f_oneid: {
    uz: "OneID orqali tasdiqlash (341-qaror boʻyicha rasmiy maqom)",
    ru: "Подтвердить через OneID (официальный статус по ПКМ №341)",
  },
  oneid_badge: { uz: "OneID tasdiqlangan", ru: "Подтверждено OneID" },
  emergency_title: {
    uz: "Favqulodda holat boʻlsa, darhol avariya xizmatiga qoʻngʻiroq qiling:",
    ru: "При угрозе жизни или аварии немедленно позвоните в экстренную службу:",
  },
  verify_ok: { uz: "SI foto-tekshiruvi: tasdiqlandi", ru: "ИИ-проверка фото: подтверждено" },
  verify_warn: { uz: "SI foto-tekshiruvi: qoʻshimcha tekshiruvda", ru: "ИИ-проверка фото: на проверке" },
} as const;

export type Key = keyof typeof dict;

export function t(lang: Lang) {
  return (k: Key, vars?: Record<string, string | number>) => {
    let s: string = pickLang(dict[k], lang);
    if (vars) for (const [a, b] of Object.entries(vars)) s = s.replace(`{${a}}`, String(b));
    return s;
  };
}

export function fmtDate(d: Date | string, lang: Lang, withTime = true) {
  const date = typeof d === "string" ? new Date(d) : d;
  const out = new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "uz-Latn-UZ", {
    day: "numeric",
    month: "short",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Asia/Tashkent",
  }).format(date);
  return lang === "uz_new" ? toNewUzbekLatin(out) : out;
}

export function fmtAgo(d: Date | string, lang: Lang) {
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
