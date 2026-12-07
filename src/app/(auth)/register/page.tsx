import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata = { title: "Create your account" };

export default function RegisterPage() {
  return (
    <AuthShell
      title="Start"
      accent="fresh"
      description="A calm home for everything you want to finish."
      footer={
        <p className="text-[12px] text-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-ink underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
