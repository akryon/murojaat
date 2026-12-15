// Core vocabulary of the product: districts, categories, agencies, statuses.
// Kept in one place so the AI classifier, the seed and the UI all agree.

export type Lang = "uz" | "ru";
export type L = Record<Lang, string>;

// Fergana region: the pilot, broken down to cities and districts.
export const FERGANA_DISTRICTS = [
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

// The rest of Uzbekistan, one entry per region (Tashkent city on its own).
export const REGIONS = [
  { id: "toshkent-sh", name: { uz: "Toshkent shahri", ru: "г. Ташкент" }, lat: 41.311, lng: 69.279, city: true },
  { id: "toshkent-v", name: { uz: "Toshkent viloyati", ru: "Ташкентская обл." }, lat: 41.04, lng: 69.36, city: false },
  { id: "andijon", name: { uz: "Andijon viloyati", ru: "Андижанская обл." }, lat: 40.783, lng: 72.344, city: false },
  { id: "namangan", name: { uz: "Namangan viloyati", ru: "Наманганская обл." }, lat: 40.998, lng: 71.672, city: false },
  { id: "sirdaryo", name: { uz: "Sirdaryo viloyati", ru: "Сырдарьинская обл." }, lat: 40.49, lng: 68.78, city: false },
  { id: "jizzax", name: { uz: "Jizzax viloyati", ru: "Джизакская обл." }, lat: 40.116, lng: 67.842, city: false },
  { id: "samarqand", name: { uz: "Samarqand viloyati", ru: "Самаркандская обл." }, lat: 39.654, lng: 66.96, city: false },
  { id: "qashqadaryo", name: { uz: "Qashqadaryo viloyati", ru: "Кашкадарьинская обл." }, lat: 38.86, lng: 65.79, city: false },
  { id: "surxondaryo", name: { uz: "Surxondaryo viloyati", ru: "Сурхандарьинская обл." }, lat: 37.224, lng: 67.278, city: false },
  { id: "buxoro", name: { uz: "Buxoro viloyati", ru: "Бухарская обл." }, lat: 39.768, lng: 64.421, city: false },
  { id: "navoiy", name: { uz: "Navoiy viloyati", ru: "Навоийская обл." }, lat: 40.1, lng: 65.37, city: false },
  { id: "xorazm", name: { uz: "Xorazm viloyati", ru: "Хорезмская обл." }, lat: 41.55, lng: 60.63, city: false },
  { id: "qoraqalpogiston", name: { uz: "Qoraqalpogʻiston Respublikasi", ru: "Республика Каракалпакстан" }, lat: 42.46, lng: 59.6, city: false },
] as const;

export const DISTRICTS = [...FERGANA_DISTRICTS, ...REGIONS] as const;

export type DistrictId = (typeof DISTRICTS)[number]["id"];

// Extra reference points so a click anywhere in a large region lands in the
// right one (a single centre per region misplaces towns far from the capital).
const ANCHORS: [DistrictId, number, number][] = [
  ...DISTRICTS.map((d) => [d.id, d.lat, d.lng] as [DistrictId, number, number]),
  ["toshkent-sh", 41.35, 69.2], ["toshkent-sh", 41.28, 69.35], ["toshkent-sh", 41.33, 69.33],
  ["toshkent-v", 41.47, 69.58], ["toshkent-v", 41.02, 70.14], ["toshkent-v", 40.85, 69.6], ["toshkent-v", 41.11, 69.05],
  ["toshkent-v", 40.22, 69.27], ["toshkent-v", 41.29, 69.68], ["toshkent-v", 41.65, 70.0], ["toshkent-v", 41.56, 69.86],
  ["andijon", 40.64, 72.24], ["andijon", 40.8, 73.0], ["andijon", 40.71, 72.06], ["andijon", 40.9, 72.6],
  ["namangan", 41.0, 71.24], ["namangan", 40.87, 71.11], ["namangan", 41.08, 71.92], ["namangan", 41.07, 71.82], ["namangan", 41.2, 71.5],
  ["sirdaryo", 40.27, 68.82], ["sirdaryo", 40.22, 69.13], ["sirdaryo", 40.84, 68.66],
  ["jizzax", 39.96, 68.4], ["jizzax", 40.52, 68.04], ["jizzax", 40.6, 67.6], ["jizzax", 40.65, 66.9],
  ["samarqand", 39.9, 66.26], ["samarqand", 39.4, 67.24], ["samarqand", 39.97, 66.49], ["samarqand", 39.76, 67.27], ["samarqand", 39.55, 66.6],
  ["qashqadaryo", 39.06, 66.83], ["qashqadaryo", 39.12, 66.88], ["qashqadaryo", 38.62, 66.25], ["qashqadaryo", 39.25, 65.15],
  ["qashqadaryo", 39.04, 65.58], ["qashqadaryo", 38.35, 66.5],
  ["surxondaryo", 38.27, 67.9], ["surxondaryo", 37.67, 67.0], ["surxondaryo", 38.0, 67.79], ["surxondaryo", 38.2, 67.2],
  ["buxoro", 40.1, 64.68], ["buxoro", 39.72, 64.55], ["buxoro", 39.5, 63.85], ["buxoro", 40.13, 63.45],
  ["navoiy", 41.57, 64.2], ["navoiy", 42.15, 63.55], ["navoiy", 40.56, 65.69], ["navoiy", 40.28, 65.15], ["navoiy", 41.2, 65.0],
  ["xorazm", 41.38, 60.36], ["xorazm", 41.47, 60.78], ["xorazm", 41.84, 60.39], ["xorazm", 41.32, 61.07],
  ["qoraqalpogiston", 41.69, 60.75], ["qoraqalpogiston", 41.55, 61.0], ["qoraqalpogiston", 43.05, 58.84], ["qoraqalpogiston", 43.77, 59.02],
  ["qoraqalpogiston", 42.93, 59.77], ["qoraqalpogiston", 42.4, 59.45], ["qoraqalpogiston", 44.0, 57.0], ["qoraqalpogiston", 42.0, 57.5],
];

// Rough bounding box of Uzbekistan: reports outside it are refused.
export function inUzbekistan(lat: number, lng: number) {
  return lat >= 37.1 && lat <= 45.6 && lng >= 55.9 && lng <= 73.2;
}

export const isFergana = (id: string) => FERGANA_DISTRICTS.some((d) => d.id === id);

// Full place name for the AI and for summaries, e.g. "Кувинский р-н, Ферганская область".
export function placeLabel(id: string, lang: Lang = "ru") {
  const name = districtName(id, lang);
  if (!isFergana(id)) return name;
  return `${name}, ${lang === "ru" ? "Ферганская область" : "Fargʻona viloyati"}`;
}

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
  const k = Math.cos((lat * Math.PI) / 180);
  for (const [id, alat, alng] of ANCHORS) {
    const dd = (alat - lat) ** 2 + ((alng - lng) * k) ** 2;
    if (dd < bestD) {
      bestD = dd;
      best = id;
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
