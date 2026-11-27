"use client";

import { useActionState } from "react";
import { doLogin } from "../actions";

export function LoginForm({ labels }: { labels: { password: string; login: string; err: string } }) {
  const [state, action, pending] = useActionState(doLogin, null);
  return (
    <form action={action} className="mt-6">
      <label htmlFor="pw" className="text-[14px] font-medium">{labels.password}</label>
      <input
        id="pw"
        name="password"
        type="password"
        required
        autoFocus
        className="mt-2 w-full rounded-xl border border-line px-4 py-3 text-[15px] focus:border-cobalt focus:outline-none focus:ring-4 focus:ring-cobalt/10"
      />
      {state?.error && <p role="alert" className="mt-2 text-[14px] text-pom">{labels.err}</p>}
      <button disabled={pending} className="mt-5 w-full rounded-xl bg-cobalt py-3 text-[15px] font-semibold text-white hover:bg-cobalt-deep disabled:opacity-70">
        {labels.login}
      </button>
    </form>
  );
}
