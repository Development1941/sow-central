"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { IconFolder, IconLogout, IconSpinner, IconUsers } from "@/components/Icons";
import { startRouteChange } from "@/lib/navigation";
import { notify } from "@/lib/toast";

export function AppShell({
  children,
  title,
  subtitle,
  actions,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [signingOut, setSigningOut] = useState(false);
  const onProjects = pathname === "/";
  const onClients = pathname.startsWith("/clients");

  async function logout() {
    setSigningOut(true);
    startRouteChange();
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      notify.success("Signed out");
      router.push("/login");
      router.refresh();
    } catch {
      setSigningOut(false);
      notify.error("Could not sign out");
    }
  }

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="sticky top-0 z-20 px-3 sm:px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="mx-auto max-w-6xl flex items-center justify-between gap-2 sm:gap-4 rounded-2xl sm:rounded-full border border-line bg-paper-raised/90 backdrop-blur-md px-3 sm:px-5 py-2 sm:py-2.5 shadow-[var(--shadow-pill)]">
          <div className="flex items-center gap-3 sm:gap-5 min-w-0">
            <Link href="/" className="shrink-0 min-w-0">
              <BrandMark size="sm" className="max-[380px]:[&_.brand-tag]:hidden max-[380px]:[&_.brand-rule]:hidden" />
            </Link>
            <nav className="hidden sm:flex items-center gap-1 text-sm font-ui">
              <Link
                href="/"
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors ${
                  onProjects
                    ? "bg-crimson-soft text-crimson"
                    : "text-ink-soft hover:text-crimson hover:bg-crimson-soft/60"
                }`}
              >
                <IconFolder className="h-3.5 w-3.5" />
                Projects
              </Link>
              <Link
                href="/clients"
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors ${
                  onClients
                    ? "bg-crimson-soft text-crimson"
                    : "text-ink-soft hover:text-crimson hover:bg-crimson-soft/60"
                }`}
              >
                <IconUsers className="h-3.5 w-3.5" />
                Clients
              </Link>
            </nav>
          </div>
          <button
            type="button"
            className="btn btn-ghost text-sm shrink-0 px-3 sm:px-4"
            onClick={logout}
            disabled={signingOut}
          >
            {signingOut ? <IconSpinner className="h-4 w-4" /> : <IconLogout className="h-4 w-4" />}
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 sm:py-10 pb-24 sm:pb-10 flex-1 min-w-0">
        {(title || actions) && (
          <div className="mb-6 sm:mb-8 flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-end lg:justify-between animate-fade-up">
            <div className="min-w-0">
              {title && (
                <h1 className="font-display text-[1.7rem] sm:text-3xl lg:text-4xl text-ink leading-tight break-words">
                  {title}
                </h1>
              )}
              {subtitle && (
                <div className="mt-2 text-ink-soft max-w-2xl text-sm sm:text-[0.95rem] leading-relaxed space-y-1">
                  {typeof subtitle === "string" ? <p>{subtitle}</p> : subtitle}
                </div>
              )}
            </div>
            {actions && (
              <div className="flex flex-col sm:flex-row flex-wrap gap-2 shrink-0 w-full lg:w-auto [&>.btn]:w-full sm:[&>.btn]:w-auto">
                {actions}
              </div>
            )}
          </div>
        )}
        {children}
      </main>

      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-30 border-t border-line bg-paper-raised/95 backdrop-blur-md pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-2">
          <Link
            href="/"
            className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-ui font-semibold ${
              onProjects ? "text-crimson" : "text-muted"
            }`}
          >
            <IconFolder className="h-5 w-5" />
            Projects
          </Link>
          <Link
            href="/clients"
            className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-ui font-semibold ${
              onClients ? "text-crimson" : "text-muted"
            }`}
          >
            <IconUsers className="h-5 w-5" />
            Clients
          </Link>
        </div>
      </nav>
    </div>
  );
}
