"use client";

import { useEffect, useState, useTransition } from "react";
import { Moon, Sun } from "lucide-react";
import { setTheme } from "@/app/actions";

export function ThemeToggle({
  theme,
  labels,
}: {
  theme?: "light" | "dark";
  labels?: { dark: string; light: string };
}) {
  const [dark, setDark] = useState(theme === "dark");
  const [, start] = useTransition();

  useEffect(() => {
    if (theme === undefined) {
      setDark(document.documentElement.classList.contains("dark"));
    } else {
      setDark(theme === "dark");
    }
  }, [theme]);

  function toggle() {
    const nextDark = !dark;
    setDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    start(() => setTheme(nextDark ? "dark" : "light"));
  }

  const title = dark ? (labels?.light ?? "Light mode") : (labels?.dark ?? "Dark mode");

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={title}
      title={title}
      aria-pressed={dark}
      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line bg-surface-2 text-ink-2 transition-colors hover:border-accent hover:text-accent"
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
