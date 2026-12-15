"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, RotateCcw } from "lucide-react";
import { doResetDemo } from "@/app/admin/actions";

type Labels = {
  button: string;
  confirm: string;
  yes: string;
  cancel: string;
  busy: string;
  done: string;
  err: string;
};

export function ResetDemoButton({ L }: { L: Labels }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [status, setStatus] = useState<"idle" | "done" | "err">("idle");
  const [pending, start] = useTransition();

  function handleConfirm() {
    setStatus("idle");
    start(async () => {
      try {
        const res = await doResetDemo();
        if (res.ok) {
          setConfirming(false);
          setStatus("done");
          router.refresh();
        } else {
          setStatus("err");
        }
      } catch {
        setStatus("err");
      }
    });
  }

  if (confirming) {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber/35 bg-amber-soft/70 px-3 py-1.5 text-[12.5px]">
        <span className="font-medium text-ink">{L.confirm}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={pending}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1 rounded-md bg-crimson px-2.5 py-1 text-[12px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-65"
          >
            {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {pending ? L.busy : L.yes}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirming(false)}
            className="rounded-md border border-line bg-surface px-2.5 py-1 text-[12px] font-medium text-ink-2 hover:text-ink disabled:opacity-65"
          >
            {L.cancel}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {status === "done" && (
        <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-accent">
          <Check className="h-3.5 w-3.5" />
          {L.done}
        </span>
      )}
      {status === "err" && (
        <span role="alert" className="text-[12.5px] font-medium text-crimson">
          {L.err}
        </span>
      )}
      <button
        type="button"
        onClick={() => {
          setStatus("idle");
          setConfirming(true);
        }}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-3 text-[12.5px] font-medium text-ink-2 transition-colors hover:border-amber hover:text-amber"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        {L.button}
      </button>
    </div>
  );
}
