import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetForm } from "@/components/auth/reset-form";

export const metadata = { title: "Set a new password" };

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Choose"
      accent="a new key"
      description="Pick something you will actually remember."
    >
      <Suspense
        fallback={
          <div className="space-y-4" aria-hidden>
            {[0, 1].map((row) => (
              <div key={row} className="space-y-2">
                <div className="h-3 w-16 rounded bg-surface-2" />
                <div className="h-11 w-full rounded-xl bg-surface-2" />
              </div>
            ))}
            <div className="h-12 w-full rounded-xl bg-surface-2" />
          </div>
        }
      >
        <ResetForm />
      </Suspense>
    </AuthShell>
  );
}
