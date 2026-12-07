import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotForm } from "@/components/auth/forgot-form";

export const metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Forgot"
      accent="your password?"
      description="It happens. We will send you a link to set a new one."
      footer={
        <p className="text-[12px] text-muted">
          Remembered it?{" "}
          <Link href="/login" className="font-semibold text-ink underline-offset-4 hover:underline">
            Back to sign in
          </Link>
        </p>
      }
    >
      <ForgotForm />
    </AuthShell>
  );
}
