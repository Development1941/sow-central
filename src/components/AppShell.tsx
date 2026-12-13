"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";
import { IconFolder, IconLogout, IconUsers } from "@/components/Icons";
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

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    notify.success("Signed out");
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 px-3 sm:px-4 pt-3">
        <div className="mx-auto max-w-6xl flex items-center justify-between gap-4 rounded-full border border-line bg-paper-raised/90 backdrop-blur-md px-4 sm:px-5 py-2.5 shadow-[var(--shadow-pill)]">
          <div className="flex items-center gap-5 min-w-0">
            <Link href="/" className="shrink-0">
              <BrandMark size="sm" />
            </Link>
            <nav className="hidden sm:flex items-center gap-1 text-sm font-ui">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-ink-soft hover:text-crimson hover:bg-crimson-soft/60 transition-colors"
              >
                <IconFolder className="h-3.5 w-3.5" />
                Projects
              </Link>
              <Link
                href="/clients"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-ink-soft hover:text-crimson hover:bg-crimson-soft/60 transition-colors"
              >
                <IconUsers className="h-3.5 w-3.5" />
                Clients
              </Link>
            </nav>
          </div>
          <button type="button" className="btn btn-ghost text-sm" onClick={logout}>
            <IconLogout className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
        {(title || actions) && (
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between animate-fade-up">
            <div className="min-w-0">
              {title && (
                <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight">
                  {title}
                </h1>
              )}
              {subtitle && (
                <div className="mt-2 text-ink-soft max-w-2xl text-[0.95rem] leading-relaxed space-y-1">
                  {typeof subtitle === "string" ? <p>{subtitle}</p> : subtitle}
                </div>
              )}
            </div>
            {actions && <div className="flex flex-wrap gap-2 shrink-0">{actions}</div>}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
