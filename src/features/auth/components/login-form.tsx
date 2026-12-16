"use client";

import { useActionState } from "react";

import { Button, Input } from "@/components/ui";
import { signInAction } from "@/features/auth/actions";

export function LoginForm({ nextPath }: { nextPath: string }) {
  const [state, formAction, isPending] = useActionState(signInAction, {});

  return (
    <form action={formAction} aria-busy={isPending} className="mt-8 space-y-5">
      <input type="hidden" name="next" value={nextPath} />

      <Input
        autoComplete="email"
        autoFocus
        inputSize="lg"
        inputMode="email"
        label="Email"
        name="email"
        placeholder="you@studio.com"
        required
        autoCapitalize="none"
        spellCheck={false}
        type="email"
      />

      <Input
        autoComplete="current-password"
        inputSize="lg"
        label="Password"
        name="password"
        placeholder="Enter your password"
        required
        type="password"
      />

      {state.error ? (
        <p
          aria-live="assertive"
          className="rounded-sm border border-status-danger/40 bg-status-surface-danger px-3 py-2.5 text-[13px] leading-5 text-status-danger"
          role="alert"
        >
          {state.error}
        </p>
      ) : null}

      <Button className="h-[42px] w-full text-sm" disabled={isPending} type="submit">
        {isPending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
