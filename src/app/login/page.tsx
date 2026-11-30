"use client";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Login failed");
        return;
      }
      const from = searchParams.get("from") || "/";
      router.push(from.startsWith("/") ? from : "/");
      router.refresh();
    } catch {
      setError("Unable to reach the server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="landing-shell">
      <header className="landing-nav animate-fade-in">
        <BrandMark size="sm" />
        <a href="#sign-in" className="btn btn-primary text-sm px-4 py-2">
          Sign in
        </a>
      </header>

      <main className="landing-hero pt-8 sm:pt-10">
        <section className="animate-fade-up min-w-0">
          <p className="pill-badge mb-6 animate-fade-up stagger-1">
            Project document workspace
          </p>

          <h1 className="landing-headline font-display animate-fade-up stagger-2">
            <span className="block text-crimson">SOW Central.</span>
            <span className="block">Projects. Documents.</span>
          </h1>

          <p className="landing-copy animate-fade-up stagger-3">
            One secure place for statements of work — organized by project, with files,
            milestones, and client context ready when you need them.
          </p>

          <div className="mt-10 flex flex-wrap gap-x-10 gap-y-5 animate-fade-up stagger-4">
            <div>
              <p className="font-display text-3xl text-ink tracking-tight">Secure</p>
              <p className="text-muted mt-1 text-sm">Password-gated archive</p>
            </div>
            <div>
              <p className="font-display text-3xl text-ink tracking-tight">Structured</p>
              <p className="text-muted mt-1 text-sm">Projects, clients &amp; tags</p>
            </div>
            <div>
              <p className="font-display text-3xl text-ink tracking-tight">Live files</p>
              <p className="text-muted mt-1 text-sm">Upload &amp; open anytime</p>
            </div>
          </div>
        </section>

        <section
          id="sign-in"
          className="login-panel animate-fade-up stagger-2 self-center w-full max-w-md lg:justify-self-end"
        >
          <p className="text-xs uppercase tracking-[0.18em] text-crimson font-semibold">
            Team access
          </p>
          <h2 className="font-display text-2xl sm:text-3xl mt-2 text-ink">Sign in to continue</h2>
          <p className="text-sm text-ink-soft mt-2 leading-relaxed">
            Enter the workspace password to open your SOW dashboard.
          </p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-ink-soft">Password</span>
              <input
                className="field"
                type="password"
                autoFocus
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </label>

            {error && (
              <p className="text-sm text-danger bg-crimson-soft/60 border border-line rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <button type="submit" className="btn btn-primary w-full" disabled={loading}>
              {loading ? "Signing in…" : "Enter workspace"}
            </button>
          </form>
        </section>
      </main>

      <footer className="mx-auto max-w-[1180px] w-[calc(100%-2rem)] pb-8 pt-2 text-xs text-muted flex flex-wrap gap-x-4 gap-y-2 justify-between">
        <span>SOW Central · Document Hub</span>
        <span>Projects · Statements of work · Secure files</span>
      </footer>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-muted">Loading…</div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
