const STATUS_CLASS: Record<string, string> = {
  Draft: "bg-stone-100 text-stone-700",
  "In Review": "bg-amber-50 text-amber-800",
  "Pending Signature": "bg-orange-50 text-orange-800",
  Signed: "bg-emerald-50 text-emerald-800",
  Active: "bg-sky-50 text-sky-800",
  "On Hold": "bg-amber-50 text-amber-800",
  Completed: "bg-indigo-50 text-indigo-800",
  Archived: "bg-stone-100 text-stone-600",
  Cancelled: "bg-rose-50 text-rose-800",
  Pending: "bg-stone-100 text-stone-700",
  "In Progress": "bg-sky-50 text-sky-800",
  Done: "bg-emerald-50 text-emerald-800",
  Delivered: "bg-indigo-50 text-indigo-800",
  Accepted: "bg-emerald-50 text-emerald-800",
  Skipped: "bg-stone-100 text-stone-600",
};

export function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_CLASS[status] || "bg-stone-100 text-stone-700";
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium tracking-wide ${cls}`}
    >
      {status}
    </span>
  );
}
