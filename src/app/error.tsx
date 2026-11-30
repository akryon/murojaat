"use client";

import { useEffect } from "react";
import { RotateCw } from "lucide-react";

// Friendly fallback instead of a blank "Application error" screen.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="grid min-h-[70dvh] place-items-center px-5">
      <div className="max-w-md text-center">
        <h1 className="font-display text-[24px] font-semibold tracking-[-0.02em] text-ink">Sahifa yuklanmadi</h1>
        <p className="mt-1 text-[15px] text-muted">Страница не загрузилась</p>
        <p className="mt-4 text-[15px] leading-relaxed text-ink-2">
          Internet uzilgan yoki sayt hozirgina yangilangan boʻlishi mumkin. Sahifani yangilang — yozganlaringiz saqlanib qolgan.
          <br />
          Возможно, пропал интернет или сайт только что обновился. Обновите страницу — введённый текст сохранён.
        </p>
        <button
          type="button"
          onClick={() => {
            reset();
            window.location.reload();
          }}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cobalt px-5 py-3 text-[15px] font-semibold text-white hover:bg-cobalt-deep"
        >
          <RotateCw className="h-4 w-4" /> Yangilash / Обновить
        </button>
      </div>
    </div>
  );
}
