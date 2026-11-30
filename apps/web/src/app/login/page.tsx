"use client";

import { useActionState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Briefcase, Loader2 } from "lucide-react";
import { login } from "../actions";

function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  const next = useSearchParams().get("next") ?? "/";
  return (
    <div className="flex min-h-[80vh] items-center justify-center">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="mb-4 flex size-11 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <Briefcase className="size-5" />
          </span>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Sign in to Job Hunt</h1>
          <p className="muted mt-1">Your personal application copilot</p>
        </div>
        <form action={action} className="card-pad space-y-4 shadow-sm">
          <input type="hidden" name="next" value={next} />
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" name="password" type="password" className="input" autoFocus required autoComplete="current-password" />
          </div>
          {state?.error && <p className="text-sm text-rose-600">{state.error}</p>}
          <button className="btn-primary w-full" disabled={pending}>
            {pending && <Loader2 className="size-4 animate-spin" />}
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
