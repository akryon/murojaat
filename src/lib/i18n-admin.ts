import type { Lang } from "./domain";
import { toNewUzbekLatin } from "./uz-script";

const dict = {
  panel: { uz: "Idora paneli", ru: "Панель службы" },
  queue: { uz: "Navbat", ru: "Очередь" },
  analytics: { uz: "Tahlil", ru: "Аналитика" },
  map: { uz: "Xarita", ru: "Карта" },
  map_lead: {
    uz: "Barcha muammolar xaritada. Nuqtani bosing — muammo kartochkasi ochiladi.",
    ru: "Все проблемы на карте. Нажмите на точку, чтобы открыть карточку проблемы.",
  },
  open_issue: { uz: "Kartochkani ochish", ru: "Открыть карточку" },
  to_site: { uz: "Fuqarolar sayti", ru: "Сайт для граждан" },
  logout: { uz: "Chiqish", ru: "Выйти" },

  role_dispatcher: { uz: "Dispetcher", ru: "Диспетчер" },
  role_leader: { uz: "Rahbar", ru: "Руководитель" },
  role_admin: { uz: "Administrator", ru: "Администратор" },
  role_dispatcher_d: {
    uz: "Navbatni boshqaradi, holat va toifani oʻzgartiradi, foto-hisobot yuklaydi.",
    ru: "Ведёт очередь, меняет статусы, переназначает категории и прикладывает фотоотчёт.",
  },
  role_leader_d: {
    uz: "Tahlil, SLA intizomi va hududlar reytingini kuzatadi (faqat koʻrish).",
    ru: "Контролирует аналитику, SLA служб и рейтинг районов (только просмотр).",
  },
  role_admin_d: {
    uz: "Toʻliq huquqlar: murojaatlar, tahlil va demo maʼlumotlarni tiklash.",
    ru: "Полный доступ: обработка обращений, аналитика и сброс демо-данных.",
  },

  storage_pg: { uz: "Postgres + JSON", ru: "Postgres + JSON" },
  storage_json: { uz: "JSON Fallback", ru: "JSON Fallback" },
  storage_pg_title: {
    uz: "Postgres bazasi faol, mahalliy JSON nusxasi bilan",
    ru: "Активна БД Postgres с синхронной JSON-копией",
  },
  storage_json_title: {
    uz: "Mahalliy JSON zaxira rejimi (Postgres ulanmagan)",
    ru: "Локальный режим JSON Fallback (Postgres не подключён)",
  },

  login_title: { uz: "Idoralar uchun kirish", ru: "Вход для госорганов" },
  login_lead: {
    uz: "Murojaat operatsion paneli — navbat, SLA nazorati va tahlil.",
    ru: "Операционная панель Murojaat — очередь, контроль SLA и аналитика.",
  },
  username: { uz: "Login", ru: "Логин" },
  username_ph: { uz: "Masalan: dispatcher", ru: "Например: dispatcher" },
  password: { uz: "Parol", ru: "Пароль" },
  password_ph: { uz: "Parolni kiriting", ru: "Введите пароль" },
  login: { uz: "Kirish", ru: "Войти" },
  login_submitting: { uz: "Kirilmoqda...", ru: "Вход..." },
  login_err: { uz: "Login yoki parol notoʻgʻri.", ru: "Неверный логин или пароль." },
  back_site: { uz: "Fuqarolar saytiga qaytish", ru: "Вернуться на сайт для граждан" },

  demo_title: { uz: "Hakamlar uchun demo-kirish", ru: "Демо-доступ для жюри" },
  demo_lead: {
    uz: "Har bir rolning haqiqiy huquqlarini tekshirish uchun maʼlumotlarni toʻldiring yoki darhol kiring.",
    ru: "Заполните форму или войдите сразу, чтобы проверить реальное разделение ролей.",
  },
  demo_autofill: { uz: "Toʻldirish", ru: "Заполнить" },
  demo_enter: { uz: "Kirish", ru: "Войти" },

  k_open: { uz: "Ochiq muammolar", ru: "Открытые проблемы" },
  k_overdue: { uz: "Muddati oʻtgan", ru: "Просрочено" },
  k_urgent: { uz: "Shoshilinch", ru: "Срочные" },
  k_time: { uz: "Oʻrtacha hal qilish vaqti", ru: "Среднее время решения" },
  k_rating: { uz: "Aholi bahosi", ru: "Оценка жителей" },
  k_merged: { uz: "Takrorlar birlashtirildi", ru: "Дублей объединено" },
  k_merged_sub: {
    uz: "murojaatlarning {p}% — qayta ishlash shart emas",
    ru: "{p}% обращений — не нужно разбирать повторно",
  },

  digest: { uz: "Kunlik operatsion xulosa", ru: "Операционная сводка на день" },
  digest_source: { uz: "Manba", ru: "Источник" },

  f_open: { uz: "Ochiq", ru: "Открытые" },
  f_overdue: { uz: "Muddati oʻtgan", ru: "Просроченные" },
  f_needs_review: { uz: "Tekshiruv kerak", ru: "Требует проверки" },
  f_new: { uz: "Yangi", ru: "Новые" },
  f_resolved: { uz: "Hal qilingan", ru: "Решённые" },
  f_all: { uz: "Hammasi", ru: "Все" },
  f_any_cat: { uz: "Barcha toifalar", ru: "Все категории" },
  f_any_district: { uz: "Barcha hudud va tumanlar", ru: "Все районы и регионы" },
  sort_priority: { uz: "Ustuvorlik boʻyicha", ru: "По срочности" },
  sort_new: { uz: "Avval yangilari", ru: "Сначала новые" },
  sort_reports: { uz: "Shikoyatlar soni", ru: "По числу жалоб" },
  search_ph: {
    uz: "Kod, sarlavha, manzil boʻyicha qidirish...",
    ru: "Поиск по коду, заголовку, адресу...",
  },
  search_btn: { uz: "Qidirish", ru: "Найти" },
  search_clear: { uz: "Tozalash", ru: "Сбросить" },

  needs_review_badge: { uz: "Tekshiruvda", ru: "На проверке" },
  needs_review_callout_title: {
    uz: "Dispetcher tekshiruvi talab qilinadi",
    ru: "Требуется проверка диспетчера",
  },
  needs_review_callout_desc: {
    uz: "SI ishonchliligi past yoki qoidalar boʻyicha tasniflandi. Toifa, ustuvorlik va hududni tekshiring va kerak boʻlsa qayta belgilang.",
    ru: "Низкая уверенность ИИ или классификация по правилам. Проверьте категорию, приоритет и район и при необходимости переназначьте.",
  },

  c_problem: { uz: "Muammo", ru: "Проблема" },
  c_district: { uz: "Hudud / tuman", ru: "Район / регион" },
  c_reports: { uz: "Shikoyat", ru: "Жалоб" },
  c_status: { uz: "Holat", ru: "Статус" },
  c_due: { uz: "Muddat", ru: "Срок" },
  left: { uz: "qoldi", ru: "осталось" },
  late: { uz: "kechikish", ru: "просрочка" },
  closed: { uz: "yopilgan", ru: "закрыто" },
  empty: {
    uz: "Bu filtr boʻyicha muammo yoʻq. Filtrni oʻzgartiring.",
    ru: "По этому фильтру проблем нет. Измените фильтр.",
  },
  shown: { uz: "ta koʻrsatilmoqda", ru: "показано" },

  ch_web: { uz: "Veb", ru: "Веб" },
  ch_telegram: { uz: "Telegram", ru: "Telegram" },
  ch_voice: { uz: "Ovoz", ru: "Голос" },

  back: { uz: "Navbatga qaytish", ru: "Назад к очереди" },
  reports_title: { uz: "Fuqarolar murojaatlari", ru: "Обращения граждан" },
  contact_hidden: { uz: "Kontakt koʻrsatilmagan", ru: "Контакт не указан" },
  action_title: { uz: "Holatni oʻzgartirish", ru: "Изменить статус" },
  action_note: { uz: "Fuqaroga izoh", ru: "Комментарий для заявителя" },
  action_note_ph: {
    uz: "Masalan: brigada ertaga 10:00 da keladi",
    ru: "Например: бригада приедет завтра к 10:00",
  },
  to_assigned: { uz: "Masʼulga yuborish", ru: "Передать исполнителю" },
  to_in_progress: { uz: "Ishga olish", ru: "Взять в работу" },
  to_resolved: { uz: "Hal qilindi deb belgilash", ru: "Отметить решённой" },
  to_rejected: { uz: "Rad etish", ru: "Отклонить" },
  reopen: { uz: "Qayta ochish", ru: "Открыть снова" },
  proof: { uz: "Bajarilgan ish surati", ru: "Фото выполненной работы" },
  proof_hint: {
    uz: "Hal qilindi deb belgilash uchun majburiy. Fuqaro «oldin / keyin» ni koʻradi.",
    ru: "Обязательно, чтобы отметить «Решено». Житель увидит «до / после».",
  },
  proof_add: { uz: "Natija suratini qoʻshish", ru: "Добавить фото результата" },
  need_photo: {
    uz: "Muammoni yopish uchun bajarilgan ish suratini qoʻshing.",
    ru: "Чтобы закрыть проблему, добавьте фото выполненной работы.",
  },
  remove: { uz: "Olib tashlash", ru: "Убрать" },
  failed: {
    uz: "Saqlanmadi. Internetni tekshirib, sahifani yangilang va qayta urinib koʻring.",
    ru: "Не сохранилось. Проверьте интернет, обновите страницу и попробуйте снова.",
  },

  reassign_title: { uz: "Qayta belgilash", ru: "Переназначение" },
  reassign_category: { uz: "Toifa", ru: "Категория" },
  reassign_priority: { uz: "Ustuvorlik", ru: "Приоритет" },
  reassign_district: { uz: "Hudud / tuman", ru: "Район / регион" },
  reassign_note: { uz: "Izoh (ixtiyoriy)", ru: "Примечание (необязательно)" },
  reassign_note_ph: {
    uz: "Masalan: elektr tarmoqlariga oʻtkazildi",
    ru: "Например: передано в электросети",
  },
  reassign_save: { uz: "Saqlash", ru: "Сохранить" },
  reassign_saving: { uz: "Saqlanmoqda...", ru: "Сохранение..." },
  reassign_ok: { uz: "Oʻzgarishlar saqlandi", ru: "Изменения сохранены" },
  reassign_err: {
    uz: "Saqlab boʻlmadi. Qayta urinib koʻring.",
    ru: "Не удалось сохранить. Попробуйте снова.",
  },

  reset_demo: { uz: "Demo maʼlumotlarni tiklash", ru: "Сбросить демо-данные" },
  reset_demo_confirm: {
    uz: "Demo maʼlumotlar qaytadan yaratilsinmi?",
    ru: "Сбросить и заново сгенерировать демо-данные?",
  },
  reset_demo_yes: { uz: "Ha, tiklash", ru: "Да, сбросить" },
  reset_demo_cancel: { uz: "Bekor qilish", ru: "Отмена" },
  reset_demo_busy: { uz: "Tiklanmoqda...", ru: "Сброс..." },
  reset_demo_done: { uz: "Demo maʼlumotlar yangilandi", ru: "Демо-данные обновлены" },
  reset_demo_err: { uz: "Tiklashda xatolik yuz berdi", ru: "Ошибка при сбросе данных" },

  leader_readonly_title: {
    uz: "Rahbar rejimi: koʻrish va SLA nazorati",
    ru: "Режим руководителя: просмотр и контроль SLA",
  },
  leader_readonly_desc: {
    uz: "Holatni oʻzgartirish va qayta belgilash faqat dispetcher hamda administrator uchun ochiq.",
    ru: "Изменение статусов и переназначение обращений доступны только диспетчеру и администратору.",
  },

  escalated: { uz: "Hokimlikda", ru: "У хокимията" },
  escalated_long: {
    uz: "Muddat oʻtgani uchun viloyat hokimligiga yuborilgan",
    ru: "Передано в хокимият области из-за сорванного срока",
  },
  supporters: { uz: "qoʻllab-quvvatladi", ru: "поддержали" },
  before: { uz: "Oldin", ru: "До" },
  after: { uz: "Keyin", ru: "После" },
  ai_box: { uz: "SI tahlili", ru: "Разбор ИИ" },
  ai_model: { uz: "Model", ru: "Модель" },
  channel: { uz: "Kanal", ru: "Канал" },
  confidence: { uz: "ishonch", ru: "уверенность" },
  sla: { uz: "Muddat (SLA)", ru: "Срок (SLA)" },
  created: { uz: "Yaratilgan", ru: "Создано" },

  a_volume: {
    uz: "Murojaatlar va hal qilinganlar, 30 kun",
    ru: "Обращения и решённые проблемы, 30 дней",
  },
  a_reports: { uz: "Murojaatlar", ru: "Обращения" },
  a_resolved: { uz: "Hal qilingan", ru: "Решено" },
  a_categories: { uz: "Toifalar: hafta dinamikasi", ru: "Категории: динамика за неделю" },
  a_week: { uz: "bu hafta", ru: "за неделю" },
  a_vs: { uz: "oʻtgan haftaga nisbatan", ru: "к прошлой неделе" },
  a_districts: { uz: "Shahar va tumanlar", ru: "Города и районы" },
  a_agencies: { uz: "Idoralar intizomi", ru: "Дисциплина служб" },
  a_agency_col: { uz: "Idora", ru: "Служба" },
  a_ontime: { uz: "Oʻz vaqtida", ru: "В срок" },

  outbox_title: {
    uz: "Eskalatsiyalar jurnali (Telegram / Outbox)",
    ru: "Журнал эскалаций (Telegram / Outbox)",
  },
  outbox_empty: {
    uz: "Hozircha eskalatsiya yozuvlari yoʻq.",
    ru: "Записей об эскалациях пока нет.",
  },
  outbox_issue: { uz: "Muammo", ru: "Проблема" },
  outbox_channel: { uz: "Kanal", ru: "Канал" },
  outbox_status: { uz: "Holat", ru: "Статус" },
  outbox_message: { uz: "Xabar", ru: "Сообщение" },
  outbox_time: { uz: "Vaqt", ru: "Время" },
  outbox_sent: { uz: "Yuborildi", ru: "Отправлено" },
  outbox_logged: { uz: "Mahalliy jurnal", ru: "Локальный журнал" },
  outbox_failed: { uz: "Xatolik", ru: "Ошибка" },
} as const;

export type AKey = keyof typeof dict;

export function ta(lang: Lang) {
  return (k: AKey, vars?: Record<string, string | number>) => {
    let s: string =
      lang === "ru"
        ? dict[k].ru
        : lang === "uz_new"
          ? toNewUzbekLatin(dict[k].uz)
          : dict[k].uz;
    if (vars) for (const [a, b] of Object.entries(vars)) s = s.replace(`{${a}}`, String(b));
    return s;
  };
}
