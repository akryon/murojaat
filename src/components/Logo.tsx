export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  // A speech bubble carrying a rising voice-level: "your voice, measured".
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M4 7a5 5 0 0 1 5-5h14a5 5 0 0 1 5 5v11a5 5 0 0 1-5 5H13l-6.5 6v-6.2A5 5 0 0 1 4 18Z" fill="#1e4fd8" />
      <rect x="10" y="12" width="2.6" height="5" rx="1.3" fill="#fff" />
      <rect x="14.7" y="9.5" width="2.6" height="7.5" rx="1.3" fill="#fff" />
      <rect x="19.4" y="6.5" width="2.6" height="10.5" rx="1.3" fill="#5fd3dc" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="font-display text-[22px] font-semibold tracking-[-0.02em] text-ink">murojaat</span>
    </span>
  );
}
