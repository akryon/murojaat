"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, X } from "lucide-react";
import { changeStatus } from "@/app/admin/actions";
import { compressImage } from "@/lib/compress";
import type { Status } from "@/lib/domain";

type Btn = { status: Status; label: string };
type Assign = { label: string; current: string; ai: string; options: [string, string][] };
type Labels = { note: string; note_ph: string; photo: string; photo_hint: string; photo_add: string; need_photo: string; remove: string; failed: string };

export function ActionForm({ id, buttons, L, assign }: { id: number; buttons: Btn[]; L: Labels; assign?: Assign }) {
  const router = useRouter();
  const [agency, setAgency] = useState(assign?.current ?? "");
  const agencyName = assign?.options.find(([v]) => v === agency)?.[1] ?? "";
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
        const r = await changeStatus(id, status, note, status === "resolved" ? photo : null, status === "assigned" ? agency : undefined);
        if (!r.ok) setError(r.error === "photo" ? L.need_photo : L.failed);
        else {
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
      <label htmlFor="note" className="text-[13px] text-muted">{L.note}</label>
      <textarea
        id="note"
        rows={3}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={L.note_ph}
        className="mt-1.5 w-full rounded-xl border border-line px-3.5 py-2.5 text-[14px] focus:border-cobalt focus:outline-none focus:ring-4 focus:ring-cobalt/10"
      />

      {canResolve && (
        <div className="mt-3">
          <div className="text-[13px] text-muted">{L.photo}</div>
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
            <div className="mt-1.5 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt="" className="h-16 w-24 rounded-lg object-cover" />
              <button type="button" onClick={() => setPhoto(null)} className="flex items-center gap-1 text-[13px] text-ink-2 hover:text-pom">
                <X className="h-3.5 w-3.5" /> {L.remove}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-1.5 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#c3ccd8] py-3 text-[13px] font-medium text-ink-2 hover:border-tile hover:text-tile"
            >
              <Camera className="h-4 w-4" /> {L.photo_add}
            </button>
          )}
          <p className="mt-1.5 text-[12px] text-muted">{L.photo_hint}</p>
        </div>
      )}

      {assign && (
        <div className="mt-3">
          <label htmlFor="agency" className="text-[13px] text-muted">{assign.label}</label>
          <select
            id="agency"
            value={agency}
            onChange={(e) => setAgency(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-line bg-card px-3.5 py-2.5 text-[14px] font-medium text-ink focus:border-cobalt focus:outline-none focus:ring-4 focus:ring-cobalt/10"
          >
            {assign.options.map(([v, l]) => (
              <option key={v} value={v}>
                {l}{v === assign.current ? ` (${assign.ai})` : ""}
              </option>
            ))}
          </select>
        </div>
      )}

      {error && <p role="alert" className="mt-3 rounded-lg bg-pom-soft px-3 py-2 text-[13px] text-pom">{error}</p>}

      <div className="mt-3 flex flex-wrap gap-2">
        {buttons.map((b) => (
          <button
            key={b.status}
            type="button"
            disabled={pending}
            onClick={() => go(b.status)}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[14px] font-semibold disabled:opacity-70 ${
              b.status === "resolved" ? "bg-tile text-white hover:brightness-95" :
              b.status === "rejected" ? "border border-line text-ink-2 hover:border-pom hover:text-pom" :
              "bg-cobalt text-white hover:bg-cobalt-deep"
            }`}
          >
            {busy === b.status && <Loader2 className="h-4 w-4 animate-spin" />}
            {b.status === "assigned" && agencyName ? `${b.label} → ${agencyName}` : b.label}
          </button>
        ))}
      </div>
    </div>
  );
}
