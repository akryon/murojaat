// Core vocabulary of the product: districts, categories, agencies, statuses.
// Kept in one place so the AI classifier, the seed and the UI all agree.

export type Lang = "uz" | "ru";
export type L = Record<Lang, string>;

export const DISTRICTS = [
  { id: "fargona-sh", name: { uz: "Fargʻona shahri", ru: "г. Фергана" }, lat: 40.386, lng: 71.786, city: true },
  { id: "margilon-sh", name: { uz: "Margʻilon shahri", ru: "г. Маргилан" }, lat: 40.471, lng: 71.724, city: true },
  { id: "qoqon-sh", name: { uz: "Qoʻqon shahri", ru: "г. Коканд" }, lat: 40.528, lng: 70.943, city: true },
  { id: "quvasoy-sh", name: { uz: "Quvasoy shahri", ru: "г. Кувасай" }, lat: 40.297, lng: 71.98, city: true },
  { id: "oltiariq", name: { uz: "Oltiariq tumani", ru: "Алтыарыкский р-н" }, lat: 40.391, lng: 71.474, city: false },
  { id: "bagdod", name: { uz: "Bagʻdod tumani", ru: "Багдадский р-н" }, lat: 40.45, lng: 71.22, city: false },
  { id: "beshariq", name: { uz: "Beshariq tumani", ru: "Бешарыкский р-н" }, lat: 40.436, lng: 70.61, city: false },
  { id: "buvayda", name: { uz: "Buvayda tumani", ru: "Бувайдинский р-н" }, lat: 40.62, lng: 71.1, city: false },
  { id: "dangara", name: { uz: "Dangʻara tumani", ru: "Дангаринский р-н" }, lat: 40.58, lng: 70.92, city: false },
  { id: "fargona-t", name: { uz: "Fargʻona tumani", ru: "Ферганский р-н" }, lat: 40.18, lng: 71.73, city: false },
  { id: "furqat", name: { uz: "Furqat tumani", ru: "Фуркатский р-н" }, lat: 40.56, lng: 70.78, city: false },
  { id: "qoshtepa", name: { uz: "Qoʻshtepa tumani", ru: "Куштепинский р-н" }, lat: 40.53, lng: 71.64, city: false },
  { id: "quva", name: { uz: "Quva tumani", ru: "Кувинский р-н" }, lat: 40.522, lng: 72.072, city: false },
  { id: "rishton", name: { uz: "Rishton tumani", ru: "Риштанский р-н" }, lat: 40.357, lng: 71.284, city: false },
  { id: "sox", name: { uz: "Soʻx tumani", ru: "Сохский р-н" }, lat: 39.965, lng: 71.13, city: false },
  { id: "toshloq", name: { uz: "Toshloq tumani", ru: "Ташлакский р-н" }, lat: 40.48, lng: 71.79, city: false },
  { id: "uchkoprik", name: { uz: "Uchkoʻprik tumani", ru: "Учкуприкский р-н" }, lat: 40.53, lng: 71.06, city: false },
  { id: "ozbekiston", name: { uz: "Oʻzbekiston tumani", ru: "Узбекистанский р-н" }, lat: 40.38, lng: 70.82, city: false },
  { id: "yozyovon", name: { uz: "Yozyovon tumani", ru: "Язъяванский р-н" }, lat: 40.66, lng: 71.68, city: false },
] as const;

export type DistrictId = (typeof DISTRICTS)[number]["id"];

export const CATEGORIES = {
  electricity: {
    name: { uz: "Elektr energiyasi", ru: "Электричество" },
    agency: { uz: "Hududiy elektr tarmoqlari korxonasi", ru: "Региональные электросети" },
    sla: 24,
  },
  water: {
    name: { uz: "Ichimlik suvi", ru: "Водоснабжение" },
    agency: { uz: "Suv taʼminoti korxonasi", ru: "Предприятие водоснабжения" },
    sla: 24,
  },
  heating: {
    name: { uz: "Isitish va issiq suv", ru: "Отопление и горячая вода" },
    agency: { uz: "Issiqlik taʼminoti korxonasi", ru: "Предприятие теплоснабжения" },
    sla: 24,
  },
  gas: {
    name: { uz: "Gaz taʼminoti", ru: "Газоснабжение" },
    agency: { uz: "Gaz taʼminoti filiali", ru: "Филиал газоснабжения" },
    sla: 12,
  },
  roads: {
    name: { uz: "Yoʻllar va trotuarlar", ru: "Дороги и тротуары" },
    agency: { uz: "Tuman hokimligi — yoʻl xoʻjaligi", ru: "Хокимият района — дорожное хозяйство" },
    sla: 168,
  },
  waste: {
    name: { uz: "Chiqindi olib ketish", ru: "Вывоз мусора" },
    agency: { uz: "Sanitar tozalash korxonasi", ru: "Предприятие санитарной очистки" },
    sla: 48,
  },
  lighting: {
    name: { uz: "Koʻcha yoritilishi", ru: "Уличное освещение" },
    agency: { uz: "Obodonlashtirish boshqarmasi", ru: "Управление благоустройства" },
    sla: 72,
  },
  housing: {
    name: { uz: "Koʻp qavatli uy (lift, tom, podyezd)", ru: "Многоэтажный дом (лифт, крыша, подъезд)" },
    agency: { uz: "Boshqaruv kompaniyasi (XUJMSh)", ru: "Управляющая компания (ТСЖ)" },
    sla: 72,
  },
  other: {
    name: { uz: "Boshqa", ru: "Другое" },
    agency: { uz: "Mahalla fuqarolar yigʻini", ru: "Махаллинский сход граждан" },
    sla: 168,
  },
} as const satisfies Record<string, { name: L; agency: L; sla: number }>;

export type Category = keyof typeof CATEGORIES;
export const CATEGORY_IDS = Object.keys(CATEGORIES) as Category[];

export const STATUSES = {
  new: { uz: "Qabul qilindi", ru: "Принято" },
  assigned: { uz: "Masʼulga yuborildi", ru: "Передано исполнителю" },
  in_progress: { uz: "Ishlanmoqda", ru: "В работе" },
  resolved: { uz: "Hal qilindi", ru: "Решено" },
  rejected: { uz: "Rad etildi", ru: "Отклонено" },
} as const satisfies Record<string, L>;

export type Status = keyof typeof STATUSES;
export const STATUS_FLOW: Status[] = ["new", "assigned", "in_progress", "resolved"];
export const OPEN_STATUSES: Status[] = ["new", "assigned", "in_progress"];

export type Priority = "urgent" | "high" | "normal";
export const PRIORITIES: Record<Priority, L> = {
  urgent: { uz: "Shoshilinch", ru: "Срочно" },
  high: { uz: "Yuqori", ru: "Высокий" },
  normal: { uz: "Oddiy", ru: "Обычный" },
};

export function districtName(id: string, lang: Lang) {
  return DISTRICTS.find((d) => d.id === id)?.name[lang] ?? id;
}

export function nearestDistrict(lat: number, lng: number): DistrictId {
  let best: DistrictId = DISTRICTS[0].id;
  let bestD = Infinity;
  for (const d of DISTRICTS) {
    const dd = (d.lat - lat) ** 2 + (d.lng - lng) ** 2;
    if (dd < bestD) {
      bestD = dd;
      best = d.id;
    }
  }
  return best;
}

// SLA hours are shortened for urgent issues and for issues many people report.
export function slaHours(category: Category, priority: Priority) {
  const base = CATEGORIES[category].sla;
  if (priority === "urgent") return Math.min(base, 12);
  if (priority === "high") return Math.max(12, Math.round(base * 0.6));
  return base;
}
