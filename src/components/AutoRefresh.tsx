"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Keeps "live" sections fresh without a full reload.
export function AutoRefresh({ every = 20000 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, every);
    return () => clearInterval(id);
  }, [router, every]);
  return null;
}
