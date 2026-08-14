"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MaterialIcon } from "@/components/material-icon";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? "Could not sign in");
      }
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-[24rem]">
      <div className="bg-white border border-outline-variant rounded-xl shadow-sm p-lg">
        <div className="flex items-center gap-sm mb-sm">
          <div className="w-11 h-11 rounded-lg bg-primary flex items-center justify-center">
            <MaterialIcon name="medical_services" className="text-white" filled />
          </div>
          <div>
            <p className="font-headline-md text-headline-md text-primary font-bold">
              Lumina Health
            </p>
            <p className="text-[11px] text-on-surface-variant uppercase tracking-wider">
              Staff sign in
            </p>
          </div>
        </div>
        <p className="font-body-md text-body-md text-on-surface-variant mb-md">
          Sign in to manage appointments, clients, and your clinic calendar.
        </p>

        <form onSubmit={handleSubmit} className="space-y-sm">
          <div>
            <label
              htmlFor="email"
              className="block font-label-md text-label-md text-on-surface-variant mb-xs"
            >
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@lumina.health"
              className="w-full px-sm py-sm rounded-md border border-outline-variant bg-surface text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
            />
          </div>
          <div>
            <label
              htmlFor="password"
              className="block font-label-md text-label-md text-on-surface-variant mb-xs"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-sm py-sm rounded-md border border-outline-variant bg-surface text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
            />
          </div>

          {error && (
            <div className="flex items-center gap-xs text-error font-body-sm text-body-sm bg-error-container rounded-md p-sm">
              <MaterialIcon name="error" className="text-[18px]" />
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-primary text-white font-label-md text-label-md px-lg py-sm rounded-full hover:bg-primary-container transition-transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
      <p className="text-center font-body-sm text-body-sm text-on-surface-variant mt-sm">
        Demo: admin@lumina.health · lumina123
      </p>
    </div>
  );
}
