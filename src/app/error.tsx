"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center px-6 bg-paper">
      <div className="max-w-md w-full rounded-2xl border border-line bg-paper-raised p-8 shadow-[var(--shadow-card)] text-center">
        <p className="font-ui text-xs uppercase tracking-wider text-crimson font-semibold">
          Something went wrong
        </p>
        <h1 className="font-display text-2xl text-ink mt-2">This page couldn&apos;t load</h1>
        <p className="text-sm text-ink-soft mt-3 leading-relaxed">
          If you just deployed, confirm Vercel environment variables — especially{" "}
          <span className="font-medium text-ink">DATABASE_URL</span> (Supabase pooler, not{" "}
          <span className="font-mono text-xs">db.*.supabase.co</span>),{" "}
          <span className="font-medium text-ink">SESSION_SECRET</span>, and{" "}
          <span className="font-medium text-ink">APP_PASSWORD</span>.
        </p>
        {error.digest ? (
          <p className="mt-4 text-xs text-muted font-mono">ERROR {error.digest}</p>
        ) : null}
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center [&>.btn]:w-full sm:[&>.btn]:w-auto">
          <button type="button" className="btn btn-primary" onClick={() => reset()}>
            Reload
          </button>
          <Link href="/login" className="btn btn-secondary">
            Sign in again
          </Link>
        </div>
      </div>
    </div>
  );
}