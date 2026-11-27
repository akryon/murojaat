import { OPEN_STATUSES, type Status } from "./domain";

export type Tone = "open" | "overdue" | "resolved" | "closed";

export function tone(status: string, due_at: Date | string): Tone {
  if (status === "resolved") return "resolved";
  if (status === "rejected") return "closed";
  if (OPEN_STATUSES.includes(status as Status) && new Date(due_at).getTime() < Date.now()) return "overdue";
  return "open";
}

export const TONE_HEX: Record<Tone, string> = {
  open: "#d8940f",
  overdue: "#c7363f",
  resolved: "#0f8f9a",
  closed: "#8a97aa",
};

export const TONE_CLASS: Record<Tone, string> = {
  open: "bg-saffron-soft text-[#8a5c00]",
  overdue: "bg-pom-soft text-pom",
  resolved: "bg-tile-soft text-[#0b6b73]",
  closed: "bg-[#eef1f5] text-muted",
};
