"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, SlidersHorizontal } from "lucide-react";
import { doReassign } from "@/app/admin/actions";
import type { Category, Priority } from "@/lib/domain";

type Labels = {
  title: string;
  category: string;
  priority: string;
  district: string;
  note: string;
  note_ph: string;
  save: string;
  saving: string;
  ok: string;
  err: string;
};

export function ReassignForm({
  id,
  initial,
  categories,
  priorities,
  districts,
  L,
}: {
  id: number;
  initial: { category: Category; priority: Priority; district: string };
  categories: [Category, string][];
  priorities: [Priority, string][];
  districts: [string, string][];
  L: Labels;
}) {
  const router = useRouter();
  const [category, setCategory] = useState<Category>(initial.category);
  const [priority, setPriority] = useState<Priority>(initial.priority);
  const [district, setDistrict] = useState<string>(initial.district);
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState<"idle" | "ok" | "err">("idle");
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback("idle");
    start(async () => {
      try {
        const res = await doReassign(id, {
          category,
          priority,
          district,
          note: note.trim() || null,
        });
        if (res.ok) {
          setNote("");
          setFeedback("ok");
          router.refresh();
        } else {
          setFeedback("err");
        }
      } catch {
        setFeedback("err");
      }
    });
  }

  return (
    <section className="rounded-xl border border-line bg-surface p-5">
      <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
        <SlidersHorizontal className="h-4 w-4 text-accent" />
        {L.title}
      </h2>

      <form onSubmit={onSubmit} className="mt-4 space-y-3">
        <div>
          <label htmlFor="reassign-category" className="block text-[12.5px] font-medium text-ink-2">
            {L.category}
          </label>
          <select
            id="reassign-category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value as Category);
              setFeedback("idle");
            }}
            className="mt-1 h-9 w-full rounded-lg border border-line bg-surface-2 px-2.5 text-[13.5px] text-ink focus:border-accent focus:bg-surface focus:outline-none"
          >
            {categories.map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="reassign-priority" className="block text-[12.5px] font-medium text-ink-2">
              {L.priority}
            </label>
            <select
              id="reassign-priority"
              value={priority}
              onChange={(e) => {
                setPriority(e.target.value as Priority);
                setFeedback("idle");
              }}
              className="mt-1 h-9 w-full rounded-lg border border-line bg-surface-2 px-2.5 text-[13.5px] text-ink focus:border-accent focus:bg-surface focus:outline-none"
            >
              {priorities.map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="reassign-district" className="block text-[12.5px] font-medium text-ink-2">
              {L.district}
            </label>
            <select
              id="reassign-district"
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value);
                setFeedback("idle");
              }}
              className="mt-1 h-9 w-full rounded-lg border border-line bg-surface-2 px-2.5 text-[13.5px] text-ink focus:border-accent focus:bg-surface focus:outline-none"
            >
              {districts.map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="reassign-note" className="block text-[12.5px] font-medium text-ink-2">
            {L.note}
          </label>
          <input
            id="reassign-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={L.note_ph}
            maxLength={300}
            className="mt-1 h-9 w-full rounded-lg border border-line bg-surface-2 px-3 text-[13.5px] text-ink placeholder:text-muted focus:border-accent focus:bg-surface focus:outline-none"
          />
        </div>

        {feedback === "ok" && (
          <p className="flex items-center gap-1.5 rounded-lg bg-accent-soft px-3 py-2 text-[12.5px] font-medium text-accent">
            <Check className="h-3.5 w-3.5" />
            {L.ok}
          </p>
        )}
        {feedback === "err" && (
          <p role="alert" className="rounded-lg bg-crimson-soft px-3 py-2 text-[12.5px] font-medium text-crimson">
            {L.err}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-surface-2 px-3.5 text-[13.5px] font-semibold text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-65"
        >
          {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {pending ? L.saving : L.save}
        </button>
      </form>
    </section>
  );
}
