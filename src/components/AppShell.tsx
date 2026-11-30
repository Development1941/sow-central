"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

export function AppShell({
  children,
  title,
  subtitle,
  actions,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-line/80 bg-paper-raised/80 backdrop-blur-md sticky top-0 z-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link href="/" className="group flex items-baseline gap-2 min-w-0">
              <span className="font-display text-xl text-ink tracking-tight group-hover:text-accent transition-colors">
                SOW Central
              </span>
              <span className="hidden sm:inline text-xs uppercase tracking-[0.18em] text-muted">
                Documents
              </span>
            </Link>
            <nav className="hidden sm:flex items-center gap-3 text-sm">
              <Link href="/" className="text-muted hover:text-accent transition-colors">
                Projects
              </Link>
              <Link href="/clients" className="text-muted hover:text-accent transition-colors">
                Clients
              </Link>
            </nav>
          </div>
          <button type="button" className="btn btn-ghost text-sm" onClick={logout}>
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
                <p className="mt-2 text-muted max-w-2xl text-[0.95rem] leading-relaxed">
                  {subtitle}
                </p>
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
