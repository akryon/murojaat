import { CATEGORIES, CATEGORY_IDS, type Category, type Lang, type Status } from "./domain";

// Who is using the panel. The hokimiyat sees everything and hands problems
// over; each agency sees only what was handed to it and does the work.
export type Role = { kind: "hokimiyat" } | { kind: "agency"; category: Category };

export function roleToString(r: Role) {
  return r.kind === "hokimiyat" ? "hokimiyat" : `agency:${r.category}`;
}

export function parseRole(s: string | undefined | null): Role | null {
  if (s === "hokimiyat") return { kind: "hokimiyat" };
  const m = s?.match(/^agency:([a-z]+)$/);
  if (m && CATEGORY_IDS.includes(m[1] as Category)) return { kind: "agency", category: m[1] as Category };
  return null;
}

export function roleName(r: Role, lang: Lang) {
  return r.kind === "hokimiyat" ? (lang === "ru" ? "Хокимият" : "Hokimlik") : CATEGORIES[r.category].agency[lang];
}

// Statuses an agency works with. "new" means the problem is still with the
// hokimiyat and has not been handed over yet.
export const AGENCY_STATUSES: Status[] = ["assigned", "in_progress", "resolved"];

export function canSee(r: Role, issue: { status: string; category: string }) {
  if (r.kind === "hokimiyat") return true;
  return issue.category === r.category && AGENCY_STATUSES.includes(issue.status as Status);
}

// The next statuses this role may set. Hand-over, rejection and reopening are
// the hokimiyat's; starting and finishing the work belong to the agency.
export function allowedNext(r: Role, issue: { status: string; category: string }): Status[] {
  const s = issue.status as Status;
  if (r.kind === "hokimiyat") {
    if (s === "new") return ["assigned", "rejected"];
    if (s === "resolved") return ["assigned"];
    if (s === "rejected") return ["new"];
    return [];
  }
  if (issue.category !== r.category) return [];
  if (s === "assigned") return ["in_progress", "new"];
  if (s === "in_progress") return ["resolved", "new"];
  return [];
}
