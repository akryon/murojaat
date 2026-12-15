import { OPEN_STATUSES, type Status } from "./domain";

export type Tone = "open" | "overdue" | "resolved" | "closed";

export function tone(status: string, due_at: Date | string): Tone {
  if (status === "resolved") return "resolved";
  if (status === "rejected") return "closed";
  if (OPEN_STATUSES.includes(status as Status) && new Date(due_at).getTime() < Date.now()) return "overdue";
  return "open";
}

export const TONE_HEX: Record<Tone, string> = {
  open: "#d97706",
  overdue: "#dc2626",
  resolved: "#0f766e",
  closed: "#64748b",
};

export const TONE_CLASS: Record<Tone, string> = {
  open: "bg-amber-soft text-amber",
  overdue: "bg-crimson-soft text-crimson",
  resolved: "bg-accent-soft text-accent",
  closed: "bg-surface-2 text-muted",
};
