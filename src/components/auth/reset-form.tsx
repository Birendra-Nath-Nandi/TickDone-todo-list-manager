"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import { ApiRequestError, apiFetch } from "@/lib/client";

export function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  if (token.length < 20) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl bg-danger-soft p-3.5">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
          <p className="text-[12px] leading-relaxed text-danger">
            This reset link is incomplete or has expired. Request a fresh one.
          </p>
        </div>
        <Button className="w-full" onClick={() => router.push("/forgot-password")}>
          Request a new link
        </Button>
      </div>
    );
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      setError("Those passwords do not match.");
      return;
    }
    setLoading(true);
    setError(null);
    setFieldErrors({});
    try {
      await apiFetch<{ ok: boolean }>("/api/auth/reset", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      router.replace("/app/today");
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setFieldErrors(err.fields ?? {});
        setError(err.message);
      } else {
        setError("Could not reset your password. Please try again.");
      }
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <FieldLabel htmlFor="reset-password">New password</FieldLabel>
        <div className="relative">
          <Input
            id="reset-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            invalid={Boolean(fieldErrors.password)}
            className="pr-11"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:text-ink"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <FieldError>{fieldErrors.password}</FieldError>
      </div>
      <div>
        <FieldLabel htmlFor="reset-confirm">Confirm password</FieldLabel>
        <Input
          id="reset-confirm"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Type it once more"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          invalid={Boolean(error && password !== confirm)}
          required
        />
      </div>
      {error && (
        <p className="rounded-lg bg-danger-soft px-3 py-2 text-[12px] font-medium text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        Set new password
        <ArrowRight className="h-4 w-4" />
      </Button>
      <p className="text-center text-[11px] text-muted">
        <Link href="/login" className="font-medium underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
