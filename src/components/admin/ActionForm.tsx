"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, X } from "lucide-react";
import { changeStatus } from "@/app/admin/actions";
import { compressImage } from "@/lib/compress";
import type { Status } from "@/lib/domain";

type Btn = { status: Status; label: string };
/** Hand-over picker: which agency gets the problem (the AI's choice is preselected). */
type Assign = { label: string; current: string; ai: string; options: [string, string][] };
type Labels = {
  note: string;
  note_ph: string;
  photo: string;
  photo_hint: string;
  photo_add: string;
  need_photo: string;
  remove: string;
  failed: string;
};

export function ActionForm({
  id,
  buttons,
  L,
  assign,
}: {
  id: number;
  buttons: Btn[];
  L: Labels;
  assign?: Assign;
}) {
  const router = useRouter();
  const [agency, setAgency] = useState(assign?.current ?? "");
  const agencyLabel = assign?.options.find(([v]) => v === agency)?.[1] ?? "";
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<Status | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const canResolve = buttons.some((b) => b.status === "resolved");

  function go(status: Status) {
    if (status === "resolved" && !photo) {
      setError(L.need_photo);
      return;
    }
    setError(null);
    setBusy(status);
    start(async () => {
      try {
        const r = await changeStatus(
          id,
          status,
          note,
          status === "resolved" ? photo : null,
          status === "assigned" ? agency : undefined,
        );
        if (!r.ok) {
          setError(r.error === "photo" ? L.need_photo : L.failed);
        } else {
          setNote("");
          setPhoto(null);
          router.refresh();
        }
      } catch {
        setError(L.failed);
      }
      setBusy(null);
    });
  }

  return (
    <div className="mt-4">
      <label htmlFor="action-note" className="block text-[13px] font-medium text-ink-2">
        {L.note}
      </label>
      <textarea
        id="action-note"
        rows={3}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={L.note_ph}
        className="mt-1.5 w-full rounded-lg border border-line bg-surface-2 px-3 py-2 text-[14px] text-ink placeholder:text-muted focus:border-accent focus:bg-surface focus:outline-none"
      />

      {canResolve && (
        <div className="mt-3.5">
          <div className="text-[13px] font-medium text-ink-2">{L.photo}</div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) {
                try {
                  setPhoto(await compressImage(f));
                  setError(null);
                } catch {
                  setError(L.failed);
                }
              }
            }}
          />
          {photo ? (
            <div className="mt-1.5 flex items-center gap-3 rounded-lg border border-line bg-surface-2 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt="" className="h-14 w-20 rounded-md object-cover" />
              <button
                type="button"
                onClick={() => setPhoto(null)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12.5px] font-medium text-ink-2 transition-colors hover:bg-crimson-soft hover:text-crimson"
              >
                <X className="h-3.5 w-3.5" /> {L.remove}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-1.5 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-surface-2/60 py-2.5 text-[13px] font-medium text-ink-2 transition-colors hover:border-accent hover:text-accent"
            >
              <Camera className="h-4 w-4" /> {L.photo_add}
            </button>
          )}
          <p className="mt-1.5 text-[12px] text-muted">{L.photo_hint}</p>
        </div>
      )}

      {assign && (
        <div className="mt-3.5">
          <label htmlFor="action-agency" className="block text-[13px] font-medium text-ink-2">
            {assign.label}
          </label>
          <select
            id="action-agency"
            value={agency}
            onChange={(e) => setAgency(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-line bg-surface-2 px-3 text-[14px] font-medium text-ink focus:border-accent focus:bg-surface focus:outline-none"
          >
            {assign.options.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
                {v === assign.current ? ` (${assign.ai})` : ""}
              </option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-crimson/25 bg-crimson-soft px-3 py-2 text-[13px] font-medium text-crimson"
        >
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {buttons.map((b) => (
          <button
            key={b.status}
            type="button"
            disabled={pending}
            onClick={() => go(b.status)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13.5px] font-semibold transition-colors disabled:opacity-65 ${
              b.status === "resolved"
                ? "bg-accent text-white hover:bg-accent-hover"
                : b.status === "rejected"
                  ? "border border-line bg-surface text-ink-2 hover:border-crimson/50 hover:text-crimson"
                  : "bg-ink text-surface hover:opacity-90"
            }`}
          >
            {busy === b.status && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {b.status === "assigned" && agencyLabel ? `${b.label} → ${agencyLabel}` : b.label}
          </button>
        ))}
      </div>
    </div>
  );
}
