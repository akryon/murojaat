"use client";

import { useActionState, useRef, useState } from "react";
import {
  ArrowRight,
  Building2,
  Construction,
  Droplets,
  Flame,
  Headset,
  KeyRound,
  Lamp,
  Landmark,
  Loader2,
  ShieldCheck,
  Thermometer,
  Trash2,
  Users,
  Wrench,
  Zap,
} from "lucide-react";
import type { Category, Role } from "@/lib/domain";
import { doLogin } from "../actions";

export type DemoRoleCard = {
  role: Role;
  agency?: Category;
  username: string;
  password: string;
  title: string;
  desc: string;
};

type Labels = {
  login_title: string;
  login_lead: string;
  username: string;
  username_ph: string;
  password: string;
  password_ph: string;
  login: string;
  login_submitting: string;
  err: string;
  demo_title: string;
  demo_lead: string;
  demo_autofill: string;
  demo_enter: string;
  demo_services: string;
  demo_services_d: string;
};

const ROLE_ICON: Record<Role, typeof Headset> = {
  dispatcher: Landmark,
  leader: Headset,
  admin: ShieldCheck,
  agency: Wrench,
};

const AGENCY_ICON: Record<Category, typeof Headset> = {
  electricity: Zap,
  water: Droplets,
  heating: Thermometer,
  gas: Flame,
  roads: Construction,
  waste: Trash2,
  lighting: Lamp,
  housing: Building2,
  other: Users,
};

const ROLE_BADGE: Record<Role, string> = {
  dispatcher: "bg-accent-soft text-accent",
  leader: "bg-amber-soft text-amber",
  admin: "bg-surface-2 text-ink border border-line",
  agency: "bg-accent-soft text-accent",
};

export function LoginForm({
  demoRoles,
  labels,
}: {
  demoRoles: DemoRoleCard[];
  labels: Labels;
}) {
  const [state, action, pending] = useActionState(doLogin, null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [filledRole, setFilledRole] = useState<string | null>(null);
  const staff = demoRoles.filter((c) => c.role !== "agency");
  const agencies = demoRoles.filter((c) => c.role === "agency");
  const submitRef = useRef<HTMLButtonElement>(null);

  function autofill(cred: DemoRoleCard) {
    setUsername(cred.username);
    setPassword(cred.password);
    setFilledRole(cred.username);
    submitRef.current?.focus();
  }

  return (
    <div
      className={
        demoRoles.length > 0
          ? "grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]"
          : "mx-auto max-w-md"
      }
    >
      <section className="rounded-xl border border-line bg-surface p-6 sm:p-7">
        <div className="flex items-center gap-2.5 text-accent">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent-soft">
            <KeyRound className="h-4.5 w-4.5" />
          </span>
          <h1 className="text-[20px] font-semibold tracking-[-0.015em] text-ink">
            {labels.login_title}
          </h1>
        </div>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{labels.login_lead}</p>

        <form action={action} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-username" className="block text-[13px] font-medium text-ink-2">
              {labels.username}
            </label>
            <input
              id="login-username"
              name="username"
              type="text"
              autoComplete="username"
              required
              autoFocus
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setFilledRole(null);
              }}
              placeholder={labels.username_ph}
              className="mt-1.5 h-10 w-full rounded-lg border border-line bg-surface-2 px-3.5 text-[14px] text-ink placeholder:text-muted focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-[13px] font-medium text-ink-2">
              {labels.password}
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFilledRole(null);
              }}
              placeholder={labels.password_ph}
              className="mt-1.5 h-10 w-full rounded-lg border border-line bg-surface-2 px-3.5 text-[14px] text-ink placeholder:text-muted focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>

          {state?.error && (
            <p
              role="alert"
              className="rounded-lg border border-crimson/25 bg-crimson-soft px-3.5 py-2.5 text-[13.5px] font-medium text-crimson"
            >
              {labels.err}
            </p>
          )}

          <button
            ref={submitRef}
            type="submit"
            disabled={pending}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 text-[14px] font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-65"
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            {pending ? labels.login_submitting : labels.login}
          </button>
        </form>
      </section>

      {demoRoles.length > 0 && (
        <section className="rounded-xl border border-line bg-surface p-6 sm:p-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-semibold text-ink">{labels.demo_title}</h2>
            <span className="rounded-md bg-amber-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-amber">
              DEMO_MODE
            </span>
          </div>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-2">{labels.demo_lead}</p>

          <div className="mt-4 space-y-2.5">
            {staff.map((cred) => {
              const Icon = ROLE_ICON[cred.role];
              const isSelected = filledRole === cred.username;
              return (
                <div
                  key={cred.username}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    isSelected
                      ? "border-accent bg-accent-soft/40"
                      : "border-line bg-surface-2/60 hover:border-muted/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${ROLE_BADGE[cred.role]}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-ink">{cred.title}</div>
                        <p className="mt-0.5 text-[12.5px] leading-snug text-ink-2">{cred.desc}</p>
                        <Creds cred={cred} />
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => autofill(cred)}
                        className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12.5px] font-medium text-ink transition-colors hover:border-accent hover:text-accent"
                      >
                        {labels.demo_autofill}
                      </button>
                      <form action={action}>
                        <input type="hidden" name="username" value={cred.username} />
                        <input type="hidden" name="password" value={cred.password} />
                        <button
                          type="submit"
                          disabled={pending}
                          className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-accent px-2.5 py-1.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-65"
                        >
                          {labels.demo_enter}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {agencies.length > 0 && (
            <>
              <h3 className="mt-6 text-[14.5px] font-semibold text-ink">{labels.demo_services}</h3>
              <p className="mt-1 text-[12.5px] leading-snug text-ink-2">{labels.demo_services_d}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {agencies.map((cred) => {
                  const Icon = cred.agency ? AGENCY_ICON[cred.agency] : Wrench;
                  const isSelected = filledRole === cred.username;
                  return (
                    <form
                      key={cred.username}
                      action={action}
                      className={`rounded-xl border p-3 transition-colors ${
                        isSelected
                          ? "border-accent bg-accent-soft/40"
                          : "border-line bg-surface-2/60 hover:border-accent"
                      }`}
                    >
                      <input type="hidden" name="username" value={cred.username} />
                      <input type="hidden" name="password" value={cred.password} />
                      <button
                        type="submit"
                        disabled={pending}
                        className="flex w-full items-start gap-2.5 text-left disabled:opacity-65"
                      >
                        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13.5px] font-semibold leading-tight text-ink">
                            {cred.title}
                          </span>
                          <span className="mt-0.5 block text-[12px] leading-snug text-ink-2">{cred.desc}</span>
                          <span className="mt-1.5 block font-mono text-[11px] text-muted">
                            {cred.username} / {cred.password}
                          </span>
                        </span>
                      </button>
                    </form>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}

function Creds({ cred }: { cred: DemoRoleCard }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[11.5px]">
      <span className="rounded border border-line bg-surface px-1.5 py-0.5 text-ink">{cred.username}</span>
      <span className="text-muted">/</span>
      <span className="rounded border border-line bg-surface px-1.5 py-0.5 text-ink-2">{cred.password}</span>
    </div>
  );
}

