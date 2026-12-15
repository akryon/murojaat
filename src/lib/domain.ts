// Core vocabulary of the product: All-Uzbekistan geography (Fergana pilot + 13 regions),
// categories, agencies, statuses, channels, and roles.
// Kept in one place so the AI classifier, the seed, storage, and the UI all agree.

import { toNewUzbekLatin } from "./uz-script";

export type Lang = "uz" | "uz_new" | "ru";
export type L = { uz: string; ru: string };

export function parseLang(raw: unknown): Lang {
  if (raw === "ru") return "ru";
  if (raw === "uz_new") return "uz_new";
  return "uz";
}

export function pickLang(l: L, lang: Lang): string {
  if (lang === "ru") return l.ru;
  if (lang === "uz_new") return toNewUzbekLatin(l.uz);
  return l.uz;
}

export function formatIssueTitle(issue: { title_uz: string; title_ru: string }, lang: Lang): string {
  if (lang === "ru") return issue.title_ru;
  if (lang === "uz_new") return toNewUzbekLatin(issue.title_uz);
  return issue.title_uz;
}

export type DistrictEntry = {
  readonly id: string;
  readonly name: L;
  readonly lat: number;
  readonly lng: number;
  readonly city: boolean;
};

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

export const OTHER_REGIONS = [
  { id: "toshkent-sh", name: { uz: "Toshkent shahri", ru: "г. Ташкент" }, lat: 41.2995, lng: 69.2401, city: true },
  { id: "toshkent-v", name: { uz: "Toshkent viloyati", ru: "Ташкентская обл." }, lat: 41.03, lng: 69.36, city: false },
  { id: "andijon", name: { uz: "Andijon viloyati", ru: "Андижанская обл." }, lat: 40.7821, lng: 72.3442, city: false },
  { id: "namangan", name: { uz: "Namangan viloyati", ru: "Наманганская обл." }, lat: 40.9983, lng: 71.6726, city: false },
  { id: "sirdaryo", name: { uz: "Sirdaryo viloyati", ru: "Сырдарьинская обл." }, lat: 40.4897, lng: 68.7842, city: false },
  { id: "jizzax", name: { uz: "Jizzax viloyati", ru: "Джизакская обл." }, lat: 40.1158, lng: 67.8422, city: false },
  { id: "samarqand", name: { uz: "Samarqand viloyati", ru: "Самаркандская обл." }, lat: 39.6542, lng: 66.9597, city: false },
  { id: "qashqadaryo", name: { uz: "Qashqadaryo viloyati", ru: "Кашкадарьинская обл." }, lat: 38.8606, lng: 65.7891, city: false },
  { id: "surxondaryo", name: { uz: "Surxondaryo viloyati", ru: "Сурхандарьинская обл." }, lat: 37.2242, lng: 67.2783, city: false },
  { id: "buxoro", name: { uz: "Buxoro viloyati", ru: "Бухарская обл." }, lat: 39.7747, lng: 64.4286, city: false },
  { id: "navoiy", name: { uz: "Navoiy viloyati", ru: "Навоийская обл." }, lat: 40.0844, lng: 65.3792, city: false },
  { id: "xorazm", name: { uz: "Xorazm viloyati", ru: "Хорезмская обл." }, lat: 41.55, lng: 60.6333, city: false },
  { id: "qoraqalpogiston", name: { uz: "Qoraqalpogʻiston Respublikasi", ru: "Республика Каракалпакстан" }, lat: 42.4531, lng: 59.6103, city: false },
] as const;

export const DISTRICTS = [...FERGANA_DISTRICTS, ...OTHER_REGIONS] as const;

export type FerganaDistrictId = (typeof FERGANA_DISTRICTS)[number]["id"];
export type OtherRegionId = (typeof OTHER_REGIONS)[number]["id"];
export type DistrictId = (typeof DISTRICTS)[number]["id"];

const FERGANA_ID_SET = new Set<string>(FERGANA_DISTRICTS.map((d) => d.id));

export function isFerganaDistrict(id: string): boolean {
  return FERGANA_ID_SET.has(id);
}

export const REGION_SELECTORS = [
  { id: "fergana", name: { uz: "Fargʻona viloyati", ru: "Ферганская обл." }, lat: 40.386, lng: 71.786, zoom: 12 },
  ...OTHER_REGIONS.map((r) => ({ id: r.id, name: r.name, lat: r.lat, lng: r.lng, zoom: 12 })),
].sort((a, b) => a.name.uz.localeCompare(b.name.uz));

export type RegionAnchor = {
  readonly id: DistrictId;
  readonly label: string;
  readonly lat: number;
  readonly lng: number;
};

export const REGION_ANCHORS: readonly RegionAnchor[] = [
  ...FERGANA_DISTRICTS.map((d) => ({ id: d.id as DistrictId, label: d.name.uz, lat: d.lat, lng: d.lng })),
  ...OTHER_REGIONS.map((r) => ({ id: r.id as DistrictId, label: r.name.uz, lat: r.lat, lng: r.lng })),
  // Tashkent City sub-anchors
  { id: "toshkent-sh", label: "Sergeli", lat: 41.226, lng: 69.216 },
  { id: "toshkent-sh", label: "Yunusobod", lat: 41.366, lng: 69.289 },
  { id: "toshkent-sh", label: "Chilonzor", lat: 41.275, lng: 69.203 },
  { id: "toshkent-sh", label: "Mirzo Ulugʻbek", lat: 41.338, lng: 69.334 },
  // Tashkent Region cities
  { id: "toshkent-v", label: "Chirchiq", lat: 41.4689, lng: 69.5822 },
  { id: "toshkent-v", label: "Angren", lat: 41.0167, lng: 70.1436 },
  { id: "toshkent-v", label: "Olmaliq", lat: 40.8447, lng: 69.5983 },
  { id: "toshkent-v", label: "Bekobod", lat: 40.2208, lng: 69.2697 },
  { id: "toshkent-v", label: "Yangiyoʻl", lat: 41.112, lng: 69.0471 },
  { id: "toshkent-v", label: "Gʻazalkent", lat: 41.558, lng: 69.77 },
  // Andijan Region cities
  { id: "andijon", label: "Asaka", lat: 40.6417, lng: 72.2389 },
  { id: "andijon", label: "Shahrixon", lat: 40.7133, lng: 72.0569 },
  { id: "andijon", label: "Xonobod", lat: 40.803, lng: 73.001 },
  // Namangan Region cities
  { id: "namangan", label: "Chust", lat: 41.0033, lng: 71.2378 },
  { id: "namangan", label: "Pop", lat: 40.8736, lng: 71.1089 },
  { id: "namangan", label: "Uchqoʻrgʻon", lat: 41.113, lng: 72.079 },
  // Sirdaryo Region cities
  { id: "sirdaryo", label: "Yangiyer", lat: 40.275, lng: 68.8225 },
  { id: "sirdaryo", label: "Sirdaryo sh.", lat: 40.8436, lng: 68.6617 },
  // Jizzax Region cities
  { id: "jizzax", label: "Zomin", lat: 39.9606, lng: 68.3958 },
  { id: "jizzax", label: "Gʻallaorol", lat: 40.024, lng: 67.596 },
  // Samarkand Region cities
  { id: "samarqand", label: "Urgut", lat: 39.4022, lng: 67.2431 },
  { id: "samarqand", label: "Kattaqoʻrgʻon", lat: 39.8989, lng: 66.2561 },
  { id: "samarqand", label: "Bulungʻur", lat: 39.7647, lng: 67.2714 },
  // Kashkadarya Region cities
  { id: "qashqadaryo", label: "Shahrisabz", lat: 39.0578, lng: 66.8342 },
  { id: "qashqadaryo", label: "Gʻuzor", lat: 38.6208, lng: 66.2481 },
  { id: "qashqadaryo", label: "Muborak", lat: 39.2553, lng: 65.1528 },
  // Surkhandarya Region cities
  { id: "surxondaryo", label: "Denov", lat: 38.2675, lng: 67.8989 },
  { id: "surxondaryo", label: "Boysun", lat: 38.2061, lng: 67.1986 },
  { id: "surxondaryo", label: "Sherobod", lat: 37.6736, lng: 67.0156 },
  // Bukhara Region cities
  { id: "buxoro", label: "Kogon", lat: 39.7228, lng: 64.5517 },
  { id: "buxoro", label: "Gʻijduvon", lat: 40.1, lng: 64.6833 },
  { id: "buxoro", label: "Qorakoʻl", lat: 39.5067, lng: 63.8483 },
  // Navoiy Region cities
  { id: "navoiy", label: "Zarafshon", lat: 41.5764, lng: 64.2056 },
  { id: "navoiy", label: "Uchquduq", lat: 42.1567, lng: 63.5556 },
  { id: "navoiy", label: "Nurota", lat: 40.5614, lng: 65.6886 },
  // Khorezm Region cities
  { id: "xorazm", label: "Xiva", lat: 41.3783, lng: 60.3639 },
  { id: "xorazm", label: "Hazorasp", lat: 41.3194, lng: 61.0742 },
  { id: "xorazm", label: "Xonqa", lat: 41.4689, lng: 60.7767 },
  // Republic of Karakalpakstan cities
  { id: "qoraqalpogiston", label: "Beruniy", lat: 41.6911, lng: 60.7525 },
  { id: "qoraqalpogiston", label: "Qoʻngʻirot", lat: 43.0425, lng: 58.8503 },
  { id: "qoraqalpogiston", label: "Moʻynoq", lat: 43.7683, lng: 59.0214 },
  { id: "qoraqalpogiston", label: "Toʻrtkoʻl", lat: 41.55, lng: 61.0 },
  { id: "qoraqalpogiston", label: "Chimboy", lat: 42.9333, lng: 59.7833 },
  { id: "qoraqalpogiston", label: "Xoʻjayli", lat: 42.4004, lng: 59.4504 },
];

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

// "new" from assigned/in_progress = an agency returns the problem to the hokimiyat;
// resolved -> assigned = the hokimiyat sends it back to the agency.
export const ALLOWED_TRANSITIONS: Record<Status, Status[]> = {
  new: ["assigned", "in_progress", "rejected"],
  assigned: ["in_progress", "resolved", "rejected", "new"],
  in_progress: ["resolved", "rejected", "new"],
  resolved: ["in_progress", "assigned"],
  rejected: ["new"],
};

export function canTransition(from: Status, to: Status): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export type Priority = "urgent" | "high" | "normal";
export const PRIORITIES: Record<Priority, L> = {
  urgent: { uz: "Shoshilinch", ru: "Срочно" },
  high: { uz: "Yuqori", ru: "Высокий" },
  normal: { uz: "Oddiy", ru: "Обычный" },
};

export const CHANNELS = ["web", "telegram", "voice"] as const;
export type Channel = (typeof CHANNELS)[number];

export const ROLES = ["dispatcher", "leader", "admin", "agency"] as const;
export type Role = (typeof ROLES)[number];

export function districtName(id: string, lang: Lang): string {
  const found = DISTRICTS.find((d) => d.id === id);
  return found ? pickLang(found.name, lang) : id;
}

export function placeLabel(id: string, lang: Lang): string {
  const name = districtName(id, lang);
  if (isFerganaDistrict(id)) {
    const baseUz = `${districtName(id, "uz")}, Fargʻona viloyati`;
    const baseRu = `${districtName(id, "ru")}, Ферганская область`;
    return pickLang({ uz: baseUz, ru: baseRu }, lang);
  }
  return name;
}

export function isWithinUzbekistan(lat: number, lng: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return lat >= 37.1 && lat <= 45.6 && lng >= 55.9 && lng <= 73.2;
}

export function nearestDistrict(lat: number, lng: number): DistrictId {
  let best: DistrictId = FERGANA_DISTRICTS[0].id;
  let bestD = Infinity;
  const cosLat = Math.cos((lat * Math.PI) / 180);
  for (const a of REGION_ANCHORS) {
    const dLat = a.lat - lat;
    const dLng = (a.lng - lng) * cosLat;
    const dd = dLat * dLat + dLng * dLng;
    if (dd < bestD) {
      bestD = dd;
      best = a.id;
    }
  }
  return best;
}

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

// SLA hours are shortened for urgent issues and for issues many people report.
export function slaHours(category: Category, priority: Priority): number {
  const base = CATEGORIES[category].sla;
  if (priority === "urgent") return Math.min(base, 12);
  if (priority === "high") return Math.max(12, Math.round(base * 0.6));
  return base;
}

export type EmergencyContact = { number: string; label: L };

export function emergencyNumbers(category: Category): EmergencyContact[] {
  if (category === "gas") {
    return [
      { number: "104", label: { uz: "Gaz avariya xizmati", ru: "Аварийная служба газа" } },
      { number: "101", label: { uz: "Yongʻin xavfsizligi", ru: "Пожарная служба" } },
      { number: "1050", label: { uz: "FVV qutqaruv", ru: "Служба спасения МЧС" } },
    ];
  }
  if (category === "electricity" || category === "lighting") {
    return [
      { number: "1154", label: { uz: "Elektr tarmoqlari avariya", ru: "Аварийная электросетей" } },
      { number: "101", label: { uz: "Yongʻin xavfsizligi", ru: "Пожарная служба" } },
      { number: "1050", label: { uz: "FVV qutqaruv", ru: "Служба спасения МЧС" } },
    ];
  }
  if (category === "water" || category === "heating") {
    return [
      { number: "1255", label: { uz: "Suv taʼminoti dispetcheri", ru: "Диспетчер водоснабжения" } },
      { number: "1055", label: { uz: "Yagona kommunal xizmat", ru: "Единая коммунальная служба" } },
    ];
  }
  return [
    { number: "1050", label: { uz: "FVV qutqaruv", ru: "Служба спасения МЧС" } },
    { number: "1055", label: { uz: "Yagona kommunal xizmat", ru: "Единая коммунальная служба" } },
    { number: "102", label: { uz: "Ichki ishlar", ru: "Органы внутренних дел" } },
  ];
}

// Uzbek mobile/landline number in any common spelling ("90 123 45 67", "+998 (90) 123-45-67",
// "998901234567") -> "+998901234567". Returns null if it is not a full Uzbek number.
export function normalizeUzPhone(raw: string | null | undefined): string | null {
  const digits = String(raw ?? "").replace(/\D/g, "");
  const local = digits.length === 12 && digits.startsWith("998") ? digits.slice(3) : digits.length === 9 ? digits : null;
  return local ? `+998${local}` : null;
}

