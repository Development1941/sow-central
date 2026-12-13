"use client";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";
import { IconArrowRight, IconCheck, IconFile, IconFolder } from "@/components/Icons";
import { ButtonBusy, RouteLoading } from "@/components/Spinner";
import { startRouteChange } from "@/lib/navigation";
import { notify } from "@/lib/toast";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        notify.error(data.error || "Login failed");
        return;
      }
      notify.success("Signed in");
      const from = searchParams.get("from") || "/";
      startRouteChange();
      router.push(from.startsWith("/") ? from : "/");
      router.refresh();
    } catch {
      notify.error("Unable to reach the server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh grid grid-cols-1 md:grid-cols-2">
      {/* About — second on phones, left column on laptop */}
      <section className="order-2 md:order-1 bg-paper border-t md:border-t-0 md:border-r border-line px-5 py-7 sm:px-10 sm:py-10 md:px-12 md:py-12 lg:px-16 lg:py-14">
        <BrandMark size="sm" className="hidden md:inline-flex" />

        <h1 className="mt-8 font-display text-[1.85rem] sm:text-[2.15rem] lg:text-[2.4rem] text-ink leading-[1.15] tracking-tight max-w-[18ch]">
          Statements of work, <span className="text-crimson">organized.</span>
        </h1>

        <p className="mt-4 text-ink-soft text-sm sm:text-[0.95rem] leading-relaxed max-w-md">
          SOW Central is a secure workspace for project SOWs — keep folders,
          client details, and documents in one place for your team.
        </p>

        <ul className="mt-7 space-y-3 max-w-md">
          <li className="rounded-xl border border-line bg-paper-raised px-3.5 py-3 flex gap-3">
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-crimson-soft text-crimson">
              <IconFolder className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-ink font-ui">Project folders</p>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                Group SOWs by engagement with clear status tracking.
              </p>
            </div>
          </li>
          <li className="rounded-xl border border-line bg-paper-raised px-3.5 py-3 flex gap-3">
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-crimson-soft text-crimson">
              <IconFile className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-ink font-ui">Document access</p>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                Upload and open SOW files directly from the dashboard.
              </p>
            </div>
          </li>
          <li className="rounded-xl border border-line bg-paper-raised px-3.5 py-3 flex gap-3">
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-crimson-soft text-crimson">
              <IconCheck className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-ink font-ui">Team ready</p>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                Clients, milestones, and activity in one hub.
              </p>
            </div>
          </li>
        </ul>
      </section>

      {/* Sign in — first on phones */}
      <section className="order-1 md:order-2 bg-surface-2 flex items-start md:items-center justify-center px-5 py-7 sm:px-10 sm:py-10 md:px-12 lg:px-16">
        <div className="w-full max-w-[22rem]">
          <BrandMark size="sm" className="md:hidden mb-6" />
          <div className="rounded-2xl border border-line bg-paper-raised p-6 sm:p-7 shadow-[var(--shadow-card)]">
            <p className="text-[0.68rem] uppercase tracking-[0.16em] text-crimson font-semibold">
              Team access
            </p>
            <h2 className="font-display text-xl sm:text-2xl text-ink mt-2 leading-tight">
              Sign in
            </h2>
            <p className="text-sm text-ink-soft mt-1.5 leading-relaxed">
              Enter your password to open the dashboard.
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

              <button type="submit" className="btn btn-primary w-full" disabled={loading}>
                {loading ? (
                  <ButtonBusy label="Signing in…" />
                ) : (
                  <>
                    Enter dashboard
                    <IconArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <RouteLoading message="Loading sign in…" />
      }
    >
      <LoginForm />
    </Suspense>
  );
}
