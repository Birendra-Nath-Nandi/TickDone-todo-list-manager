import { Suspense } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome"
      accent="back"
      description="Sign in to pick up exactly where you left off."
      footer={
        <p className="text-[12px] text-muted">
          New here?{" "}
          <Link href="/register" className="font-semibold text-ink underline-offset-4 hover:underline">
            Create an account
          </Link>
        </p>
      }
    >
      <Suspense fallback={<AuthFormSkeleton />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}

function AuthFormSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      {[0, 1].map((row) => (
        <div key={row} className="space-y-2">
          <div className="h-3 w-16 rounded bg-surface-2" />
          <div className="h-11 w-full rounded-xl bg-surface-2" />
        </div>
      ))}
      <div className="h-12 w-full rounded-xl bg-surface-2" />
    </div>
  );
}
