import type { Lang } from "./domain";

const dict = {
  panel: { uz: "Idora paneli", ru: "Панель службы" },
  queue: { uz: "Navbat", ru: "Очередь" },
  analytics: { uz: "Tahlil", ru: "Аналитика" },
  to_site: { uz: "Fuqarolar sayti", ru: "Сайт для граждан" },
  logout: { uz: "Chiqish", ru: "Выйти" },
  demo_account: { uz: "Demo hisob: Fargʻona viloyati hokimligi", ru: "Демо-аккаунт: Хокимият Ферганской области" },

  login_title: { uz: "Idoralar uchun kirish", ru: "Вход для госорганов" },
  login_lead: { uz: "Hakamlar uchun demo parol MVP pasportida koʻrsatilgan.", ru: "Демо-пароль для жюри указан в паспорте MVP." },
  password: { uz: "Parol", ru: "Пароль" },
  login: { uz: "Kirish", ru: "Войти" },
  login_err: { uz: "Parol notoʻgʻri.", ru: "Неверный пароль." },

  k_open: { uz: "Ochiq muammolar", ru: "Открытые проблемы" },
  k_overdue: { uz: "Muddati oʻtgan", ru: "Просрочено" },
  k_urgent: { uz: "Shoshilinch", ru: "Срочные" },
  k_time: { uz: "Oʻrtacha hal qilish vaqti", ru: "Среднее время решения" },
  k_rating: { uz: "Aholi bahosi", ru: "Оценка жителей" },
  k_merged: { uz: "Takrorlar birlashtirildi", ru: "Дублей объединено" },
  k_merged_sub: { uz: "murojaatlarning {p}% — qayta ishlash shart emas", ru: "{p}% обращений — не нужно разбирать повторно" },

  digest: { uz: "SI kunlik xulosasi", ru: "Сводка ИИ на сегодня" },
  digest_rules: { uz: "Qoidalar asosida tuzilgan. Claude ulanganda matnni SI yozadi.", ru: "Собрано по правилам. С подключённым Claude текст пишет ИИ." },
  digest_claude: { uz: "Claude tomonidan yozildi", ru: "Написано Claude" },

  f_open: { uz: "Ochiq", ru: "Открытые" },
  f_overdue: { uz: "Muddati oʻtgan", ru: "Просроченные" },
  f_new: { uz: "Yangi", ru: "Новые" },
  f_resolved: { uz: "Hal qilingan", ru: "Решённые" },
  f_all: { uz: "Hammasi", ru: "Все" },
  f_any_cat: { uz: "Barcha toifalar", ru: "Все категории" },
  f_any_district: { uz: "Barcha shahar va tumanlar", ru: "Все города и районы" },
  sort_priority: { uz: "Ustuvorlik boʻyicha", ru: "По срочности" },
  sort_new: { uz: "Avval yangilari", ru: "Сначала новые" },
  sort_reports: { uz: "Shikoyatlar soni", ru: "По числу жалоб" },

  c_problem: { uz: "Muammo", ru: "Проблема" },
  c_district: { uz: "Shahar / tuman", ru: "Город / район" },
  c_reports: { uz: "Shikoyat", ru: "Жалоб" },
  c_status: { uz: "Holat", ru: "Статус" },
  c_due: { uz: "Muddat", ru: "Срок" },
  left: { uz: "qoldi", ru: "осталось" },
  late: { uz: "kechikish", ru: "просрочка" },
  closed: { uz: "yopilgan", ru: "закрыто" },
  empty: { uz: "Bu filtr boʻyicha muammo yoʻq. Filtrni oʻzgartiring.", ru: "По этому фильтру проблем нет. Измените фильтр." },
  shown: { uz: "ta koʻrsatilmoqda", ru: "показано" },

  back: { uz: "Navbatga qaytish", ru: "Назад к очереди" },
  reports_title: { uz: "Fuqarolar murojaatlari", ru: "Обращения граждан" },
  contact_hidden: { uz: "Kontakt koʻrsatilmagan", ru: "Контакт не указан" },
  action_title: { uz: "Holatni oʻzgartirish", ru: "Изменить статус" },
  action_note: { uz: "Fuqaroga izoh", ru: "Комментарий для заявителя" },
  action_note_ph: { uz: "Masalan: brigada ertaga 10:00 da keladi", ru: "Например: бригада приедет завтра к 10:00" },
  to_assigned: { uz: "Masʼulga yuborish", ru: "Передать исполнителю" },
  to_in_progress: { uz: "Ishga olish", ru: "Взять в работу" },
  to_resolved: { uz: "Hal qilindi deb belgilash", ru: "Отметить решённой" },
  to_rejected: { uz: "Rad etish", ru: "Отклонить" },
  reopen: { uz: "Qayta ochish", ru: "Открыть снова" },
  ai_box: { uz: "SI tahlili", ru: "Разбор ИИ" },
  confidence: { uz: "ishonch", ru: "уверенность" },
  sla: { uz: "Muddat (SLA)", ru: "Срок (SLA)" },
  created: { uz: "Yaratilgan", ru: "Создано" },

  a_volume: { uz: "Murojaatlar va hal qilinganlar, 30 kun", ru: "Обращения и решённые проблемы, 30 дней" },
  a_reports: { uz: "Murojaatlar", ru: "Обращения" },
  a_resolved: { uz: "Hal qilingan", ru: "Решено" },
  a_categories: { uz: "Toifalar: hafta dinamikasi", ru: "Категории: динамика за неделю" },
  a_week: { uz: "bu hafta", ru: "за неделю" },
  a_vs: { uz: "oʻtgan haftaga nisbatan", ru: "к прошлой неделе" },
  a_districts: { uz: "Shahar va tumanlar", ru: "Города и районы" },
  a_agencies: { uz: "Idoralar intizomi", ru: "Дисциплина служб" },
  a_agency_col: { uz: "Idora", ru: "Служба" },
  a_ontime: { uz: "Oʻz vaqtida", ru: "В срок" },
} as const;

export type AKey = keyof typeof dict;

export function ta(lang: Lang) {
  return (k: AKey, vars?: Record<string, string | number>) => {
    let s: string = dict[k][lang];
    if (vars) for (const [a, b] of Object.entries(vars)) s = s.replace(`{${a}}`, String(b));
    return s;
  };
}
