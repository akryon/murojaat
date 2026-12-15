import { CATEGORIES, pickLang, type Category, type Lang, type Status } from "./domain";

// Who may do what with a problem. The hokimiyat dispatcher hands problems to an
// agency; only that agency starts and finishes the work. The admin can do everything.
export type Actor = { role: "dispatcher" | "leader" | "admin" | "agency"; agency?: Category };

// Statuses an agency sees: "new" is still with the hokimiyat, "rejected" never reached it.
export const AGENCY_STATUSES: Status[] = ["assigned", "in_progress", "resolved"];

export function canSee(a: Actor, issue: { status: string; category: string }): boolean {
  if (a.role !== "agency") return true;
  return issue.category === a.agency && AGENCY_STATUSES.includes(issue.status as Status);
}

export function allowedNext(a: Actor, issue: { status: string; category: string }): Status[] {
  const s = issue.status as Status;
  if (a.role === "admin") {
    const all: Record<Status, Status[]> = {
      new: ["assigned", "in_progress", "rejected"],
      assigned: ["in_progress", "resolved", "rejected", "new"],
      in_progress: ["resolved", "rejected", "new"],
      resolved: ["assigned"],
      rejected: ["new"],
    };
    return all[s] ?? [];
  }
  if (a.role === "dispatcher") {
    if (s === "new") return ["assigned", "rejected"];
    if (s === "resolved") return ["assigned"];
    if (s === "rejected") return ["new"];
    return [];
  }
  if (a.role === "agency") {
    if (issue.category !== a.agency) return [];
    if (s === "assigned") return ["in_progress", "new"];
    if (s === "in_progress") return ["resolved", "new"];
  }
  return [];
}

export function agencyName(c: Category, lang: Lang): string {
  return pickLang(CATEGORIES[c].agency, lang);
}
