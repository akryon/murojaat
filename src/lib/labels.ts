import { CATEGORIES, DISTRICTS, STATUSES, pickLang, type Lang } from "./domain";
import { t } from "./i18n";

// Plain-object label maps that can be passed to client components.
export function mapLabels(lang: Lang) {
  return {
    reports: t(lang)("reports_n"),
    me_too: t(lang)("me_too"),
    me_too_done: t(lang)("me_too_done"),
    status: Object.fromEntries(Object.entries(STATUSES).map(([k, v]) => [k, pickLang(v, lang)])),
    district: Object.fromEntries(DISTRICTS.map((d) => [d.id, pickLang(d.name, lang)])),
    category: Object.fromEntries(Object.entries(CATEGORIES).map(([k, v]) => [k, pickLang(v.name, lang)])),
  };
}
