"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Keeps live sections gently fresh without disrupting reading.
export function AutoRefresh({ every = 60000 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, every);
    return () => clearInterval(id);
  }, [router, every]);
  return null;
}
