import { IconSpinner } from "@/components/Icons";

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return <IconSpinner className={className} />;
}

export function ButtonBusy({ label }: { label: string }) {
  return (
    <>
      <IconSpinner className="h-4 w-4" />
      {label}
    </>
  );
}

export function RouteLoading({ message = "Loading…" }: { message?: string }) {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 px-6 py-16">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-crimson-soft text-crimson">
        <IconSpinner className="h-6 w-6" />
      </span>
      <p className="font-ui text-sm text-ink-soft">{message}</p>
      <div className="w-full max-w-md space-y-3 mt-4">
        <div className="h-4 rounded-full bg-surface-3/80 animate-pulse" />
        <div className="h-4 w-4/5 rounded-full bg-surface-3/60 animate-pulse" />
        <div className="h-28 rounded-2xl bg-surface-3/50 animate-pulse" />
      </div>
    </div>
  );
}