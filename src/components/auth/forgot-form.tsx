"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import { ApiRequestError, apiFetch } from "@/lib/client";

interface ForgotResponse {
  ok: boolean;
  message: string;
  resetUrl?: string;
}

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ForgotResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch<ForgotResponse>("/api/auth/forgot", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setResult(response);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Could not send the reset link. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-border bg-surface-2 p-3.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-strong">
            <Mail className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-ink">Check your inbox</p>
            <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">
              {result.message}
            </p>
          </div>
        </div>
        {result.resetUrl && (
          <div className="rounded-xl border border-dashed border-border-strong p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
              Development shortcut
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              Email delivery is not configured, so here is the link directly.
            </p>
            <Link
              href={result.resetUrl}
              className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-semibold text-accent-strong underline-offset-4 hover:underline"
            >
              Open reset link
            </Link>
          </div>
        )}
        <Button variant="secondary" className="w-full" onClick={() => setResult(null)}>
          Use a different email
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <FieldLabel htmlFor="forgot-email">Email</FieldLabel>
        <Input
          id="forgot-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <FieldError>{error ?? undefined}</FieldError>
      </div>
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        Send reset link
        <Send className="h-4 w-4" />
      </Button>
    </form>
  );
}
