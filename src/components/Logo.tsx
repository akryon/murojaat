export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  // Crisp geometric map pin carrying rising signal bars in the brand accent.
  return (
    <svg viewBox="0 0 32 32" className={`${className} text-accent`} aria-hidden="true">
      <path
        d="M16 2C9.925 2 5 6.925 5 13c0 7.4 9.3 15.8 10.35 16.72a1 1 0 0 0 1.3 0C17.7 28.8 27 20.4 27 13c0-6.075-4.925-11-11-11Z"
        fill="currentColor"
      />
      <rect x="10.2" y="13.5" width="2.7" height="5" rx="1.2" fill="#ffffff" />
      <rect x="14.65" y="10.8" width="2.7" height="7.7" rx="1.2" fill="#ffffff" />
      <rect x="19.1" y="8" width="2.7" height="10.5" rx="1.2" fill="#ffffff" fillOpacity="0.88" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="font-sans text-[19px] font-semibold tracking-[-0.03em] text-ink">murojaat</span>
    </span>
  );
}
