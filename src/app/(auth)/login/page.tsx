import { LoginForm } from "@/features/auth/components";
import { getSafeRedirectPath } from "@/features/auth/redirects";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  const nextPath = getSafeRedirectPath(typeof next === "string" ? next : undefined);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background-base px-5 py-12">
      <section
        aria-labelledby="login-heading"
        className="w-full max-w-[400px] bg-surface-1 p-7 sm:p-9"
      >
        <div aria-hidden="true" className="mb-8 flex items-center gap-3">
          <div className="grid size-9 grid-cols-2 gap-0.5 bg-accent-default p-2.5">
            <span className="bg-text-primary" />
            <span className="bg-text-primary/70" />
            <span className="bg-text-primary/70" />
            <span className="bg-text-primary" />
          </div>
          <span className="text-sm font-semibold text-text-primary">Frame Studio</span>
        </div>

        <p className="type-overline text-accent-text">CREATIVE WORKSPACE</p>
        <h1 id="login-heading" className="type-heading-1 mt-2 text-text-primary">
          Welcome back
        </h1>
        <p className="type-body-medium mt-2 text-text-secondary">
          Sign in to continue to your creative workspace.
        </p>

        <LoginForm nextPath={nextPath} />
      </section>
    </main>
  );
}
