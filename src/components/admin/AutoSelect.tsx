"use client";

// A <select> that applies its filter immediately: submits its GET form on change.
export function AutoSelect({
  name,
  value,
  options,
  all,
}: {
  name: string;
  value?: string;
  options: [string, string][];
  all?: string;
}) {
  return (
    <select
      key={`${name}:${value ?? ""}`}
      name={name}
      defaultValue={value ?? ""}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
      className="h-9 rounded-lg border border-line bg-surface px-2.5 text-[13px] text-ink transition-colors hover:border-muted focus:border-accent focus:outline-none"
    >
      {all && <option value="">{all}</option>}
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}
