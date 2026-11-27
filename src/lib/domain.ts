// Core vocabulary of the product: districts, categories, agencies, statuses.
// Kept in one place so the AI classifier, the seed and the UI all agree.

export type Lang = "uz" | "ru";
export type L = Record<Lang, string>;

export const DISTRICTS = [
  { id: "yunusobod", name: { uz: "Yunusobod", ru: "Юнусабад" }, lat: 41.364, lng: 69.287 },
  { id: "mirzo-ulugbek", name: { uz: "Mirzo Ulugʻbek", ru: "Мирзо-Улугбек" }, lat: 41.338, lng: 69.335 },
  { id: "yashnobod", name: { uz: "Yashnobod", ru: "Яшнабад" }, lat: 41.298, lng: 69.36 },
  { id: "mirobod", name: { uz: "Mirobod", ru: "Мирабад" }, lat: 41.29, lng: 69.285 },
  { id: "yakkasaroy", name: { uz: "Yakkasaroy", ru: "Яккасарай" }, lat: 41.284, lng: 69.255 },
  { id: "shayxontohur", name: { uz: "Shayxontohur", ru: "Шайхантахур" }, lat: 41.325, lng: 69.24 },
  { id: "olmazor", name: { uz: "Olmazor", ru: "Алмазар" }, lat: 41.355, lng: 69.215 },
  { id: "chilonzor", name: { uz: "Chilonzor", ru: "Чиланзар" }, lat: 41.275, lng: 69.205 },
  { id: "uchtepa", name: { uz: "Uchtepa", ru: "Учтепа" }, lat: 41.3, lng: 69.172 },
  { id: "sergeli", name: { uz: "Sergeli", ru: "Сергели" }, lat: 41.225, lng: 69.228 },
  { id: "bektemir", name: { uz: "Bektemir", ru: "Бектемир" }, lat: 41.212, lng: 69.335 },
  { id: "yangihayot", name: { uz: "Yangihayot", ru: "Янгихаёт" }, lat: 41.2, lng: 69.18 },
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
